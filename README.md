# FOIS Rake Tracking Portal — ITMS Frontend POC

> **Live Interactive Demo:** [https://piyush-patole.github.io/FOIS-tracking-portal/](https://piyush-patole.github.io/FOIS-tracking-portal/)  
> **Project:** Integrated Transport Management System (ITMS) — Railway Rake Tracking  
> **Frontend Stack:** Angular 21 (Standalone, Zoneless) · TypeScript · Angular Material · SCSS · Leaflet  
> **Data Mode:** Clearly labeled **`SIMULATED DEMO`** dataset for safe stakeholder walkthroughs (ready to connect to the FastAPI + ULIP `FOIS/01` engine with zero UI changes).

---

## Executive Overview

This Proof of Concept (POC) delivers an **e-commerce-style railway freight tracking experience** inside the **HZL Integrated Transport Management System (ITMS)** using an **11-digit FNR (Freight Name Record)** as the tracking key.

It translates client business flows, operational requirements, and UI ideations into a responsive, accessible, production-grade **Angular 21** web application aligned directly with the live ITMS blue-to-green brand theme (`styles.scss`).

---

## Key Capabilities & Screens

| Screen | Route | Highlights |
|---|---|---|
| **Rake Tracking Management Dashboard** | `/#/rake-tracking` | 11-digit FNR validation & **Start Tracking**, duplicate active FNR guard, configurable active capacity banner (`50` default), 4 KPI cards (`Active Rakes`, `Completed`, `Last Sync`, `Poll Interval`), live search & status filters, pagination, and Excel/CSV export. |
| **Individual Rake Details** | `/#/rake-tracking/:fnr` | 5-card route summary, `Refresh Now`, `View on Map`, `Stop Tracking` (manual stop distinct from automatic `AR` arrival), `Export Excel`, sortable **Movement Observations** table, stoppage estimation caveat banner, **Detected Stoppages** table with confidence levels, and collapsible 6-stage evidence-based lifecycle tracker. |
| **Rake Location Map View** | `/#/rake-tracking/:fnr/map` | Interactive **Leaflet** map featuring **Swiggy/Instamart-style route highlighting** — solid **HZL Blue** (`#0063a7`) for covered segments and dashed **Grey** (`#94a3b8`) for upcoming segments — station hover tooltips, pulsing last-reported position pin, **Map / Satellite** toggle, zoom/recenter/fullscreen controls, FNR details side panel, graceful missing-coordinates state, and a prominent **"Last reported coordinate only, not live GPS."** notice. |
| **Configuration & Operations** | `/#/rake-tracking/configuration` | Admin-protected settings panel (`Global Poll Interval` & `Maximum Active FNRs` with validation and guard against lowering capacity below active count), 4-card **Operations Health** dashboard (`Scheduler Status`, `Active Tracking`, `FOIS API Last Success`, `Recent Failures`), and **Recent API Failures** audit table. |

---

## Frontend Engineering Highlights

- **Modern Angular 21 Architecture:** 100% standalone components, signal-driven reactive state (`signal`, `computed`), zoneless change detection, and `provideHttpClient(withFetch())`.
- **Clean Route Design:** Static routes (`configuration`) declared ahead of dynamic routes (`:fnr`), with `withHashLocation()` + GitHub Pages `404.html` fallback so deep links and page refreshes always resolve cleanly.
- **Faithful HZL ITMS Design System:** Built directly on the shared `styles.scss` tokens (`--hzl-primary: #0063a7`, `--hzl-secondary: #73bf44`, `Open Sans`, Angular Material theme) with responsive desktop-to-mobile layouts, pill gradient CTAs, and keyboard-accessible focus states.
- **Source Honesty & Resilience:** Every view clearly distinguishes **`SIMULATED DEMO`** data from live **`ULIP_FOIS_01`** feeds. Static deployments run seamlessly with zero failed network calls via environment-driven `fileReplacements`, while live API errors (e.g., `409` capacity reached, `422` invalid FNR, `403` admin required) are propagated transparently.
- **Zero-Database Ready & FastAPI Integration Contract:** Typed `TrackingApiService` mirrors the complete REST contract (`/api/tracking`, `/api/configuration`, `/api/operations/health`, `/api/operations/failures`, `/api/tracking/{fnr}/export`).

---

## Quick Walkthrough (Demo Data)

Try these pre-loaded **simulated** FNRs right in the live demo:

| Scenario | Input / Route | What You'll See |
|---|---|---|
| **In-transit rake (full details + route map)** | `26121801986` | 3 movement observations, 2 inferred stoppages (`Mendu`, `Khandwa`), covered blue + upcoming grey route on map (`NAGDA (NAD)`). |
| **Enroute rake** | `26121801987` | Active `KOTA (KOTA)` → `HZL (SIDING)` rake; great for testing **Stop Tracking** slot release. |
| **Completed rake** | `26121801988` | `REACHED AT DESTINATION` (`AR`), 100% covered route on map, **Stop Tracking** disabled. |
| **Stale data & timeout alert** | `26121801990` | Displays **Stale Data Warning** banner and ongoing stoppage; click **Refresh Now** to recover. |
| **Start a new FNR** | `26121802001` or `00000023000` | Validates 11 digits (preserving leading zeros) and adds a new active session. |
| **Duplicate FNR guard** | `26121801986` | Opens existing record instead of consuming a second capacity slot. |
| **Configuration validation** | Poll `30`, Max `60` (or try Max `1`) | Saves and updates KPIs globally; rejects lowering capacity below active count. |

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Run dev server (http://localhost:4200)
npm start

# 3. Production build (GitHub Pages bundle)
npx ng build --configuration production --base-href ./
```

---

## CI/CD — Automated GitHub Pages Deployment

This repository includes [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml):
1. Every push to `main` builds the Angular production bundle with `--base-href ./`.
2. Copies `index.html` → `404.html` and adds `.nojekyll`.
3. Publishes `dist/fois-tracking-portal/browser` directly to **GitHub Pages**.

---

## Disclaimer & Next Steps (Live Integration)

- **POC Demo Data:** The GitHub Pages deployment uses **synthetic, clearly labeled `SIMULATED` data** so stakeholders can explore workflows without exposing credentials or live railway records.
- **No Live GPS Claim:** Coordinates displayed represent the **last FOIS-reported station position**; route polylines connect station waypoints illustratively.
- **Backend Cutover:** Once the live ULIP `FOIS/01` login credential/network path (currently blocked on HTTP `412` outside Postman) is resolved, configure `apiBaseUrl` in `src/environments/environment.production.ts` and connect to the FastAPI tracking engine.
