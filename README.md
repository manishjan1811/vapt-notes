<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
  <img alt="VAPT_Notes: learn how websites get hacked, and how to find bugs safely" src="docs/assets/banner-light.svg" width="100%">
</picture>

<p align="center">
  <img alt="33 bug types" src="https://img.shields.io/badge/bug%20types-33-0f9f88">
  <img alt="Nothing to install" src="https://img.shields.io/badge/install-not%20needed-0f9f88">
  <img alt="Updated November 2026" src="https://img.shields.io/badge/updated-Nov%202026-8b7dfb">
  <img alt="MIT License" src="https://img.shields.io/badge/License-MIT-1f6feb">
</p>

<p align="center">
  <b>English</b> &nbsp;·&nbsp; <a href="README.hinglish.md">Hinglish me padho</a>
</p>

<h3 align="center">👉 <a href="https://manishjan1811.github.io/vapt-notes/">Open the website</a></h3>

<p align="center">
  <a href="#-what-is-vapt_notes">What is it</a> &nbsp;·&nbsp;
  <a href="#-whats-inside">What's inside</a> &nbsp;·&nbsp;
  <a href="#-built-in-tools">Tools</a> &nbsp;·&nbsp;
  <a href="#-how-to-use-it">How to use it</a> &nbsp;·&nbsp;
  <a href="#-help-improve-it">Help improve it</a>
</p>

> [!CAUTION]
> **For learning and allowed testing only.** Only test websites you own, or where you have written permission.
> Follow the rules and scope of every bug bounty program.

<br>

## 📚 What is VAPT_Notes?

A **free website** that teaches how websites get hacked, and how to find those bugs **safely**.

- 📝 **Simple English:** short sentences, everyday examples, and a glossary for every hard word
- 🧭 **Not just payloads:** each page teaches how to **think**, how to **prove** the bug, and how to **fix** it
- 🔒 **Private:** no login, no tracking. Everything runs in your browser

![The VAPT_Notes home page](docs/screenshot-home.png)

### Every page follows the same 7 steps

| | Step | What you get |
|:-:|---|---|
| 1 | **In simple words** | A one-line meaning, an everyday example and what can go wrong |
| 2 | **How the attack happens** | A 4-step picture of the attack |
| 3 | **Step-by-step testing** | What to test, in order |
| 4 | **Example payloads** | Ready to copy, with `<PLACEHOLDERS>`, never real targets |
| 5 | **Burp request and response** | Each line explained: why it proves the bug |
| 6 | **Tech-stack differences** | How the same bug looks in different frameworks |
| 7 | **Detect, bypass, fix** | Detection tips, filter bypasses, the fix and references |

> [!NOTE]
> **New for 2026:** Prompt Injection, MCP & AI agent security, and Supabase & Firebase mistakes.
> Real apps are breaking here right now, and few cheatsheets cover them well.

<br>

---

<br>

## 📂 What's inside

**New here?** Start with the 🧭 Learning Path, in order. The four pages take about 30 minutes.

