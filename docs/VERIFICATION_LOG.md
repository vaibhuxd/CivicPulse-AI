# CivicPulse AI — Testing & Verification Log

**Branch / Deployment Verified:** `main` (`https://vaibhuxd.github.io/CivicPulse-AI/`)  
**Latest Verification Date:** 27 December 2026  
**Environment:** Windows (Node.js v24.18.0, Chromium desktop `1280x860` & mobile `390x844`)

> **Honesty Note:** Only tests actually executed are marked **PASS**. Physical smartphone outdoor GPS & PWA home-screen install checks remain explicitly marked **PENDING** until performed on a real handset.

---

## 1. Automated Unit & Lifecycle Test Suite (`node --test`)

Command executed in `CivicPulse-AI/`:
```powershell
node --test tests\*.test.js
```

**Result:** **27 / 27 PASSED** (7 suites, 0 failed, 407 ms).

| Suite | Tests | Verified Behaviors | Result |
|---|---:|---|---|
| `tests/utils.test.js` | 5 | HTML escaping; strict raster Data URL allowlist blocking XSS & SVG; Unicode/Devanagari normalization preserving vowel marks; 500 rapid unique `CP-YYYYMMDD-XXXXXX` IDs; whitespace & length validation. | **PASS** |
| `tests/geo.test.js` | 3 | Latitude/longitude bounds & sanitization; Haversine distance calculation in meters; 200 m geospatial proximity duplicate detection across differing text descriptions. | **PASS** |
| `tests/verify.test.js` | 4 | Option 1 two-band GPS tolerance (`<= 5 m` `STRICT_PASS`, `5–10 m` `GRAY_ZONE` -> `Pending Audit`, `> 10 m` `REJECTED`); same-device single-use 5-min challenge binding; AI-generator/C2PA header marker scan & photo replay hash detection; hard block on dropdown-only `Resolved` closure & supervisor approve/reject flow. | **PASS** |
| `tests/vision.test.js` | 4 | Stage 1 dark/blank image rejection (`INVALID_LOW_QUALITY`); unchanged/identical photo rejection (`NOT_FIXED_UNCHANGED`); different-road background rejection (`INVALID_DIFFERENT_ROAD`); same-road repaired surface verification (`VERIFIED_FIXED`). | **PASS** |
| `tests/duplicate.test.js` | 5 | Exact normalized matching; token-overlap matching; non-match on generic words; Hindi/Devanagari non-collision (`तिलपता रोड` vs `दादरी बाजार`); `Resolved` exclusion & category boundaries. | **PASS** |
| `tests/storage.test.js` | 4 | Legacy v1 record migration + XSS photo stripping; malformed & non-array JSON corruption recovery; `QuotaExceededError` atomic rollback; status audit `history[]`, demo queues, idempotent Tilapata samples, JSON export & safe import. | **PASS** |
| `tests/workflow.test.js` | 2 | Full end-to-end citizen -> office triage -> verified on-site fix closure (`<= 5 m` -> `Resolved`) lifecycle; image MIME & 8 MB size checks blocking SVG. | **PASS** |

---

## 2. Live Deployed GitHub Pages Verification (`https://vaibhuxd.github.io/CivicPulse-AI/`)

### A. Automated Road Vision, Separated Resolved Sections & Preloaded Demo QA (27 December 2026 — 0 Console Errors)

