#!/usr/bin/env python3
"""Offline quality checks for the vapt-notes static site.

Runs in a second or two, needs no network and no packages (Python 3.9+
standard library only). It is the blocking check in CI.

Errors (exit code 1):
  * an internal href/src that points to a file that does not exist
  * a #fragment that the target page does not define (id, or <a name>)
  * <use href="#icon-x"> naming an icon that js/main.js does not define
  * a page path in js/data.js that does not exist
  * a page under pages/ that js/data.js does not list
  * a page without lang on <html>, a non-empty <title>, a meta
    description of 50-170 characters, or exactly one <h1>
  * the same id used twice in one page

Warnings (never fail the run):
  * a "Last updated" date in a page that differs from data.js lastUpdated
  * an http:// link that should probably be https://
  * a mark-understood data-page-id that does not match the data.js id

Files or folders whose name starts with "_" or "." are skipped, so a
"_template.html" is not treated as a real page. A page that is only a
<meta http-equiv="refresh"> redirect stub skips the title/description/h1
and data.js checks, but its links are still checked.

Usage:
  python3 scripts/check_site.py            # human-readable report
  python3 scripts/check_site.py --json     # machine-readable report
  python3 scripts/check_site.py --github   # also emit GitHub annotations
"""

import argparse
import json
import os
import re
import sys
import unicodedata
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

# The published site. Absolute links that start with this are checked as
# local files, because they point back into this repository.
SITE_URL = "https://manishjan1811.github.io/vapt-notes/"

DESC_MIN = 50
DESC_MAX = 170

SKIP_DIRS = {"node_modules", "scripts"}

# Attributes that carry a URL on any tag.
URL_ATTRS = ("href", "src", "xlink:href", "poster")
SRCSET_TAGS = ("img", "source")
META_URL_PROPS = ("og:image", "og:url", "twitter:image", "twitter:image:src")

# Hosts that are placeholders or local, never worth a "use https" warning
# and never fetched by the external link checker.
PLACEHOLDER_HOST_RE = re.compile(
    r"(^|\.)(localhost|example\.(com|org|net)|example|test|invalid|local|internal)$"
    r"|^127\.\d+\.\d+\.\d+$|^\[?::1\]?$|^0\.0\.0\.0$"
    r"|^10\.\d+\.\d+\.\d+$|^192\.168\.\d+\.\d+$|^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$"
    r"|^169\.254\.\d+\.\d+$"
)

LAST_UPDATED_RE = re.compile(r"last\s+updated\s*:?\s*(\d{4}-\d{2}-\d{2})", re.I)


def is_placeholder_host(host):
    host = (host or "").lower().strip("[]")
    if not host or any(c in host for c in "<>{}$%"):
        return True
    return bool(PLACEHOLDER_HOST_RE.search(host))


# --------------------------------------------------------------------------
# HTML parsing
# --------------------------------------------------------------------------

class Link:
    __slots__ = ("tag", "attr", "url", "line", "rel")

    def __init__(self, tag, attr, url, line, rel=""):
        self.tag = tag
        self.attr = attr
        self.url = url
        self.line = line
        self.rel = rel


class PageInfo:
    def __init__(self):
        self.has_html_tag = False
        self.html_lang = None
        self.titles = []          # text of each <title> outside <svg>
        self.title_line = 0
        self.descriptions = []    # (content, line)
        self.h1_lines = []
        self.ids = {}             # id -> [lines]
        self.anchor_names = set()  # <a name="...">
        self.links = []           # [Link]
        self.base_href = None
        self.refresh_url = None
        self.refresh_line = 0
        self.page_ids = []        # (data-page-id, line) on .mark-understood
        self.text = ""

    @property
    def is_redirect_stub(self):
        return self.refresh_url is not None and not self.h1_lines

    def anchors(self):
        return set(self.ids) | self.anchor_names