| Topic | Pages |
|---|---|
| 🧭 **Learning Path** | [Where do I start?](https://manishjan1811.github.io/vapt-notes/pages/guide/methodology.html) · [Burp Suite, line by line](https://manishjan1811.github.io/vapt-notes/pages/guide/burp-suite-basics.html) · [Spotting the tech stack](https://manishjan1811.github.io/vapt-notes/pages/guide/tech-stack-fingerprinting.html) · [Where to learn more](https://manishjan1811.github.io/vapt-notes/pages/guide/resources.html) · [Glossary](https://manishjan1811.github.io/vapt-notes/pages/guide/glossary.html) · [Checklists: 11 bugs scanners miss](https://manishjan1811.github.io/vapt-notes/pages/guide/logic-checklists.html) 🆕 |
| 🌐 **Web App** | [XSS](https://manishjan1811.github.io/vapt-notes/pages/web/xss.html) · [SQL Injection](https://manishjan1811.github.io/vapt-notes/pages/web/sqli.html) · [SSRF](https://manishjan1811.github.io/vapt-notes/pages/web/ssrf.html) · [CSRF](https://manishjan1811.github.io/vapt-notes/pages/web/csrf.html) · [CORS](https://manishjan1811.github.io/vapt-notes/pages/web/cors.html) 🆕 · [IDOR](https://manishjan1811.github.io/vapt-notes/pages/web/idor.html) · [Access Control & BFLA](https://manishjan1811.github.io/vapt-notes/pages/web/access-control.html) 🆕 · [Auth Bypass](https://manishjan1811.github.io/vapt-notes/pages/web/auth-bypass.html) · [Brute-Force Login](https://manishjan1811.github.io/vapt-notes/pages/web/brute-force-login.html) 🆕 · [Session Flaws](https://manishjan1811.github.io/vapt-notes/pages/web/session-flaws.html) · [Security Headers & Clickjacking](https://manishjan1811.github.io/vapt-notes/pages/web/security-headers.html) 🆕 · [Information Disclosure](https://manishjan1811.github.io/vapt-notes/pages/web/information-disclosure.html) 🆕 · [Open Redirect](https://manishjan1811.github.io/vapt-notes/pages/web/open-redirect.html) 🆕 |
| 📁 **Files** | [Insecure File Upload](https://manishjan1811.github.io/vapt-notes/pages/files/file-upload.html) · [Insecure Deserialization](https://manishjan1811.github.io/vapt-notes/pages/files/deserialization.html) |
| 🔌 **API** | [JWT Attacks](https://manishjan1811.github.io/vapt-notes/pages/api/jwt.html) · [GraphQL](https://manishjan1811.github.io/vapt-notes/pages/api/graphql.html) · [REST API Flaws](https://manishjan1811.github.io/vapt-notes/pages/api/rest-api-flaws.html) · [BOPLA & Mass Assignment](https://manishjan1811.github.io/vapt-notes/pages/api/bopla.html) 🆕 |
| 🤖 **AI & LLM** 🆕 | [Prompt Injection](https://manishjan1811.github.io/vapt-notes/pages/ai/prompt-injection.html) · [MCP & AI Agent Security](https://manishjan1811.github.io/vapt-notes/pages/ai/mcp-agent-security.html) |
| ☁️ **Cloud** | [AWS S3 & IAM](https://manishjan1811.github.io/vapt-notes/pages/cloud/aws-s3-iam.html) · [Subdomain Takeover](https://manishjan1811.github.io/vapt-notes/pages/cloud/subdomain-takeover.html) 🆕 · [Supabase & Firebase](https://manishjan1811.github.io/vapt-notes/pages/cloud/supabase-firebase.html) 🆕 · [Docker](https://manishjan1811.github.io/vapt-notes/pages/cloud/docker.html) · [Kubernetes](https://manishjan1811.github.io/vapt-notes/pages/cloud/kubernetes.html) |
| 📱 **Mobile** | [Insecure Data Storage](https://manishjan1811.github.io/vapt-notes/pages/mobile/insecure-storage.html) · [Improper Platform Usage](https://manishjan1811.github.io/vapt-notes/pages/mobile/improper-platform-usage.html) |
| 🧠 **Business Logic** | [Race Conditions](https://manishjan1811.github.io/vapt-notes/pages/logic/race-condition-exploits.html) · [Price Manipulation](https://manishjan1811.github.io/vapt-notes/pages/logic/price-manipulation.html) · [Business Rules & Dates](https://manishjan1811.github.io/vapt-notes/pages/logic/business-constraints.html) 🆕 |
| 🔐 **CI/CD & Secrets** | [Exposed Secrets](https://manishjan1811.github.io/vapt-notes/pages/cicd/exposed-secrets.html) · [Pipeline Mistakes](https://manishjan1811.github.io/vapt-notes/pages/cicd/pipeline-misconfig.html) |

<br>

---

<br>

## 🧰 Built-in tools

| Tool | What it does |
|---|---|
| 🛡️ **[Header Analyzer](https://manishjan1811.github.io/vapt-notes/header-analyzer.html)** | Paste a response from Burp, DevTools or `curl -I`. It checks CSP, HSTS, cookies, CORS and more, explains each problem simply, and gives the right setting |
| ⚙️ **[Workspace](https://manishjan1811.github.io/vapt-notes/workspace.html)** | Type a target you are allowed to test. It fills a ready recon plan and payload templates that you can copy or download |
| 💬 **Glossary tooltips** | Hover over any underlined word to see its meaning. 118 words |
| ✅ **Progress tracking** | Tick **I understand this** on each page. It is saved only in your browser |

<table>
<tr>
<td width="50%"><img src="docs/screenshot-page.png" alt="A topic page: Supabase and Firebase mistakes" /></td>
<td width="50%"><img src="docs/screenshot-header-analyzer.png" alt="The Header Analyzer tool" /></td>
</tr>
</table>

> [!TIP]
> **Nothing leaves your browser.** There is no server, no analytics and no login.
> The site only shows text: you copy the commands and run them yourself.

<br>

---

<br>

## 🚀 How to use it

### Way A · Just open the website (easiest)

<p align="center"><b><a href="https://manishjan1811.github.io/vapt-notes/">manishjan1811.github.io/vapt-notes</a></b></p>

Nothing to install. It works on a phone too.

### Way B · Run it on your own computer

Good for offline use. You need **Python 3** (or any static file server).

```bash
git clone https://github.com/manishjan1811/vapt-notes.git
cd vapt-notes
python3 -m http.server 8000
```

Then open **http://localhost:8000** in your browser. Press <kbd>Ctrl</kbd> + <kbd>C</kbd> in the Terminal to stop it.

<br>

---

<br>

## 🤝 Help improve it

Found a mistake, a dead link or an old command?

- 🐞 [Open an issue](https://github.com/manishjan1811/vapt-notes/issues): there are templates for a **correction** and a **new topic**
- 🔧 Or send a pull request. [CONTRIBUTING.md](CONTRIBUTING.md) has the page template and a checklist

If this helped you, a ⭐ helps others find it.

### Related tools

| | Project | What it does |
|:-:|---|---|
| 🐞 | **[Bugbro](https://github.com/manishjan1811/Bugbro)** | Checks a website for common security problems, with a simple web page that shows every command |
| 🧰 | **[Vaptools](https://github.com/manishjan1811/Vaptools)** | Installs 49 web-pentest tools with one command |
| 🚦 | **[GoLive Check](https://github.com/manishjan1811/golive-check)** | Checks a website before launch, and links many findings to the matching VAPT_Notes page |

<br>

---

<br>

<p align="center">
  Made by <b>Manish Jangra</b>, VAPT analyst (CEH, CRTA) and full-stack developer.
  <br>
  Available for web, API and network penetration testing, and full-stack projects: <a href="https://manishjangra.life">manishjangra.life</a>
  <br><br>
  Released under the <a href="LICENSE">MIT License</a>
</p>