| # | Verification Scenario | Observed Live Evidence (`1280x800`, commit `c7b9c57`) | Result |
|---|---|---|---|
| 1 | Auto-Preloaded Tilapata Demo Split & Hotspot Map | Verified `js/vision.js` loaded (`HTTP 200`); `My reports` preloaded `Active issues 3` (`CP-SAMPLE-001`..`003`) and separate `Resolved issues 1` (`CP-SAMPLE-004`); Hotspot Map rendered 21 OpenStreetMap tiles and 4 markers. | **PASS** |
| 2 | Citizen Submission & Blocked Status-Only Closure | Submitted `Road damage` report `CP-20261227-JF3JGY` with pinned coords (`28.53887° N, 77.52569° E`) and `broken_road_before.png` (`27.1 KB, EXIF stripped, SHA-256: 94af12086f`). Selecting `Resolved` + `Save triage` blocked cleanly with policy alert. | **PASS** |
| 3 | Wrong-Road Background Rejection | Attached `other_road_wrong.png` + `2.8 m` (`STRICT_PASS`) in `Verify Fix On-Site` -> displayed `INVALID_DIFFERENT_ROAD` (`24%` background match) and blocked submission (`Verification blocked: background scene (24% match) does not match the original road context`). | **PASS** |
| 4 | Unchanged / Recycled Photo Rejection | Attached `broken_road_before.png` -> displayed `NOT_FIXED_UNCHANGED` + `HOLD_FOR_AUDIT (82% risk)` + duplicate replay hit matching `CP-20261227-JF3JGY (original)` and blocked closure. | **PASS** |
| 5 | Same-Road Repaired Verification & Separated Resolved Persistence | Attached `fixed_road_after.png` + `2.8 m` (`STRICT_PASS`) -> displayed `VERIFIED_FIXED` (`100%` background match, `84%` road-region delta, texture smoothed by `27.59`) + `PASS (27% risk)`. Clicking `Run AI Assessment & Submit Fix` transitioned `CP-20261227-JF3JGY` to `Resolved`, moved it immediately into `Resolved archive 2`, and persisted its full Before/After dossier (`DEV-Z5T7S9Q7`, `SHA-256: bdb224c278b0`) across full reload with 0 console errors. | **PASS** |

### B. Earlier Location-Verified Fix Closure & Supervisor Spot-Check QA (27 December 2026 — 0 Console Errors)

| # | Verification Scenario | Observed Live Evidence (`1280x860`) | Result |
|---|---|---|---|
| 1 | Samples, Reviewer Unlock & Summary Tiles | Loaded Tilapata samples (`CP-SAMPLE-001`..`003`); unlocked Reviewer Console (`DEV-Z5T7S9Q7`); confirmed `Pending Audit` and `Resolved` stats tiles with 0 console errors. | **PASS** |
| 2 | Blocked Status-Only Closure | Selected `Resolved` on `CP-SAMPLE-002` and clicked `Save triage` -> blocked cleanly with policy banner (*"Status-only closure is blocked..."*); status unchanged. | **PASS** |
| 3 | Same-Device Challenge & AI-Photo Screen | Opened `Verify Fix On-Site` -> issued single-use `CHL-QJZT3JK8` bound to `DEV-Z5T7S9Q7`; attached `fixed_dry_road.png` -> rendered preview (`1.7 KB, EXIF stripped`) and AI-Photo screen (`PASS · 27% risk`, `SHA-256: 1f43ae76fe56`, no replay/AI tags). | **PASS** |
| 4 | Option 1 GPS Bands (`> 10 m` Reject & `5–10 m` Pending Audit) | `24 m` rejected cleanly (`HTTP`-equivalent block); `7.3 m` (`GRAY_ZONE`) routed `CP-SAMPLE-002` to `Pending Audit` with side-by-side Before/After dossier and Supervisor Spot-Check bar. | **PASS** |
| 5 | Supervisor Approval & Reload Persistence | Clicked `Approve Fix -> Resolved` -> transitioned to `Resolved`; reloaded `https://vaibhuxd.github.io/CivicPulse-AI/` -> full Before/After dossier (`7.3 m`, `PASS 27%`, device ID, SHA-256, fix photo) persisted cleanly in `My reports`. | **PASS** |

### B. Prior Tier 1 & Tier 2 Live QA (26 December 2026 — 0 Console Errors)
- Verified live PWA manifest & Service Worker serving HTTP 200, Leaflet/OpenStreetMap pin picker & Hotspot Map rendering 20+ Dadri/Tilapata tiles, live map-pin submission (`CP-20261226-JG8EJA`), Hindi/Devanagari non-collision, whitespace validation, and `390x844` mobile layout with 0 horizontal overflow.

---

## 3. Remaining Manual Checks (Pending Physical Device)

- [ ] Test **Add to Home Screen (PWA install)** and real smartphone rear camera (`LIVE_CAMERA`) capture + outdoor GPS accuracy in Tilapata / Dadri on a physical Android phone.