class _Parser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.info = PageInfo()
        self._svg_depth = 0
        self._in_title = False
        self._title_buf = []
        self._skip_text = 0       # inside <script>/<style>
        self._text = []

    def handle_starttag(self, tag, attrs):
        info = self.info
        line = self.getpos()[0]
        a = {}
        for k, v in attrs:
            if k not in a:          # first one wins, like browsers
                a[k] = v

        if tag == "html" and not info.has_html_tag:
            info.has_html_tag = True
            info.html_lang = (a.get("lang") or "").strip()
        elif tag == "svg":
            self._svg_depth += 1
        elif tag == "title" and self._svg_depth == 0:
            self._in_title = True
            self._title_buf = []
            info.title_line = info.title_line or line
        elif tag in ("script", "style"):
            self._skip_text += 1
        elif tag == "h1":
            info.h1_lines.append(line)
        elif tag == "base" and a.get("href") and info.base_href is None:
            info.base_href = a["href"].strip()
        elif tag == "meta":
            name = (a.get("name") or "").strip().lower()
            prop = (a.get("property") or "").strip().lower()
            equiv = (a.get("http-equiv") or "").strip().lower()
            content = a.get("content")
            if name == "description":
                info.descriptions.append((content or "", line))
            if (prop in META_URL_PROPS or name in META_URL_PROPS) and content:
                info.links.append(Link(tag, "content", content.strip(), line))
            if equiv == "refresh" and content is not None:
                m = re.search(r"url\s*=\s*['\"]?([^'\"]+)", content, re.I)
                info.refresh_url = m.group(1).strip() if m else ""
                info.refresh_line = line
                if info.refresh_url:
                    info.links.append(Link(tag, "refresh", info.refresh_url, line))

        if "id" in a and a["id"] is not None:
            ident = a["id"]
            if ident:
                info.ids.setdefault(ident, []).append(line)
        if tag == "a" and a.get("name"):
            info.anchor_names.add(a["name"])
        if "mark-understood" in (a.get("class") or "").split() and a.get("data-page-id"):
            info.page_ids.append((a["data-page-id"], line))

        rel = (a.get("rel") or "").lower()
        for attr in URL_ATTRS:
            v = a.get(attr)
            if v is not None:
                info.links.append(Link(tag, attr, v.strip(), line, rel))
        if tag in SRCSET_TAGS and a.get("srcset"):
            for candidate in a["srcset"].split(","):
                parts = candidate.strip().split()
                if parts:
                    info.links.append(Link(tag, "srcset", parts[0], line, rel))

    def handle_endtag(self, tag):
        if tag == "svg" and self._svg_depth:
            self._svg_depth -= 1
        elif tag == "title" and self._in_title:
            self._in_title = False
            self.info.titles.append(" ".join("".join(self._title_buf).split()))
        elif tag in ("script", "style") and self._skip_text:
            self._skip_text -= 1

    def handle_data(self, data):
        if self._in_title:
            self._title_buf.append(data)
        if not self._skip_text:
            self._text.append(data)

    def close(self):
        super().close()
        if self._in_title:  # unclosed <title>
            self.info.titles.append(" ".join("".join(self._title_buf).split()))
        self.info.text = " ".join(" ".join(self._text).split())


def parse_html(text):
    p = _Parser()
    p.feed(text)
    p.close()
    return p.info


def read_text(path):
    with open(path, "r", encoding="utf-8", errors="replace") as fh:
        return fh.read()


# --------------------------------------------------------------------------
# File discovery and path helpers
# --------------------------------------------------------------------------

def _skipped_name(name):
    return name.startswith(".") or name.startswith("_")


def collect_html_files(root):
    """All site HTML files, as POSIX paths relative to root, sorted."""
    root = Path(root)
    out = []
    for dirpath, dirnames, filenames in os.walk(root):
        rel_dir = Path(dirpath).relative_to(root)
        dirnames[:] = sorted(
            d for d in dirnames
            if not _skipped_name(d) and not (rel_dir == Path(".") and d in SKIP_DIRS)
        )
        for f in sorted(filenames):
            if f.lower().endswith((".html", ".htm")) and not _skipped_name(f):
                out.append((rel_dir / f).as_posix())
    return sorted(out)


def exists_exact_case(root, rel_posix):
    """True if root/rel exists with exactly this letter case.

    macOS is case-insensitive but GitHub Pages is not, so "XSS.html"
    must not pass just because "xss.html" exists.
    """
    cur = Path(root)
    if rel_posix in ("", "."):
        return cur.exists()
    for part in rel_posix.split("/"):
        if part in ("", "."):
            continue
        try:
            names = {unicodedata.normalize("NFC", n) for n in os.listdir(cur)}
        except (NotADirectoryError, FileNotFoundError, PermissionError):
            return False
        if unicodedata.normalize("NFC", part) not in names:
            return False
        cur = cur / part
    return True


