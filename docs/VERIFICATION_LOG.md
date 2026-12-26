# CivicPulse AI — Testing & Verification Log

**Branch Verified:** `tier1/stabilize-prototype`  
**Verification Date:** 26 December 2026  
**Environment:** Windows (Node.js v24.18.0, Python 3.14.6 static server `http://127.0.0.1:8765/`, Chromium browser engine)

> **Honesty Note:** Only tests actually executed on 26 December 2026 are marked **PASS**. Items requiring external devices or post-merge GitHub Pages deployment remain explicitly marked **PENDING** until run.

---

## 1. Automated Unit & Workflow Test Suite (`node --test`)

Command executed in `CivicPulse-AI/`:
```powershell
node --test tests\*.test.js
```

**Result:** **16 / 16 PASSED** (4 suites, 0 failed, 352 ms).

| Suite | Tests | Verified Behaviors | Result |
|---|---:|---|---|
| `tests/utils.test.js` | 5 | HTML escaping; strict raster Data URL allowlist blocking XSS & SVG; Unicode/Devanagari normalization preserving vowel marks; 500 rapid same-millisecond unique `CP-YYYYMMDD-XXXXXX` IDs; form validation rejecting whitespace-only inputs, invalid categories, and max-length overflow. | **PASS** |
| `tests/duplicate.test.js` | 5 | Exact normalized matching; token-overlap matching (`Roop Vaas Bypass, Tilapata` vs `Tilapata near Roop Vaas Bypass`); non-match on generic words (`Main Road` vs `Station Road`); Hindi/Devanagari non-collision (`तिलपता रोड` vs `दादरी बाजार`) + exact Hindi match; `Resolved` exclusion & category boundaries. | **PASS** |
| `tests/storage.test.js` | 4 | Legacy Stage-2 v1 record migration + XSS photo stripping; malformed & non-array JSON corruption recovery; `QuotaExceededError` atomic rollback; status transition audit `history[]` + reviewer notes + idempotent sample data loading + JSON export + clear. | **PASS** |
| `tests/workflow.test.js` | 2 | Full end-to-end citizen + reviewer lifecycle (submit -> duplicate persistence -> `Submitted -> Under Review -> Assigned -> Resolved` -> resolved non-duplicate); image MIME & 8 MB size validation rejecting SVG and empty/oversized files. | **PASS** |

---

## 2. Live Browser End-to-End Verification (`http://127.0.0.1:8765/`)

Verified interactively in Chromium on 26 December 2026 with **0 JavaScript console errors** and **0 layout overflows**:

| # | Verification Scenario | Observed Evidence | Result |
|---|---|---|---|
| 1 | Initial load, disclosure & accessible tabs | Loaded HTTP 200; navy brand header, yellow prototype disclosure banner, and 3 ARIA tabs (`Report issue`, `My reports`, `Reviewer console`) rendered with 0 console errors. | **PASS** |
| 2 | Required-field & whitespace validation | Empty submit and spaces-only (`"     "`) description/location both blocked submission and rendered explicit red validation list; 0 records created. | **PASS** |
| 3 | Photo preview, EXIF-strip processing & Remove photo | Uploaded synthetic `test_road.png` (226 B); preview rendered with local EXIF-strip caption and `Remove photo` button; clicking `Remove photo` cleared preview; re-uploading restored preview. | **PASS** |
| 4 | Valid report submission & Reference ID | Submitted `Road damage` at `Tilapata near Roop Vaas Bypass` with photo -> generated `CP-20261226-6EA9XE`; confirmation banner + `Copy ID` button shown; tab counts updated to `1`. | **PASS** |
| 5 | Possible-duplicate heuristic warning | Submitted `Road damage` at `Roop Vaas Bypass, Tilapata` -> generated `CP-20261226-5DDRWM` + amber warning referencing `CP-20261226-6EA9XE` (`100% token match`). | **PASS** |
| 6 | Hindi/Devanagari non-collision | Submitted `Streetlight issue` at `तिलपता रोड` (`CP-20261226-5HHWLT`) and `दादरी बाजार` (`CP-20261226-F99ZTF`); second report triggered **no** false duplicate warning. | **PASS** |
| 7 | My Reports, Reviewer Console status update & audit history | Verified all 4 reports, photo display, and duplicate badge on `CP-20261226-5DDRWM`. Updated `CP-20261226-6EA9XE` to `Assigned` with note `"Verified pothole photo; assigned for inspection"`; confirmed `My reports` reflected `Assigned` badge, reviewer note, and `Status history (2)`. | **PASS** |
| 8 | Reload persistence & mobile viewport responsiveness | Reloaded `http://127.0.0.1:8765/` -> all 4 reports, photo, reviewer note, and `Assigned` status persisted from `localStorage`. Checked `390x844` mobile viewport across all 3 tabs -> `0` clipped or overflowing elements. | **PASS** |

---

## 3. Remaining Manual Checks (Pending User / Post-Merge)

- [ ] Merge `tier1/stabilize-prototype` into `main` and re-verify live URL `https://vaibhuxd.github.io/CivicPulse-AI/` on desktop and a physical Android smartphone.
- [ ] Test direct `file://` opening of `index.html` by double-clicking from Windows Explorer.
- [ ] Test real smartphone camera JPEG (2–5 MB) upload & Canvas resize compression on a physical phone.
