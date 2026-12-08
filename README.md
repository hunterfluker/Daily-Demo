# Daily — Personal Health & Productivity Workspace (Interactive Demo)

A zero-dependency, single-file web application showcasing a cohesive personal health, productivity, and mini-arcade workspace built with vanilla HTML, CSS, and ES6+ JavaScript.

> **Demo Mode:** This public portfolio version runs 100% client-side with `localStorage` persistence and pre-seeded mock data so reviewers can explore every feature immediately—no backend setup or account creation required. The production personal deployment uses Firebase Auth + single-owner UID Firestore Security Rules.

## Demo Credentials

The sign-in screen includes side-by-side quick-fill cards for both auth flows:

| Role | Email | Password | Result |
| --- | --- | --- | --- |
| **Authorized Owner** | `demo@daily.app` | `pastel-owner-2026` | Grants full workspace access |
| **Unauthorized User** | `guest@example.com` | `wrong-account-403` | Triggers the **403 Access Denied** screen & simulated audit log |

## Modules Included

- **Overview Dashboard:** Live clock, daily KPI cards, quick-complete tasks with Undo, and pinned quote.
- **Tasks & Archive:** Priority & due-time task manager, Focus Mode, Undo toast, and Archive tab with a 7-day activity chart.
- **Medication Tracker:** Today's doses quick-check bar, monthly adherence calendar, on-time / early / late / PRN tracking, Manage Taken Dose modal, and Add Medication modal.
- **Medical Journal:** Structured provider visit notes (Questions, Symptoms, Updates, Action Items), printable serif clinical sheet, and archived visit history.
- **Sleep Suite:** One-click Sleep/Wake logging, custom **HiDPI Canvas** sleep duration trend chart (zero chart library dependencies), and monthly sleep calendar.
- **Streak Calendar:** Interactive monthly productivity calendar with streak calculation.
- **Quotes Keeper:** Search, Favorites filter, live font switcher, copy-to-clipboard, and add quote composer.
- **Mini Arcade:**
  - **Pastel Suika:** 60fps multi-substep 2D circle collision & merge physics across 11 pastel fruit tiers with rolling friction, danger line countdown, and Web Audio synth SFX.
  - **Pastel 2048:** Smooth persistent-ID tile animations, 20-step Undo (`Z`), endless mode, and keyboard/pointer swipe controls.
- **Command Palette (`Ctrl+K`):** Keyboard-first navigation and quick actions across the entire workspace.

## Engineering & Security Highlights

- **Zero frameworks / zero build pipeline:** Pure static `index.html`, `styles.css`, and `app.js`—deploys straight to Vercel with no build step.
- **Strict CSP (`script-src 'self'`):** Zero `'unsafe-inline'` for scripts, `connect-src 'none'`, `frame-ancestors 'none'`, HSTS, COOP/CORP, and locked-down `Permissions-Policy` in `vercel.json`.
- **XSS & Prototype-Pollution Resistant:** Safe `el()` DOM builder (zero `innerHTML` sinks, URL scheme allowlisting), prototype-stripping JSON reviver, and strict schema validation treating `localStorage` as untrusted input.
- **Honest Auth Architecture:** Closure-scoped demo auth state with workspace DOM unmounting when signed out/denied and brute-force cooldown—see [SECURITY.md](./SECURITY.md) for the full threat model & trust boundary.

## Deploying to Vercel

1. Push this folder (`daily-demo`) to a GitHub repository.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Leave **Framework Preset** as `Other`, **Build Command** empty, and **Output Directory** as `.` — then click **Deploy**.