def normalize_rel(base_dir_posix, path):
    """Join a relative URL path onto a site-relative directory.

    Returns the normalized site-relative POSIX path, or None if it climbs
    above the site root.
    """
    if path.startswith("/"):
        parts = []
        segs = path.split("/")
    else:
        parts = [p for p in base_dir_posix.split("/") if p and p != "."]
        segs = path.split("/")
    for seg in segs:
        if seg in ("", "."):
            continue
        if seg == "..":
            if not parts:
                return None
            parts.pop()
        else:
            parts.append(seg)
    return "/".join(parts)


class Target:
    """Where an internal URL points, relative to the site root."""
    __slots__ = ("path", "fragment", "is_dir_url")

    def __init__(self, path, fragment, is_dir_url):
        self.path = path            # site-relative, "" means the root
        self.fragment = fragment    # decoded fragment or None
        self.is_dir_url = is_dir_url


def classify_url(url, page_rel, base_href=None, site_url=SITE_URL):
    """Classify a URL found in a page.

    Returns one of:
      ("skip", None)          mailto:, tel:, javascript:, data:, empty, ...
      ("external", url)       http(s) link to another site
      ("internal", Target)    a file in this repository
      ("outside", message)    a path that cannot work on the published site
    """
    url = (url or "").strip()
    if not url:
        return ("skip", None)

    site = urlsplit(site_url)
    site_base = site.path if site.path.endswith("/") else site.path + "/"

    try:
        parts = urlsplit(url)
    except ValueError:
        return ("outside", "malformed URL %r" % url)
    scheme = parts.scheme.lower()
    if scheme and scheme not in ("http", "https"):
        return ("skip", None)       # mailto:, tel:, javascript:, data:, ...
    if scheme or parts.netloc:      # absolute, or protocol-relative //host/x
        if not _under_site(parts, site):
            return ("external", url)
        path = _strip_site_base(unquote(parts.path), site_base)
        return _internal(normalize_rel("", path), path, parts, url)

    path = unquote(parts.path)
    if path.startswith("/"):
        stripped = _strip_site_base(path, site_base)
        if stripped is None:
            return ("outside", "root-relative link %r is outside the site path %s "
                    "(use a relative link)" % (url, site_base))
        return _internal(normalize_rel("", stripped), path, parts, url)

    base_dir = _dirname(page_rel)
    if base_href:
        # <base href> changes what relative links resolve against.
        b = urlsplit(base_href)
        if b.scheme or b.netloc or b.path.startswith("/"):
            bpath = _strip_site_base(unquote(b.path), site_base) if (
                not (b.scheme or b.netloc) or _under_site(b, site)) else None
            if bpath is None:
                return ("skip", None)   # resolves to another site
            base_dir = _dirname(normalize_rel("", bpath) + ("/" if bpath.endswith("/") else ""))
        elif b.path:
            joined = normalize_rel(base_dir, b.path)
            if joined is not None:
                base_dir = _dirname(joined + ("/" if b.path.endswith("/") else ""))

    if path == "":
        # "#x", "?q=1" and "" all mean the current page.
        return ("internal", Target(page_rel, _fragment(parts, url), False))
    return _internal(normalize_rel(base_dir, path), path, parts, url)


def _dirname(rel):
    return rel.rsplit("/", 1)[0] if "/" in rel else ""


def _strip_site_base(path, site_base):
    """'/vapt-notes/a/b.html' -> 'a/b.html'; None if not under the site."""
    if path == site_base.rstrip("/") or path == site_base:
        return ""
    if path.startswith(site_base):
        return path[len(site_base):]
    return None


def _fragment(parts, url):
    return unquote(parts.fragment) if "#" in url else None


def _internal(norm, raw_path, parts, url):
    if norm is None:
        return ("outside", "link %r climbs above the site root" % url)
    is_dir = (raw_path == "" or raw_path.endswith("/") or raw_path in (".", "..")
              or raw_path.endswith(("/.", "/..")))
    return ("internal", Target(norm, _fragment(parts, url), is_dir))


def _under_site(parts, site):
    if (parts.netloc or "").lower() != site.netloc.lower():
        return False
    base = site.path.rstrip("/")
    return parts.path == base or parts.path.startswith(base + "/")


