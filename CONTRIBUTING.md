# Contributing to VAPT_Notes

Thanks for helping. Corrections are the most valuable contribution: a wrong CVE, an outdated command flag or a dead link hurts everyone who copies it.

## Quick fixes

For a typo, a dead link or a wrong flag, edit the HTML file and open a pull request. In the PR, say what was wrong and link the source you checked.

## Adding a new page

There is no build step. Each page is one HTML file.

1. **Copy an existing page as your template.** For example, `pages/web/idor.html`. Put the copy in the right category folder under `pages/`.
2. **Keep the section order** so every page reads the same way:
   - In simple words (definition, analogy, real-life example, impact)
   - How the Attack Happens (4-step flow)
   - Remember These 4 Things
   - Explanation, then How It Works
   - Step-by-Step: How To Test For It
   - Example Payloads
   - Burp Suite Walkthrough (annotated request and response)
   - Different On Different Tech Stacks
   - Detection Tips
   - Filter bypasses, or the defenses that fail
   - Remediation Guidance
   - Reference Links and Related Pages
3. **Register the page** in `js/data.js`. Add an object to `PAGES` with `id`, `title`, `category`, `tags`, `path`, `lastUpdated`, `severity` and `difficulty`. The sidebar, homepage cards and search all read from this file. A new category also needs entries in `CATEGORY_ORDER` (`js/data.js`), and `CATEGORY_ICON` and `CATEGORY_DOT_COLOR` (`js/main.js`).
4. **Add a line to `changelog.html`.**
5. **New technical words?** Add them to the `GLOSSARY` list in `js/glossary.js` with one plain sentence each.

## Checklist pages

The manual checklists (see `pages/guide/logic-checklists.html`) use a fixed block so tools such as GoLive Check can deep-link to them:

- A mapping table first: WSTG IDs (write v4.2 IDs as `WSTG-v42-XXXX-NN` and mark tests that exist only in the latest draft), OWASP API Top 10, Top 10, CWE and a "last reviewed" date.
- "Before you start", then the checks, cheapest first. Each check is an `<li class="workflow-step" id="jwt-03">` with a `check-id` chip and three lines: Do, Confirmed when, Not a bug when.
- Evidence to capture, a developer fix (principle, a short snippet you wrote yourself, a link to the OWASP Cheat Sheet), and related checklists.
- **Never renumber or reuse a check ID.** Add new checks at the end of the list, even if that breaks the cheapest-first order, and leave a retired ID out rather than giving it to a different check. Other tools link to these IDs.

## Writing rules

- **Plain language.** Short sentences. Explain a term the first time you use it, or add it to the glossary.
- **Placeholders, never real targets.** Use `<TARGET_URL>`, `<SESSION_COOKIE>`, `<YOUR_COLLABORATOR_HOST>` and similar. Inside `<pre><code>`, escape them as `&lt;TARGET_URL&gt;`. Otherwise the browser treats them as HTML tags and silently drops them.
- **Minimal-impact proof.** Payloads should prove a bug with canary words, row counts, harmless files like `/etc/hostname`, or your own second test account. No destructive commands.
- **No real data.** Use `example.com`, `example.test` and obviously fake names, phone numbers and tokens.
- **Cite sources.** CVE numbers must match their NVD entry. OWASP references must use the current edition and number. Tool flags must match the tool's current docs.

## Check before you open a PR

```bash
python3 -m http.server 8000
```

- Open your page at `http://localhost:8000/pages/<category>/<file>.html`
- The sidebar shows the page and highlights it as current
- No errors in the browser console
- Copy buttons copy the full command, with placeholders intact
- It works in both dark and light themes (toggle in the sidebar)
- All links open the right page

## Responsible use

Contributions must stay educational and aimed at authorised testing. Pull requests that add content for attacking systems without permission, or that target real organisations, will be closed.
