# Security Architecture & Threat Model

This document outlines the security controls implemented in `daily-demo` and explicitly defines the trust boundary between this static portfolio demo and the production personal deployment.

## 1. Trust Boundary (Honest Threat Model)

- **Static Portfolio Demo (this repo):** Runs 100% client-side with zero backend and pre-seeded synthetic data. Any client-side authentication gate in a static frontend is a **UI/UX demonstration**—a user with DevTools can always inspect or patch local JavaScript in their own browser.
- **Production Deployment:** Enforces authentication and data isolation **server-side** via Firebase Authentication ID tokens and Firestore Security Rules restricting every document under `users/{uid}/**` to a single allowlisted owner UID.

## 2. Implemented Client-Side & HTTP Controls

| Threat Class | Control Implemented |
| --- | --- |
| **Reflected / Stored / DOM XSS** | Zero `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval()`, `new Function()`, or inline HTML event handlers. All dynamic DOM nodes are built via a hardened `el()` helper using `textContent` and `addEventListener`, which also blocks string `on*` attributes and unsafe URL schemes (`javascript:`, `vbscript:`, protocol-relative `//`). |
| **Script Injection & Exfiltration** | Strict `Content-Security-Policy` in `vercel.json` and `<meta>`: `default-src 'none'; script-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`. Zero `'unsafe-inline'` for scripts; external JS/CSS/fetch exfiltration is blocked at the browser policy layer. |
| **Prototype Pollution & Storage Tampering** | `localStorage` is treated as untrusted input. `safeJsonParse()` uses a reviver stripping `__proto__`, `constructor`, and `prototype`, enforces a 2 MB payload cap, and passes all loaded state through `sanitizeWorkspaceData()` (strict types, regex date/time checks, enum allowlists, string length clamps, control-character stripping, array cardinality caps, and `Object.create(null)` maps). |
| **Session Storage Forgery & Unauthenticated DOM Leakage** | Demo auth state is held in a private `"use strict"` IIFE closure (not a forgeable `sessionStorage` flag). While signed out or on the `403 Access Denied` screen, the workspace and sidebar DOM are **unmounted** (`replaceChildren()`), not merely hidden via CSS. |
| **Brute-Force / Credential Stuffing UX** | Constant-time string comparison (`timingSafeEqual`) plus progressive lockout (5 failed attempts trigger a 15-second cooldown). |
| **Clickjacking / MIME Sniffing / Side-Channels** | `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security` (2-year HSTS), `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `Referrer-Policy: no-referrer`, and locked-down `Permissions-Policy`. |