# --------------------------------------------------------------------------
# data.js parsing
# --------------------------------------------------------------------------

class DataEntry:
    def __init__(self, props, line, strings):
        self.props = props        # key -> string value
        self.line = line
        self.strings = strings    # [(value, line)] every string literal


def _scan_js(src, start):
    """Yield (kind, value, index) tokens: "{", "}", "[", "]", "str", from start.

    Skips // and /* */ comments and understands '...', "..." and `...`
    strings (template literals with ${} are returned as raw text).
    """
    i = start
    n = len(src)
    while i < n:
        c = src[i]
        if c == "/" and i + 1 < n and src[i + 1] == "/":
            j = src.find("\n", i)
            i = n if j == -1 else j
            continue
        if c == "/" and i + 1 < n and src[i + 1] == "*":
            j = src.find("*/", i + 2)
            i = n if j == -1 else j + 2
            continue
        if c in "'\"`":
            j = i + 1
            buf = []
            while j < n and src[j] != c:
                if src[j] == "\\" and j + 1 < n:
                    buf.append(src[j + 1])
                    j += 2
                    continue
                buf.append(src[j])
                j += 1
            yield ("str", "".join(buf), i)
            i = j + 1
            continue
        if c in "{}[]":
            yield (c, c, i)
        i += 1


def parse_data_js(src):
    """Return the list of DataEntry objects in `const PAGES = [ ... ]`.

    Raises ValueError if the PAGES array cannot be found.
    """
    m = re.search(r"\b(?:const|let|var)\s+PAGES\s*=\s*\[", src)
    if not m:
        m = re.search(r"\bPAGES\s*=\s*\[", src)
    if not m:
        raise ValueError("could not find `const PAGES = [` in js/data.js")
    start = m.end()

    def line_of(idx):
        return src.count("\n", 0, idx) + 1

    entries = []
    depth = 0          # nesting inside the PAGES array
    obj_start = None
    strings = []
    for kind, value, idx in _scan_js(src, start):
        if kind in "{[":
            if depth == 0 and kind == "{":
                obj_start = idx
                strings = []
            depth += 1
        elif kind in "}]":
            if depth == 0:
                break      # the closing ] of PAGES
            depth -= 1
            if depth == 0 and kind == "}" and obj_start is not None:
                body = src[obj_start:idx + 1]
                entries.append(DataEntry(_object_props(body), line_of(obj_start), strings))
                obj_start = None
        elif kind == "str" and obj_start is not None:
            strings.append((value, line_of(idx)))
    else:
        raise ValueError("the PAGES array in js/data.js is not closed")
    return entries


_PROP_RE = re.compile(
    r"""(?:^|[{,\s])(["']?)([A-Za-z_$][\w$]*)\1\s*:\s*(["'`])((?:\\.|(?!\3).)*)\3""",
    re.S,
)


def strip_js_comments(src):
    """Remove // and /* */ comments but keep everything inside strings."""
    out = []
    i = 0
    n = len(src)
    while i < n:
        c = src[i]
        if c == "/" and src.startswith("//", i):
            j = src.find("\n", i)
            i = n if j == -1 else j
            continue
        if c == "/" and src.startswith("/*", i):
            j = src.find("*/", i + 2)
            i = n if j == -1 else j + 2
            out.append(" ")
            continue
        if c in "'\"`":
            j = i + 1
            while j < n and src[j] != c:
                j += 2 if src[j] == "\\" else 1
            out.append(src[i:j + 1])
            i = j + 1
            continue
        out.append(c)
        i += 1
    return "".join(out)


def _object_props(body):
    props = {}
    for m in _PROP_RE.finditer(strip_js_comments(body)):
        key = m.group(2)
        if key not in props:
            props[key] = re.sub(r"\\(.)", r"\1", m.group(4))
    return props


# --------------------------------------------------------------------------
# Icon sprite ids (main.js injects <symbol id="icon-..."> at runtime)
# --------------------------------------------------------------------------

