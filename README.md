<div align="center">

# 🛡️ VAPT_Notes

**A free, plain-English VAPT knowledge base.**
24 vulnerability classes, each with test steps, annotated Burp examples and fixes, plus a header analyzer and a recon workspace. It runs entirely in your browser.

[**Open the live site →**](https://manishjan1811.github.io/vapt-notes/)

![License: MIT](https://img.shields.io/badge/license-MIT-35e0c2)
![No build step](https://img.shields.io/badge/build-none-35e0c2)
![Pages](https://img.shields.io/badge/vuln%20classes-24-8c9eff)
![Updated](https://img.shields.io/badge/updated-Nov%202026-8c9eff)

</div>

![VAPT_Notes home page](docs/screenshot-home.png)

## Why this exists

Most security cheatsheets are payload dumps. They tell you *what* to paste, not *how to think*, how to prove impact, or how the developer should fix it.

Every page here follows the same path, written in short, simple sentences:

1. **In simple words**: a one-line definition, an everyday analogy, a real-life example, and what can go wrong
2. **How the attack happens**: a 4-step flow diagram
3. **Step-by-step testing**: the order to test in
4. **Example payloads**: copy-ready, with `<PLACEHOLDERS>`, never real targets
5. **Annotated Burp request and response**: what each line means and why it proves the bug
6. **Tech-stack differences**: how the same bug looks in different frameworks
7. **Detection tips, filter bypasses, remediation, references**

New for 2026: **Prompt Injection**, **MCP & AI agent tool security** and **Supabase & Firebase misconfigurations**. These are areas where real apps are breaking right now and few cheatsheets cover them well.

## What's inside

| Category | Pages |
|---|---|
| 🧭 **Learning Path** | [Hunting methodology](https://manishjan1811.github.io/vapt-notes/pages/guide/methodology.html) · [Burp Suite line by line](https://manishjan1811.github.io/vapt-notes/pages/guide/burp-suite-basics.html) · [Tech-stack fingerprinting](https://manishjan1811.github.io/vapt-notes/pages/guide/tech-stack-fingerprinting.html) · [Where to learn more](https://manishjan1811.github.io/vapt-notes/pages/guide/resources.html) · [Glossary](https://manishjan1811.github.io/vapt-notes/pages/guide/glossary.html) |
| 🌐 **Web App** | [XSS](https://manishjan1811.github.io/vapt-notes/pages/web/xss.html) · [SQL Injection](https://manishjan1811.github.io/vapt-notes/pages/web/sqli.html) · [SSRF](https://manishjan1811.github.io/vapt-notes/pages/web/ssrf.html) · [CSRF](https://manishjan1811.github.io/vapt-notes/pages/web/csrf.html) · [IDOR](https://manishjan1811.github.io/vapt-notes/pages/web/idor.html) · [Auth Bypass](https://manishjan1811.github.io/vapt-notes/pages/web/auth-bypass.html) · [Session Flaws](https://manishjan1811.github.io/vapt-notes/pages/web/session-flaws.html) |
| 📁 **Files** | [Insecure File Upload](https://manishjan1811.github.io/vapt-notes/pages/files/file-upload.html) · [Insecure Deserialization](https://manishjan1811.github.io/vapt-notes/pages/files/deserialization.html) |
| 🔌 **API** | [JWT Attacks](https://manishjan1811.github.io/vapt-notes/pages/api/jwt.html) · [GraphQL](https://manishjan1811.github.io/vapt-notes/pages/api/graphql.html) · [REST API Flaws](https://manishjan1811.github.io/vapt-notes/pages/api/rest-api-flaws.html) |
| 🤖 **AI & LLM** `new` | [Prompt Injection](https://manishjan1811.github.io/vapt-notes/pages/ai/prompt-injection.html) · [MCP & AI Agent Tool Security](https://manishjan1811.github.io/vapt-notes/pages/ai/mcp-agent-security.html) |
| ☁️ **Cloud / Misconfig** | [AWS S3 & IAM](https://manishjan1811.github.io/vapt-notes/pages/cloud/aws-s3-iam.html) · [Supabase & Firebase](https://manishjan1811.github.io/vapt-notes/pages/cloud/supabase-firebase.html) `new` · [Docker](https://manishjan1811.github.io/vapt-notes/pages/cloud/docker.html) · [Kubernetes](https://manishjan1811.github.io/vapt-notes/pages/cloud/kubernetes.html) |
| 📱 **Mobile** | [Insecure Data Storage](https://manishjan1811.github.io/vapt-notes/pages/mobile/insecure-storage.html) · [Improper Platform Usage](https://manishjan1811.github.io/vapt-notes/pages/mobile/improper-platform-usage.html) |
| 🧠 **Business Logic** | [Race Conditions](https://manishjan1811.github.io/vapt-notes/pages/logic/race-condition-exploits.html) · [Price Manipulation](https://manishjan1811.github.io/vapt-notes/pages/logic/price-manipulation.html) |
| 🔐 **CI/CD & Secrets** | [Exposed Secrets](https://manishjan1811.github.io/vapt-notes/pages/cicd/exposed-secrets.html) · [Pipeline Misconfigurations](https://manishjan1811.github.io/vapt-notes/pages/cicd/pipeline-misconfig.html) |

## Built-in tools

| Tool | What it does |
|---|---|
| **[Header Analyzer](https://manishjan1811.github.io/vapt-notes/header-analyzer.html)** | Paste a raw HTTP response from Burp, DevTools or `curl -I`. It checks CSP, HSTS, cookies, CORS and more, explains each problem simply, and gives the correct config. |
| **[Workspace](https://manishjan1811.github.io/vapt-notes/workspace.html)** | Enter a target you're authorised to test. It fills a ready-made recon plan and payload templates you can copy or download. |
| **Glossary tooltips** | Hover over any underlined word for a one-sentence meaning. 115+ terms. |
| **Progress tracking** | Tick "I understand this" on each page. It's saved only in your browser. |

Nothing on this site sends data anywhere. There is no backend, no analytics and no build step. Every tool runs locally in your browser.

<table>
<tr>
<td width="50%"><img src="docs/screenshot-page.png" alt="A vulnerability page: Supabase and Firebase misconfigurations" /></td>
<td width="50%"><img src="docs/screenshot-header-analyzer.png" alt="The Header Analyzer tool" /></td>
</tr>
</table>

## Run it locally

```bash
git clone https://github.com/manishjan1811/vapt-notes.git
cd vapt-notes
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Any static file server works.

## Responsible use

This project is for **education and authorised security testing only**. Only test systems you own or have explicit written permission to test. Respect bug bounty scope and rules. Payloads are written to *prove* a bug with minimal impact (canary words, counts, your own test accounts), never to cause damage.

## Contributing

Found a mistake, a dead link or an outdated command? Please [open an issue](https://github.com/manishjan1811/vapt-notes/issues) or send a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md) for the page template and checklist.

## Related tools

- **[Bugbro](https://github.com/manishjan1811/Bugbro)**: a scope-safe web recon scanner for bug bounty, with a CLI and a local web UI
- **[Vaptools](https://github.com/manishjan1811/Vaptools)**: a one-command installer for 30+ web pentesting tools

## Author

**Manish Jangra**: VAPT analyst (CEH, CRTA) and full-stack developer.
Available for web, API and network penetration testing and full-stack projects: **[manishjangra.life](https://manishjangra.life)**

If this helped you, a ⭐ helps others find it.

## License

[MIT](LICENSE)
