<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-hinglish-dark.svg">
  <img alt="VAPT_Notes: seekho websites kaise hack hoti hain, aur bugs safely kaise dhundhein" src="docs/assets/banner-hinglish-light.svg" width="100%">
</picture>

<p align="center">
  <img alt="33 bug types" src="https://img.shields.io/badge/bug%20types-33-0f9f88">
  <img alt="Kuch install nahi karna" src="https://img.shields.io/badge/install-not%20needed-0f9f88">
  <img alt="November 2026 me update hua" src="https://img.shields.io/badge/updated-Nov%202026-8b7dfb">
  <img alt="MIT License" src="https://img.shields.io/badge/License-MIT-1f6feb">
</p>

<p align="center">
  <a href="README.md">Read in English</a> &nbsp;·&nbsp; <b>Hinglish</b>
</p>

<h3 align="center">👉 <a href="https://manishjan1811.github.io/vapt-notes/">Website kholo</a></h3>

<p align="center">
  <a href="#-vapt_notes-kya-hai">Kya hai</a> &nbsp;·&nbsp;
  <a href="#-andar-kya-hai">Andar kya hai</a> &nbsp;·&nbsp;
  <a href="#-built-in-tools">Tools</a> &nbsp;·&nbsp;
  <a href="#-kaise-use-karein">Kaise use karein</a> &nbsp;·&nbsp;
  <a href="#-behtar-banane-me-madad-karo">Madad karo</a>
</p>

> [!CAUTION]
> **Sirf seekhne aur permission wali testing ke liye.** Sirf wahi websites test karo jo tumhari hain, ya jinki likhit permission hai.
> Har bug bounty program ke rules aur scope follow karo.

<br>

## 📚 VAPT_Notes kya hai?

Ek **free website** jo sikhati hai ki websites kaise hack hoti hain, aur wo bugs **safely** kaise dhundhein.

- 📝 **Simple English:** chhote vakya, roz ki zindagi ke examples, aur har mushkil shabd ke liye glossary
- 🧭 **Sirf payloads nahi:** har page sikhata hai kaise **sochna** hai, bug kaise **prove** karna hai, aur use kaise **fix** karein
- 🔒 **Private:** na login, na tracking. Sab kuch tumhare browser me chalta hai

> [!NOTE]
> Website khud **English** me hai, par bahut simple shabdon me likhi hai.

![VAPT_Notes ka home page](docs/screenshot-home.png)

### Har page same 7 steps follow karta hai

| | Step | Kya milta hai |
|:-:|---|---|
| 1 | **In simple words** | Ek line me matlab, roz ka example, aur kya galat ho sakta hai |
| 2 | **How the attack happens** | Attack ki 4-step picture |
| 3 | **Step-by-step testing** | Kya test karna hai, order me |
| 4 | **Example payloads** | Copy karne ke liye ready, `<PLACEHOLDERS>` ke saath, kabhi asli target nahi |
| 5 | **Burp request and response** | Har line samjhayi hui: ye bug kaise prove karti hai |
| 6 | **Tech-stack differences** | Wahi bug alag frameworks me kaisa dikhta hai |
| 7 | **Detect, bypass, fix** | Pakadne ke tips, filter bypass, fix aur references |

> [!NOTE]
> **2026 me naya:** Prompt Injection, MCP & AI agent security, aur Supabase & Firebase ki galtiyan.
> Asli apps abhi yahin toot rahe hain, aur bahut kam cheatsheets inhe achhe se cover karti hain.

<br>

---

<br>

## 📂 Andar kya hai

**Naye ho?** 🧭 Learning Path se shuru karo, order me. Chaaron pages lagbhag 30 minute lete hain.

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

| Tool | Kya karta hai |
|---|---|
| 🛡️ **[Header Analyzer](https://manishjan1811.github.io/vapt-notes/header-analyzer.html)** | Burp, DevTools ya `curl -I` ka response paste karo. Ye CSP, HSTS, cookies, CORS wagairah check karta hai, har problem simple shabdon me samjhata hai, aur sahi setting batata hai |
| ⚙️ **[Workspace](https://manishjan1811.github.io/vapt-notes/workspace.html)** | Wo target likho jise test karne ki permission hai. Ye ready recon plan aur payload templates bhar deta hai, jinhe copy ya download kar sakte ho |
| 💬 **Glossary tooltips** | Kisi bhi underline wale shabd pe mouse le jao, matlab dikh jayega. 118 shabd |
| ✅ **Progress tracking** | Har page pe **I understand this** tick karo. Ye sirf tumhare browser me save hota hai |

<table>
<tr>
<td width="50%"><img src="docs/screenshot-page.png" alt="Ek topic page: Supabase aur Firebase ki galtiyan" /></td>
<td width="50%"><img src="docs/screenshot-header-analyzer.png" alt="Header Analyzer tool" /></td>
</tr>
</table>

> [!TIP]
> **Tumhara kuch bhi browser se bahar nahi jaata.** Na server, na analytics, na login.
> Site sirf text dikhati hai: commands tum khud copy karke chalate ho.

<br>

---

<br>

## 🚀 Kaise use karein

### Tareeka A · Bas website kholo (sabse aasan)

<p align="center"><b><a href="https://manishjan1811.github.io/vapt-notes/">manishjan1811.github.io/vapt-notes</a></b></p>

Kuch install nahi karna. Phone pe bhi chalti hai.

### Tareeka B · Apne computer pe chalao

Bina internet ke use karne ke liye achha hai. **Python 3** chahiye (ya koi bhi static file server).

```bash
git clone https://github.com/manishjan1811/vapt-notes.git
cd vapt-notes
python3 -m http.server 8000
```

Phir browser me **http://localhost:8000** kholo. Band karne ke liye Terminal me <kbd>Ctrl</kbd> + <kbd>C</kbd> dabao.

<br>

---

<br>

## 🤝 Behtar banane me madad karo

Koi galti, toota link ya purani command mili?

- 🐞 [Issue kholo](https://github.com/manishjan1811/vapt-notes/issues): **correction** aur **new topic** ke templates bane hue hain
- 🔧 Ya pull request bhejo. [CONTRIBUTING.md](CONTRIBUTING.md) me page template aur checklist hai

Agar isse madad mili, to ek ⭐ dusron ko ise dhundhne me madad karta hai.

### Related tools

| | Project | Kya karta hai |
|:-:|---|---|
| 🐞 | **[Bugbro](https://github.com/manishjan1811/Bugbro)** | Website me common security problems dhundhta hai, ek simple web page ke saath jo har command dikhata hai |
| 🧰 | **[Vaptools](https://github.com/manishjan1811/Vaptools)** | 49 web-pentest tools ek command se install karta hai |
| 🚦 | **[GoLive Check](https://github.com/manishjan1811/golive-check)** | Launch se pehle website check karta hai, aur kai findings ko VAPT_Notes ke sahi page se jodta hai |

<br>

---

<br>

<p align="center">
  Banaya <b>Manish Jangra</b> ne, VAPT analyst (CEH, CRTA) aur full-stack developer.
  <br>
  Web, API aur network penetration testing, aur full-stack projects ke liye available: <a href="https://manishjangra.life">manishjangra.life</a>
  <br><br>
  Released under the <a href="LICENSE">MIT License</a>
</p>
