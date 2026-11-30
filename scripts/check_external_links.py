#!/usr/bin/env python3
"""Weekly external link check for the vapt-notes site (non-blocking in CI).

Collects every unique http(s) link from the site's HTML files and checks it
politely: at most 4 requests at once, never two at once to the same host,
a pause between requests to the same host, a timeout, and an identifying
User-Agent. HEAD is tried first; GET is used when HEAD is refused.

Errors (exit code 1):
  broken     the link ends in 404 or 410
  dns        the host name does not exist
  soft-404   a deep link redirects to "/" (or /index.html, /home, /en), or
             to a shallower path with a different page name, such as a
             parent folder or a section home page. A plain status check
             calls this "200 OK", but the page you linked to is gone.

Warnings (reported, never fail the run):
  moved      a deep link redirects to some other path that is not a
             soft-404: same page name, or at least as deep. Trailing
             slash, http->https, www., a language prefix like /en/ and
             letter case are not counted as a change. Usually the page
             really moved; update the link.
  server     5xx
  blocked    401, 403, 429 or 999 (bot protection, login or rate limit)
  other      other 4xx, timeouts, TLS and connection errors

Known failures go in scripts/linkcheck-allow.txt (one per line, with a
reason). Those links are not requested at all.

Usage:
  python3 scripts/check_external_links.py
  python3 scripts/check_external_links.py --markdown "$GITHUB_STEP_SUMMARY"
  python3 scripts/check_external_links.py --json
  python3 scripts/check_external_links.py --url https://example.org/a
"""

import argparse
import json
import re
import socket
import ssl
import sys
import threading
import time
import http.client
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import quote, unquote, urljoin, urlsplit, urlunsplit

sys.path.insert(0, str(Path(__file__).resolve().parent))
import check_site  # noqa: E402  (same folder)

USER_AGENT = "vapt-notes-linkcheck/1.0 (Python-urllib; polite weekly link check)"
MAX_CONCURRENCY = 4
DEFAULT_DELAY = 1.5      # seconds between two requests to the same host
DEFAULT_TIMEOUT = 20     # seconds per request
MAX_REDIRECTS = 10

REDIRECT_CODES = (301, 302, 303, 307, 308)
# HEAD answers that are often wrong; ask again with GET before reporting.
GET_RETRY_CODES = (400, 403, 404, 405, 406, 410, 500, 501)
BLOCKED_CODES = (401, 403, 429, 999)

LOCALE_PREFIX_RE = re.compile(r"^/[a-z]{2}(?:[-_][a-z]{2,4})?(?=/)", re.I)
ROOTISH_RE = re.compile(
    r"^(?:/(?:index|default|home)(?:\.\w+)?|/[a-z]{2}(?:[-_][a-z]{2,4})?)?$", re.I)


# --------------------------------------------------------------------------
# Collecting links
# --------------------------------------------------------------------------

def collect_links(root, site_url=check_site.SITE_URL):
    """Return {url_without_fragment: [(file, line), ...]} for external links."""
    root = Path(root)
    links = {}
    for rel in check_site.collect_html_files(root):
        info = check_site.parse_html(check_site.read_text(root / rel))
        for link in info.links:
            rels = link.rel.split()
            if link.tag == "link" and ("preconnect" in rels or "dns-prefetch" in rels):
                continue  # a host hint, not a page
            kind, _ = check_site.classify_url(link.url, rel, info.base_href, site_url)
            if kind != "external":
                continue
            url = link.url.strip()
            if url.startswith("//"):
                url = "https:" + url
            try:
                parts = urlsplit(url)
                host = parts.hostname
            except ValueError:
                continue
            if not host or check_site.is_placeholder_host(host):
                continue
            key = urlunsplit((parts.scheme.lower(), parts.netloc.lower(),
                              parts.path, parts.query, ""))
            links.setdefault(key, []).append((rel, link.line))
    return links


# --------------------------------------------------------------------------
# Allowlist
# --------------------------------------------------------------------------

class AllowEntry:
    def __init__(self, pattern, reason, line):
        self.pattern = pattern
        self.reason = reason
        self.line = line
        self.used = 0

    def matches(self, url):
        p = self.pattern
        if p.lower().startswith(("http://", "https://")):
            return url.lower().startswith(p.lower())
        parts = urlsplit(url)
        host = (parts.hostname or "").lower()
        hp, _, path_prefix = p.lstrip("*.").partition("/")
        hp = hp.lower()
        if not (host == hp or host.endswith("." + hp)):
            return False
        return not path_prefix or parts.path.lstrip("/").startswith(path_prefix)


