/**
 * data.js — single source of truth for the knowledge-base page index.
 *
 * Every vuln/knowledge page is described here once. index.html uses this
 * to render the sidebar nav, the content cards, and the search/tag filter.
 * main.js reads PAGES to build the sidebar on every page (paths are
 * site-root-relative, e.g. "pages/web/xss.html", and main.js rewrites
 * them correctly relative to whatever page is currently loaded).
 */

const PAGES = [
  // ---------------- Learning Path (start here) ----------------
  {
    id: "methodology",
    title: "Where Do I Even Start? (Hunting Methodology)",
    category: "Learning Path",
    tags: ["#learning-path", "#methodology", "#beginner", "#2026", "#recon"],
    path: "pages/guide/methodology.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "",
    difficulty: "Beginner"
  },
  {
    id: "burp-suite-basics",
    title: "Burp Suite Explained Line-by-Line",
    category: "Learning Path",
    tags: ["#learning-path", "#burp-suite", "#beginner", "#2026", "#headers"],
    path: "pages/guide/burp-suite-basics.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "",
    difficulty: "Beginner"
  },
  {
    id: "tech-stack-fingerprinting",
    title: "Spotting the Tech Stack (WordPress, PHP, Node, Java...)",
    category: "Learning Path",
    tags: ["#learning-path", "#fingerprinting", "#wordpress", "#recon", "#2026"],
    path: "pages/guide/tech-stack-fingerprinting.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "",
    difficulty: "Beginner"
  },
  {
    id: "logic-checklists",
    title: "Checklists: 11 Bugs Scanners Miss",
    category: "Learning Path",
    tags: ["#learning-path", "#checklist", "#business-logic", "#access-control", "#auth", "#2026"],
    path: "pages/guide/logic-checklists.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "",
    difficulty: "Intermediate"
  },
  {
    id: "resources",
    title: "Where To Learn More (Platforms, Creators, Tools)",
    category: "Learning Path",
    tags: ["#learning-path", "#resources", "#hackerone", "#bugcrowd", "#2026"],
    path: "pages/guide/resources.html",
    lastUpdated: "2026-10-02",
    status: "full",
    severity: "",
    difficulty: "Beginner"
  },
  {
    id: "glossary",
    title: "Glossary: Hard Words in Plain English",
    category: "Learning Path",
    tags: ["#learning-path", "#glossary", "#beginner", "#2026"],
    path: "pages/guide/glossary.html",
    lastUpdated: "2026-10-02",
    status: "full",
    severity: "",
    difficulty: "Beginner"
  },

  // ---------------- Web App Vulns ----------------
  {
    id: "xss",
    title: "Cross-Site Scripting (XSS)",
    category: "Web App Vulns",
    tags: ["#injection", "#owasp-top-10", "#2026", "#client-side"],
    path: "pages/web/xss.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "High",
    difficulty: "Intermediate"
  },
  {
    id: "sqli",
    title: "SQL Injection (SQLi)",
    category: "Web App Vulns",
    tags: ["#injection", "#owasp-top-10", "#2026", "#database"],
    path: "pages/web/sqli.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "Critical",
    difficulty: "Intermediate"
  },
  {
    id: "ssrf",
    title: "Server-Side Request Forgery (SSRF)",
    category: "Web App Vulns",
    tags: ["#ssrf", "#owasp-top-10", "#2026", "#cloud"],
    path: "pages/web/ssrf.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "Critical",
    difficulty: "Advanced"
  },
  {
    id: "csrf",
    title: "Cross-Site Request Forgery (CSRF)",
    category: "Web App Vulns",
    tags: ["#csrf", "#owasp-top-10", "#2026", "#session"],
    path: "pages/web/csrf.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "Medium",
    difficulty: "Beginner"
  },
  {
    id: "cors",
    title: "CORS Misconfiguration",
    category: "Web App Vulns",
    tags: ["#cors", "#misconfig", "#api", "#headers", "#2026"],
    path: "pages/web/cors.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "High",
    difficulty: "Intermediate"
  },
  {
    id: "idor",
    title: "Insecure Direct Object Reference (IDOR)",
    category: "Web App Vulns",
    tags: ["#idor", "#bola", "#access-control", "#enumeration", "#owasp-top-10", "#2026"],
    path: "pages/web/idor.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "High",
    difficulty: "Beginner"
  },
  {
    id: "access-control",
    title: "Vertical Access Control & Function-Level Authorization (BFLA)",
    category: "Web App Vulns",
    tags: ["#access-control", "#bfla", "#privilege-escalation", "#owasp-api-top-10", "#2026"],
    path: "pages/web/access-control.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "High",
    difficulty: "Beginner"
  },
  {
    id: "auth-bypass",
    title: "Authentication Bypass",
    category: "Web App Vulns",
    tags: ["#auth", "#auth-bypass", "#owasp-top-10", "#2026"],
    path: "pages/web/auth-bypass.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "Critical",
    difficulty: "Intermediate"
  },
  {
    id: "brute-force-login",
    title: "Brute-Force Login & Weak Lockout",
    category: "Web App Vulns",
    tags: ["#auth", "#brute-force", "#rate-limiting", "#enumeration", "#2026"],
    path: "pages/web/brute-force-login.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "High",
    difficulty: "Beginner"
  },
  {
    id: "session-flaws",
    title: "Session Management Flaws",
    category: "Web App Vulns",
    tags: ["#session", "#auth", "#cookies", "#2026"],
    path: "pages/web/session-flaws.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "High",
    difficulty: "Beginner"
  },
  {
    id: "security-headers",
    title: "Security Headers & Clickjacking",
    category: "Web App Vulns",
    tags: ["#headers", "#clickjacking", "#csp", "#hsts", "#misconfig", "#2026"],
    path: "pages/web/security-headers.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "Medium",
    difficulty: "Beginner"
  },
  {
    id: "information-disclosure",
    title: "Information Disclosure: Exposed Files, Debug Pages & Errors",
    category: "Web App Vulns",
    tags: ["#information-disclosure", "#misconfig", "#recon", "#secrets", "#2026"],
    path: "pages/web/information-disclosure.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "High",
    difficulty: "Beginner"
  },
  {
    id: "open-redirect",
    title: "Open Redirect",
    category: "Web App Vulns",
    tags: ["#open-redirect", "#phishing", "#oauth", "#client-side", "#2026"],
    path: "pages/web/open-redirect.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "Medium",
    difficulty: "Beginner"
  },

  // ---------------- File Upload & Deserialization ----------------
  {
    id: "file-upload",
    title: "Insecure File Upload",
    category: "File Upload & Deserialization",
    tags: ["#file-upload", "#rce", "#owasp-top-10", "#2026"],
    path: "pages/files/file-upload.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "Critical",
    difficulty: "Intermediate"
  },
  {
    id: "deserialization",
    title: "Insecure Deserialization",
    category: "File Upload & Deserialization",
    tags: ["#deserialization", "#rce", "#owasp-top-10", "#2026"],
    path: "pages/files/deserialization.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "Critical",
    difficulty: "Advanced"
  },

  // ---------------- API Security ----------------
  {
    id: "jwt",
    title: "JWT Attacks",
    category: "API Security",
    tags: ["#jwt", "#auth", "#api", "#2026"],
    path: "pages/api/jwt.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "High",
    difficulty: "Intermediate"
  },
  {
    id: "graphql",
    title: "GraphQL Vulnerabilities",
    category: "API Security",
    tags: ["#graphql", "#api", "#2026"],
    path: "pages/api/graphql.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "Medium",
    difficulty: "Intermediate"
  },
  {
    id: "rest-api-flaws",
    title: "REST API Flaws",
    category: "API Security",
    tags: ["#api", "#bola", "#bfla", "#access-control", "#owasp-api-top-10", "#2026"],
    path: "pages/api/rest-api-flaws.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "High",
    difficulty: "Beginner"
  },
  {
    id: "bopla",
    title: "BOPLA: Mass Assignment & Excessive Data Exposure",
    category: "API Security",
    tags: ["#api", "#bopla", "#mass-assignment", "#data-exposure", "#owasp-api-top-10", "#2026"],
    path: "pages/api/bopla.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "High",
    difficulty: "Beginner"
  },

  // ---------------- AI & LLM Security ----------------
  {
    id: "prompt-injection",
    title: "Prompt Injection (LLM Apps)",
    category: "AI & LLM Security",
    tags: ["#ai", "#llm", "#prompt-injection", "#owasp-llm-top-10", "#2026"],
    path: "pages/ai/prompt-injection.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "High",
    difficulty: "Intermediate"
  },
  {
    id: "mcp-agent-security",
    title: "MCP & AI Agent Tool Security",
    category: "AI & LLM Security",
    tags: ["#ai", "#mcp", "#agents", "#supply-chain", "#2026"],
    path: "pages/ai/mcp-agent-security.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "Critical",
    difficulty: "Advanced"
  },

  // ---------------- Cloud / Misconfig ----------------
  {
    id: "aws-s3-iam",
    title: "AWS S3 & IAM Misconfigurations",
    category: "Cloud / Misconfig",
    tags: ["#cloud", "#aws", "#misconfig", "#2026"],
    path: "pages/cloud/aws-s3-iam.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "Critical",
    difficulty: "Intermediate"
  },
  {
    id: "subdomain-takeover",
    title: "Subdomain Takeover & Broken-Link Hijacking",
    category: "Cloud / Misconfig",
    tags: ["#subdomain-takeover", "#dns", "#cloud", "#misconfig", "#2026"],
    path: "pages/cloud/subdomain-takeover.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "High",
    difficulty: "Intermediate"
  },
  {
    id: "supabase-firebase",
    title: "Supabase & Firebase Misconfigurations",
    category: "Cloud / Misconfig",
    tags: ["#cloud", "#supabase", "#firebase", "#rls", "#misconfig", "#2026"],
    path: "pages/cloud/supabase-firebase.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "Critical",
    difficulty: "Beginner"
  },
  {
    id: "docker",
    title: "Docker Misconfigurations",
    category: "Cloud / Misconfig",
    tags: ["#cloud", "#docker", "#misconfig", "#2026"],
    path: "pages/cloud/docker.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "High",
    difficulty: "Intermediate"
  },
  {
    id: "kubernetes",
    title: "Kubernetes Misconfigurations",
    category: "Cloud / Misconfig",
    tags: ["#cloud", "#kubernetes", "#rbac", "#misconfig", "#2026"],
    path: "pages/cloud/kubernetes.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "High",
    difficulty: "Advanced"
  },

  // ---------------- Mobile ----------------
  {
    id: "insecure-storage",
    title: "Insecure Data Storage (Mobile)",
    category: "Mobile",
    tags: ["#mobile", "#owasp-mobile-top-10", "#2026"],
    path: "pages/mobile/insecure-storage.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "Medium",
    difficulty: "Beginner"
  },
  {
    id: "improper-platform-usage",
    title: "Improper Platform Usage (Mobile)",
    category: "Mobile",
    tags: ["#mobile", "#owasp-mobile-top-10", "#2026"],
    path: "pages/mobile/improper-platform-usage.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "Medium",
    difficulty: "Beginner"
  },

  // ---------------- Business Logic Flaws ----------------
  {
    id: "race-condition-exploits",
    title: "Race Condition Exploits",
    category: "Business Logic Flaws",
    tags: ["#business-logic", "#race-condition", "#toctou", "#2026"],
    path: "pages/logic/race-condition-exploits.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "High",
    difficulty: "Advanced"
  },
  {
    id: "price-manipulation",
    title: "Price Manipulation & Cart Tampering",
    category: "Business Logic Flaws",
    tags: ["#business-logic", "#idor", "#price-manipulation", "#2026"],
    path: "pages/logic/price-manipulation.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "Medium",
    difficulty: "Beginner"
  },
  {
    id: "business-constraints",
    title: "Business Constraint Bypass & Date Manipulation",
    category: "Business Logic Flaws",
    tags: ["#business-logic", "#limits", "#date-manipulation", "#owasp-api-top-10", "#2026"],
    path: "pages/logic/business-constraints.html",
    lastUpdated: "2026-11-30",
    status: "full",
    severity: "Medium",
    difficulty: "Intermediate"
  },

  // ---------------- CI/CD & Secrets Security ----------------
  {
    id: "exposed-secrets",
    title: "Exposed Secrets & Credential Leakage",
    category: "CI/CD & Secrets Security",
    tags: ["#cicd", "#secrets", "#git", "#2026"],
    path: "pages/cicd/exposed-secrets.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "Critical",
    difficulty: "Beginner"
  },
  {
    id: "pipeline-misconfig",
    title: "CI/CD Pipeline Misconfigurations",
    category: "CI/CD & Secrets Security",
    tags: ["#cicd", "#github-actions", "#misconfig", "#supply-chain", "#2026"],
    path: "pages/cicd/pipeline-misconfig.html",
    lastUpdated: "2026-11-29",
    status: "full",
    severity: "High",
    difficulty: "Intermediate"
  }
];

// Ordered list of categories, used to group the sidebar/cards consistently.
const CATEGORY_ORDER = [
  "Learning Path",
  "Web App Vulns",
  "File Upload & Deserialization",
  "API Security",
  "AI & LLM Security",
  "Cloud / Misconfig",
  "Mobile",
  "Business Logic Flaws",
  "CI/CD & Secrets Security"
];

// Export for environments that might load this as a module-ish script.
if (typeof window !== "undefined") {
  window.PAGES = PAGES;
  window.CATEGORY_ORDER = CATEGORY_ORDER;
}
