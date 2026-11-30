/**
 * header-analyzer.js — header-analyzer.html's rule engine.
 *
 * IMPORTANT / SAFETY NOTE: this module does ONE thing — it parses HTTP
 * response headers that YOU pasted in, as plain text, and runs a fixed set
 * of pattern-matching rules against them entirely inside your browser. It
 * NEVER makes a network request, never fetches a URL, never contacts
 * anything. The rules below encode well-known, publicly documented
 * guidance (OWASP Secure Headers Project, MDN, PortSwigger) — this is a
 * teaching tool, not a scanner, and it only ever sees the text you paste.
 */

(function () {
  "use strict";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ---------------------------------------------------------------------
   * Parsing: turn pasted raw header text into { lowercase-name: [values] }.
   * Repeated headers (Set-Cookie above all) are kept as an array so every
   * cookie gets its own finding instead of only the first one.
   * ------------------------------------------------------------------- */
  function parseHeaders(raw) {
    var map = {};
    var lines = String(raw || "").split(/\r?\n/);
    lines.forEach(function (line) {
      line = line.trim();
      if (!line) return;
      if (/^HTTP\/\d/i.test(line)) return; // skip a leading status line, if pasted
      var idx = line.indexOf(":");
      if (idx === -1) return;
      var name = line.slice(0, idx).trim().toLowerCase();
      var value = line.slice(idx + 1).trim();
      if (!map[name]) map[name] = [];
      map[name].push(value);
    });
    return map;
  }

  function first(map, name) {
    return map[name] ? map[name][0] : undefined;
  }

  var SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

  /* ---------------------------------------------------------------------
   * The rules. Each returns zero or more finding objects:
   *   { status: "missing"|"weak"|"good", severity, header, why, vuln,
   *     vulnLink, fix }
   * "good" findings are rendered as compact pills, not full cards.
   * ------------------------------------------------------------------- */
  var RULES = [

    // --- Content-Security-Policy ---------------------------------------
    function (map) {
      var v = first(map, "content-security-policy");
      if (!v) {
        return [{
          status: "missing", severity: "high", header: "Content-Security-Policy",
          simple: "The site has no rulebook telling the browser which scripts are safe. So if an attacker ever sneaks a script in, the browser will run it.",
          why: "There is no CSP at all. If this app ever has even one unescaped-output bug anywhere, there is zero browser-level defense stopping injected script from running — CSP is the single highest-leverage mitigation against that class of bug.",
          vuln: "Cross-Site Scripting (XSS)", vulnLink: "pages/web/xss.html",
          fix: "Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
        }];
      }
      var out = [];
      if (/unsafe-inline/i.test(v)) {
        out.push({
          status: "weak", severity: "high", header: "Content-Security-Policy",
          simple: "The rulebook says scripts written inside the page are fine. That is exactly what an attacker uses, so the rulebook stops almost nothing.",
          why: "The policy allows 'unsafe-inline' for scripts — that explicitly permits inline <script> blocks and inline event handlers (onclick=\"...\") to run. That is the exact permission that turns a simple unescaped-output bug into working, executing XSS. A CSP with this phrase blocks almost nothing in practice.",
          vuln: "Cross-Site Scripting (XSS)", vulnLink: "pages/web/xss.html",
          fix: "Content-Security-Policy: script-src 'self' 'nonce-<RANDOM_PER_REQUEST_VALUE>'; object-src 'none'"
        });
      }
      if (/unsafe-eval/i.test(v)) {
        out.push({
          status: "weak", severity: "medium", header: "Content-Security-Policy",
          simple: "The rulebook allows code that is built from plain text. Attackers like this, because they only need to get text into the page.",
          why: "The policy allows 'unsafe-eval' — this permits eval(), new Function(), and string-based setTimeout/setInterval, all common sinks for DOM-based XSS once attacker-controlled data reaches them.",
          vuln: "Cross-Site Scripting (XSS)", vulnLink: "pages/web/xss.html",
          fix: "Remove 'unsafe-eval' from script-src and refactor any code that relies on it."
        });
      }
      if (!/object-src/i.test(v) && !/default-src\s+'none'/i.test(v)) {
        out.push({
          status: "weak", severity: "low", header: "Content-Security-Policy",
          simple: "Old plug-in content (like Flash or embedded PDFs) is not blocked by the rulebook.",
          why: "No object-src directive, and default-src doesn't cover it with 'none' either — plugin-based content (e.g. a malicious Flash/PDF object embed) isn't explicitly blocked by this policy.",
          vuln: "Cross-Site Scripting (XSS)", vulnLink: "pages/web/xss.html",
          fix: "Add object-src 'none' to the policy."
        });
      }
      if (out.length === 0) {
        out.push({ status: "good", severity: "info", header: "Content-Security-Policy", why: "Present, and doesn't contain the common weak phrases.", fix: v });
      }
      return out;
    },

    // --- Strict-Transport-Security (HSTS) -------------------------------
    function (map) {
      var v = first(map, "strict-transport-security");
      if (!v) {
        return [{
          status: "missing", severity: "high", header: "Strict-Transport-Security",
          simple: "The browser is never told to always use the secure version of this site. Someone on the same wifi can push you to the plain, readable version and spy.",
          why: "Without HSTS, a user's very first visit (or any visit after clearing cookies, or on a new device) can be silently downgraded from HTTPS to plain HTTP by an on-path attacker — for example on public wifi — who can then read or tamper with traffic before the browser ever enforces HTTPS-only for this site.",
          vuln: "Security Headers & Clickjacking", vulnLink: "pages/web/security-headers.html",
          fix: "Strict-Transport-Security: max-age=31536000; includeSubDomains; preload"
        }];
      }
      var out = [];
      var m = /max-age=(\d+)/i.exec(v);
      var maxAge = m ? parseInt(m[1], 10) : 0;
      if (maxAge < 15552000) { // ~180 days
        out.push({
          status: "weak", severity: "medium", header: "Strict-Transport-Security",
          simple: "The \"always use secure\" rule runs out after only " + Math.max(1, Math.round(maxAge / 86400)) + " day(s). After that, the browser may go back to the unsafe version.",
          why: "max-age is only " + maxAge + " seconds (about " + Math.max(1, Math.round(maxAge / 86400)) + " day" + (Math.round(maxAge / 86400) === 1 ? "" : "s") + "). Once that window passes without a fresh visit, the browser goes back to allowing plain HTTP for this site. Guidance is at least 6 months, ideally a full year.",
          vuln: "Security Headers & Clickjacking", vulnLink: "pages/web/security-headers.html",
          fix: "Strict-Transport-Security: max-age=31536000; includeSubDomains; preload"
        });
      }
      if (!/includesubdomains/i.test(v)) {
        out.push({
          status: "weak", severity: "low", header: "Strict-Transport-Security",
          simple: "The \"always use secure\" rule covers the main site but not its sub-addresses. An old, forgotten sub-address can still be reached the unsafe way.",
          why: "Missing includeSubDomains — a single forgotten or legacy subdomain can still be reached over plain HTTP, which is often exactly the weak point an attacker looks for first.",
          vuln: "Security Headers & Clickjacking", vulnLink: "pages/web/security-headers.html",
          fix: "Strict-Transport-Security: max-age=31536000; includeSubDomains; preload"
        });
      }
      if (out.length === 0) out.push({ status: "good", severity: "info", header: "Strict-Transport-Security", why: "Present with a strong max-age and includeSubDomains.", fix: v });
      return out;
    },

    // --- X-Frame-Options / clickjacking ----------------------------------
    function (map) {
      var xfo = first(map, "x-frame-options");
      var csp = first(map, "content-security-policy") || "";
      var hasFrameAncestors = /frame-ancestors/i.test(csp);
      if (!xfo && !hasFrameAncestors) {
        return [{
          status: "missing", severity: "medium", header: "X-Frame-Options",
          simple: "Another website can show this page invisibly inside its own page and trick visitors into clicking its buttons. This trick is called clickjacking.",
          why: "Nothing stops this page from being loaded inside an invisible <iframe> on an attacker's site (clickjacking / UI redressing). The attacker overlays their own content on top and tricks a logged-in victim into clicking what they think is a harmless button, while really clicking \"delete account\", \"transfer funds\", or similar on this site underneath. The modern equivalent of this header is the CSP frame-ancestors directive, which also supports an origin allow-list instead of all-or-nothing.",
          vuln: "Clickjacking (Security Headers)", vulnLink: "pages/web/security-headers.html",
          fix: "X-Frame-Options: DENY"
        }];
      }
      if (xfo && /allow-from/i.test(xfo)) {
        return [{
          status: "weak", severity: "medium", header: "X-Frame-Options",
          simple: "The header uses an old setting that no browser supports anymore, so it protects nothing.",
          why: "The ALLOW-FROM directive is deprecated and ignored by every modern browser (Chrome, Firefox, Edge, and Safari all dropped support years ago) — so even though this header looks configured, it currently provides no framing protection at all in practice.",
          vuln: "Clickjacking (Security Headers)", vulnLink: "pages/web/security-headers.html",
          fix: "X-Frame-Options: SAMEORIGIN\n(or use CSP's frame-ancestors directive, which supports a real origin allow-list)"
        }];
      }
      return [{ status: "good", severity: "info", header: "X-Frame-Options / frame-ancestors", why: "Framing is restricted.", fix: xfo ? ("X-Frame-Options: " + xfo) : ("Content-Security-Policy: " + csp) }];
    },

    // --- X-Content-Type-Options ------------------------------------------
    function (map) {
      var v = first(map, "x-content-type-options");
      if (!v) {
        return [{
          status: "missing", severity: "low", header: "X-Content-Type-Options",
          simple: "Browsers may guess what type a file is instead of trusting the server. A harmless-looking file could then be treated as a script.",
          why: "Without nosniff, some browsers can MIME-sniff a response into a different content type than the server declared. On a site that lets users upload or host files, a file meant to be downloaded as harmless plain text or an image can sometimes be sniffed and rendered as HTML/script instead — turning a file-upload feature into a stored-XSS vector.",
          vuln: "Security Headers & Clickjacking", vulnLink: "pages/web/security-headers.html",
          fix: "X-Content-Type-Options: nosniff"
        }];
      }
      if (v.toLowerCase() !== "nosniff") {
        return [{
          status: "weak", severity: "low", header: "X-Content-Type-Options",
          simple: "The header has a value that browsers ignore. Only the exact word nosniff works.",
          why: "The only value browsers recognize for this header is exactly 'nosniff' — any other value (including \"" + v + "\") is silently ignored, so this currently behaves identically to not having the header at all.",
          vuln: "Security Headers & Clickjacking", vulnLink: "pages/web/security-headers.html",
          fix: "X-Content-Type-Options: nosniff"
        }];
      }
      return [{ status: "good", severity: "info", header: "X-Content-Type-Options", why: "Set correctly.", fix: "X-Content-Type-Options: nosniff" }];
    },

    // --- Referrer-Policy ---------------------------------------------------
    function (map) {
      var v = first(map, "referrer-policy");
      if (!v) {
        return [{
          status: "missing", severity: "low", header: "Referrer-Policy",
          simple: "When a visitor clicks a link, the browser may tell the next site the full address they came from. That address can contain private codes.",
          why: "With no explicit policy, the browser's own default applies (which varies, and historically leaked more than today's defaults). If any URL on this site ever contains sensitive data in the path or query string — a password-reset token, a session identifier, a search term — the full URL can leak to any third-party resource loaded on the page (ads, analytics, external images) via the Referer header.",
          vuln: "Security Headers & Clickjacking", vulnLink: "pages/web/security-headers.html",
          fix: "Referrer-Policy: strict-origin-when-cross-origin"
        }];
      }
      if (/^unsafe-url$/i.test(v.trim())) {
        return [{
          status: "weak", severity: "medium", header: "Referrer-Policy",
          simple: "This setting always shares the full address with every other site, even over the unsafe version of the web.",
          why: "'unsafe-url' always sends the full URL — including the path and query string — to every destination, even a different origin, even over plain HTTP. It's the single leakiest value this header can have.",
          vuln: "Security Headers & Clickjacking", vulnLink: "pages/web/security-headers.html",
          fix: "Referrer-Policy: strict-origin-when-cross-origin"
        }];
      }
      return [{ status: "good", severity: "info", header: "Referrer-Policy", why: "Present with a reasonably safe value.", fix: "Referrer-Policy: " + v }];
    },

    // --- Permissions-Policy -------------------------------------------------
    function (map) {
      var v = first(map, "permissions-policy");
      if (!v) {
        return [{
          status: "missing", severity: "low", header: "Permissions-Policy",
          simple: "Nothing limits which device features (camera, microphone, location) this page, or anything inside it, may ask for.",
          why: "No restriction on which powerful browser features (camera, microphone, geolocation, USB, payment APIs) this page — or anything embedded in it, like a compromised third-party script or an iframe — is allowed to request access to.",
          vuln: "Security Headers & Clickjacking", vulnLink: "pages/web/security-headers.html",
          fix: "Permissions-Policy: geolocation=(), camera=(), microphone=(), payment=()"
        }];
      }
      return [{ status: "good", severity: "info", header: "Permissions-Policy", why: "Present.", fix: "Permissions-Policy: " + v }];
    },

    // --- Set-Cookie (per-cookie) --------------------------------------------
    function (map) {
      var cookies = map["set-cookie"];
      if (!cookies || !cookies.length) return [];
      var out = [];
      cookies.forEach(function (c) {
        var name = (c.split("=")[0] || "cookie").trim();
        var hasHttpOnly = /httponly/i.test(c);
        var hasSecure = /secure/i.test(c);
        var sm = /samesite=(\w+)/i.exec(c);
        var sameSite = sm ? sm[1].toLowerCase() : null;
        var cookieFindings = [];

        if (!hasHttpOnly) {
          cookieFindings.push({
            status: "weak", severity: "high", header: "Set-Cookie (" + name + ")",
            simple: "Scripts on the page can read this cookie. If an attacker ever runs a script here, they can steal the login.",
          why: "No HttpOnly flag — this cookie can be read directly by JavaScript via document.cookie. If this app ever has an XSS bug anywhere on the same site, the attacker's injected script can steal this exact cookie and hijack the session.",
            vuln: "Cross-Site Scripting (XSS)", vulnLink: "pages/web/xss.html",
            fix: "Set-Cookie: " + name + "=...; HttpOnly; Secure; SameSite=Strict"
          });
        }
        if (!hasSecure) {
          cookieFindings.push({
            status: "weak", severity: "high", header: "Set-Cookie (" + name + ")",
            simple: "This cookie can travel over the unsafe, readable version of the web. Someone on the same wifi could copy it.",
          why: "No Secure flag — this cookie will also be sent over plain HTTP, so it can be intercepted by anyone on the same network path (public wifi, a compromised router) if any page or linked resource on this site is ever loaded over http:// instead of https://.",
            vuln: "Session Management Flaws", vulnLink: "pages/web/session-flaws.html",
            fix: "Set-Cookie: " + name + "=...; HttpOnly; Secure; SameSite=Strict"
          });
        }
        if (!sameSite) {
          cookieFindings.push({
            status: "weak", severity: "medium", header: "Set-Cookie (" + name + ")",
            simple: "The cookie is not told to stay home. Other websites can make the browser send it along with their own requests.",
          why: "No SameSite attribute set — don't rely on a browser's implicit default here (they vary, and older or non-browser HTTP clients may not apply one at all). Without it explicitly set, a state-changing request from another site (a form auto-submitted in the background) can still carry this cookie along.",
            vuln: "Cross-Site Request Forgery (CSRF)", vulnLink: "pages/web/csrf.html",
            fix: "Set-Cookie: " + name + "=...; HttpOnly; Secure; SameSite=Strict (or Lax if the app needs to stay logged in across a cross-site link click)"
          });
        } else if (sameSite === "none" && !hasSecure) {
          cookieFindings.push({
            status: "weak", severity: "critical", header: "Set-Cookie (" + name + ")",
            simple: "SameSite=None means the cookie is sent on every cross-site request. But this cookie is missing the Secure flag that None needs.",
          why: "SameSite=None requires the Secure flag by spec — modern browsers reject a None cookie outright without it. If this cookie is still working in practice, double check how it's actually being accepted; if it is being accepted, SameSite=None means it is sent on every cross-site request, making this one of the most CSRF-exposed configurations possible.",
            vuln: "Cross-Site Request Forgery (CSRF)", vulnLink: "pages/web/csrf.html",
            fix: "Set-Cookie: " + name + "=...; HttpOnly; Secure; SameSite=Strict (only use SameSite=None + Secure if this cookie genuinely must work across sites, e.g. a third-party embed)"
          });
        }

        if (cookieFindings.length === 0) {
          out.push({ status: "good", severity: "info", header: "Set-Cookie (" + name + ")", why: "HttpOnly, Secure, and SameSite are all set.", fix: c });
        } else {
          out = out.concat(cookieFindings);
        }
      });
      return out;
    },

    // --- CORS (Access-Control-Allow-Origin) ---------------------------------
    function (map) {
      var acao = first(map, "access-control-allow-origin");
      if (!acao) return [];
      var acac = first(map, "access-control-allow-credentials") || "";
      if (acao.trim() === "*" && /true/i.test(acac)) {
        return [{
          status: "weak", severity: "medium", header: "Access-Control-Allow-Origin",
          simple: "This pair of settings is broken. Browsers refuse it, so as shown it leaks nothing. But it often means the server copies whatever website asks, which would be serious. Test that next.",
          why: "Browsers reject Access-Control-Allow-Origin: * together with Access-Control-Allow-Credentials: true, so this exact response can't be read cross-site with cookies. The configuration is still wrong, and it often comes from code that reflects the request's Origin header. Resend the request with Origin: https://evil.example. If that origin comes back with Allow-Credentials: true, any website can make logged-in requests for a visitor and read the answers (high or critical). Fix it with a server-side allow-list of trusted origins.",
          vuln: "CORS Misconfiguration", vulnLink: "pages/web/cors.html",
          fix: "Access-Control-Allow-Origin: https://trusted-app.example.com\nAccess-Control-Allow-Credentials: true\nVary: Origin"
        }];
      }
      if (acao.trim().toLowerCase() === "null" && /true/i.test(acac)) {
        return [{
          status: "weak", severity: "high", header: "Access-Control-Allow-Origin",
          simple: "The site trusts the special 'null' origin with logged-in answers. Any page can pretend to be 'null' from a sandboxed frame and read them.",
          why: "Sandboxed iframes, data: URLs and some redirects send Origin: null. Allowing null with credentials lets an attacker's page read authenticated responses. Never allow-list null.",
          vuln: "CORS Misconfiguration", vulnLink: "pages/web/cors.html",
          fix: "Access-Control-Allow-Origin: https://trusted-app.example.com\nAccess-Control-Allow-Credentials: true\nVary: Origin"
        }];
      }
      if (acao.trim() === "*") {
        return [{
          status: "weak", severity: "low", header: "Access-Control-Allow-Origin",
          simple: "Any website can read this answer. That is fine for public data, but a problem if the answer holds private details.",
          why: "Wildcard CORS (*) is fine for a response that's genuinely public and identical for every visitor (e.g. a static public API with no per-user data). It's a real problem specifically when the response body is personalized or sensitive — check whether this exact response contains anything user-specific; if it does, any website's JavaScript can currently read it on a visiting user's behalf. If so, replace * with an explicit allow-list of trusted origins.",
          vuln: "CORS Misconfiguration", vulnLink: "pages/web/cors.html",
          fix: "Access-Control-Allow-Origin: https://trusted-app.example.com"
        }];
      }
      if (/true/i.test(acac)) {
        return [{
          status: "weak", severity: "low", header: "Access-Control-Allow-Origin",
          simple: "One website may read logged-in answers. That is fine if it is a trusted site. Make sure the server is not simply copying whatever website asks.",
          why: "A specific origin with Allow-Credentials: true is the correct pattern only if the value comes from a fixed allow-list. Some servers copy the request's Origin header back. Resend the request with Origin: https://evil.example. If https://evil.example comes back here with credentials allowed, any website can read logged-in responses (high or critical).",
          vuln: "CORS Misconfiguration", vulnLink: "pages/web/cors.html",
          fix: "Access-Control-Allow-Origin: " + acao + "\nAccess-Control-Allow-Credentials: true\nVary: Origin"
        }];
      }
      return [{ status: "good", severity: "info", header: "Access-Control-Allow-Origin", why: "Scoped to a specific origin rather than a wildcard.", fix: "Access-Control-Allow-Origin: " + acao }];
    },

    // --- Server / X-Powered-By (information disclosure) --------------------
    function (map) {
      var out = [];
      var server = first(map, "server");
      if (server && /[0-9]/.test(server)) {
        out.push({
          status: "weak", severity: "low", header: "Server",
          simple: "The site announces the exact software version it runs. Attackers use that to look up known bugs for that version.",
          why: "The Server header advertises a specific version string (\"" + server + "\"). That's free recon for an attacker, who can look up known CVEs for that exact version before testing anything else by hand. Best option is to omit the header entirely; if that's not possible, strip the version number.",
          vuln: "Spotting the Tech Stack", vulnLink: "pages/guide/tech-stack-fingerprinting.html",
          fix: "Server: nginx"
        });
      }
      var xpb = first(map, "x-powered-by");
      if (xpb) {
        out.push({
          status: "weak", severity: "low", header: "X-Powered-By",
          simple: "The site announces which framework it is built on. That only helps attackers, so remove it.",
          why: "This header exists purely to advertise the backend framework (\"" + xpb + "\") — it serves no functional purpose for the browser and only helps an attacker fingerprint the stack faster.",
          vuln: "Spotting the Tech Stack", vulnLink: "pages/guide/tech-stack-fingerprinting.html",
          fix: "Remove the X-Powered-By header entirely (e.g. app.disable('x-powered-by') in Express)."
        });
      }
      return out;
    },

    // --- Cache-Control (for sensitive responses) ----------------------------
    function (map) {
      var v = first(map, "cache-control");
      if (!v) {
        return [{
          status: "missing", severity: "low", header: "Cache-Control",
          simple: "The browser, or a shared computer, may keep a copy of this answer. If it holds private data, someone else could see it later.",
          why: "No caching directive at all. This only matters if this particular response contains anything personal or sensitive (profile data, a token, an invoice) — without it, the response could be stored by the browser's disk cache or a shared/corporate proxy and later served to someone else using the same machine or cache. It's a non-issue for genuinely public, non-sensitive pages.",
          vuln: "Session Management Flaws", vulnLink: "pages/web/session-flaws.html",
          fix: "Cache-Control: no-store   (for any response containing sensitive or user-specific data)"
        }];
      }
      return [{ status: "good", severity: "info", header: "Cache-Control", why: "Present — double-check the value actually says no-store for anything sensitive.", fix: "Cache-Control: " + v }];
    },

    // --- X-XSS-Protection (legacy, informational only) ---------------------
    function (map) {
      var v = first(map, "x-xss-protection");
      if (!v) return []; // absence is not a finding — this header is obsolete
      return [{
        status: "good", severity: "info", header: "X-XSS-Protection",
        simple: "This old header is ignored by modern browsers. It does no harm, but it does not protect you either.",
          why: "This header is deprecated: Chrome removed its XSS Auditor in 2019 and Edge dropped its filter in 2018, so modern browsers ignore this header entirely. It's harmless to leave in for very old browsers, but provides no real protection today — a strong Content-Security-Policy is what actually matters.",
        fix: "No action needed either way; consider removing it to reduce clutter, or leave it for legacy-browser cosmetics."
      }];
    }
  ];

  function analyze(rawText) {
    var map = parseHeaders(rawText);
    var findings = [];
    RULES.forEach(function (rule) {
      findings = findings.concat(rule(map));
    });
    findings.sort(function (a, b) {
      var sa = SEV_ORDER[a.severity] !== undefined ? SEV_ORDER[a.severity] : 9;
      var sb = SEV_ORDER[b.severity] !== undefined ? SEV_ORDER[b.severity] : 9;
      return sa - sb;
    });
    return { headerCount: Object.keys(map).length, findings: findings };
  }

  /* ---------------------------------------------------------------------
   * Rendering
   * ------------------------------------------------------------------- */
  var STATUS_ICON = { missing: "icon-danger", weak: "icon-warning", good: "icon-check" };

  function renderFindingCard(f) {
    var icon = STATUS_ICON[f.status] || "icon-info";
    var sevClass = "sev-" + f.severity;
    var vulnTag = f.vuln
      ? '<div class="hdr-vuln-tag"><svg class="icon"><use href="#icon-link"></use></svg> Counts as: ' +
        (f.vulnLink ? '<a href="' + f.vulnLink + '">' + escapeHtml(f.vuln) + "</a>" : escapeHtml(f.vuln)) +
        "</div>"
      : "";
    var fixBlock = f.fix
      ? '<div class="code-block"><div class="code-block-header"><span>Correct configuration</span>' +
        '<button type="button" class="copy-btn">Copy</button></div>' +
        "<pre><code>" + escapeHtml(f.fix) + "</code></pre></div>"
      : "";
    return (
      '<div class="hdr-finding ' + sevClass + '">' +
      '<div class="hdr-finding-top">' +
      '<svg class="icon"><use href="#' + icon + '"></use></svg>' +
      '<span class="hdr-name">' + escapeHtml(f.header) + "</span>" +
      '<span class="badge ' + sevClass + '">' + escapeHtml(f.severity) + "</span>" +
      '<span class="hdr-status-label">' + (f.status === "missing" ? "Missing" : "Weak") + "</span>" +
      "</div>" +
      (f.simple ? '<p class="simple-line"><strong>In simple words:</strong> ' + escapeHtml(f.simple) + "</p>" : "") +
      '<details class="tech-detail"><summary>Technical detail: why this matters</summary><p>' + escapeHtml(f.why) + "</p></details>" +
      vulnTag +
      fixBlock +
      "</div>"
    );
  }

  function renderGoodPill(f) {
    return (
      '<span class="hdr-good-pill" title="' + escapeHtml(f.why) + '">' +
      '<svg class="icon"><use href="#icon-check"></use></svg> ' + escapeHtml(f.header) +
      "</span>"
    );
  }

  function renderResults(rawText) {
    var container = document.getElementById("hdr-results");
    if (!container) return;

    if (!rawText || !rawText.trim()) {
      container.innerHTML = '<div class="empty-hint">Paste some response headers above and click Analyze.</div>';
      return;
    }

    var result = analyze(rawText);
    if (result.headerCount === 0) {
      container.innerHTML = '<div class="empty-hint">I could not find any lines like "Header-Name: value" in that text. Paste the headers with one header per line. You can copy them from Burp\'s Response tab or from <code>curl -I</code>.</div>';
      return;
    }

    var actionable = result.findings.filter(function (f) { return f.status !== "good"; });
    var good = result.findings.filter(function (f) { return f.status === "good"; });

    var counts = { critical: 0, high: 0, medium: 0, low: 0 };
    actionable.forEach(function (f) { if (counts[f.severity] !== undefined) counts[f.severity]++; });

    var html = "";
    html += '<div class="hdr-summary-bar">';
    ["critical", "high", "medium", "low"].forEach(function (sev) {
      html += '<span class="hdr-summary-pill sev-' + sev + '"><span class="count">' + counts[sev] + "</span> " + sev + "</span>";
    });
    html += '<span class="hdr-summary-pill sev-good"><span class="count">' + good.length + "</span> looking good</span>";
    html += "</div>";

    if (actionable.length === 0) {
      html += '<div class="callout tip"><svg class="icon"><use href="#icon-tip"></use></svg><div class="callout-body">No missing or weak headers found. That does not mean the site has no bugs. It only means these safety settings look good.</div></div>';
    } else {
      html += '<div class="hdr-finding-list">' + actionable.map(renderFindingCard).join("") + "</div>";
    }

    if (good.length) {
      html += '<p style="color:var(--text-faint);font-size:var(--fs-sm);margin:var(--space-4) 0 var(--space-2);">Looking good:</p>';
      html += '<div class="hdr-good-strip">' + good.map(renderGoodPill).join("") + "</div>";
    }

    container.innerHTML = html;
    if (window.VaptHighlight) window.VaptHighlight.applyHighlighting(container);
  }

  var EXAMPLES = {
    weak: "HTTP/1.1 200 OK\n" +
      "Server: nginx/1.18.0\n" +
      "Content-Type: text/html; charset=utf-8\n" +
      "Set-Cookie: session_id=9f8e7d6c5b4a3210; Path=/\n" +
      "Access-Control-Allow-Origin: *\n" +
      "Access-Control-Allow-Credentials: true\n" +
      "X-Powered-By: Express",
    strong: "HTTP/1.1 200 OK\n" +
      "Content-Type: application/json; charset=utf-8\n" +
      "Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'\n" +
      "Strict-Transport-Security: max-age=31536000; includeSubDomains; preload\n" +
      "X-Content-Type-Options: nosniff\n" +
      "Referrer-Policy: strict-origin-when-cross-origin\n" +
      "Permissions-Policy: geolocation=(), camera=(), microphone=()\n" +
      "Cache-Control: no-store\n" +
      "Set-Cookie: session_id=9f8e7d6c5b4a3210; Path=/; HttpOnly; Secure; SameSite=Strict\n" +
      "Access-Control-Allow-Origin: https://app.example.com"
  };

  window.VaptHeaderAnalyzer = {
    analyze: analyze,
    renderResults: renderResults,
    EXAMPLES: EXAMPLES,
    escapeHtml: escapeHtml
  };
})();
