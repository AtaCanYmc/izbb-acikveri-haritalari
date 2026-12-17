# Security Policy

## Supported Versions

Only the latest release deployed on the `main` branch receives active security patches.

| Version | Supported | Notes |
| --- | --- | --- |
| `main` (Latest) | Yes | Actively maintained with security and dependency updates |
| `< 1.0.0` | No | Legacy preview tags. Upgrade to the latest commit on `main` |

---

## Reporting a Vulnerability

If you discover a security vulnerability in this project, please do not disclose it publicly in an open issue or discussion forum.

### Reporting Procedure

1. Submit a private vulnerability advisory through GitHub:
   [Report a Vulnerability](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/security/advisories/new)
2. If GitHub Security Advisories is unavailable, contact the project maintainer directly via GitHub profile: [@AtaCanYmc](https://github.com/AtaCanYmc).

### Required Details

Please provide the following information in your advisory:
- Description of the vulnerability and its potential impact.
- Exact reproduction steps or proof-of-concept code.
- Specific files, dependencies, or endpoints affected.
- Suggested remediation or workaround if known.

---

## Security Controls & Headers

- **Dependency Auditing:** CI runs `npm audit --audit-level=high` on every push and pull request, alongside automated Dependabot security updates.
- **External Link Hygiene:** All `target="_blank"` anchors across source components and HTML exports enforce `rel="noopener noreferrer"` and URL protocol validation (`sanitizeUrl`), verified by an automated static audit test (`src/utils/securityAudit.test.ts`).
- **Referrer Policy:** `index.html` sets `<meta name="referrer" content="strict-origin-when-cross-origin" />`.
- **Recommended Content Security Policy (CSP) for Custom Reverse Proxies / CDNs:**
  - `default-src 'self'`
  - `script-src 'self' https://plausible.io`
  - `style-src 'self' 'unsafe-inline'`
  - `img-src 'self' data: blob: https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com https://tiles.openfreemap.org`
  - `connect-src 'self' https://openapi.izmir.bel.tr https://acikveri.bizizmir.com https://tiles.openfreemap.org https://plausible.io`
  - `worker-src 'self' blob:`
  - `object-src 'none'; base-uri 'self'; frame-ancestors 'none'`

### Response SLA

- **Initial Response:** Within 48 hours of report receipt.
- **Triage & Status Update:** Within 5 business days with an assessment and estimated remediation timeline.
- **Public Disclosure:** Coordinated only after a patched release is published and deployed.
