/**
 * highlight.js — lightweight, dependency-free syntax highlighting for
 * <pre><code> blocks site-wide.
 *
 * NOT a real language parser. It is a small set of heuristic regex passes
 * that color common shell/payload token shapes: flags (-d, --url), quoted
 * strings, trailing #... comments, bare URLs, <PLACEHOLDER> markers, and
 * the leading command name on a shell-looking line.
 *
 * Safety / correctness notes:
 *  - Operates purely on text already present in the DOM (textContent of
 *    each <pre><code> block) and re-renders it as escaped HTML with
 *    <span class="token-*"> wrappers. It never executes anything and
 *    makes no network requests.
 *  - Copy buttons (wired in main.js) read .textContent of the <pre>
 *    element, which flattens any inserted <span> markup back to the
 *    original plain text — so highlighting never changes what gets
 *    copied to the clipboard.
 *  - Idempotent: each processed <code> element is marked with
 *    data-highlighted="1" so re-running applyHighlighting() (e.g. after
 *    main.js's boot already highlighted static pages) is a no-op for
 *    blocks already done, while newly-rendered blocks (e.g. generator.js
 *    output on workspace.html) still get processed.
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

  // Matches, in priority order: quoted strings, <PLACEHOLDER> markers,
  // bare URLs, and " -flag"/" --flag" style options (captures the
  // separating whitespace so it isn't swallowed into the span).
  var TOKEN_RE = /('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(<[A-Z][A-Z0-9_]*>)|(https?:\/\/[^\s'"<>]+)|(\s)(--?[a-zA-Z][\w-]*)/g;

  // Tokenizes a single line segment that has already had any trailing
  // "# comment" portion stripped off, and optionally a leading shell
  // command name stripped off by highlightLine(). Returns escaped HTML.
  function tokenizeSegment(segment) {
    var out = "";
    var lastIndex = 0;
    var m;
    TOKEN_RE.lastIndex = 0;
    while ((m = TOKEN_RE.exec(segment)) !== null) {
      out += escapeHtml(segment.slice(lastIndex, m.index));
      if (m[1]) {
        out += '<span class="token-string">' + escapeHtml(m[1]) + "</span>";
      } else if (m[2]) {
        out += '<span class="token-placeholder">' + escapeHtml(m[2]) + "</span>";
      } else if (m[3]) {
        out += '<span class="token-url">' + escapeHtml(m[3]) + "</span>";
      } else if (m[5]) {
        out += escapeHtml(m[4]) + '<span class="token-flag">' + escapeHtml(m[5]) + "</span>";
      }
      lastIndex = TOKEN_RE.lastIndex;
    }
    out += escapeHtml(segment.slice(lastIndex));
    return out;
  }

  // A line "looks like a shell command" if it doesn't open with markup/
  // data syntax (<, {, ", ') — this keeps XML/JSON/HTML payload lines
  // from getting a spurious "command" token on their first word.
  var COMMAND_LINE_RE = /^(\s*)([A-Za-z_][\w.-]*)(\b)/;
  var LOOKS_LIKE_DATA_RE = /^\s*[<{"'[]/;

  function highlightLine(line) {
    // Split off a trailing "# comment" (only when the # starts a new
    // token, i.e. preceded by start-of-line or whitespace) so comment
    // markers elsewhere (e.g. inside URLs/fragments) are left alone.
    var commentIdx = -1;
    var cm = /(^|\s)#.*/.exec(line);
    if (cm) commentIdx = cm.index + cm[1].length;

    var codePart = commentIdx === -1 ? line : line.slice(0, commentIdx);
    var commentPart = commentIdx === -1 ? "" : line.slice(commentIdx);

    var cmdMatch = (!LOOKS_LIKE_DATA_RE.test(codePart)) ? COMMAND_LINE_RE.exec(codePart) : null;
    // Don't tag as a "command" when what follows is "://" — that's a bare
    // URL (e.g. "https://target/...") starting the line, not a shell verb.
    var isUrlScheme = cmdMatch && codePart.slice(cmdMatch[0].length).indexOf("://") === 0;

    var html;
    if (cmdMatch && !isUrlScheme) {
      var leading = cmdMatch[1];
      var cmdName = cmdMatch[2];
      var rest = codePart.slice(cmdMatch[0].length);
      html = escapeHtml(leading) + '<span class="token-command">' + escapeHtml(cmdName) + "</span>" + tokenizeSegment(rest);
    } else {
      html = tokenizeSegment(codePart);
    }

    if (commentPart) {
      html += '<span class="token-comment">' + escapeHtml(commentPart) + "</span>";
    }
    return html;
  }

  function highlightCode(raw) {
    return raw.split("\n").map(highlightLine).join("\n");
  }

  function applyHighlighting(root) {
    var scope = root || document;
    var blocks = scope.querySelectorAll("pre > code");
    blocks.forEach(function (code) {
      if (code.getAttribute("data-highlighted") === "1") return;
      var raw = code.textContent;
      code.innerHTML = highlightCode(raw);
      code.setAttribute("data-highlighted", "1");
    });
  }

  window.VaptHighlight = {
    applyHighlighting: applyHighlighting,
    highlightCode: highlightCode
  };
})();
