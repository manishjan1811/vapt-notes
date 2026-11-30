/**
 * glossary.js — plain-language helpers for knowledge pages.
 *
 *  1. VAPT_GLOSSARY: every technical term used on the site, defined in one
 *     short everyday sentence. Also powers pages/guide/glossary.html.
 *  2. Hover/tap tooltips: the first mention of each term on a page gets a
 *     dotted underline; hover (or tap) shows the simple meaning.
 *  3. "On this page" jump chips, built from the page's <h2> headings.
 *  4. A "N min read" label next to the page meta line.
 *
 * Pure DOM work on text already on the page. No network requests. Never
 * touches <code>/<pre> blocks, links, headings or buttons.
 */
(function () {
  "use strict";

  var GLOSSARY = [
    // --- the basics of how the web works ---
    { t: "request", d: "A message your browser sends to a website, asking for something." },
    { t: "response", d: "The website's reply to a request." },
    { t: "header", d: "Extra information attached to a request or reply, like the details written on an envelope." },
    { t: "server", d: "The computer that runs a website and answers requests." },
    { t: "browser", d: "The app you use to open websites, like Chrome or Firefox." },
    { t: "client", d: "The side that asks for things (your browser or phone app). The server is the side that answers." },
    { t: "database", d: "Where a website stores its data. Think of a huge digital filing cabinet." },
    { t: "query", d: "A question a website asks its database, like \"find the user named Sam\"." },
    { t: "API", d: "A way for apps to talk to each other. Like a waiter carrying orders to the kitchen and food back.", a: ["APIs"] },
    { t: "endpoint", d: "One specific address on a server that does one job, like a single counter at a bank." },
    { t: "parameter", d: "A value sent along with a request, like the product number in a shopping link." },
    { t: "HTTPS", d: "The secure version of the web. Traffic is scrambled so strangers can't read it." },
    { t: "DNS", d: "The internet's phone book. It turns names like example.com into addresses." },
    { t: "IP address", d: "The number address of a computer on a network." },
    { t: "localhost", d: "A computer's way of pointing at itself (the address 127.0.0.1)." },
    { t: "redirect", d: "Automatically sending you from one web address to another." },
    { t: "cache", d: "A saved copy kept so things load faster next time." },
    { t: "iframe", d: "A web page shown inside another web page." },
    { t: "JavaScript", d: "The programming language that makes web pages interactive." },
    { t: "script", d: "A small program. On web pages it is usually JavaScript." },
    { t: "DOM", d: "The browser's live map of a web page. Scripts can read and change it." },
    { t: "webhook", d: "A web address that one service calls to tell another app that something happened." },
    { t: "CMS", d: "Content Management System. Software like WordPress that people use to build and edit websites." },
    { t: "WordPress", d: "A very popular tool for building websites. Roughly 4 in 10 sites run on it." },
    { t: "plugin", d: "An add-on that gives a site extra features, like on WordPress." },

    // --- login and identity ---
    { t: "session", d: "How a website remembers you are logged in. Like a wristband you get at a concert.", a: ["sessions"] },
    { t: "cookie", d: "A small note a website saves in your browser. Often it holds your login badge." },
    { t: "token", d: "A secret code that proves who you are, like a ticket or a key card." },
    { t: "JWT", d: "A login token that carries your details inside it. It is signed so nobody can change it." },
    { t: "JWK", d: "A public key written as JSON. Servers use JWKs to check JWT signatures.", a: ["JWKS"] },
    { t: "authentication", d: "Proving who you are, for example by typing a password." },
    { t: "authorization", d: "Checking what you are allowed to do after you have logged in." },
    { t: "MFA", d: "Multi-factor login: a second proof of identity besides your password, like a code sent to your phone.", a: ["2FA"] },
    { t: "OTP", d: "One-time password: a code that works only once." },
    { t: "SameSite", d: "A cookie setting that stops the cookie from being sent when another site starts the request." },
    { t: "HttpOnly", d: "A cookie setting that stops scripts from reading the cookie." },
    { t: "nonce", d: "A random one-time value, used once so it can't be guessed or reused." },
    { t: "privilege escalation", d: "Getting more access than you were given, like a guest becoming an admin." },

    // --- protecting data ---
    { t: "hash", d: "A one-way scramble of data. You can't turn it back into the original." },
    { t: "encryption", d: "Scrambling data so only someone with the key can read it." },
    { t: "plaintext", d: "Readable text that is not scrambled or protected." },
    { t: "Base64", d: "A way to write data using only letters and numbers. It looks scrambled but it is not secret." },
    { t: "certificate", d: "A digital ID card that proves a website is who it says it is." },
    { t: "secret", d: "A private value, like a password or key, that must never be public." },
    { t: "API key", d: "A password-like code that lets a program use a service." },
    { t: "escaping", d: "Turning special characters into harmless text so they can't run as code.", a: ["escaped", "encoding", "sanitize", "sanitizes", "sanitized"] },
    { t: "input validation", d: "Checking that what a user types is safe and expected before using it." },
    { t: "mass assignment", d: "A bug where a server accepts fields it shouldn't, like letting you set your own \"role: admin\"." },

    // --- the bugs themselves ---
    { t: "vulnerability", d: "A weakness that someone could use to attack a system.", a: ["vulnerabilities"] },
    { t: "exploit", d: "Using a bug to do something the owner never intended." },
    { t: "attack surface", d: "All the places an attacker could try to get in." },
    { t: "payload", d: "The special input an attacker sends to trigger a bug. Like a trick question made to confuse the app." },
    { t: "XSS", d: "Cross-Site Scripting. Making a site show attacker code that then runs in other people's browsers.", a: ["cross-site scripting"] },
    { t: "CSRF", d: "Cross-Site Request Forgery. Tricking your browser into doing something on a site where you are logged in, without you knowing." },
    { t: "SSRF", d: "Server-Side Request Forgery. Tricking a server into making requests to places it shouldn't, like its own private network." },
    { t: "IDOR", d: "Insecure Direct Object Reference. Changing an ID in a link (order 101 to 102) to see someone else's data." },
    { t: "BOLA", d: "Broken Object Level Authorization. The API version of IDOR: reading another user's data by changing an ID." },
    { t: "BFLA", d: "Broken Function Level Authorization. Using actions you shouldn't be allowed to, like admin-only functions." },
    { t: "BOPLA", d: "Broken Object Property Level Authorization. Seeing or changing single fields of an object that you should not, like your own \"role\"." },
    { t: "SQL", d: "The language websites use to talk to databases." },
    { t: "SQL injection", d: "Typing database commands into a form so the site runs them by mistake.", a: ["SQLi"] },
    { t: "RCE", d: "Remote code execution. Running your own commands on someone else's server." },
    { t: "web shell", d: "A small file an attacker uploads so they can run commands on the server from a browser." },
    { t: "clickjacking", d: "Hiding a real button under a fake one so you click something you did not mean to." },
    { t: "open redirect", d: "A link on a trusted site that sends visitors on to any address an attacker chooses.", a: ["open redirects"] },
    { t: "subdomain takeover", d: "Claiming a cloud service that a company's DNS still points to, so you control one of its subdomains." },
    { t: "CNAME", d: "A DNS record that says \"this name is an alias for that other name\"." },
    { t: "stack trace", d: "A list of the code lines a program was running when it crashed. Useful to developers, and to attackers.", a: ["stack traces"] },
    { t: "directory listing", d: "A web page that shows every file in a folder, because no index page exists and listing is switched on." },
    { t: "source map", d: "A file that maps minified JavaScript back to its original, readable source code.", a: ["source maps"] },
    { t: "MITM", d: "Man-in-the-middle. Someone secretly sitting between you and a website, reading or changing the traffic." },
    { t: "race condition", d: "A bug where two actions happen at the same moment and break the rules." },
    { t: "serialization", d: "Packing an object into text or bytes so it can be saved or sent." },
    { t: "deserialization", d: "Unpacking that data back into an object. Dangerous when the data comes from an untrusted person." },
    { t: "gadget chain", d: "A chain of existing code pieces an attacker links together to make something dangerous happen." },
    { t: "MIME sniffing", d: "The browser guessing a file's type instead of trusting what the server says." },
    { t: "introspection", d: "A GraphQL feature that lists everything the API can do. Handy while building, risky in production." },
    { t: "GraphQL", d: "A way for apps to ask an API for exactly the data they want." },
    { t: "mutation", d: "A GraphQL request that changes data, like create, update or delete." },
    { t: "schema", d: "The blueprint that lists all the data types and fields an API offers." },
    { t: "brute force", d: "Trying many passwords or codes until one works." },
    { t: "rate limiting", d: "A cap on how many requests you can make in a short time." },
    { t: "account lockout", d: "Blocking logins to an account for a while after too many wrong passwords." },
    { t: "password spraying", d: "Trying one common password against many accounts, to stay under each account's lock limit." },
    { t: "credential stuffing", d: "Trying usernames and passwords leaked from other sites, hoping people reused them." },
    { t: "enumeration", d: "Finding out which users, IDs or pages exist by trying values one by one and comparing the replies." },
    { t: "fuzzing", d: "Sending lots of strange inputs to see what breaks." },
    { t: "false positive", d: "An alert that looks like a bug but is not real.", a: ["false positives"] },

    // --- security controls ---
    { t: "CORS", d: "Rules about which other websites may read this site's data." },
    { t: "CSP", d: "Content-Security-Policy. A rulebook that tells the browser which scripts it may run." },
    { t: "HSTS", d: "A rule telling browsers to always use the secure HTTPS version of a site." },
    { t: "WAF", d: "Web Application Firewall. A security guard in front of a site that blocks suspicious requests." },
    { t: "proxy", d: "A middle-man tool that sits between you and a website so you can see all the traffic." },

    // --- testing tools and bug bounty words ---
    { t: "Burp Suite", d: "A tool that lets you see and change the traffic between your browser and a website." },
    { t: "Repeater", d: "A Burp tool that lets you edit one request and send it again and again." },
    { t: "Intruder", d: "A Burp tool that automatically tries many values in one spot." },
    { t: "recon", d: "Reconnaissance. Collecting information about a target before testing it.", a: ["reconnaissance"] },
    { t: "fingerprinting", d: "Working out what technology a site uses from the clues it gives away." },
    { t: "subdomain", d: "A sub-address like shop.example.com that belongs to example.com.", a: ["subdomains"] },
    { t: "scope", d: "The list of things you are allowed to test." },
    { t: "PoC", d: "Proof of concept. A small demo that proves the bug is real." },
    { t: "CVE", d: "A public ID number for a known security hole.", a: ["CVEs"] },
    { t: "bug bounty", d: "A program where companies pay people who report real security bugs." },
    { t: "triage", d: "The team that reads your report and decides whether it is valid." },
    { t: "OWASP", d: "A non-profit that publishes free security guides, including the famous \"Top 10\" list." },

    // --- cloud, containers, code pipelines ---
    { t: "bucket", d: "A cloud storage folder, like Amazon S3, where files are kept.", a: ["buckets"] },
    { t: "IAM", d: "The permission system that decides who can do what in a cloud account." },
    { t: "metadata service", d: "A hidden address inside cloud servers that hands out private info, such as temporary keys." },
    { t: "container", d: "A small packed box that holds an app and everything it needs to run.", a: ["containers"] },
    { t: "Docker", d: "A popular tool for running apps in containers." },
    { t: "Kubernetes", d: "A system that manages lots of containers across many computers." },
    { t: "pod", d: "The smallest unit in Kubernetes: one or more containers running together.", a: ["pods"] },
    { t: "CI/CD", d: "Automatic steps that test and publish new code every time developers make a change." },
    { t: "pipeline", d: "The automatic set of steps (build, test, publish) that code goes through.", a: ["pipelines"] },
    { t: "repository", d: "A folder where a project's code and its full history are stored.", a: ["repo", "repositories"] },
    { t: "commit", d: "A saved snapshot of changes to code.", a: ["commits"] },

    // --- mobile ---
    { t: "WebView", d: "A mini browser built inside a mobile app." },
    { t: "deep link", d: "A special link that opens a specific screen inside a mobile app.", a: ["deep links"] },
    { t: "Keychain", d: "The iPhone's safe place for secrets.", a: ["Keystore"] },
    { t: "jailbreak", d: "Removing the phone maker's limits to get full control of the device.", a: ["jailbroken", "rooted"] },

    // --- AI apps and modern app backends ---
    { t: "LLM", d: "Large language model. The AI engine behind chatbots like ChatGPT or Claude.", a: ["LLMs"] },
    { t: "prompt injection", d: "Hiding instructions in text an AI reads, so it follows the attacker instead of the app." },
    { t: "system prompt", d: "The hidden rules an app gives its AI before the user's message." },
    { t: "RAG", d: "When a chatbot first searches a set of documents, then answers using what it found." },
    { t: "AI agent", d: "An AI that can take actions with tools, like sending email or running code, not just chat.", a: ["AI agents"] },
    { t: "MCP", d: "Model Context Protocol. A standard plug for connecting AI apps to tools like files, email or GitHub." },
    { t: "canary", d: "A unique harmless word or link used as proof. If it shows up, your test worked.", a: ["canaries"] },
    { t: "RLS", d: "Row Level Security. Database rules that decide which rows each user may read or change.", a: ["Row Level Security"] },
    { t: "Supabase", d: "A popular backend service built on PostgreSQL. Apps call its database straight from the browser." },
    { t: "Firebase", d: "Google's backend service. Apps call its database and file storage straight from the browser." }
  ];

  window.VAPT_GLOSSARY = GLOSSARY;

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&"); }

  function buildMatcher(entry) {
    var names = [entry.t].concat(entry.a || []).sort(function (x, y) { return y.length - x.length; });
    var acronym = entry.t === entry.t.toUpperCase() && entry.t.length <= 6;
    var src = "(^|[^A-Za-z0-9_-])(" + names.map(escapeRe).join("|") + ")(?:s|es)?(?![A-Za-z0-9_-])";
    return new RegExp(src, acronym ? "" : "i");
  }

  var BLOCKED = "a, code, pre, h1, h2, h3, h4, button, summary, label, textarea, input, svg, script, style, " +
    ".term, .code-block, .quick-ref-title, .bkey, .stack-name, .learn-path-card, .related-card, " +
    ".simple-box-head, .flow-who, .simple-label, .badge, .category-chip, .page-toc, .step-title, .callout-title, .hdr-name";

  function textNodes(root) {
    var out = [];
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || n.nodeValue.trim().length < 3) return NodeFilter.FILTER_REJECT;
        var el = n.parentElement;
        if (!el || el.closest(BLOCKED)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    while (walker.nextNode()) out.push(walker.currentNode);
    return out;
  }

  var MAX_TERMS_PER_PAGE = 32;

  function markTerms(root) {
    var nodes = textNodes(root);
    var found = [];
    GLOSSARY.forEach(function (entry) {
      var re = buildMatcher(entry);
      for (var i = 0; i < nodes.length; i++) {
        if (re.test(nodes[i].nodeValue)) { found.push({ entry: entry, order: i }); break; }
      }
    });
    found.sort(function (a, b) { return a.order - b.order; });
    found.slice(0, MAX_TERMS_PER_PAGE).forEach(function (f) {
      var re = buildMatcher(f.entry);
      var current = textNodes(root);
      for (var i = 0; i < current.length; i++) {
        var node = current[i];
        var m = re.exec(node.nodeValue);
        if (!m) continue;
        var start = m.index + m[1].length;
        var word = m[2] + (m[0].slice(m[1].length + m[2].length));
        var after = node.splitText(start);
        after.nodeValue = after.nodeValue.slice(word.length);
        var span = document.createElement("span");
        span.className = "term";
        span.tabIndex = 0;
        span.setAttribute("data-term", f.entry.t);
        span.setAttribute("data-def", f.entry.d);
        span.textContent = word;
        node.parentNode.insertBefore(span, after);
        break;
      }
    });
  }

  /* --- tooltip --- */
  var tip = null;
  function showTip(el) {
    if (!tip) {
      tip = document.createElement("div");
      tip.id = "term-tip";
      tip.setAttribute("role", "tooltip");
      document.body.appendChild(tip);
    }
    tip.innerHTML = "";
    var strong = document.createElement("strong");
    strong.textContent = el.getAttribute("data-term");
    tip.appendChild(strong);
    tip.appendChild(document.createTextNode(el.getAttribute("data-def")));
    tip.style.display = "block";
    var r = el.getBoundingClientRect();
    var top = r.bottom + window.scrollY + 8;
    var left = r.left + window.scrollX;
    var maxLeft = window.scrollX + document.documentElement.clientWidth - tip.offsetWidth - 12;
    tip.style.top = top + "px";
    tip.style.left = Math.max(window.scrollX + 8, Math.min(left, maxLeft)) + "px";
  }
  function hideTip() { if (tip) tip.style.display = "none"; }

  function wireTooltips() {
    document.addEventListener("mouseover", function (e) {
      var el = e.target.closest && e.target.closest(".term");
      if (el) showTip(el);
    });
    document.addEventListener("mouseout", function (e) {
      if (e.target.closest && e.target.closest(".term")) hideTip();
    });
    document.addEventListener("focusin", function (e) {
      var el = e.target.closest && e.target.closest(".term");
      if (el) showTip(el);
    });
    document.addEventListener("focusout", hideTip);
    document.addEventListener("click", function (e) {
      var el = e.target.closest && e.target.closest(".term");
      if (el) showTip(el); else hideTip();
    });
    window.addEventListener("scroll", hideTip, { passive: true });
  }

  /* --- "On this page" chips + reading time --- */
  function slug(s) {
    return s.toLowerCase().replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function buildToc(main) {
    var heads = Array.prototype.filter.call(main.querySelectorAll("h2"), function (h) {
      return !h.closest(".related-pages, .learn-path-banner");
    });
    if (heads.length < 3) return;
    var used = {};
    var nav = document.createElement("nav");
    nav.className = "page-toc";
    nav.setAttribute("aria-label", "On this page");
    var label = document.createElement("span");
    label.className = "toc-label";
    label.textContent = "On this page";
    nav.appendChild(label);
    heads.forEach(function (h) {
      var text = h.textContent.replace(/\s+/g, " ").trim();
      var id = h.id || slug(text) || "section";
      while (used[id]) id += "-2";
      used[id] = true;
      h.id = id;
      var a = document.createElement("a");
      a.href = "#" + id;
      a.textContent = text.replace(/^Step-by-Step:\s*/i, "").replace(/^Burp Suite Walkthrough:\s*/i, "Burp walkthrough: ");
      nav.appendChild(a);
    });
    var anchor = main.querySelector(".simple-box") || main.querySelector(".page-meta");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(nav, anchor.nextSibling);
    // The chips push content down after the browser has already jumped to
    // a #hash (for example a deep link to one check, like #jwt-03). Jump again.
    if (location.hash.length > 1) {
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView();
    }
  }

  function addReadingTime(main) {
    var meta = main.querySelector(".page-meta");
    if (!meta) return;
    var clone = main.cloneNode(true);
    Array.prototype.forEach.call(clone.querySelectorAll("pre, code, script, .related-pages"), function (n) { n.remove(); });
    var words = (clone.textContent.match(/\S+/g) || []).length;
    var mins = Math.max(1, Math.round(words / 180));
    var span = document.createElement("span");
    span.className = "read-time";
    span.textContent = "· " + mins + " min read";
    meta.appendChild(span);
  }

  /* --- the glossary page itself --- */
  function renderGlossaryPage() {
    var mount = document.getElementById("glossary-list");
    if (!mount) return;
    var sorted = GLOSSARY.slice().sort(function (a, b) { return a.t.toLowerCase().localeCompare(b.t.toLowerCase()); });
    var html = "";
    var letter = "";
    sorted.forEach(function (e) {
      var l = e.t.charAt(0).toUpperCase();
      if (l !== letter) {
        if (letter) html += "</dl>";
        letter = l;
        html += '<h3 class="glossary-letter" id="letter-' + l + '">' + l + '</h3><dl class="glossary-dl">';
      }
      html += '<div class="glossary-item" data-search="' + (e.t + " " + (e.a || []).join(" ") + " " + e.d).toLowerCase().replace(/"/g, "&quot;") + '">' +
        "<dt>" + e.t.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</dt><dd>" + e.d.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</dd></div>";
    });
    if (letter) html += "</dl>";
    mount.innerHTML = html;

    var input = document.getElementById("glossary-search");
    var count = document.getElementById("glossary-count");
    function filter() {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      Array.prototype.forEach.call(mount.querySelectorAll(".glossary-item"), function (it) {
        var ok = !q || it.getAttribute("data-search").indexOf(q) !== -1;
        it.style.display = ok ? "" : "none";
        if (ok) shown++;
      });
      Array.prototype.forEach.call(mount.querySelectorAll(".glossary-letter"), function (h) {
        var dl = h.nextElementSibling;
        var any = dl && Array.prototype.some.call(dl.children, function (c) { return c.style.display !== "none"; });
        h.style.display = any ? "" : "none";
      });
      if (count) count.textContent = shown + " term" + (shown === 1 ? "" : "s");
    }
    if (input) input.addEventListener("input", filter);
    filter();
  }

  document.addEventListener("DOMContentLoaded", function () {
    var main = document.querySelector("main.content");
    if (!main) return;
    renderGlossaryPage();
    if (!/\/pages\//.test(window.location.pathname)) return;
    addReadingTime(main);
    buildToc(main);
    if (main.hasAttribute("data-no-glossary")) return;
    markTerms(main);
    wireTooltips();
  });
})();