def collect_sprite_ids(root):
    """Return {js_rel_path: set(icon ids)} for scripts defining ICON_SYMBOLS."""
    out = {}
    js_dir = Path(root) / "js"
    if not js_dir.is_dir():
        return out
    for js in sorted(js_dir.glob("*.js")):
        src = read_text(js)
        m = re.search(r"ICON_SYMBOLS\s*=\s*\{", src)
        if not m:
            continue
        end = src.find("};", m.end())
        block = src[m.end(): end if end != -1 else len(src)]
        ids = set(re.findall(r"""["']([A-Za-z][\w-]*)["']\s*:""", block))
        if ids:
            out["js/" + js.name] = ids
    return out


# --------------------------------------------------------------------------
# The checks
# --------------------------------------------------------------------------

class Report:
    def __init__(self):
        self.problems = []

    def add(self, level, file, line, code, message):
        self.problems.append({
            "level": level, "file": file, "line": line or 0,
            "code": code, "message": message,
        })

    def error(self, *a):
        self.add("error", *a)

    def warn(self, *a):
        self.add("warning", *a)

    @property
    def errors(self):
        return [p for p in self.problems if p["level"] == "error"]

    @property
    def warnings(self):
        return [p for p in self.problems if p["level"] == "warning"]


class SiteChecker:
    def __init__(self, root, site_url=SITE_URL):
        self.root = Path(root).resolve()
        self.site_url = site_url
        self.report = Report()
        self.pages = {}         # rel -> PageInfo
        self.html_files = []
        self.data_entries = []
        self.data_by_path = {}
        self.sprites = {}

    # -- helpers ---------------------------------------------------------
    def page(self, rel):
        if rel not in self.pages:
            self.pages[rel] = parse_html(read_text(self.root / rel))
        return self.pages[rel]

    def _resolve_file(self, target):
        """Return (resolved site-relative file, "") or (None, reason)."""
        path = target.path
        if path and not exists_exact_case(self.root, path):
            if (self.root / path).exists():
                return None, "wrong letter case (GitHub Pages is case-sensitive)"
            return None, "does not exist"
        full = self.root / path if path else self.root
        if full.is_dir():
            for index in ("index.html", "index.htm"):
                cand = (path + "/" + index) if path else index
                if exists_exact_case(self.root, cand):
                    return cand, ""
            return None, "folder has no index.html"
        if target.is_dir_url:
            return None, "is a file, not a folder (remove the trailing slash)"
        return path, ""

    # -- main ------------------------------------------------------------
    def run(self):
        if not self.root.is_dir():
            raise SystemExit("error: %s is not a directory" % self.root)
        self.html_files = collect_html_files(self.root)
        self.sprites = collect_sprite_ids(self.root)
        for rel in self.html_files:
            self.page(rel)
        self.check_data_js()
        for rel in self.html_files:
            self.check_page(rel)
            self.check_links(rel)
        return self.report

    def check_data_js(self):
        rel = "js/data.js"
        path = self.root / rel
        if not path.exists():
            self.report.error(rel, 0, "data-js", "js/data.js not found")
            return
        src = read_text(path)
        try:
            self.data_entries = parse_data_js(src)
        except ValueError as e:
            self.report.error(rel, 0, "data-js", str(e))
            return

        seen_ids = {}
        for entry in self.data_entries:
            p = entry.props.get("path")
            ident = entry.props.get("id")
            label = ident or p or "entry"
            if not p:
                self.report.error(rel, entry.line, "data-js-path",
                                  "page %r has no path" % label)
            else:
                norm = normalize_rel("", p.split("#")[0].split("?")[0])
                if norm in self.data_by_path:
                    self.report.error(rel, entry.line, "data-js-duplicate",
                                      "path %r is listed twice (first at line %d)"
                                      % (p, self.data_by_path[norm].line))
                else:
                    self.data_by_path[norm] = entry
                if not norm or not exists_exact_case(self.root, norm) or (self.root / norm).is_dir():
                    self.report.error(rel, entry.line, "data-js-missing-file",
                                      "page %r: path %r does not exist" % (label, p))
            if ident:
                if ident in seen_ids:
                    self.report.error(rel, entry.line, "data-js-duplicate",
                                      "id %r is used twice (first at line %d)"
                                      % (ident, seen_ids[ident]))
                else:
                    seen_ids[ident] = entry.line
            # Any other string that looks like a site page path must exist too.
            for value, line in entry.strings:
                if value == p or "://" in value or not re.fullmatch(
                        r"[\w./-]+\.html?(#[\w:.-]*)?", value):
                    continue
                norm2 = normalize_rel("", value.split("#")[0])
                if norm2 and not exists_exact_case(self.root, norm2):
                    self.report.error(rel, line, "data-js-missing-file",
                                      "page %r: %r does not exist" % (label, value))

        listed = set(self.data_by_path)
        for page_rel in self.html_files:
            if not page_rel.startswith("pages/"):
                continue
            info = self.pages[page_rel]
            if info.is_redirect_stub or not info.has_html_tag:
                continue
            if page_rel not in listed:
                self.report.error(page_rel, 1, "data-js-unlisted-page",
                                  "page is not listed in js/data.js (add a PAGES entry with "
                                  "path: %r)" % page_rel)

    def check_page(self, rel):
        info = self.pages[rel]
        r = self.report
        if not info.has_html_tag:
            return  # a fragment or verification file, not a full page

        if not info.html_lang:
            r.error(rel, 1, "lang", "<html> has no lang attribute")

        title = next((t for t in info.titles if t), "")
        if not title:
            r.error(rel, info.title_line or 1, "title",
                    "missing <title>" if not info.titles else "<title> is empty")

        if info.ids:
            for ident, lines in sorted(info.ids.items()):
                if len(lines) > 1:
                    r.error(rel, lines[1], "duplicate-id",
                            "id %r is used %d times (lines %s)"
                            % (ident, len(lines), ", ".join(map(str, lines))))

        entry = self.data_by_path.get(rel)

        if info.is_redirect_stub:
            return

        if not info.descriptions:
            r.error(rel, info.title_line or 1, "description",
                    'missing <meta name="description">')
        else:
            content, line = info.descriptions[0]
            desc = " ".join(content.split())
            n = len(desc)
            if n == 0:
                r.error(rel, line, "description", "meta description is empty")
            elif not (DESC_MIN <= n <= DESC_MAX):
                # Length is advice (search engines cut long snippets), not a broken page.
                r.warn(rel, line, "description",
                       "meta description is %d characters; aim for %d-%d"
                       % (n, DESC_MIN, DESC_MAX))
            if len(info.descriptions) > 1:
                r.error(rel, info.descriptions[1][1], "description",
                        "more than one meta description")

        if len(info.h1_lines) != 1:
            r.error(rel, info.h1_lines[1] if len(info.h1_lines) > 1 else 1, "h1",
                    "page has %d <h1> elements; it needs exactly one" % len(info.h1_lines))

        # Warnings ---------------------------------------------------------
        if entry is not None:
            want = entry.props.get("lastUpdated")
            if want:
                for m in LAST_UPDATED_RE.finditer(info.text):
                    if m.group(1) != want:
                        r.warn(rel, _line_of_text(self.root / rel, m.group(1)),
                               "last-updated-mismatch",
                               "page says Last updated %s but js/data.js says %s"
                               % (m.group(1), want))
            want_id = entry.props.get("id")
            for pid, line in info.page_ids:
                if want_id and pid != want_id:
                    r.warn(rel, line, "page-id-mismatch",
                           'mark-understood data-page-id="%s" but js/data.js id is %r'
                           % (pid, want_id))

    def check_links(self, rel):
        info = self.pages[rel]
        r = self.report
        loaded_scripts = set()
        for link in info.links:
            if link.tag == "script" and link.attr == "src":
                kind, t = classify_url(link.url, rel, info.base_href, self.site_url)
                if kind == "internal":
                    loaded_scripts.add(t.path)

        for link in info.links:
            kind, t = classify_url(link.url, rel, info.base_href, self.site_url)
            shown = '%s="%s"' % (link.attr, _short(link.url))
            if kind == "skip":
                continue
            if kind == "outside":
                r.error(rel, link.line, "broken-link", "%s: %s" % (shown, t))
                continue
            if kind == "external":
                host = urlsplit(link.url).hostname or ""
                if link.url.lower().startswith("http://") and not is_placeholder_host(host):
                    r.warn(rel, link.line, "insecure-link",
                           "%s uses http://; use https:// if the site supports it" % shown)
                continue

            # Internal link.
            resolved, reason = self._resolve_file(t)
            if resolved is None:
                r.error(rel, link.line, "broken-link",
                        "%s -> %s: %s" % (shown, t.path or "(site root)", reason))
                continue
            frag = t.fragment
            if not frag or frag.lower() == "top" or frag.startswith((":~:", "!", "/")):
                continue  # top of page, text fragment, or a JS hash route
            if not resolved.lower().endswith((".html", ".htm")):
                continue  # e.g. file.pdf#page=2

            if link.tag == "use" and resolved == rel:
                # SVG sprite icon: defined in the page, or by a loaded script.
                if frag in info.anchors():
                    continue
                if not self.sprites:
                    continue  # cannot find the sprite; do not guess
                providers = [js for js in self.sprites if js in loaded_scripts]
                if any(frag in self.sprites[js] for js in providers):
                    continue
                if providers:
                    r.error(rel, link.line, "missing-icon",
                            '<use href="#%s">: no icon with that name in %s'
                            % (frag, ", ".join(providers)))
                else:
                    r.error(rel, link.line, "missing-icon",
                            '<use href="#%s">: the page does not load %s, which '
                            "defines the icons" % (frag, " or ".join(sorted(self.sprites))))
                continue

            target_info = self.page(resolved)
            if frag not in target_info.anchors():
                where = "this page" if resolved == rel else resolved
                r.error(rel, link.line, "missing-anchor",
                        "%s: %s has no id or <a name> %r" % (shown, where, frag))