def load_allowlist(path):
    """Lines look like `host-or-url-prefix  # reason`. Returns [AllowEntry]."""
    entries = []
    path = Path(path)
    if not path.exists():
        return entries
    for n, raw in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        m = re.match(r"^(\S+)(?:\s+#\s*(.*))?$", line)
        if not m:
            continue
        reason = (m.group(2) or "").strip() or "(no reason given)"
        entries.append(AllowEntry(m.group(1), reason, n))
    return entries


# --------------------------------------------------------------------------
# Fetching
# --------------------------------------------------------------------------

class FetchError(Exception):
    def __init__(self, kind, level, detail):
        super().__init__(detail)
        self.kind = kind
        self.level = level
        self.detail = detail


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """Hand every 3xx back to us, so we can see each hop (and 308 works on 3.9)."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


_OPENER = urllib.request.build_opener(_NoRedirect)


class HostThrottle:
    """One request at a time per host, with a pause between them."""

    def __init__(self, delay):
        self.delay = delay
        self._guard = threading.Lock()
        self._hosts = {}

    @contextmanager
    def slot(self, host):
        with self._guard:
            state = self._hosts.setdefault(host, [threading.Lock(), 0.0])
        with state[0]:
            wait = state[1] + self.delay - time.monotonic()
            if wait > 0:
                time.sleep(wait)
            try:
                yield
            finally:
                state[1] = time.monotonic()


def _ascii_url(url):
    """Make a URL safe for http.client (IDNA host, %-encoded path/query)."""
    parts = urlsplit(url)
    netloc = parts.netloc
    try:
        netloc.encode("ascii")
    except UnicodeEncodeError:
        try:
            host = (parts.hostname or "").encode("idna").decode("ascii")
            netloc = host + (":%d" % parts.port if parts.port else "")
        except (UnicodeError, ValueError):
            pass  # let the request fail and be reported
    safe = "/%:@!$&'()*+,;=-._~"
    return urlunsplit((parts.scheme, netloc, quote(parts.path, safe=safe),
                       quote(parts.query, safe=safe + "?"), ""))


def _fetch_once(url, method, timeout, user_agent):
    req = urllib.request.Request(_ascii_url(url), method=method, headers={
        "User-Agent": user_agent,
        "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
        "Accept-Language": "en",
    })
    try:
        resp = _OPENER.open(req, timeout=timeout)
    except urllib.error.HTTPError as e:
        headers = e.headers
        e.close()
        return e.code, headers
    except urllib.error.URLError as e:
        raise _network_error(e.reason) from None
    except (socket.timeout, TimeoutError) as e:
        raise FetchError("timeout", "warning", "timed out after %ss" % timeout) from e
    except (http.client.HTTPException, ConnectionError, OSError) as e:
        raise _network_error(e) from None
    except ValueError as e:
        raise FetchError("other", "warning", "bad URL: %s" % e) from None
    status, headers = resp.status, resp.headers
    resp.close()   # we never need the body
    return status, headers


def _network_error(reason):
    if isinstance(reason, socket.gaierror):
        permanent = {getattr(socket, n) for n in ("EAI_NONAME", "EAI_NODATA")
                     if hasattr(socket, n)}
        if reason.errno in permanent:
            return FetchError("dns", "error", "host name does not resolve (%s)" % reason)
        return FetchError("dns-temporary", "warning", "DNS lookup failed (%s)" % reason)
    if isinstance(reason, (socket.timeout, TimeoutError)):
        return FetchError("timeout", "warning", "timed out")
    if isinstance(reason, ssl.SSLError):
        return FetchError("tls", "warning", "TLS error: %s" % reason)
    return FetchError("connection", "warning", "%s: %s" % (type(reason).__name__, reason))


def _follow(url, method, timeout, user_agent, throttle):
    """Request url, following redirects by hand.

    Returns (status, final_url, [(status, next_url), ...], headers).
    """
    hops = []
    current = url
    seen = {url}
    for _ in range(MAX_REDIRECTS + 1):
        host = (urlsplit(current).hostname or "").lower()
        with throttle.slot(host):
            status, headers = _fetch_once(current, method, timeout, user_agent)
        location = headers.get("Location") if headers else None
        if status in REDIRECT_CODES and location:
            nxt = urljoin(current, location.strip())
            hops.append((status, nxt))
            if nxt in seen:
                raise FetchError("redirect-loop", "warning", "redirect loop at %s" % nxt)
            seen.add(nxt)
            current = nxt
            continue
        return status, current, hops, headers
    raise FetchError("redirect-loop", "warning", "more than %d redirects" % MAX_REDIRECTS)


# --------------------------------------------------------------------------
# Classifying
# --------------------------------------------------------------------------

def _norm_host(host):
    host = (host or "").lower().rstrip(".")
    return host[4:] if host.startswith("www.") else host


def _norm_path(path):
    p = unquote(path or "")
    p = re.sub(r"/{2,}", "/", p)
    p = re.sub(r"/index\.(html?|php)$", "/", p, flags=re.I)
    return p.rstrip("/").lower()


def redirect_verdict(requested, final):
    """Compare a requested URL with where its redirects ended.

    Returns None (same page), "soft-404" or "moved".
    """
    r, f = urlsplit(requested), urlsplit(final)
    rpath, fpath = _norm_path(r.path), _norm_path(f.path)
    if not rpath:
        return None                     # the link was a home page anyway
    if rpath == fpath:
        return None                     # trailing slash, http->https, www., case
    if LOCALE_PREFIX_RE.sub("", fpath) == rpath or LOCALE_PREFIX_RE.sub("", rpath) == fpath:
        return None                     # /docs/x -> /en-US/docs/x
    rsegs = LOCALE_PREFIX_RE.sub("", rpath).strip("/").split("/")
    fsegs = LOCALE_PREFIX_RE.sub("", fpath).strip("/").split("/")
    same_site = _norm_host(r.hostname) == _norm_host(f.hostname)
    if ROOTISH_RE.match(fpath):
        # owasp.org/www-project-x/ -> x.owasp.org/ is a project that got its
        # own domain, not a dead page.
        if not same_site and len(rsegs) == 1:
            return "moved"
        return "soft-404"               # deep link -> home page
    # A page that really moved keeps its name (slug) or lands at least as
    # deep. Landing shallower under another name means a parent folder or
    # a section home page: the linked page is gone.
    if len(fsegs) < len(rsegs) and _slug(fsegs[-1]) != _slug(rsegs[-1]):
        return "soft-404"
    return "moved"


def _slug(segment):
    return re.sub(r"\.[a-z0-9]{1,5}$", "", segment)


class Result:
    def __init__(self, url, level, kind, detail="", status=None, final=None,
                 method=None, hops=None):
        self.url = url
        self.level = level      # ok | warning | error | skipped
        self.kind = kind
        self.detail = detail
        self.status = status
        self.final = final
        self.method = method
        self.hops = hops or []
        self.sources = []

    def as_dict(self):
        return {
            "url": self.url, "level": self.level, "kind": self.kind,
            "detail": self.detail, "status": self.status, "final_url": self.final,
            "method": self.method,
            "redirects": [{"status": s, "to": u} for s, u in self.hops],
            "found_in": ["%s:%d" % s for s in self.sources],
        }


def classify(url, status, final, hops, method, headers=None):
    via = ""
    if hops:
        via = " (redirected %s to %s)" % ("->".join(str(s) for s, _ in hops), final)
    common = dict(status=status, final=final, method=method, hops=hops)

    if status in (404, 410):
        return Result(url, "error", "broken", "HTTP %d%s" % (status, via), **common)
    if hops:
        verdict = redirect_verdict(url, final)
        if verdict == "soft-404":
            return Result(url, "error", "soft-404",
                          "deep link redirects to %s (HTTP %s after %s); the page it "
                          "pointed to is probably gone" % (
                              final, status, "->".join(str(s) for s, _ in hops)), **common)
    if 500 <= status <= 599:
        return Result(url, "warning", "server", "HTTP %d%s" % (status, via), **common)
    if status in BLOCKED_CODES:
        why = "bot protection, login or rate limit"
        if headers is not None and (headers.get("cf-mitigated") or "").lower() == "challenge":
            why = "Cloudflare bot challenge"
        return Result(url, "warning", "blocked",
                      "HTTP %d%s (%s; check it in a browser, then add it to "
                      "linkcheck-allow.txt if it works)" % (status, via, why), **common)
    if 400 <= status <= 499:
        return Result(url, "warning", "other", "HTTP %d%s" % (status, via), **common)
    if 300 <= status <= 399:
        return Result(url, "warning", "other",
                      "HTTP %d without a Location header%s" % (status, via), **common)
    if hops and redirect_verdict(url, final) == "moved":
        return Result(url, "warning", "moved",
                      "redirects to %s (%s); update the link if it is the same page"
                      % (final, "->".join(str(s) for s, _ in hops)), **common)
    return Result(url, "ok", "ok", "HTTP %d%s" % (status, via), **common)


def check_url(url, timeout=DEFAULT_TIMEOUT, throttle=None, user_agent=USER_AGENT):
    """Check one URL. HEAD first; GET when HEAD is refused or fails."""
    throttle = throttle or HostThrottle(0)
    try:
        status, final, hops, headers = _follow(url, "HEAD", timeout, user_agent, throttle)
        method = "HEAD"
        if status in GET_RETRY_CODES or (
                hops and redirect_verdict(url, final) == "soft-404"):
            # HEAD was refused, or looks like a soft-404: confirm with GET.
            status, final, hops, headers = _follow(url, "GET", timeout, user_agent, throttle)
            method = "GET"
    except FetchError as e:
        if e.kind == "dns":
            return Result(url, e.level, e.kind, e.detail, method="HEAD")
        try:   # some servers drop HEAD; give GET one chance
            status, final, hops, headers = _follow(url, "GET", timeout, user_agent, throttle)
            method = "GET"
        except FetchError as e2:
            return Result(url, e2.level, e2.kind, e2.detail, method="GET")
    return classify(url, status, final, hops, method, headers)


# --------------------------------------------------------------------------
# Running and reporting
# --------------------------------------------------------------------------

def run(links, allowlist, concurrency, delay, timeout, user_agent, verbose=False):
    results = []
    to_check = {}
    for url, sources in sorted(links.items()):
        entry = next((a for a in allowlist if a.matches(url)), None)
        if entry:
            entry.used += 1
            res = Result(url, "skipped", "allowlisted", entry.reason)
            res.sources = sources
            results.append(res)
            continue
        host = _norm_host(urlsplit(url).hostname)
        to_check.setdefault(host, []).append(url)

    throttle = HostThrottle(delay)
    lock = threading.Lock()
    total = sum(len(v) for v in to_check.values())
    done = [0]

    def work(urls):
        out = []
        for url in urls:
            res = check_url(url, timeout, throttle, user_agent)
            res.sources = links[url]
            out.append(res)
            with lock:
                done[0] += 1
                if verbose:
                    print("[%d/%d] %-8s %s %s" % (done[0], total, res.kind, url, res.detail),
                          file=sys.stderr)
        return out

    workers = max(1, min(MAX_CONCURRENCY, concurrency))
    # Big hosts first, so the slowest queue starts early.
    groups = sorted(to_check.values(), key=len, reverse=True)
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for out in pool.map(work, groups):
            results.extend(out)
    order = {"error": 0, "warning": 1, "skipped": 2, "ok": 3}
    results.sort(key=lambda r: (order[r.level], r.kind, r.url))
    return results


def _where(res, limit=3):
    s = ", ".join("%s:%d" % src for src in res.sources[:limit])
    if len(res.sources) > limit:
        s += " (+%d more)" % (len(res.sources) - limit)
    return s


def format_text(results, allowlist, hosts, report_unused=True):
    lines = []
    n = {k: sum(1 for r in results if r.level == k) for k in ("error", "warning", "skipped", "ok")}
    lines.append("External links: %d unique on %d hosts. %d ok, %d error(s), %d warning(s), "
                 "%d skipped (allowlist)." % (len(results), hosts, n["ok"], n["error"],
                                              n["warning"], n["skipped"]))
    for level, title in (("error", "ERRORS"), ("warning", "WARNINGS"),
                         ("skipped", "SKIPPED (scripts/linkcheck-allow.txt)")):
        group = [r for r in results if r.level == level]
        if not group:
            continue
        lines.append("")
        lines.append("%s (%d)" % (title, len(group)))
        for r in group:
            lines.append("  %-9s %s" % (r.kind, r.url))
            lines.append("            %s" % r.detail)
            lines.append("            in %s" % _where(r))
    unused = [a for a in allowlist if not a.used] if report_unused else []
    if unused:
        lines.append("")
        lines.append("Allowlist entries that matched no link (safe to remove):")
        for a in unused:
            lines.append("  line %d: %s" % (a.line, a.pattern))
    return "\n".join(lines)


def _md(s):
    return str(s).replace("|", "\\|").replace("\n", " ")


def format_markdown(results, allowlist, hosts, report_unused=True):
    n = {k: sum(1 for r in results if r.level == k) for k in ("error", "warning", "skipped", "ok")}
    out = ["## External link check", ""]
    out.append("%d unique links on %d hosts: **%d ok**, **%d error(s)**, **%d warning(s)**, "
               "%d skipped by the allowlist." % (len(results), hosts, n["ok"], n["error"],
                                                 n["warning"], n["skipped"]))
    for level, title in (("error", "Errors"), ("warning", "Warnings")):
        group = [r for r in results if r.level == level]
        if not group:
            continue
        out += ["", "### %s" % title, "", "| Kind | Link | Details | Found in |",
                "| --- | --- | --- | --- |"]
        for r in group:
            out.append("| %s | %s | %s | %s |" % (_md(r.kind), _md(r.url), _md(r.detail),
                                                 _md(_where(r))))
    skipped = [r for r in results if r.level == "skipped"]
    if skipped:
        out += ["", "<details><summary>Skipped (scripts/linkcheck-allow.txt)</summary>", ""]
        for r in skipped:
            out.append("- %s: %s" % (_md(r.url), _md(r.detail)))
        out += ["", "</details>"]
    unused = [a for a in allowlist if not a.used] if report_unused else []
    if unused:
        out += ["", "Allowlist entries that matched no link: " +
                ", ".join("`%s`" % a.pattern for a in unused)]
    out.append("")
    return "\n".join(out)


def main(argv=None):
    here = Path(__file__).resolve().parent
    ap = argparse.ArgumentParser(description="Polite external link check for vapt-notes.")
    ap.add_argument("--root", default=str(here.parent), help="site root")
    ap.add_argument("--allowlist", default=str(here / "linkcheck-allow.txt"))
    ap.add_argument("--site-url", default=check_site.SITE_URL)
    ap.add_argument("--url", action="append", default=[],
                    help="check only this URL (repeatable)")
    ap.add_argument("--concurrency", type=int, default=MAX_CONCURRENCY,
                    help="parallel hosts, 1-%d (default %%(default)s)" % MAX_CONCURRENCY)
    ap.add_argument("--delay", type=float, default=DEFAULT_DELAY,
                    help="seconds between requests to one host (default %(default)s)")
    ap.add_argument("--timeout", type=float, default=DEFAULT_TIMEOUT,
                    help="seconds per request (default %(default)s)")
    ap.add_argument("--user-agent", default=USER_AGENT)
    ap.add_argument("--json", action="store_true", help="print a JSON report")
    ap.add_argument("--markdown", metavar="FILE",
                    help="append a Markdown report to FILE (e.g. $GITHUB_STEP_SUMMARY)")
    ap.add_argument("-v", "--verbose", action="store_true", help="progress on stderr")
    args = ap.parse_args(argv)

    if args.url:
        links = {u: [("(command line)", 0)] for u in args.url}
    else:
        links = collect_links(args.root, args.site_url)
    allowlist = load_allowlist(args.allowlist)
    hosts = len({_norm_host(urlsplit(u).hostname) for u in links})

    started = time.monotonic()
    results = run(links, allowlist, args.concurrency, max(0.0, args.delay),
                  args.timeout, args.user_agent, args.verbose)
    elapsed = time.monotonic() - started

    if args.json:
        print(json.dumps({
            "links": len(results), "hosts": hosts, "seconds": round(elapsed, 1),
            "errors": sum(r.level == "error" for r in results),
            "warnings": sum(r.level == "warning" for r in results),
            "results": [r.as_dict() for r in results],
        }, indent=2))
    else:
        print(format_text(results, allowlist, hosts, not args.url))
        print("\nDone in %.0fs." % elapsed)
    if args.markdown:
        with open(args.markdown, "a", encoding="utf-8") as fh:
            fh.write(format_markdown(results, allowlist, hosts, not args.url))
    return 1 if any(r.level == "error" for r in results) else 0


if __name__ == "__main__":
    sys.exit(main())
