#!/usr/bin/env python3
"""Unit tests for check_site.py and check_external_links.py.

Each test builds a tiny fixture site in a temp folder. The soft-404 tests
run a local http.server on 127.0.0.1; nothing goes to the internet.

Run:  python3 -m unittest discover -s scripts -p "test_*.py" -v
"""

import io
import json
import os
import shutil
import sys
import tempfile
import threading
import unittest
from contextlib import redirect_stdout
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import check_external_links as links  # noqa: E402
import check_site  # noqa: E402

DESC = ('<meta name="description" content="A tiny fixture page that the unit tests '
        'use to exercise the vapt-notes site checker." />')

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>{title}</title>
{desc}
<link rel="icon" href="data:image/svg+xml,%3Csvg%3E%3C/svg%3E" />
<link rel="stylesheet" href="{prefix}css/style.css" />
</head>
<body>
<main>
<h1>{title}</h1>
<p class="page-meta">Last updated: {updated}</p>
<svg class="icon"><use href="#icon-tip"></use></svg>
<h2 id="details">Details</h2>
{body}
</main>
<script src="{prefix}js/data.js"></script>
<script src="{prefix}js/main.js"></script>
</body>
</html>
"""

DATA_JS = """// Fixture page index.
const PAGES = [
  {
    id: "alpha",
    title: "Alpha: a page with a // in the title",
    path: "pages/web/alpha.html",
    lastUpdated: "2026-01-01",
  },
  // { id: "ghost", path: "pages/web/ghost.html" },
  /* { id: "ghost2", path: "pages/web/ghost2.html" }, */
  {
    "id": "beta",
    "path": "pages/web/beta.html",
    "lastUpdated": "2026-01-01"
  }
];
const CATEGORY_ORDER = ["Web"];
"""

MAIN_JS = """var ICON_SYMBOLS = {
  "icon-tip": '<path d="M1 1"/>',
  "icon-link": '<path d="M2 2"/>'
};
"""


def page(title="Page", body="", desc=DESC, updated="2026-01-01", prefix="../../"):
    return PAGE.format(title=title, body=body, desc=desc, updated=updated, prefix=prefix)


class SiteFixture(unittest.TestCase):
    """Builds a small valid site; each test breaks one thing."""

    def setUp(self):
        self.root = Path(tempfile.mkdtemp(prefix="vapt-notes-test-"))
        self.write("css/style.css", "body{}")
        self.write("js/main.js", MAIN_JS)
        self.write("js/data.js", DATA_JS)
        self.write("index.html", page("Home", prefix="", body=(
            '<a href="pages/web/alpha.html">Alpha</a>'
            '<a href="./">Home again</a>'
            '<a href="pages/web/beta.html#details">Beta details</a>')))
        self.write("pages/web/alpha.html", page("Alpha", body=(
            '<a href="beta.html">Beta</a>'
            '<a href="../../index.html?ref=alpha#top">Home</a>'
            '<a href="#details">Self</a><a href="#">Top</a>'
            '<a href="mailto:someone@example.com">Mail</a>'
            '<a href="tel:+10000000000">Call</a>'
            '<a href="javascript:void(0)">JS</a>'
            '<img src="data:image/png;base64,iVBORw0KGgo=" alt="" />'
            '<a href="https://owasp.org/www-project-top-ten/">OWASP</a>'
            '<a href="http://localhost:8080/admin">local lab</a>'
            '<a href="https://manishjan1811.github.io/vapt-notes/pages/web/beta.html">abs</a>'
            '<a href="my%20notes.txt">notes</a>')))
        self.write("pages/web/my notes.txt", "x")
        self.write("pages/web/beta.html", page("Beta", body='<a name="old-anchor"></a>'))

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def write(self, rel, text):
        p = self.root / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding="utf-8")

    def check(self):
        return check_site.SiteChecker(self.root).run()

    def codes(self, report, level="error"):
        return sorted((p["file"], p["code"]) for p in report.problems if p["level"] == level)


class CheckSiteTests(SiteFixture):

    def test_clean_fixture_has_no_problems(self):
        report = self.check()
        self.assertEqual(report.problems, [])

    def test_broken_internal_link(self):
        self.write("pages/web/alpha.html", page("Alpha", body='<a href="../api/missing.html">x</a>'))
        report = self.check()
        self.assertEqual(self.codes(report), [("pages/web/alpha.html", "broken-link")])
        self.assertIn("pages/api/missing.html", report.errors[0]["message"])

    def test_link_above_site_root_and_root_relative(self):
        self.write("pages/web/alpha.html", page("Alpha", body=(
            '<a href="../../../outside.html">x</a><a href="/index.html">y</a>')))
        self.assertEqual(self.codes(self.check()),
                         [("pages/web/alpha.html", "broken-link")] * 2)

    def test_wrong_letter_case_is_broken(self):
        self.write("pages/web/alpha.html", page("Alpha", body='<a href="Beta.html">x</a>'))
        self.assertEqual(self.codes(self.check()), [("pages/web/alpha.html", "broken-link")])

    def test_missing_anchor(self):
        self.write("pages/web/alpha.html", page("Alpha", body=(
            '<a href="beta.html#details">ok</a>'
            '<a href="beta.html#old-anchor">ok, a name</a>'
            '<a href="beta.html#no-such-section">bad</a>'
            '<a href="#also-missing">bad</a>')))
        report = self.check()
        self.assertEqual(self.codes(report), [("pages/web/alpha.html", "missing-anchor")] * 2)

    def test_unknown_icon(self):
        self.write("pages/web/alpha.html", page(
            "Alpha", body='<svg class="icon"><use href="#icon-tpi"></use></svg>'))
        self.assertEqual(self.codes(self.check()), [("pages/web/alpha.html", "missing-icon")])

    def test_missing_description(self):
        self.write("pages/web/beta.html", page("Beta", desc=""))
        report = self.check()
        self.assertEqual(self.codes(report), [("pages/web/beta.html", "description")])
        self.assertIn("missing", report.errors[0]["message"])

    def test_description_length(self):
        long_desc = '<meta name="description" content="%s" />' % ("x" * 171)
        self.write("pages/web/beta.html", page("Beta", desc=long_desc))
        report = self.check()
        # too long is advice (a warning), not a broken page
        self.assertEqual(self.codes(report), [])
        self.assertEqual(self.codes(report, level="warning"), [("pages/web/beta.html", "description")])
        empty = '<meta name="description" content="  " />'
        self.write("pages/web/beta.html", page("Beta", desc=empty))
        self.assertEqual(self.codes(self.check()), [("pages/web/beta.html", "description")])

    def test_title_h1_lang_and_duplicate_ids(self):
        html = page("Beta", body='<h1>Second</h1><p id="details">dup</p>')
        html = html.replace('<html lang="en">', "<html>").replace("<title>Beta</title>",
                                                                   "<title> </title>")
        self.write("pages/web/beta.html", html)
        codes = [c for _, c in self.codes(self.check())]
        self.assertEqual(sorted(codes), ["duplicate-id", "h1", "lang", "title"])

    def test_svg_title_is_not_the_page_title(self):
        html = page("Beta").replace("<title>Beta</title>", "")
        html = html.replace('<svg class="icon">', '<svg class="icon"><title>icon</title>')
        self.write("pages/web/beta.html", html)
        self.assertEqual(self.codes(self.check()), [("pages/web/beta.html", "title")])

    def test_data_js_missing_file_and_unlisted_page(self):
        self.write("js/data.js", DATA_JS.replace("pages/web/beta.html", "pages/web/betaa.html"))
        report = self.check()
        self.assertEqual(self.codes(report), [
            ("js/data.js", "data-js-missing-file"),
            ("pages/web/beta.html", "data-js-unlisted-page"),
        ])

    def test_data_js_unparseable(self):
        self.write("js/data.js", "window.STUFF = {};")
        self.assertIn(("js/data.js", "data-js"), self.codes(self.check()))

    def test_templates_and_redirect_stubs_are_tolerated(self):
        self.write("pages/_template.html", "<html><body><a href='nowhere.html'>x</a></body></html>")
        self.write("pages/web/old-name.html",
                   '<!DOCTYPE html><html lang="en"><head><title>Moved</title>'
                   '<meta http-equiv="refresh" content="0; url=alpha.html"></head></html>')
        self.assertEqual(self.check().problems, [])
        self.write("pages/web/old-name.html",
                   '<!DOCTYPE html><html lang="en"><head><title>Moved</title>'
                   '<meta http-equiv="refresh" content="0; url=gone.html"></head></html>')
        self.assertEqual(self.codes(self.check()), [("pages/web/old-name.html", "broken-link")])

    def test_warnings_do_not_fail_the_run(self):
        self.write("pages/web/beta.html", page(
            "Beta", updated="2025-12-31", body='<a href="http://cwe.mitre.org/">CWE</a>'))
        report = self.check()
        self.assertEqual(report.errors, [])
        self.assertEqual(sorted(p["code"] for p in report.warnings),
                         ["insecure-link", "last-updated-mismatch"])
        with redirect_stdout(io.StringIO()):
            self.assertEqual(check_site.main(["--root", str(self.root)]), 0)

    def test_exit_code_and_json(self):
        self.write("pages/web/alpha.html", page("Alpha", body='<a href="missing.html">x</a>'))
        out = io.StringIO()
        with redirect_stdout(out):
            code = check_site.main(["--root", str(self.root), "--json"])
        self.assertEqual(code, 1)
        data = json.loads(out.getvalue())
        self.assertEqual(data["errors"], 1)
        self.assertEqual(data["problems"][0]["code"], "broken-link")
        self.assertEqual(data["problems"][0]["file"], "pages/web/alpha.html")

    def test_data_js_parser(self):
        entries = check_site.parse_data_js(DATA_JS)
        self.assertEqual([e.props["id"] for e in entries], ["alpha", "beta"])
        self.assertEqual(entries[0].props["title"], "Alpha: a page with a // in the title")

    def test_collect_external_links_skips_non_http_and_local(self):
        found = links.collect_links(self.root)
        self.assertEqual(list(found), ["https://owasp.org/www-project-top-ten/"])


# --------------------------------------------------------------------------
# External link checker
# --------------------------------------------------------------------------

class _Handler(BaseHTTPRequestHandler):
    routes = {
        "/": (200, None),
        "/docs/guide/deep/page": (308, "/"),
        "/docs/a/b/c": (301, "/docs/"),
        "/docs/": (200, None),
        "/docs/old-page/": (301, "/docs/old-page"),
        "/docs/old-page": (200, None),
        "/moved/a": (301, "/new/place/a"),
        "/new/place/a": (200, None),
        "/gone": (404, None),
        "/loop": (302, "/loop"),
        "/broken-server": (503, None),
    }
    seen_agents = []

    def _reply(self, head):
        _Handler.seen_agents.append(self.headers.get("User-Agent"))
        if self.path == "/head-refused" and head:
            status, location = 405, None
        elif self.path == "/head-refused":
            status, location = 200, None
        else:
            status, location = self.routes.get(self.path, (404, None))
        self.send_response(status)
        if location:
            self.send_header("Location", location)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_HEAD(self):
        self._reply(head=True)

    def do_GET(self):
        self._reply(head=False)

    def log_message(self, *args):
        pass


class ExternalLinkTests(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        os.environ["no_proxy"] = os.environ["NO_PROXY"] = "127.0.0.1,localhost"
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), _Handler)
        cls.base = "http://127.0.0.1:%d" % cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def check(self, path):
        return links.check_url(self.base + path, timeout=5)

    def test_soft_404_redirect_to_root(self):
        res = self.check("/docs/guide/deep/page")
        self.assertEqual((res.level, res.kind), ("error", "soft-404"))
        self.assertEqual(res.final, self.base + "/")
        self.assertEqual([s for s, _ in res.hops], [308])

    def test_soft_404_redirect_to_parent(self):
        res = self.check("/docs/a/b/c")
        self.assertEqual((res.level, res.kind), ("error", "soft-404"))

    def test_trailing_slash_redirect_is_fine(self):
        res = self.check("/docs/old-page/")
        self.assertEqual((res.level, res.kind), ("ok", "ok"))

    def test_moved_is_a_warning(self):
        res = self.check("/moved/a")
        self.assertEqual((res.level, res.kind), ("warning", "moved"))

    def test_404_and_5xx_and_loop(self):
        self.assertEqual(self.check("/gone").kind, "broken")
        self.assertEqual(self.check("/broken-server").level, "warning")
        self.assertEqual(self.check("/loop").kind, "redirect-loop")

    def test_get_after_head_405(self):
        res = self.check("/head-refused")
        self.assertEqual((res.level, res.method), ("ok", "GET"))

    def test_user_agent(self):
        self.check("/")
        self.assertTrue(_Handler.seen_agents[-1].startswith("vapt-notes-linkcheck/"))

    def test_redirect_rules(self):
        v = links.redirect_verdict
        # Not a change: trailing slash, http->https, www., case, language prefix.
        self.assertIsNone(v("http://example.org/a/b/", "https://www.example.org/a/b"))
        self.assertIsNone(v("https://example.org/A/B", "https://example.org/a/b/"))
        self.assertIsNone(v("https://example.org/docs/x", "https://example.org/en-US/docs/x"))
        self.assertIsNone(v("https://example.org/", "https://example.org/en/"))
        # The real case: old WSTG path -> WSTG home on its new host.
        self.assertEqual(v(
            "https://owasp.org/www-project-web-security-testing-guide/latest/"
            "4-Web_Application_Security_Testing/11-Business_Logic_Testing/",
            "https://wstg.owasp.org/latest/"), "soft-404")
        self.assertEqual(v("https://example.org/blog/post", "https://example.org/index.html"),
                         "soft-404")
        # A project that moved to its own subdomain is not a dead page.
        self.assertEqual(v("https://owasp.org/www-project-kubernetes-top-ten/",
                           "https://kubernetes-top10.owasp.org/"), "moved")
        # Same page name on a new host, or deeper: moved, not dead.
        self.assertEqual(v("https://owasp.org/www-community/attacks/csrf",
                           "https://community.owasp.org/attacks/csrf"), "moved")
        self.assertEqual(v("https://example.org/hacktivity",
                           "https://example.org/hacktivity/overview"), "moved")

    def test_allowlist(self):
        tmp = Path(tempfile.mkdtemp())
        try:
            f = tmp / "allow.txt"
            f.write_text("# comment\n\nmedium.com   # Cloudflare challenge\n"
                         "https://example.org/private/  # needs login\n"
                         "example.net/app\n", encoding="utf-8")
            entries = links.load_allowlist(f)
            self.assertEqual([e.reason for e in entries],
                             ["Cloudflare challenge", "needs login", "(no reason given)"])
            m = lambda u: any(e.matches(u) for e in entries)  # noqa: E731
            self.assertTrue(m("https://lostsec.medium.com/"))
            self.assertTrue(m("https://example.org/private/x"))
            self.assertTrue(m("https://example.net/app/page"))
            self.assertFalse(m("https://notmedium.com/"))
            self.assertFalse(m("https://example.org/public"))
        finally:
            shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    unittest.main()
