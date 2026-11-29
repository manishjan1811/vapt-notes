/**
 * main.js — shared site behavior, loaded on every page.
 *
 * Responsibilities:
 *  1. Inject the persistent legal/safety disclaimer banner (dismissible
 *     per-session via sessionStorage, reappears on new tab/visit).
 *  2. Render the sidebar nav from js/data.js (PAGES), grouped by category,
 *     with correct relative link paths depending on page depth.
 *  3. Mobile hamburger toggle for the sidebar drawer.
 *  4. Site-wide copy-to-clipboard button wiring (event delegation, works
 *     for buttons added dynamically by generator.js too).
 *  5. index.html-specific search box + tag chip filtering (only runs if
 *     the expected DOM hooks exist on the page).
 *
 * This file never makes network requests and never executes anything on
 * behalf of a "target" — it is pure DOM/UI glue.
 */

(function () {
  "use strict";

  /* ---------------------------------------------------------------------
   * 0. Helpers
   * ------------------------------------------------------------------- */

  // How many "../" hops are needed to get from the current page back to
  // the site root. Pages under /pages/<cat>/*.html need "../../".
  function rootPrefix() {
    var path = window.location.pathname;
    // Count "/pages/<something>/" segments present in the URL.
    var match = path.match(/\/pages\/[^/]+\/[^/]+$/);
    return match ? "../../" : "";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ---------------------------------------------------------------------
   * 0b. Icon sprite
   *
   * One hidden <svg><symbol> sprite injected once per page, reused via
   * <svg class="icon"><use href="#icon-x"/></svg> everywhere (sidebar
   * category headings, severity/difficulty badges, callouts, workspace
   * phase headers, related-page links). Hand-rolled simple line-icon
   * paths — no icon font/library — defined once here instead of being
   * duplicated per use, since this site has no templating layer to share
   * a partial across pages.
   * ------------------------------------------------------------------- */
  var ICON_SYMBOLS = {
    "icon-home": '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    "icon-workspace": '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.2a1.7 1.7 0 00-1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.2a1.7 1.7 0 001.5-1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.2a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.2a1.7 1.7 0 00-1.5 1z"/>',
    "icon-changelog": '<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4"/><path d="M8 12h8M8 16h8M8 8h3"/>',
    "icon-menu": '<path d="M4 7h16M4 12h16M4 17h16"/>',

    /* category icons */
    "icon-cat-learn": '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    "icon-cat-web": '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 9h18"/><circle cx="6" cy="6.75" r=".6" fill="currentColor" stroke="none"/><circle cx="8.4" cy="6.75" r=".6" fill="currentColor" stroke="none"/>',
    "icon-cat-files": '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M9.5 13h5M9.5 16.5h5"/>',
    "icon-cat-api": '<path d="M9 7l-5 5 5 5"/><path d="M15 7l5 5-5 5"/><path d="M13 5l-2 14"/>',
    "icon-cat-cloud": '<path d="M7 18a4.5 4.5 0 01-.7-8.94A5.5 5.5 0 0117 8.06 4 4 0 0117.5 18H7z"/>',
    "icon-cat-mobile": '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
    "icon-cat-logic": '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.2 7.8l7.6 7.6M8.2 16.2l7.6-7.6"/>',
    "icon-cat-cicd": '<path d="M7 7a5 5 0 000 10h2M17 17a5 5 0 000-10h-2"/><path d="M7 4l2 3-2 3M17 20l-2-3 2-3"/>',
    "icon-cat-ai": '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4z"/><path d="M9 2.5V6M15 2.5V6M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5"/>',
    "icon-git": '<circle cx="6" cy="5.5" r="2.5"/><circle cx="6" cy="18.5" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 8v8M18 10.5c0 4.5-7 3.5-11 6.2"/>',

    /* severity / difficulty */
    "icon-severity": '<path d="M12 3l9 16H3z"/><path d="M12 10v4"/><circle cx="12" cy="17" r=".6" fill="currentColor" stroke="none"/>',
    "icon-difficulty": '<path d="M4 20V13M10 20V8M16 20V4"/>',

    /* callout types */
    "icon-tip": '<circle cx="12" cy="10" r="6"/><path d="M9.5 21h5M10 17.5h4"/>',
    "icon-warning": '<path d="M12 3l9 16H3z"/><path d="M12 10v4"/><circle cx="12" cy="17" r=".6" fill="currentColor" stroke="none"/>',
    "icon-danger": '<circle cx="12" cy="12" r="9"/><path d="M8 8l8 8M16 8l-8 8"/>',
    "icon-key": '<path d="M9 15a5 5 0 115-5"/><path d="M12.5 11.5L20 4M20 4l-2.5 2.5M20 4l2 2"/>',
    "icon-info": '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.7" r=".6" fill="currentColor" stroke="none"/>',

    /* workspace phases */
    "icon-phase-recon": '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4.3-4.3"/>',
    "icon-phase-enum": '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M7.5 9h9M7.5 13h9M7.5 17h5"/>',
    "icon-phase-scan": '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 9h17M9 20V9"/>',
    "icon-phase-exploit": '<path d="M13 3L4 14h6l-1 7 9-11h-6z"/>',

    /* misc */
    "icon-link": '<path d="M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1.5 1.5"/><path d="M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1.5-1.5"/>',
    "icon-copy": '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1"/>',

    /* theme toggle */
    "icon-sun": '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7"/>',
    "icon-moon": '<path d="M20 14.5A8.5 8.5 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/>',

    /* learning-path / Burp walkthrough / resources */
    "icon-request": '<path d="M4 12h13M13 6l6 6-6 6"/>',
    "icon-response": '<path d="M20 12H7M11 6l-6 6 6 6"/>',
    "icon-stack": '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    "icon-compass": '<circle cx="12" cy="12" r="9"/><path d="M15 9l-2 5-5 2 2-5z"/>',
    "icon-book": '<path d="M4 4.8A2.3 2.3 0 016.3 2.5H20V20H6.3A2.3 2.3 0 004 22.3z"/><path d="M4 19.3A2.3 2.3 0 016.3 17H20"/>',
    "icon-rocket": '<path d="M13 3L4 14h6l-1 7 9-11h-6z"/>',
    "icon-flag": '<path d="M5 3v18"/><path d="M5 4h11l-2.5 4L16 12H5"/>',
    "icon-check": '<path d="M4 12.5l5 5L20 6"/>'
  };

  function injectIconSprite() {
    if (document.getElementById("vapt-icon-sprite")) return;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("id", "vapt-icon-sprite");
    svg.setAttribute("aria-hidden", "true");
    var defsHtml = Object.keys(ICON_SYMBOLS).map(function (id) {
      return '<symbol id="' + id + '" viewBox="0 0 24 24">' + ICON_SYMBOLS[id] + "</symbol>";
    }).join("");
    svg.innerHTML = defsHtml;
    document.body.insertBefore(svg, document.body.firstChild);
  }

  function iconHtml(id, extraClass) {
    return '<svg class="icon' + (extraClass ? " " + extraClass : "") + '"><use href="#' + id + '"></use></svg>';
  }

  /* ---------------------------------------------------------------------
   * 0c. Theme (dark/light)
   *
   * Every page's <html> ships with data-theme="dark" hardcoded so the
   * site still looks right with JS disabled. A tiny inline script in
   * each <head> (before css/style.css even starts rendering) reads the
   * saved preference from localStorage and overwrites that attribute to
   * avoid a flash of the wrong theme; this module just owns the toggle
   * control and keeps that same attribute/storage in sync afterward.
   * ------------------------------------------------------------------- */
  var THEME_KEY = "vapt_theme";

  function getStoredTheme() {
    try {
      var t = localStorage.getItem(THEME_KEY);
      return t === "light" || t === "dark" ? t : null;
    } catch (err) {
      return null;
    }
  }

  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch (err) { /* non-critical */ }
    var btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      btn.setAttribute("aria-pressed", String(theme === "light"));
      var label = btn.querySelector(".theme-toggle-label");
      var icon = btn.querySelector(".icon use");
      if (label) label.textContent = theme === "light" ? "Light" : "Dark";
      if (icon) icon.setAttribute("href", theme === "light" ? "#icon-sun" : "#icon-moon");
    }
  }

  function initTheme() {
    // The anti-FOUC inline script already applied any stored preference
    // before CSS rendered; this just makes sure the toggle control (added
    // to the DOM after that point) reflects the current attribute state.
    var current = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    setTheme(current);
  }

  function wireThemeToggle() {
    var btn = document.getElementById("theme-toggle-btn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
      setTheme(current === "light" ? "dark" : "light");
    });
  }

  /* ---------------------------------------------------------------------
   * 1. Disclaimer banner
   * ------------------------------------------------------------------- */
  function injectBanner() {
    if (sessionStorage.getItem("vapt_banner_dismissed") === "1") return;

    var banner = document.createElement("div");
    banner.id = "disclaimer-banner";
    banner.setAttribute("role", "alert");
    banner.innerHTML =
      '<span class="banner-icon">' + iconHtml("icon-warning") + '</span>' +
      '<span class="banner-text">For <strong>educational purposes</strong> and ' +
      '<strong>authorized security testing only</strong>. Only use these commands and payloads ' +
      'against systems you own or have explicit written authorization to test. ' +
      'Unauthorized access to computer systems is illegal.</span>' +
      '<button type="button" class="banner-dismiss" id="banner-dismiss-btn">Dismiss</button>';

    document.body.insertBefore(banner, document.body.firstChild);

    // The banner is sticky, so in-page links (#jwt-03, "On this page" chips)
    // would land underneath it. Reserve its height as scroll padding.
    function padForBanner() {
      document.documentElement.style.scrollPaddingTop =
        document.body.contains(banner) ? banner.offsetHeight + "px" : "";
    }
    padForBanner();
    window.addEventListener("resize", padForBanner);

    document.getElementById("banner-dismiss-btn").addEventListener("click", function () {
      sessionStorage.setItem("vapt_banner_dismissed", "1");
      banner.remove();
      padForBanner();
    });
  }

  /* ---------------------------------------------------------------------
   * 2. Sidebar nav rendering
   * ------------------------------------------------------------------- */
  var CATEGORY_DOT_COLOR = {
    "Learning Path": "var(--cat-learn)",
    "Web App Vulns": "var(--cat-web)",
    "File Upload & Deserialization": "var(--cat-files)",
    "API Security": "var(--cat-api)",
    "AI & LLM Security": "var(--cat-ai)",
    "Cloud / Misconfig": "var(--cat-cloud)",
    "Mobile": "var(--cat-mobile)",
    "Business Logic Flaws": "var(--cat-logic)",
    "CI/CD & Secrets Security": "var(--cat-cicd)"
  };

  var CATEGORY_ICON = {
    "Learning Path": "icon-cat-learn",
    "Web App Vulns": "icon-cat-web",
    "File Upload & Deserialization": "icon-cat-files",
    "API Security": "icon-cat-api",
    "AI & LLM Security": "icon-cat-ai",
    "Cloud / Misconfig": "icon-cat-cloud",
    "Mobile": "icon-cat-mobile",
    "Business Logic Flaws": "icon-cat-logic",
    "CI/CD & Secrets Security": "icon-cat-cicd"
  };
  window.VAPT_CATEGORY_ICON = CATEGORY_ICON;
  window.VAPT_CATEGORY_COLOR = CATEGORY_DOT_COLOR;

  function buildSidebarHtml() {
    var prefix = rootPrefix();
    // Works under any folder or host prefix (local preview, GitHub Pages
    // at /vapt-notes/, a custom domain): match on the path's ending.
    var currentPath = window.location.pathname;
    function isCurrent(p) {
      var tail = "/" + p;
      return currentPath.length >= tail.length &&
        currentPath.lastIndexOf(tail) === currentPath.length - tail.length;
    }

    var html = "";
    html += '<div class="brand">';
    html += '<svg class="logo-mark icon" viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 5-3.2 8.5-7 10-3.8-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>';
    html += '<span class="logo-text">VAPT<span>_Notes</span></span>';
    html += '<button type="button" class="theme-toggle" id="theme-toggle-btn" aria-pressed="false" title="Toggle light / dark theme">' +
      iconHtml("icon-moon") + '<span class="theme-toggle-label">Dark</span></button>';
    html += "</div>";

    html += '<nav>';
    html += '<div class="top-links">';
    html += '<a class="top-link" href="' + prefix + 'index.html">' + iconHtml("icon-home") + ' Home</a>';
    html += '<a class="top-link" href="' + prefix + 'workspace.html">' + iconHtml("icon-workspace") + ' Workspace</a>';
    html += '<a class="top-link" href="' + prefix + 'header-analyzer.html">' + iconHtml("icon-phase-enum") + ' Header Analyzer</a>';
    html += '<a class="top-link" href="' + prefix + 'changelog.html">' + iconHtml("icon-changelog") + ' Changelog</a>';
    html += '<a class="top-link" href="https://github.com/manishjan1811/vapt-notes" target="_blank" rel="noopener">' + iconHtml("icon-git") + ' Source on GitHub</a>';
    html += "</div>";

    var categories = window.CATEGORY_ORDER || [];
    var pages = window.PAGES || [];

    categories.forEach(function (cat) {
      var catPages = pages.filter(function (p) { return p.category === cat; });
      if (!catPages.length) return;
      var iconId = CATEGORY_ICON[cat] || "icon-cat-web";
      var dotColor = CATEGORY_DOT_COLOR[cat] || "var(--accent)";

      html += '<div class="nav-category" data-category="' + escapeHtml(cat) + '">';
      html += '<div class="nav-category-title" style="color:' + dotColor + '">' + iconHtml(iconId) + '<span style="color:var(--text-faint)">' + escapeHtml(cat) + "</span></div>";
      html += '<div class="nav-links">';
      catPages.forEach(function (p) {
        var href = prefix + p.path;
        var isActive = isCurrent(p.path);
        html += '<a class="nav-link' + (isActive ? " active" : "") + '" href="' + href + '" ' +
          'data-id="' + p.id + '" data-title="' + escapeHtml(p.title.toLowerCase()) + '" ' +
          'data-tags="' + escapeHtml(p.tags.join(" ").toLowerCase()) + '">' + escapeHtml(p.title) + "</a>";
      });
      html += "</div></div>";
    });

    html += "</nav>";
    return html;
  }

  function renderSidebar() {
    var mount = document.getElementById("sidebar-mount");
    if (!mount) return;
    mount.innerHTML = buildSidebarHtml();
  }

  /* ---------------------------------------------------------------------
   * 3. Mobile drawer toggle
   * ------------------------------------------------------------------- */
  function wireMobileDrawer() {
    var toggle = document.getElementById("sidebar-toggle-btn");
    var sidebar = document.getElementById("sidebar-mount");
    var backdrop = document.getElementById("sidebar-backdrop");
    if (!toggle || !sidebar || !backdrop) return;

    function open() {
      sidebar.classList.add("open");
      backdrop.classList.add("visible");
    }
    function close() {
      sidebar.classList.remove("open");
      backdrop.classList.remove("visible");
    }
    toggle.addEventListener("click", function () {
      sidebar.classList.contains("open") ? close() : open();
    });
    backdrop.addEventListener("click", close);

    // Close drawer after navigating (nav links are anchors, so this just
    // helps if someone returns via back/forward with drawer open).
    sidebar.addEventListener("click", function (e) {
      if (e.target.tagName === "A") close();
    });
  }

  /* ---------------------------------------------------------------------
   * 4. Copy-to-clipboard (event delegation, site-wide)
   * ------------------------------------------------------------------- */
  function wireCopyButtons() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest(".copy-btn");
      if (!btn) return;

      var targetSelector = btn.getAttribute("data-copy-target");
      var text;
      if (targetSelector) {
        var el = document.querySelector(targetSelector);
        text = el ? el.textContent : "";
      } else {
        var block = btn.closest(".code-block");
        var codeEl = block ? block.querySelector("pre") : null;
        text = codeEl ? codeEl.textContent : "";
      }
      if (!text) return;

      copyText(text).then(function () {
        var original = btn.textContent;
        btn.textContent = "Copied!";
        btn.classList.add("copied");
        setTimeout(function () {
          btn.textContent = original;
          btn.classList.remove("copied");
        }, 1400);
      });
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise(function (resolve) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (err) { /* no-op */ }
      document.body.removeChild(ta);
      resolve();
    });
  }

  /* ---------------------------------------------------------------------
   * 5. index.html search + tag filter
   * ------------------------------------------------------------------- */
  function initIndexFilters() {
    var searchInput = document.getElementById("search-input");
    var tagChipsMount = document.getElementById("tag-chips");
    var cardGrid = document.getElementById("card-grid");
    var resultCount = document.getElementById("result-count");
    if (!searchInput || !cardGrid) return; // not on index.html

    var pages = window.PAGES || [];
    var activeTags = new Set();

    // Build tag chip list from all unique tags in data.js
    var allTags = Array.from(new Set(pages.reduce(function (acc, p) { return acc.concat(p.tags); }, []))).sort();
    if (tagChipsMount) {
      tagChipsMount.innerHTML = allTags.map(function (t) {
        return '<button type="button" class="tag-chip" data-tag="' + escapeHtml(t) + '">' + escapeHtml(t) + "</button>";
      }).join("");
    }

    // Render cards
    var catIcon = window.VAPT_CATEGORY_ICON || {};
    var catColor = window.VAPT_CATEGORY_COLOR || {};
    var SEV_ICON = { critical: "icon-danger", high: "icon-warning", medium: "icon-warning", low: "icon-info" };
    var DIFF_ICON = { beginner: "icon-difficulty", intermediate: "icon-difficulty", advanced: "icon-difficulty" };

    cardGrid.innerHTML = pages.map(function (p) {
      var accent = catColor[p.category] || "var(--accent)";
      var icon = catIcon[p.category] || "icon-cat-web";
      var sev = (p.severity || "").toLowerCase();
      var diff = (p.difficulty || "").toLowerCase();
      var badges = "";
      if (sev) {
        badges += '<span class="badge sev-' + sev + '">' + iconHtml(SEV_ICON[sev] || "icon-severity") + escapeHtml(p.severity) + '</span>';
      }
      if (diff) {
        badges += '<span class="badge diff-' + diff + '">' + iconHtml(DIFF_ICON[diff] || "icon-difficulty") + escapeHtml(p.difficulty) + '</span>';
      }
      return '<article class="page-card" style="--card-accent:' + accent + '" data-id="' + p.id + '" ' +
        'data-title="' + escapeHtml(p.title.toLowerCase()) + '" ' +
        'data-category="' + escapeHtml(p.category.toLowerCase()) + '" ' +
        'data-tags="' + escapeHtml(p.tags.join(" ").toLowerCase()) + '">' +
        '<div class="card-top">' +
        '<div class="card-category">' + iconHtml(icon) + escapeHtml(p.category) + '</div>' +
        '<span class="status-badge ' + p.status + '">' + p.status.toUpperCase() + '</span>' +
        '</div>' +
        '<h3><a href="' + p.path + '">' + escapeHtml(p.title) + '</a></h3>' +
        '<div class="card-badges">' + badges + '</div>' +
        '<div class="card-tags">' + p.tags.map(function (t) { return "<span>" + escapeHtml(t) + "</span>"; }).join("") + '</div>' +
        '<div class="card-updated">Last updated: ' + p.lastUpdated + '</div>' +
        '</article>';
    }).join("");

    function applyFilters() {
      var query = searchInput.value.trim().toLowerCase();
      var cards = cardGrid.querySelectorAll(".page-card");
      var visibleCount = 0;

      cards.forEach(function (card) {
        var title = card.getAttribute("data-title");
        var tags = card.getAttribute("data-tags");
        var category = card.getAttribute("data-category");

        var matchesQuery = !query || title.indexOf(query) !== -1 || tags.indexOf(query) !== -1 || category.indexOf(query) !== -1;
        var matchesTags = true;
        activeTags.forEach(function (t) {
          if (tags.indexOf(t.toLowerCase()) === -1) matchesTags = false;
        });

        var visible = matchesQuery && matchesTags;
        card.classList.toggle("hidden-by-filter", !visible);
        if (visible) visibleCount++;
      });

      // Also filter sidebar nav links to match
      document.querySelectorAll(".sidebar .nav-link").forEach(function (link) {
        var title = link.getAttribute("data-title") || "";
        var tags = link.getAttribute("data-tags") || "";
        var matchesQuery = !query || title.indexOf(query) !== -1 || tags.indexOf(query) !== -1;
        var matchesTags = true;
        activeTags.forEach(function (t) {
          if (tags.indexOf(t.toLowerCase()) === -1) matchesTags = false;
        });
        link.classList.toggle("hidden-by-filter", !(matchesQuery && matchesTags));
      });

      if (resultCount) {
        resultCount.textContent = visibleCount + " page" + (visibleCount === 1 ? "" : "s") + " found";
      }

      var emptyState = document.getElementById("empty-state");
      if (emptyState) emptyState.style.display = visibleCount === 0 ? "block" : "none";
    }

    searchInput.addEventListener("input", applyFilters);

    if (tagChipsMount) {
      tagChipsMount.addEventListener("click", function (e) {
        var chip = e.target.closest(".tag-chip");
        if (!chip) return;
        var tag = chip.getAttribute("data-tag");
        if (activeTags.has(tag)) {
          activeTags.delete(tag);
          chip.classList.remove("active");
        } else {
          activeTags.add(tag);
          chip.classList.add("active");
        }
        applyFilters();
      });
    }

    applyFilters();
  }

  /* ---------------------------------------------------------------------
   * 6. Progress tracking — "Mark as understood" checkbox (bottom of every
   * learning-path/knowledge page) + the homepage Learning Path banner.
   *
   * Entirely local: a page id is only ever added to this list when the
   * reader themselves ticks the box on that exact page. Nothing is sent
   * anywhere; it is just a localStorage checklist so a beginner can see
   * at a glance what they've already been through.
   * ------------------------------------------------------------------- */
  var PROGRESS_KEY = "vapt_progress_v1";

  function getProgress() {
    try {
      var raw = localStorage.getItem(PROGRESS_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (err) {
      return [];
    }
  }

  function isMarkedDone(pageId) {
    return getProgress().indexOf(pageId) !== -1;
  }

  function setMarkedDone(pageId, done) {
    var list = getProgress().filter(function (id) { return id !== pageId; });
    if (done) list.push(pageId);
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(list)); } catch (err) { /* non-critical */ }
  }

  function wireMarkUnderstood() {
    var box = document.querySelector(".mark-understood");
    if (!box) return;
    var pageId = box.getAttribute("data-page-id");
    var checkbox = box.querySelector('input[type="checkbox"]');
    if (!pageId || !checkbox) return;

    function sync() {
      var done = isMarkedDone(pageId);
      checkbox.checked = done;
      box.classList.toggle("is-checked", done);
      applyLearnPathProgress();
    }
    checkbox.addEventListener("change", function () {
      setMarkedDone(pageId, checkbox.checked);
      sync();
    });
    sync();
  }

  function applyLearnPathProgress() {
    document.querySelectorAll(".learn-path-card[data-page-id]").forEach(function (card) {
      var done = isMarkedDone(card.getAttribute("data-page-id"));
      card.classList.toggle("is-done", done);
    });
    // Also reflect progress on sidebar nav links and homepage cards so a
    // reader can see what's done without opening each page.
    document.querySelectorAll("[data-id]").forEach(function (el) {
      var done = isMarkedDone(el.getAttribute("data-id"));
      el.classList.toggle("is-done", done);
    });
  }

  /* ---------------------------------------------------------------------
   * Boot
   * ------------------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    injectIconSprite();
    var toggle = document.getElementById("sidebar-toggle-btn");
    if (toggle && toggle.textContent.indexOf("Menu") !== -1) {
      toggle.innerHTML = iconHtml("icon-menu") + " Menu";
    }
    injectBanner();
    renderSidebar();
    initTheme();
    wireThemeToggle();
    wireMobileDrawer();
    wireCopyButtons();
    initIndexFilters();
    wireMarkUnderstood();
    applyLearnPathProgress();
    if (window.VaptHighlight) window.VaptHighlight.applyHighlighting(document);
  });
})();
