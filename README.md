# CivicPulse AI
### Mobile-First Civic Issue Reporting, GPS & Hotspot Map PWA — SEVA FIRST Innovation Challenge 2026 (REG-004)

**Participant:** Vaibhav Shishodia (Individual / Solo), GR Global Academy (Class XI)  
**Track:** School & Vocational | **Challenge:** SEVA FIRST Innovation Challenge 2026, Delhi Technological University (DTU)  
**Stage Status:** Screening Round cleared — listed as **Recommended** (School Category, #2 of 21 teams) in the DTU notice dated 12 December 2026.  
**Live Deployed Prototype (PWA):** https://vaibhuxd.github.io/CivicPulse-AI/  
**Source Repository:** https://github.com/vaibhuxd/CivicPulse-AI

---

## 1. What CivicPulse AI Is

CivicPulse AI is an installable mobile-first Progressive Web App (PWA) prototype designed to help residents document everyday civic infrastructure hazards—such as **damaged roads, waterlogging, overflowing drains/sewers, and streetlight issues**—pin locations on an interactive map, detect potential duplicates, and monitor case updates transparently.

> **Technical Honesty Notice:** This live GitHub Pages deployment delivers the **Tier 1 + Tier 2 Local PWA Prototype** (installable PWA, opt-in GPS & OpenStreetMap Leaflet map, geospatial + Unicode duplicate heuristic, local photo compression with EXIF stripping, and a structured browser-local database with a simulated reviewer gate). It does **not** yet sync across devices via a remote server, run production AI image models, enforce server-side authentication, or notify municipal authorities.

---

## 2. Implemented Capabilities vs. Future Roadmap

| Capability | Status | Verified Implementation Details |
|---|---|---|
| **Mobile-first Installable PWA** | **Implemented** | `manifest.webmanifest`, 192px/512px icons, `sw.js` offline app-shell caching, and an in-header **Install App** prompt on supported browsers. |
| **Citizen Issue Form & Accessibility** | **Implemented** | 5 civic categories, required/whitespace validation, character counters (`500` / `160`), ARIA tabs (`role="tablist"` + keyboard navigation), `<label for>` bindings, and responsive mobile layout. |
| **Opt-in GPS & Interactive Leaflet Pin Picker** | **Implemented** | Browser Geolocation API ("Use my GPS location" with explicit opt-in) + clickable OpenStreetMap/Leaflet map centered near Tilapata / Roop Vaas Bypass, Dadri (`28.538° N, 77.528° E`), with manual-only fallback. |
| **Civic Hotspot Map (OpenStreetMap + Leaflet)** | **Implemented** | Single-page **Hotspot map** tab plotting pinned reports color-coded by status (`Submitted`, `Under Review`, `Assigned`, `Resolved`), rich info popups, and translucent 200 m cluster rings for active recurring areas. |
| **Photo Compression & Automatic EXIF Stripping** | **Implemented** | Accepts JPEG/PNG/WebP/GIF up to 8 MB; resizes locally via HTML5 Canvas (max 960 px JPEG), automatically stripping camera EXIF metadata; blocks SVG/XSS payloads; includes **Remove photo**. |
| **Collision-Resistant Reference IDs** | **Implemented** | Generates unique `CP-YYYYMMDD-XXXXXX` IDs via `crypto.getRandomValues` with one-click **Copy ID**. |
| **Rule-Based Text + Geospatial Duplicate Heuristic** | **Implemented** | Combines exact Unicode-normalized text (English, Hinglish & Hindi/Devanagari `\p{L}\p{M}\p{N}`), Jaccard token overlap, and Haversine GPS proximity (`<= 200 m`) on active (non-`Resolved`) same-category reports. Persists flags for human verification. |
| **Local Simulated Database & Demo Reviewer Gate** | **Implemented** | Structured `localStorage` data store (`civicpulse_stage2_v1`, backward-compatible migration), demo Reviewer gate (`CIVIC2026` workflow simulation), status progression (`Submitted → Under Review → Assigned → Resolved`), demo assignment queues, reviewer notes, timestamped audit `history[]`, Tilapata sample dataset, JSON export & import, storage usage meter, and confirmed reset. |
| **Location-Verified Fix Closure & Automated Road Visual Check** | **Implemented (Local Sim)** | Blocks dropdown-only `Resolved` closure; issues a 5-min same-device capture challenge; supports live camera capture (`getUserMedia`) + fallback; enforces Option 1 GPS tolerances (`≤ 5 m` strict pass, `5–10 m` `Pending Audit` supervisor check, `> 10 m` reject); runs client-side `SHA-256` + `dHash` photo replay & raw AI-generator/C2PA header screening plus deterministic Canvas Before/After background similarity & road-surface change analysis (`js/vision.js`, rejecting blank/dark, unchanged, or different-road photos); moves verified closures into a separate **Resolved** section with side-by-side Before/After dossiers under `reference_id`; preloads 4 clearly labelled Tilapata demo reports on first visit. |
| **Automated Unit & Lifecycle Test Suite** | **Implemented** | **27 / 27** zero-dependency Node tests (`node --test tests/*.test.js`, 7 suites) + dated browser QA log (`docs/VERIFICATION_LOG.md`). |
| **Remote Cloud Database & Server-Side Auth (RBAC)** | **Planned (Next Cloud Increment)** | Multi-device synchronization, server-enforced Reviewer authentication, and cloud object storage. |
| **Evaluated Server-Side Deep-Learning AI Road Verification** | **Planned (Tier 3 Research)** | Server-side 5-stage neural vision pipeline (YOLOv11-Seg + DINOv2 + LightGlue RANSAC + VLM) & category/severity scoring with deterministic rule-based fallback and published accuracy metrics (`docs/AI_ROAD_VERIFICATION_ARCHITECTURE.md`). |
| **Direct Municipal / Government Integration** | **Not Started** | Deferred until a formal civic/municipal pilot partner is established. |

---

## 3. Repository Structure

```text
CivicPulse-AI/
├── index.html                        # Single-page accessible PWA (4 tabs: Report, My Reports, Hotspot Map, Reviewer Console)
├── styles.css                        # Mobile-first responsive CSS preserving CivicPulse navy/teal brand palette
├── manifest.webmanifest              # PWA install metadata
├── sw.js                             # Offline app-shell Service Worker
├── icons/                            # 192px, 512px PNG & scalable SVG app icons
├── js/
│   ├── constants.js                  # Taxonomy, statuses, demo queues, limits, Tilapata sample dataset
│   ├── utils.js                      # Escaping, raster Data URL sanitizer, Unicode normalizer, IDs, validation
│   ├── geo.js                        # Coordinate validation, Haversine distance, Browser Geolocation wrapper
│   ├── verify.js                     # Same-device challenge, Option 1 5m/10m GPS policy & AI-photo/replay screening
│   ├── vision.js                     # Client-side Canvas visual quality, static-background match & road-change engine
│   ├── duplicate.js                  # Rule-based exact + 200 m GPS proximity + Jaccard token duplicate check
│   ├── media.js                      # Image type/size check + local Canvas resize, visual signature & EXIF stripping
│   ├── storage.js                    # Local browser database layer, v1 migration, audit history, JSON export/import
│   ├── map.js                        # Leaflet / OpenStreetMap pin picker & Hotspot Map with offline fallback
│   └── app.js                        # Accessible tab controller, Active/Resolved split views, demo reviewer gate & UI
├── tests/                            # 27 automated Node unit & lifecycle tests (zero external packages)
│   ├── utils.test.js
│   ├── geo.test.js
│   ├── verify.test.js
│   ├── vision.test.js
│   ├── duplicate.test.js
│   ├── storage.test.js
│   └── workflow.test.js
├── docs/
│   ├── PROJECT_AUDIT.md              # Full handover audit, version map, consistency matrix & roadmap
│   ├── DATA_SCHEMA_AND_PRIVACY.md    # Formal report schema, geospatial rules & privacy specification
│   ├── LOCATION_VERIFIED_REVIEW_ARCHITECTURE.md # Target Tier 3+ municipal verification architecture blueprint
│   ├── AI_ROAD_VERIFICATION_ARCHITECTURE.md     # Target Tier 3+ 5-stage AI road issue verification architecture
│   └── VERIFICATION_LOG.md           # Dated automated & live browser QA evidence log
├── LICENSE                           # MIT License
└── README.md
```

---

## 4. Run Locally, Test & Deploy

### A. Run Locally (Zero Build, Zero npm Dependencies)
- **Local HTTP server (recommended — enables Service Worker & PWA features):**
  ```powershell
  python -m http.server 8765 --bind 127.0.0.1
  ```
  Open `http://127.0.0.1:8765/`.
- **Direct file preview:** Double-clicking `index.html` works in modern browsers (`file://` mode disables Service Worker automatically while preserving form, local database, and validation features).

### B. Run Automated Tests
Requires Node.js 18+ (verified on Node v24.18.0):
```powershell
node --test tests/*.test.js
```

### C. Deploy on GitHub Pages
Push to `main` on `vaibhuxd/CivicPulse-AI`. GitHub Pages publishes `/ (root)` directly to https://vaibhuxd.github.io/CivicPulse-AI/.

---

## 5. Field Research Context & Evidence Integrity

Problem framing is grounded in applicant-documented observations around **Tilapata, near Roop Vaas Bypass and All India Container Depot, Dadri, Uttar Pradesh** (10 October 2026 field survey). Documented concerns include road surface damage, standing water/waterlogging, overflowing drains/sewers, and street-lighting concerns, along with informal feedback from a local fruit vendor and a dhaba owner.

- These are **preliminary field observations and informal reports**, not an official municipal audit.
- The applicant-reported estimate of approximately three road accidents per day is **unverified** and must not be presented as an official statistic.
- Affected population totals have not yet been quantified.

---

## 6. Proposed Budget & 75-Day Development Plan

### Proposed 75-Day Development Budget (Planning Estimate — Not Actual Spend)

| Work Item | Scope | Estimate |
|---|---|---:|
| App prototype & core screens | Citizen reporting flow, PWA screens, map views, reviewer console | ₹10,000 |
| Database, hosting & mapping | Small pilot hosting/database and mapping allowance | ₹3,000 |
| AI/API classification & duplicate testing | Limited API evaluation budget with rule-based fallback | ₹4,000 |
| Field validation & user testing | Safe local walkthroughs, travel, and feedback collection | ₹3,000 |
| Security, privacy & reliability checks | Validation, access separation, and automated/manual QA | ₹2,000 |
| Documentation, deployment & contingency | Technical dossier, pitch packaging, and minor contingency | ₹2,000 |
| **Total Proposed Project Budget** | **Planning estimate (not unit production cost)** | **₹24,000** |

*Unit production cost remains undetermined until pilot usage, hosting volume, and support assumptions are measured.*

### 75-Day Milestone Tracker (Stage-2 Canonical 7-Block Schedule)

| Period | Planned Work | Status (26 Dec 2026) |
|---|---|---|
| Days 1–10 | Requirements, user flow, taxonomy, privacy & data schema | **Completed** (`docs/DATA_SCHEMA_AND_PRIVACY.md`) |
| Days 11–25 | Citizen report form, validation, GPS/map pin & local DB | **Completed & Verified** (`docs/VERIFICATION_LOG.md`) |
| Days 26–40 | My Reports, Hotspot Map, Reviewer gate & audit history | **Completed & Verified** |
| Days 41–50 | Category suggestions & duplicate-candidate heuristic | **Partially Completed** (Unicode + 200 m GPS proximity duplicate heuristic verified; AI category model planned for Tier 3) |
| Days 51–60 | Cloud sync, server RBAC, error states & privacy checks | **In Progress** (Client XSS/EXIF/storage hardening & demo gate complete; remote cloud sync planned) |
| Days 61–70 | Safe daytime Tilapata walkthroughs & usability refinement | **Planned** |
| Days 71–75 | Demo freeze, evidence capture, updated deck, PDF & pitch video | **In Progress** (Targeting verified TRL 3 PoC) |

---

## 7. Solo Project Responsibilities

Vaibhav Shishodia is the sole participant and project lead across all six functions: (1) Product management & architecture, (2) App/PWA development, (3) Database & workflow engineering, (4) AI/data-processing research, (5) Testing & QA, and (6) Field research, documentation & presentation.

---

## License

MIT License — see [LICENSE](LICENSE).