def _short(url, n=90):
    return url if len(url) <= n else url[: n - 3] + "..."


_line_cache = {}


def _line_of_text(path, needle):
    key = str(path)
    if key not in _line_cache:
        _line_cache[key] = read_text(path).splitlines()
    for i, line in enumerate(_line_cache[key], 1):
        if needle in line:
            return i
    return 1


# --------------------------------------------------------------------------
# Output
# --------------------------------------------------------------------------

def format_text(checker):
    rep = checker.report
    lines = []
    by_file = {}
    for p in rep.problems:
        by_file.setdefault(p["file"], []).append(p)
    for f in sorted(by_file):
        lines.append(f)
        for p in sorted(by_file[f], key=lambda p: (p["line"], p["level"] != "error")):
            tag = "ERROR" if p["level"] == "error" else "WARN "
            lines.append("  %s  line %-4s %s" % (tag, p["line"] or "-", p["message"]))
        lines.append("")
    lines.append("Checked %d HTML files and %d js/data.js entries: %d error(s), %d warning(s)."
                 % (len(checker.html_files), len(checker.data_entries),
                    len(rep.errors), len(rep.warnings)))
    return "\n".join(lines)


def format_json(checker):
    rep = checker.report
    return json.dumps({
        "root": str(checker.root),
        "files_checked": len(checker.html_files),
        "data_js_entries": len(checker.data_entries),
        "errors": len(rep.errors),
        "warnings": len(rep.warnings),
        "problems": sorted(rep.problems, key=lambda p: (p["file"], p["line"])),
    }, indent=2)


