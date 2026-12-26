# CivicPulse AI — Testing & Verification Log

**Branch / Deployment Verified:** `main` (`https://vaibhuxd.github.io/CivicPulse-AI/`)  
**Verification Date:** 26 December 2026  
**Environment:** Windows (Node.js v24.18.0, Chromium desktop `1280x800` & mobile `390x844`)

> **Honesty Note:** Only tests actually executed on 26 December 2026 are marked **PASS**. Physical smartphone testing remains explicitly marked **PENDING** until performed on a real handset.

---

## 1. Automated Unit & Workflow Test Suite (`node --test`)

Command executed in `CivicPulse-AI/`:
```powershell
node --test tests\*.test.js
```

**Result:** **19 / 19 PASSED** (5 suites, 0 failed, 359 ms).

| Suite | Tests | Verified Behaviors | Result |
|---|---:|---|---|
| `tests/utils.test.js` | 5 | HTML escaping; strict raster Data URL allowlist blocking XSS & SVG; Unicode/Devanagari normalization preserving vowel marks; 500 rapid unique `CP-YYYYMMDD-XXXXXX` IDs; whitespace & length validation. | **PASS** |
| `tests/geo.test.js` | 3 | Latitude/longitude bounds & sanitization; Haversine distance calculation in meters; 200 m geospatial proximity duplicate detection across differing text descriptions. | **PASS** |
| `tests/duplicate.test.js` | 5 | Exact normalized matching; token-overlap matching; non-match on generic words (`Main Road` vs `Station Road`); Hindi/Devanagari non-collision (`तिलपता रोड` vs `दादरी बाजार`); `Resolved` exclusion & category boundaries. | **PASS** |
| `tests/storage.test.js` | 4 | Legacy v1 record migration + XSS photo stripping; malformed & non-array JSON corruption recovery; `QuotaExceededError` atomic rollback; status audit `history[]`, demo assignee queues, idempotent Tilapata sample data (3 pinned records), JSON export & safe JSON import. | **PASS** |
| `tests/workflow.test.js` | 2 | Full end-to-end citizen + reviewer lifecycle (`Submitted -> Under Review -> Assigned -> Resolved`); image MIME & 8 MB size checks blocking SVG. | **PASS** |

---

## 2. Live Deployed GitHub Pages Verification (`https://vaibhuxd.github.io/CivicPulse-AI/`)

Verified end-to-end against the live GitHub Pages deployment on **26 December 2026** with **0 JavaScript console errors**:

| # | Verification Scenario | Observed Live Evidence | Result |
|---|---|---|---|
| 1 | Live PWA load, manifest, SW & Leaflet picker | Loaded HTTP 200 (`1280x800`), 0 console errors; all 4 tabs rendered; `manifest.webmanifest` & `sw.js` served HTTP 200; `#pickerMap` rendered OpenStreetMap tiles centered near Tilapata / Dadri. | **PASS** |
| 2 | Tilapata sample dataset & Hotspot Map | Loaded 3 labelled `SAMPLE DATA` reports (`CP-SAMPLE-001`..`003`) with GPS coordinates; **Hotspot map** rendered 20 OSM tiles and 3 color-coded status markers. | **PASS** |
| 3 | Live map-pin submission & Reference ID | Dropped pin at `28.54213° N, 77.52798° E` on Dadri Bypass, submitted `Road damage` report -> generated `CP-20261226-JG8EJA` with pin coordinates saved. | **PASS** |
| 4 | Hotspot Map marker update | Switched to **Hotspot map** -> count updated to `Showing 4 pinned report(s)` with all 4 markers rendered cleanly. | **PASS** |
| 5 | Demo Reviewer Gate & Queue Assignment | Verified locked Reviewer Gate, unlocked with `CIVIC2026`, saw summary stats & storage meter (`5.6 KB / 5.00 MB`), updated `CP-20261226-JG8EJA` to `Assigned` / `Road Maintenance (Demo)` with note `"Verified live on GitHub Pages"`. | **PASS** |
| 6 | Reload persistence across live URL | Reloaded `https://vaibhuxd.github.io/CivicPulse-AI/` -> all 4 reports, `Assigned` status, queue assignment, reviewer note, and 4 map markers persisted cleanly. | **PASS** |

*(Additional Tier 1 checks verified on local HTTP server on 26 Dec 2026: empty/whitespace validation, photo Canvas EXIF-strip preview & Remove Photo, Hindi/Devanagari non-collision, fuzzy duplicate warning, and `390x844` mobile layout with 0 horizontal overflow.)*

---

## 3. Remaining Manual Checks (Pending Physical Device)

- [ ] Test **Add to Home Screen (PWA install)** and real smartphone camera JPEG upload (2–5 MB) on a physical Android phone over mobile data at `https://vaibhuxd.github.io/CivicPulse-AI/`.
- [ ] Test opt-in live device GPS outdoors in Tilapata / Dadri and verify pin accuracy.