def github_annotations(checker):
    out = []
    for p in checker.report.problems:
        kind = "error" if p["level"] == "error" else "warning"
        msg = p["message"].replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")
        loc = "file=%s" % p["file"]
        if p["line"]:
            loc += ",line=%d" % p["line"]
        out.append("::%s %s,title=%s::%s" % (kind, loc, p["code"], msg))
    return "\n".join(out)


def main(argv=None):
    ap = argparse.ArgumentParser(description="Offline checks for the vapt-notes site.")
    ap.add_argument("--root", default=str(Path(__file__).resolve().parent.parent),
                    help="site root (default: the repository this script is in)")
    ap.add_argument("--site-url", default=SITE_URL,
                    help="published base URL; absolute links under it are checked as "
                         "local files (default: %(default)s)")
    ap.add_argument("--json", action="store_true", help="print a JSON report")
    ap.add_argument("--github", action="store_true",
                    help="also print GitHub Actions annotations")
    args = ap.parse_args(argv)

    checker = SiteChecker(args.root, args.site_url)
    checker.run()
    if args.json:
        print(format_json(checker))
    else:
        print(format_text(checker))
    if args.github:
        ann = github_annotations(checker)
        if ann:  # keep stdout valid JSON when --json is used
            print(ann, file=sys.stderr if args.json else sys.stdout)
    return 1 if checker.report.errors else 0


if __name__ == "__main__":
    sys.exit(main())
