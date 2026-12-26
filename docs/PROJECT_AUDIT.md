# CivicPulse AI — Comprehensive Project Audit & Phased Development Strategy

**Audit Date:** 26 December 2026  
**Project:** CivicPulse AI — SEVA FIRST Innovation Challenge 2026 (RYIC), Delhi Technological University (DTU)  
**Participant:** Vaibhav Shishodia (Individual / Solo), GR Global Academy (Class XI), School & Vocational Track  
**Problem Statement:** REG-004 — Local / City & Urban Problems  
**Workspace Audited:** `C:/Users/Student/Downloads/CIVICPULSEAI` *(verified unmodified during audit)*

> [!IMPORTANT]
> **Audit Integrity & Verification Scope**
> Every file in the workspace root (5 files), every file inside [CivicPulse_AI_AntiGravity_Complete_Handover (13).zip](file:///C:/Users/Student/Downloads/CIVICPULSEAI/CivicPulse_AI_AntiGravity_Complete_Handover%20(13).zip) (41 files across 8 folders), all 3 nested `.zip` archives, the live GitHub Pages deployment, the public GitHub repository, and the Google Drive pitch link were inspected directly. All technical claims below are grounded in actual source code and verified artifacts.

---

## 1. Executive Summary & Live Artifact Verification

CivicPulse AI has cleared the Screening Round of the SEVA FIRST Innovation Challenge 2026 under REG-004. The supplied DTU notice (`06_SELECTION_NOTICE/image.webp`, dated **12 December 2026**) lists **CivicPulse AI** (Institution: `GR GLOBAL ACADEMY`, Team Leader: `vaibhav shishodia`) as **Row #2 of 21 teams** under **A. School Category** with decision **Recommended** (part of 96 teams advancing to mentoring and prototype-development sessions). This is a screening recommendation for the next stage, not a final challenge victory.

### Verified Live Links

| Asset | URL | Verification Result (26 Dec 2026) |
|---|---|---|
| **Live Prototype** | https://vaibhuxd.github.io/CivicPulse-AI/ | **HTTP 200 OK**, 6,315 bytes, SHA-256 `4D2A3FFE193C`. **100% byte-identical** to `CivicPulse_AI_SCREEN2_Working_Prototype.html` and `index.html` in the handover ZIPs. |
| **Source Repository** | https://github.com/vaibhuxd/CivicPulse-AI | **Public repo**, default branch `main`, GitHub Pages enabled, MIT License (`Copyright (c) 2026 Vaibhuxd`). 2 commits (`2e85bb3`, `c7d931e` on 3 Nov 2026). Contains `LICENSE`, `README.md` (byte-identical `D46BD8FB43B2` to handover), and `index.html`. |
| **Stage-2 Pitch Video** | https://drive.google.com/file/d/1BeqwCOqukB0wfnojvjk1qtNPeaY36xdV/view?usp=sharing | **HTTP 200 OK**, publicly accessible without sign-in (`Anyone with link` confirmed). File title on Drive: `Civic Issue Tracking.mp4` (97.43s, 1920×1080 per handover metadata). |
| **VideoGen Project** | https://app.videogen.io/project/0b629ae3-6680-4029-915d-be2d53e033b4 | Editable source link recorded; requires account login (not inspected). |
| **Challenge Portal** | https://sewafirstryic.dtu.ac.in/ | Official challenge portal reference. |

### Overall Assessment

- **What is strong:** The project has genuine local field motivation (Tilapata, Dadri), an unusually disciplined habit of distinguishing observed facts from unverified community reports in its latest documents, a working zero-dependency live prototype that demonstrates the core report → track → review → duplicate-warning loop, and an active public GitHub Pages deployment.
- **What needs immediate attention:**
  1. **Source-code defects** in the live 12-line minified `index.html` (an unescaped `r.photo` XSS vector, a non-ASCII duplicate-normalization bug that breaks Hindi/Devanagari locations, missing `<label for>` accessibility bindings, rapid `localStorage` quota exhaustion with photos, unrendered `created` timestamps, and zero automated tests).
  2. **Document fragmentation & contradictions** across 41 handover files (three conflicting budget breakdowns, two conflicting 75-day milestone structures, conflicting platform claims between "Android-only mobile app" vs "cross-platform" vs "web dashboard", one field PDF dropping the "unverified" caveat on accident counts, and five byte-identical duplicates across active and archive folders).
  3. **Architectural maturity gap** between the browser-local PoC (TRL 2 → approaching TRL 3) and a credible multi-user civic platform with separated citizen/reviewer roles, persistent cloud storage, opt-in geolocation, and evaluated AI assistance.

---

## 2. Complete File Inventory & Source-of-Truth Version Map

### 2.1 Workspace Root Files (`C:/Users/Student/Downloads/CIVICPULSEAI/`)

| File | Size | SHA-256 (12) | Status & Relationship |
|---|---:|---|---|
| [ANTIGRAVITY_MASTER_PROMPT.md](file:///C:/Users/Student/Downloads/CIVICPULSEAI/ANTIGRAVITY_MASTER_PROMPT.md) | 8,553 B | `30BE3B0D19BD` | **Current.** Byte-identical to `00_START_HERE/ANTIGRAVITY_MASTER_PROMPT.md`. Operational brief & truth boundaries. |
| [FILE_MANIFEST.md](file:///C:/Users/Student/Downloads/CIVICPULSEAI/FILE_MANIFEST.md) | 3,417 B | `952123401824` | **Current (minor omission).** Byte-identical to `00_START_HERE/FILE_MANIFEST.md`. Lists 40 of 41 archive files (omits itself). |
| [LIVE_LINKS.md](file:///C:/Users/Student/Downloads/CIVICPULSEAI/LIVE_LINKS.md) | 672 B | `7C081CF5AB8E` | **Current.** Byte-identical to `00_START_HERE/LIVE_LINKS.md`. Live URLs & access notes. |
| [PROJECT_SUMMARY.md](file:///C:/Users/Student/Downloads/CIVICPULSEAI/PROJECT_SUMMARY.md) | 3,075 B | `D3B7B93FAAA5` | **Current.** Byte-identical to `00_START_HERE/PROJECT_SUMMARY.md`. Concise executive baseline. |
| [CivicPulse_AI_AntiGravity_Complete_Handover (13).zip](file:///C:/Users/Student/Downloads/CIVICPULSEAI/CivicPulse_AI_AntiGravity_Complete_Handover%20(13).zip) | 31,834,879 B | `3240DDB9FB06` | **Master Archive.** Contains all 41 project files under `CivicPulse_AI_AntiGravity_Handover/`. |

### 2.2 Complete Handover Archive Inventory (41 Files + 3 Nested ZIPs)

Legend — **Scope:** `Impl` = describes/is implemented code; `Prop` = proposed/planned features; `Mix` = clearly separates both; `Evid` = field/selection evidence. **Version:** `CURRENT` = authoritative source of truth; `SUPERSEDED` = historical draft/earlier stage; `DUPLICATE` = byte-identical copy of another file; `TEMPLATE` = blank official template.

#### `00_START_HERE/` (5 files)
| File | Size | SHA-256 | Version | Scope | Contents & Technical Value |
|---|---:|---|---|---|---|
| `README.md` | 4,022 B | `80BB8F60F255` | `CURRENT` | `Mix` | Handover guide, package map, selection update (12 Dec 2026), and 6 source-of-truth rules. Only exists inside ZIP. |
| `ANTIGRAVITY_MASTER_PROMPT.md` | 8,553 B | `30BE3B0D19BD` | `CURRENT` | `Mix` | Engineering rules, truth boundaries, 3-tier roadmap expectations. Duplicate of workspace root file. |
| `PROJECT_SUMMARY.md` | 3,075 B | `D3B7B93FAAA5` | `CURRENT` | `Mix` | High-level summary of identity, prototype, limits, budget, and DTU notice. Duplicate of workspace root file. |
| `LIVE_LINKS.md` | 672 B | `7C081CF5AB8E` | `CURRENT` | `Evid` | Table of live URLs (GitHub Pages, GitHub repo, Drive video, VideoGen, DTU portal). |
| `FILE_MANIFEST.md` | 3,417 B | `952123401824` | `CURRENT` | `Evid` | Flat byte-size listing of 40 handover files (omits self). |

#### `01_PROTOTYPE_SOURCE/` (8 files, incl. 2 nested ZIPs)
| File | Size | SHA-256 | Version | Scope | Contents & Technical Value |
|---|---:|---|---|---|---|
| `CivicPulse_AI_SCREEN2_Working_Prototype.html` | 6,315 B | `4D2A3FFE193C` | `CURRENT` | `Impl` | **Source of truth for running software.** Identical to live GitHub Pages `index.html`. Self-contained HTML/CSS/JS PoC with `localStorage`, photo preview (<700 KB), base36 IDs, normalized duplicate heuristic, My Reports, Reviewer Console. |
| `GitHub_Demo_ZIP_Contents/index.html` | 6,315 B | `4D2A3FFE193C` | `DUPLICATE` | `Impl` | Exact copy of `SCREEN2_Working_Prototype.html`. |
| `GitHub_Demo_ZIP_Contents/README.md` | 13,926 B | `D46BD8FB43B2` | `CURRENT` | `Mix` | **Best repo documentation.** Matches live GitHub `README.md`. Architecture, demo script, GitHub Pages steps, ₹24k BOM, 75-day plan, risk table, test checklist. |
| `Working_Prototype_ZIP_Contents/index.html` | 6,315 B | `4D2A3FFE193C` | `DUPLICATE` | `Impl` | Exact copy of `SCREEN2_Working_Prototype.html`. |
| `Working_Prototype_ZIP_Contents/README.txt` | 195 B | `4A49C2406BA9` | `CURRENT` | `Impl` | 1-line quick-start instruction for local HTML demo. |
| `CivicPulse_AI_Stage2_GitHub_Demo.zip` | 8,528 B | `E782EAE6D974` | `CURRENT` | `Mix` | Nested ZIP containing `index.html` (`4D2A3FFE193C`) + `README.md` (`D46BD8FB43B2`). Exact package uploaded to GitHub. |
| `CivicPulse_AI_SCREEN2_Working_Prototype.zip` | 3,099 B | `8918D23A7FE9` | `CURRENT` | `Impl` | Nested ZIP containing `index.html` (`4D2A3FFE193C`) + `README.txt` (`4A49C2406BA9`). |
| `CivicPulse_AI_Clickable_Mobile_Demo.html` | 8,207 B | `37304085FACB` | `SUPERSEDED` | `Impl` | **Earlier v0 interactive concept demo.** 520px mobile layout, in-memory array only (no `localStorage`), 2 seeded demo rows, non-functional photo input, `CP-DEMO-001` sequential IDs, case-only duplicate check. Notably had `<label for>` accessibility attributes lost in v1. |

#### `02_PRESENTATIONS/` (7 PPTX files)
| File | Size | Slides | SHA-256 | Version | Scope | Contents & Evolution Role |
|---|---:|---:|---|---|---|---|
| `Open Submission-School and Vocational-CPgMj757.pptx` | 488,941 B | 19 | `2E6DDC9D4388` | `TEMPLATE` | — | Blank official SEVA FIRST School & Vocational 19-slide template. |
| `CivicPulse_AI_SEVA_FIRST_Submission_Draft.pptx` | 476,965 B | 19 | `F861AB57B086` | `SUPERSEDED` | `Prop` | Earliest ideation draft. Pre-Tilapata fieldwork (contains "FIELD EVIDENCE TO ADD" placeholders), ₹0–₹17,000 web budget, `Open → In review → Action taken → Resolved` workflow. |
| `CivicPulse_AI_SEVA_FIRST_FINAL.pptx` | 1,295,678 B | 21 | `2D3D6CB4567D` | `SUPERSEDED` | `Prop` | Adds Tilapata field context, vendor/dhaba notes, 2 photo appendix slides; still ₹0–₹17,000 web budget. |
| `CivicPulse_AI_SEVA_FIRST_FINAL_24000.pptx` | 2,683,187 B | 19 | `F87E10CF5C6F` | `SUPERSEDED` | `Prop` | Custom redesigned 19-slide deck (diverges from official slide order); raises budget to ₹24,000 (₹8k/3k/5k/3k/2k/3k). **Warning:** Slide 5 drops the unverified disclaimer on "3 accidents/day" and says "field team". |
| `CivicPulse_AI_SEVA_FIRST_FINAL_24000_WITH_PHOTOS.pptx` | 3,914,699 B | 24 | `75F169AB213A` | `SUPERSEDED` | `Prop` | Expands `SEVA_FIRST_FINAL` to 24 slides (adds 3 full photo grid slides), updates budget to ₹24,000 (₹8k/3k/5k/3k/2k/3k), keeps accident caveat. |
| `CivicPulse_AI_SEVA_FIRST_TEMPLATE_ALIGNED_FINAL.pptx` | 1,461,230 B | 19 | `117952F5ED6D` | `SUPERSEDED` | `Prop` | Restores exact official 19-slide template order with web/platform framing and ₹24,000 (₹8k/3k/5k/3k/2k/3k) budget. |
| `CivicPulse_AI_MOBILE_APP_SEVA_FIRST_FINAL.pptx` | 1,461,554 B | 19 | `52072430C83D` | `CURRENT (Stage-1 Deck)` | `Prop` | **Latest Stage-1 deck.** Official 19-slide template, Android-first mobile app framing, updated ₹24,000 budget (₹10k/3k/4k/3k/2k/2k), disciplined claims. *Note: predates Stage-2 working browser prototype — no Stage-2 deck exists yet.* |

#### `03_TECHNICAL_EVIDENCE/` (11 files)
| File | Size | Pages | SHA-256 | Version | Scope | Contents & Technical Value |
|---|---:|---:|---|---|---|---|
| `CivicPulse_AI_SCREEN2_Technical_Evidence_FINAL.pdf` | 35,527 B | 3 | `69DE9C70833B` | `CURRENT` | `Mix` | **Authoritative Stage-2 technical status.** Accurately describes live HTML/JS browser PoC, cross-platform future intent, solo 6-role breakdown, ₹24k (10/3/4/3/2/2) BOM, 7-block 75-day plan, explicit limitations, and unchecked test checklist. |
| `CivicPulse_AI_SCREEN2_Technical_Dossier.pdf` | 43,920 B | 5 | `A714089B3D83` | `SUPERSEDED` | `Prop` | **Older Stage-2 design-only dossier.** States "no working app currently exists", has unnamed 4-person team table, Android-first framing. Valuable for its detailed **Risks & Technical Gaps** tables (Sections 8–9) and **Software Check Matrix** (Section 4). |
| `CivicPulse_AI_Field_Survey_Report_Tilapata.pdf` | 3,318,317 B | 12 | `0ED7D972305F` | `CURRENT (Field Primary)` | `Evid` | **Primary field evidence baseline (10 Oct 2026).** 9 original Tilapata photos with neutral captions and rigorous caveats (e.g., streetlight photo does not prove fault; ">1 year" duration unverified). |
| `CivicPulse_AI_Field_Research_and_Evidence_FINAL.pdf` | 3,319,680 B | 14 | `52BE78100732` | `SUPERSEDED` | `Mix` | Rewritten field pack adding fruit vendor (5–6 yrs), dhaba owner, school waterlogging, and ₹24k (8/3/5/3/2/3) budget. **Caution:** reorders photos, drops photo caveats, omits "unverified" qualifier on "3 accidents/day". |
| `CivicPulse_AI_MOBILE_APP_COMPLETE_SUPPORTING_EVIDENCE.pdf` | 3,328,958 B | 16 | `163385E8F5D4` | `CURRENT (Stage-1 Pack)` | `Mix` | 4-page Android-first mobile architecture/plan/₹24k (10/3/4/3/2/2) pack with strict evidence caveats + original 12-page `Field_Survey_Report_Tilapata.pdf` appended unchanged (pp. 5–16). |
| `CivicPulse_AI_SEVA_FIRST_SUPPORTING_EVIDENCE_FINAL.pdf` | 3,326,218 B | 17 | `83568A6FF9C7` | `SUPERSEDED` | `Mix` | Older web/platform 5-page pack (₹8k/3k/5k/3k/2k/3k budget) + original 12-page Tilapata survey appended (pp. 6–17). |
| `CivicPulse_AI_MOBILE_APP_SEVA_FIRST_FINAL.pdf` | 1,728,269 B | 19 | `880F788316BA` | `CURRENT (PDF export)` | `Prop` | Exact 19-page PDF export of `CivicPulse_AI_MOBILE_APP_SEVA_FIRST_FINAL.pptx`. |
| `CivicPulse_AI_MOBILE_APP_MASTER_SPEC.txt` | 3,496 B | — | `35ACBB763D3A` | `SUPERSEDED (Stage-1 Spec)` | `Prop` | Prompt/spec enforcing Android-first mobile framing, ₹24k (10/3/4/3/2/2) budget, evidence rules, and 5×15-day plan. |
| `CivicPulse_AI_SEVA_FIRST_12_POINT_PORTAL_DOSSIER.txt` | 6,995 B | — | `E34D23A4795F` | `CURRENT (Stage-1 Portal)` | `Prop` | Final mobile-aligned portal text for all 12 SEVA FIRST Screen-1 portal fields (₹24k budget, 5×15-day plan). |
| `CivicPulse_AI_SEVA_SCREEN1_12_Point_Dossier_REVISED.pdf` | 34,390 B | 3 | `2D729990C7E9` | `SUPERSEDED` | `Prop` | Revised Screen-1 12-point dossier adding vendor/dhaba interview summaries and strict verification notes, but still ₹0–₹17,000 web budget. |
| `CivicPulse_AI_SEVA_SCREEN1_12_Point_Dossier.pdf` | 33,850 B | 3 | `F769E70CF371` | `SUPERSEDED` | `Prop` | Earliest Screen-1 12-point dossier (pre-vendor/dhaba details, ₹0–₹17,000 budget). |

#### `04_BUDGET_AND_ROADMAP/` (1 file)
| File | Size | SHA-256 | Version | Scope | Contents & Technical Value |
|---|---:|---|---|---|---|
| `CivicPulse_AI_SCREEN2_BOM_and_Milestones.xlsx` | 7,348 B | `7DB92427BF91` | `CURRENT (Needs Status Update)` | `Prop` | 2-sheet Excel workbook (`BOM` with verified formulas summing to ₹24,000 [10/3/4/3/2/2]; `75-Day Plan` with 7 milestone periods, all still marked `Not started / planning`). |

#### `05_PITCH/` (2 files)
| File | Size | SHA-256 | Version | Scope | Contents & Technical Value |
|---|---:|---|---|---|---|
| `CivicPulse_AI_SCREEN2_5_Minute_Pitch_Script.docx` | 38,948 B | `BFEE92E6BE9E` | `SUPERSEDED / DRAFT` | `Prop` | 2-page timed script (4:40–4:55) written at design stage ("Android-first citizen mobile app") with recording checklist. Diverges in length from the 97.4s exported video. |
| `VIDEO_LINKS_AND_METADATA.md` | 425 B | `D2E66D3D2570` | `CURRENT` | `Evid` | Records Google Drive pitch link, VideoGen edit link, and export specs (97.433s, 1920×1080, 16:9). |

#### `06_SELECTION_NOTICE/` (1 file)
| File | Size | SHA-256 | Version | Scope | Contents & Technical Value |
|---|---:|---|---|---|---|
| `image.webp` | 60,188 B | `E6E674A8A825` | `CURRENT` | `Evid` | Official DTU SEVA FIRST notice dated 12 December 2026 listing CivicPulse AI (#2 of 21 School Category teams) as **Recommended** after Screening Round (REG-004). |

#### `07_ARCHIVE_AND_PREVIOUS_VERSIONS/` (6 files, incl. 1 nested ZIP)
| File | Size | SHA-256 | Relationship to Active Folders |
|---|---:|---|---|
| `CivicPulse_AI_Field_Survey_Report_Tilapata.pdf` | 3,318,317 B | `0ED7D972305F` | `DUPLICATE` — Byte-identical to `03_TECHNICAL_EVIDENCE/` copy. |
| `CivicPulse_AI_MOBILE_APP_SEVA_FIRST_FINAL.pdf` | 1,728,269 B | `880F788316BA` | `DUPLICATE` — Byte-identical to `03_TECHNICAL_EVIDENCE/` copy. |
| `CivicPulse_AI_SEVA_FIRST_SUPPORTING_EVIDENCE_FINAL.pdf` | 3,326,218 B | `83568A6FF9C7` | `DUPLICATE` — Byte-identical to `03_TECHNICAL_EVIDENCE/` copy. |
| `CivicPulse_AI_SEVA_FIRST_Submission_Draft.pptx` | 476,965 B | `F861AB57B086` | `DUPLICATE` — Byte-identical to `02_PRESENTATIONS/` copy. |
| `CivicPulse_AI_SEVA_SCREEN1_12_Point_Dossier.pdf` | 33,850 B | `F769E70CF371` | `DUPLICATE` — Byte-identical to `03_TECHNICAL_EVIDENCE/` copy. |
| `CivicPulse_AI_SCREEN2_Demo_and_Dossier_Package.zip` | 61,580 B | `C161AE246C05` | `SUPERSEDED BUNDLE` — Unpacked 5 files: `Clickable_Mobile_Demo.html` (`37304085FACB`, same as `01_PROTOTYPE_SOURCE`), `5_Minute_Pitch_Script.docx` (`BFEE92E6BE9E`, same as `05_PITCH`), `BOM_and_Milestones.xlsx` (`7DB92427BF91`, same as `04_BUDGET_AND_ROADMAP`), `SCREEN2_Technical_Dossier.pdf` (18,969 B, `8C34BF7F86DF` — smaller re-export but **100% text-identical** to `03_TECHNICAL_EVIDENCE` 43.9 KB version), and `README.txt` (587 B, `179B4E2DB8FA`, early Screen-2 instructions). |

### 2.3 Canonical Source-of-Truth Decisions

| Domain | Authoritative File | Why |
|---|---|---|
| **Implemented Software Behavior** | `01_PROTOTYPE_SOURCE/CivicPulse_AI_SCREEN2_Working_Prototype.html` (live `index.html`) | Exact code deployed at https://vaibhuxd.github.io/CivicPulse-AI/. |
| **Stage-2 Technical Status & Limitations** | `03_TECHNICAL_EVIDENCE/CivicPulse_AI_SCREEN2_Technical_Evidence_FINAL.pdf` + `01_PROTOTYPE_SOURCE/GitHub_Demo_ZIP_Contents/README.md` | Latest technical narrative; accurately reflects browser PoC, solo roles, and limitations. |
| **Primary Field Evidence** | `03_TECHNICAL_EVIDENCE/CivicPulse_AI_Field_Survey_Report_Tilapata.pdf` + `CivicPulse_AI_MOBILE_APP_COMPLETE_SUPPORTING_EVIDENCE.pdf` | Preserves original 9 photos and strict separation of observed facts vs unverified claims. |
| **Budget & Milestone Baseline** | `04_BUDGET_AND_ROADMAP/CivicPulse_AI_SCREEN2_BOM_and_Milestones.xlsx` | Verified formula sheet for ₹24,000 (10/3/4/3/2/2 split) & 7-block plan (needs status column updated with dated evidence). |
| **Latest Presentation Deck** | `02_PRESENTATIONS/CivicPulse_AI_MOBILE_APP_SEVA_FIRST_FINAL.pptx` | Latest official-template Stage-1 deck; requires a Stage-2/mentoring update to include the live browser prototype. |
| **Challenge Status** | `06_SELECTION_NOTICE/image.webp` | Primary DTU screening recommendation notice (12 Dec 2026). |

---

## 3. Project History & Evolution

Reconstructed strictly from file dates, commit timestamps, and document content:

1. **10 October 2026 — Field Survey Baseline:** Vaibhav documented 9 field photographs (nighttime streetlights/wires, uneven road surface, daytime standing water/road-edge damage, local dhaba/business context) in Tilapata near All India Container Depot & Roop Vaas Bypass, Dadri, UP (`Field_Survey_Report_Tilapata.pdf`).
2. **Stage-1 Ideation Drafts (₹0–₹17,000 Web Platform):** Initial drafts (`Submission_Draft.pptx`, `SEVA_SCREEN1_12_Point_Dossier.pdf`) framed CivicPulse AI as a web reporting form + admin dashboard at ₹0–₹17,000 with placeholders for field photos. Revised drafts (`_REVISED.pdf`, `SEVA_FIRST_FINAL.pptx`) incorporated informal feedback from a fruit vendor (road broken ~5–6 years, photographed without follow-up), a dhaba owner (absent/non-working streetlights), waterlogging near a government school, and an unverified applicant estimate of ~3 accidents/day.
3. **Stage-1 Budget Standardization to ₹24,000 (Web Split):** Decks (`FINAL_24000*.pptx`, `TEMPLATE_ALIGNED_FINAL.pptx`) and supporting PDFs standardized the 75-day budget at ₹24,000 (`₹8k UI + ₹3k DB/maps + ₹5k AI + ₹3k field + ₹2k security + ₹3k docs`). Some artifacts in this wave momentarily lost the "unverified" disclaimer on the accident estimate.
4. **Stage-1 Mobile-App Repositioning (₹10k/3k/4k/3k/2k/2k):** `MOBILE_APP_MASTER_SPEC.txt` and `MOBILE_APP_SEVA_FIRST_FINAL.pptx` pivoted messaging to an **Android-first mobile app** (demoting the official review dashboard to a supporting interface), reallocated ₹24,000 toward app development (`₹10k app + ₹4k AI + ₹2k docs`), and restored strict evidence discipline.
5. **Stage-2 Interactive Concept Package (v0 Demo):** `CivicPulse_AI_SCREEN2_Demo_and_Dossier_Package.zip` introduced the first interactive HTML mockup (`Clickable_Mobile_Demo.html`, in-memory only with 2 sample rows), the design-stage `SCREEN2_Technical_Dossier.pdf`, the `BOM_and_Milestones.xlsx` workbook (switching the 75-day plan from 5 blocks to 7 blocks), and the 5-minute pitch script.
6. **3 November 2026 — Working Browser PoC & Live GitHub Pages Launch (v1 Demo):** Replaced the in-memory mockup with `CivicPulse_AI_SCREEN2_Working_Prototype.html` (`index.html`), adding `localStorage` persistence, local `FileReader` image preview/storage, `CP-` base36 reference IDs, and punctuation-normalized duplicate matching. Deployed publicly to `vaibhuxd/CivicPulse-AI` on GitHub Pages. `SCREEN2_Technical_Evidence_FINAL.pdf` updated technical claims to match this browser PoC and broadened future target platform to cross-platform Android + iOS.
7. **12–26 December 2026 — Screening Recommendation & Handover:** DTU published the 12 Dec 2026 Screening Round notice recommending CivicPulse AI for mentoring/prototype development. Handover archive was packaged on 26 Dec 2026.

---

## 4. Existing Application Architecture

### 4.1 Current vs. Proposed Architecture

```mermaid
flowchart TD
    subgraph Current["CURRENT IMPLEMENTATION (Live Browser PoC - Single File index.html)"]
        UI["Browser UI Tabs: Report | My Reports | Reviewer Console"]
        VAL["HTML5 Required Check + JS Trim Validation"]
        PHOTO["FileReader API: Base64 Data URL (< 700 KB)"]
        DUP["Rule Heuristic: Exact Category + norm(Location)"]
        IDGEN["Ref ID: CP- + Date.now().toString(36)"]
        LS[("Browser localStorage\nKey: civicpulse_stage2_v1")]
        UI --> VAL --> PHOTO --> DUP --> IDGEN --> LS
        LS --> UI
    end

    subgraph Target["PROPOSED FUTURE ARCHITECTURE (Not Yet Implemented)"]
        CLIENT["Mobile-First Client (PWA / Cross-Platform App)\nCamera + Opt-in GPS + Offline Drafts"]
        API["Authenticated Backend API + RBAC"]
        DB[("Central DB + Object Storage\nReports + Audit History + Compressed Media")]
        TRIAGE["Advisory Triage Service\nGeo/Text Duplicate Detection + Category/Severity Assist"]
        REV["Authorized Reviewer Workspace\nHotspot Map + Assignment + Closure Evidence"]
        CLIENT --> API --> DB
        API --> TRIAGE --> DB
        REV --> API
    end
```

### 4.2 Current Data Model (`localStorage["civicpulse_stage2_v1"]`)

Stored as a JSON array of plain report objects:

```json
{
  "id": "CP-MI8A9B2C",
  "category": "Road damage",
  "description": "Deep pothole near bypass turn",
  "location": "Tilapata near Roop Vaas Bypass",
  "photo": "data:image/jpeg;base64,...",
  "status": "Submitted",
  "created": "2026-12-26T13:15:00.000Z"
}
```

### 4.3 Evolution Diff: v0 (`Clickable_Mobile_Demo.html`) vs. Live v1 (`index.html`)

| Aspect | v0 (`Clickable_Mobile_Demo.html`, 8,207 B) | Live v1 (`index.html`, 6,315 B) | Assessment |
|---|---|---|---|
| **Layout width** | `520px` phone-like frame | `900px` responsive container | Better desktop use, loses phone framing |
| **Persistence** | None (in-memory array, lost on reload) | `localStorage` (`civicpulse_stage2_v1`) | Major upgrade |
| **Initial state** | 2 seeded `SAMPLE DATA` reports | Empty state (`No reports yet.`) | Cleaner for real demos, harder for cold reviewers |
| **Photo input** | Decorative only (ignored on submit) | `FileReader` preview + base64 stored (<=700 KB) | Functional, but hits `localStorage` quota fast |
| **Reference ID** | Sequential `CP-DEMO-003` | Millisecond base36 `CP-<ts>` | Survives reloads, but lacks collision guard |
| **Duplicate rule** | Exact `category` + `location.toLowerCase()` | Exact `category` + `norm(location)` stripping `[^a-z0-9]+` | Better for English punctuation, **broken for Hindi/non-ASCII** |
| **Accessibility** | Had `<label for="...">` bindings | **Dropped all `for` attributes**; no `alt` on images | **Accessibility regression** |
| **Code format** | 55 readable lines | 12 heavily minified lines | Hard to maintain or review |

### 4.4 Build & Run Instructions (Current Baseline)

- **Dependencies / Build:** None. Pure static HTML/CSS/JavaScript.
- **Run Locally:** Open `index.html` directly in Chrome/Edge/Firefox/Safari, or serve via any local static server (e.g., `python -m http.server` or `npx serve`).
- **Deploy:** Push `index.html` and `README.md` to `main` on `vaibhuxd/CivicPulse-AI`; GitHub Pages serves `/ (root)` automatically.

---

## 5. Implemented Feature Inventory (Verified Against Source Code)

| Feature | Status | Verified Implementation (`index.html`) | Known Code Defects / Gaps |
|---|---|---|---|
| **Citizen Report Form** | `Implemented` | Category `<select>` (5 options: Road damage, Waterlogging, Overflowing drain/sewer, Streetlight issue, Other), Description `<textarea>` (`maxlength="500"`), Location `<input>` (`maxlength="160"`), HTML5 `required` + JS `.trim()` check. | Whitespace-only input fails silently (no user feedback); missing `<label for>`. |
| **Optional Photo Preview & Local Save** | `Implemented` | `<input type="file" accept="image/*">`, checks `f.type.startsWith("image/")` and `f.size <= 700000`, converts via `FileReader.readAsDataURL`, renders `<img id="preview">`, saves Data URL inside report JSON. | No remove/clear photo button; no image compression; stale warning stays in `#result`; unescaped `r.photo` in template literal; no `alt` text. |
| **Reference ID Generation** | `Implemented` | `"CP-" + Date.now().toString(36).toUpperCase()`, displayed in green confirmation card after `save()`. | Same-millisecond submissions collide and break `rows.find(x => x.id === id)`. |
| **Browser-Local Persistence** | `Implemented` | Reads/writes JSON array under `localStorage["civicpulse_stage2_v1"]`. `form.onsubmit` catches `QuotaExceededError` and rolls back `rows.pop()`. | Non-array corrupted JSON crashes startup; `queue.onchange` `save()` lacks `try/catch`; base64 photos exhaust ~5 MB quota in ~2–5 reports. |
| **My Reports View** | `Implemented` | Renders reports in reverse chronological order (`rows.slice().reverse()`) with status pill, category, ID, location, description, and optional photo. | `created` timestamp is never displayed; no report count, search, category/status filters, or delete/reset control. |
| **Reviewer Console** | `Implemented` | Renders same reports with `<select data-id="...">` offering `Submitted`, `Under Review`, `Assigned`, `Resolved`; updates `r.status`, saves, and re-renders. | Open to anyone (demo control); no status history/audit log; no reviewer notes; no visibility into duplicate flags; all non-Resolved statuses share identical yellow `.warn` pill color. |
| **Duplicate Candidate Check** | `Implemented` | `rows.find(r => r.category === category && norm(r.location) === norm(location))` where `norm` lowercases and replaces `[^a-z0-9]+` with space. Displays non-blocking warning referencing `dup.id`. | Fails on Hindi/non-ASCII (normalizes to `""`); misses near-matches (`Tilapata Rd` vs `Tilapata Main Road`); matches already-`Resolved` reports; flag is ephemeral (not persisted to report record or shown to reviewers). |
| **Timestamp Recording** | `Partially Implemented` | `created: new Date().toISOString()` is written on every report. | Never formatted or displayed in either Citizen or Reviewer UI. |
| **Demo Disclosure Banner** | `Implemented` | Top yellow `.note` banner honestly states local-only storage, no authority contact, no AI/GPS/cloud/auth, and heuristic duplicate check. | Clear and honest — should be preserved/adapted per maturity tier. |
| **Responsive Layout** | `Partially Implemented` | Viewport meta tag, `max-width: 900px`, flex-wrapping tabs, mobile-friendly form inputs. | `.grid` CSS class and `@media(max-width:650px)` rule are dead code (unused in HTML). |

---

## 6. Proposed but Unimplemented Features

None of the following exist in the current source code; all remain **Planned / Not Started**:

| Proposed Capability | Current Status | Where Proposed |
|---|---|---|
| **Backend API & Cloud Database** | `Not Started` | Stage-1 & Stage-2 docs, BOM |
| **Cross-Device / Multi-User Synchronization** | `Not Started` | Stage-2 Technical Evidence, Master Prompt |
| **User Authentication & Role-Based Access Control (RBAC)** | `Not Started` | Mobile Spec, Stage-2 Dossier & Evidence |
| **Live GPS Capture & Interactive Map / Hotspot Clustering** | `Not Started` | Stage-1 decks, Field Evidence, Mobile Spec |
| **AI Image / Text Hazard Classification** | `Not Started` | All Stage-1 & Stage-2 docs (BOM ₹4,000) |
| **Preliminary Severity / Urgency Scoring** | `Not Started` | Stage-1 decks, Mobile Complete Evidence |
| **Geospatial / Semantic Duplicate Detection** | `Not Started` | Stage-2 Dossier & Evidence |
| **Case Audit Trail, Assignment Owner, Reviewer Notes & Closure Evidence** | `Not Started` | Stage-1 decks, Mobile Spec |
| **Native Android / iOS App or Installable Offline PWA** | `Not Started` | Mobile Spec (Android-first), Stage-2 Evidence (Android+iOS) |
| **Municipal / Government / Emergency API Integration & Notifications** | `Not Started` *(Explicitly deferred pending partner)* | Master Prompt, Stage-2 Evidence |
| **Privacy Controls (EXIF stripping, PII warning/blurring, retention/deletion)** | `Not Started` | Stage-2 Dossier Risk Matrix |
| **Automated Test Suite & Recorded Cross-Device QA Evidence** | `Not Started` | Stage-2 Evidence Section 9 (all 8 boxes unchecked) |

---

## 7. Technology Stack

- **Current Runtime Stack:** Vanilla HTML5, CSS3 (CSS custom properties), Vanilla ES6 JavaScript (no framework, no bundler, no `package.json`, no external CDN scripts or fonts — works offline once loaded), Browser `localStorage` API, Browser `FileReader` API.
- **Hosting & VCS:** GitHub (`vaibhuxd/CivicPulse-AI`, MIT License) + GitHub Pages static deployment.
- **Documentation & Pitch Tooling:** PowerPoint (`.pptx`), PDF, Excel (`.xlsx`), Word (`.docx`), Markdown, VideoGen + Google Drive.
- **Missing Engineering Infrastructure:** No modular file structure (`src/`), no `.gitignore`, no linter/formatter, no automated unit/E2E tests, no CI workflow, no issue/test tracking log.

---

## 8. Current Limitations & Verified Source-Code Defects

### High-Priority Bugs & Security Issues in Live `index.html`
1. **Stored DOM XSS via `r.photo`:** In `card()`, `r.photo` is injected directly into `<img class="photo" src="${r.photo}">` without calling `esc()` or validating a safe `data:image/(png|jpeg|webp|gif);base64,` prefix. Tampered `localStorage` entries can execute arbitrary JavaScript.
2. **Non-ASCII / Hindi Duplicate-Matching Bug:** `norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()` strips all Devanagari/Hindi characters, collapsing any Hindi location (e.g., `"तिलपता रोड"` and `"दादरी बाजार"`) to `""` and falsely flagging every Hindi submission in the same category as a duplicate.
3. **Startup Crash on Corrupted Storage & Uncaught Reviewer Save Error:** `JSON.parse` does not verify `Array.isArray(rows)` (e.g., `null` or `{}` crashes `render()`), and `q("queue").onchange` calls `save()` outside `try/catch`.
4. **Reference ID Collision Risk:** `CP-${Date.now().toString(36).toUpperCase()}` has millisecond precision only with no random suffix/nonce; duplicate IDs silently misroute Reviewer status updates via `rows.find()`.

### Storage, Usability & Accessibility Limitations
5. **Severe `localStorage` Photo Bottleneck:** Base64 encoding adds ~33% overhead and UTF-16 storage can double footprint (~1.86 MB per 700 KB photo), exhausting the ~5 MB browser quota in just 2–5 photo reports. Moreover, when `save()` fails and says *"Remove photo and retry"*, there is **no button to clear the selected photo**.
6. **Ephemeral Duplicate Warnings & Resolved-Case False Positives:** Duplicate warnings vanish after form reset, are not persisted onto the report object, are invisible in the Reviewer Console, and erroneously match already-`Resolved` incidents.
7. **Accessibility Regressions:** No `<label for="...">` connections (present in v0, missing in v1), no `alt` attributes on preview/report images, no `role="tablist"` / `role="tab"` / `aria-selected` / `aria-live="polite"`, and non-distinct status badge colors (`Submitted`, `Under Review`, and `Assigned` all render identical yellow `.warn`).
8. **Silent Whitespace Validation & Stale Errors:** Entering spaces passes HTML5 `required` and silently returns without an error message; an invalid photo error in `#result` remains visible even after picking a valid image.
9. **Unverified Testing Status:** `SCREEN2_Technical_Evidence_FINAL.pdf` and `README.md` honestly state that none of the 8 verification checklist items have independently captured dated test evidence (screenshots/device log).

---

## 9. Documentation Consistency Review

The handover contains **9 concrete contradictions / drift points** that could confuse DTU mentors or evaluators if older documents are accidentally shared alongside newer ones:

| # | Conflict Area | Conflicting Documents & Claims | Recommended Resolution |
|---|---|---|---|
| 1 | **Target Product Platform** | `MOBILE_APP_MASTER_SPEC.txt` & `5_Minute_Pitch_Script.docx`: *"Android-first MOBILE APP; do not describe as a website."* vs. `SCREEN2_Technical_Evidence_FINAL.pdf` & GitHub `README.md`: *"Cross-platform Android and iOS."* vs. `Submission_Draft.pptx` / `SEVA_FIRST_FINAL.pptx`: *"Web prototype and dashboard."* | Standardize on **Mobile-first Web / Progressive Web App (PWA)** for the current + next milestone (installable on Android & iOS), keeping native packaging as an optional later step. |
| 2 | **Working Prototype Existence** | `SCREEN2_Technical_Dossier.pdf` (*"no working app currently exists"*) & `BOM_and_Milestones.xlsx` (all milestones *"Not started / planning"*) vs. live `index.html` & `SCREEN2_Technical_Evidence_FINAL.pdf` (working browser PoC live since 3 Nov 2026). | Mark `SCREEN2_Technical_Dossier.pdf` as archived design baseline; update `BOM_and_Milestones.xlsx` status column with dated evidence once QA is recorded. |
| 3 | **Budget Totals & Line Items (3 Versions)** | **V1:** ₹0–₹17,000 (`Screen-1 Dossiers`, `Submission_Draft.pptx`, `SEVA_FIRST_FINAL.pptx`). **V2:** ₹24,000 Web split `8k/3k/5k/3k/2k/3k` (`FINAL_24000*.pptx`, `TEMPLATE_ALIGNED_FINAL.pptx`, `Field_Research_and_Evidence_FINAL.pdf`, `SUPPORTING_EVIDENCE_FINAL.pdf`). **V3:** ₹24,000 App split `10k/3k/4k/3k/2k/2k` (`MOBILE_APP_*`, `BOM_and_Milestones.xlsx`, `SCREEN2_Technical_Evidence_FINAL.pdf`, GitHub `README.md`). | Adopt **V3 (`10k/3k/4k/3k/2k/2k` = ₹24,000)** as sole active baseline and archive V1/V2 decks clearly. |
| 4 | **75-Day Milestone Schedule (2 Structures)** | **5×15-day blocks** (`1–15, 16–30, 31–45, 46–60, 61–75` in all PPTX decks, `MOBILE_APP_*`, `12_Point_Dossiers`) vs. **7 uneven blocks** (`1–10, 11–25, 26–40, 41–50, 51–60, 61–70, 71–75` in `BOM_and_Milestones.xlsx`, `SCREEN2_Technical_Evidence_FINAL.pdf`, GitHub `README.md`). | Adopt the **7-block Stage-2 schedule** everywhere (more granular exit criteria) and sync future decks to it. |
| 5 | **Team Composition** | `SCREEN2_Technical_Dossier.pdf` Section 6 lists **4 unnamed team roles** (*"Assign these roles to actual team members"*) vs. all other docs confirming **Individual / solo participant Vaibhav Shishodia** (6 assigned functions). | Retire `SCREEN2_Technical_Dossier.pdf` from active circulation; keep solo 6-function table from `SCREEN2_Technical_Evidence_FINAL.pdf`. |
| 6 | **Evidence Discipline Drift ("3 accidents/day" & Photos)** | `Field_Research_and_Evidence_FINAL.pdf` (p. 2) and `SEVA_FIRST_FINAL_24000.pptx` (Slide 5: *"The field team also reports an average of about three road accidents per day"*) omit the "unverified estimate" caveat and invent a plural "field team". `Field_Research_and_Evidence_FINAL.pdf` also drops streetlight photo caveats and reorders the 9 photos vs. `Field_Survey_Report_Tilapata.pdf`. | **Never submit `Field_Research_and_Evidence_FINAL.pdf` or `SEVA_FIRST_FINAL_24000.pptx` again.** Use `Field_Survey_Report_Tilapata.pdf` and `MOBILE_APP_COMPLETE_SUPPORTING_EVIDENCE.pdf` as canonical field references. |
| 7 | **Pitch Script vs. Exported Video** | `5_Minute_Pitch_Script.docx` targets 4:40–4:55 with a live app walkthrough ("Android-first citizen mobile app"), whereas exported Drive video (`Civic Issue Tracking.mp4`) is a 97.43s (~1:37) explainer. | Keep note of both; for the next DTU evaluation/mentoring round, prepare a fresh screen-recorded walkthrough matching the actual stabilized prototype and branded with `CivicPulse AI`. |
| 8 | **Status Lifecycle Labels** | `Submission_Draft.pptx` Slide 11 uses `Open → In review → Action taken → Resolved`; live prototype & Stage-2 docs use `Submitted → Under Review → Assigned → Resolved`. | Standardize strictly on `Submitted → Under Review → Assigned → Resolved`. |
| 9 | **Duplicate Clutter & Manifest Gap** | 5 files in `07_ARCHIVE_AND_PREVIOUS_VERSIONS/` are exact SHA-256 duplicates of files left in `02_PRESENTATIONS/` and `03_TECHNICAL_EVIDENCE/`; `FILE_MANIFEST.md` omits itself (40 listed vs 41 actual). | Keep original handover ZIP untouched; in a clean working workspace, separate active docs from archive cleanly without duplicates. |

---

## 10. Budget (₹24,000) & 75-Day Milestone Review

### 10.1 BOM Review (`CivicPulse_AI_SCREEN2_BOM_and_Milestones.xlsx`)

Excel formulas (`=C4*D4`..`=C9*D9` and `=SUM(E4:E9)`) are mathematically intact and total **₹24,000**. Importantly, the sheet explicitly frames these as **prospective planning estimates** (not spent money or supplier quotes) and truthfully states that **unit production cost is not yet established**.

| Line Item | Proposed Budget | Engineering Reality Check (Solo Student Project) |
|---|---:|---|
| App prototype & core screens | ₹10,000 | Largest line item (41.7%). In a solo student build using open-source web/PWA tooling, software tool cost is ₹0; evaluators may ask what ₹10,000 pays for (e.g., student dev hours, low-cost Android test device rental/purchase, or domain/Play Store fees). Clarify basis before funding discussions. |
| Database, hosting & mapping | ₹3,000 | Realistic buffer. Free tiers (GitHub Pages/Cloudflare Pages + Supabase/Firebase free tier + OpenStreetMap/Leaflet) can start at **₹0**, reserving ₹3,000 for custom domain (~₹800–1,200/yr) and storage/bandwidth overage during a real pilot. |
| AI/API classification & duplicate testing | ₹4,000 | Pragmatic if capped strictly (e.g., Gemini API / lightweight vision-text classification tests with hard monthly billing alerts + deterministic rule-based fallback). Avoid paying for GPU hosting or custom model training at this stage. |
| Field validation & user testing | ₹3,000 | Well-sized for safe daytime Tilapata revisits, printed consent/walkthrough sheets, local travel, and communication costs. |
| Security, privacy & reliability checks | ₹2,000 | Good placeholder for basic pen-test checklists, automated testing setup, or mentor review overhead (mostly effort-based; tooling is free/open-source). |
| Documentation, deployment & contingency | ₹2,000 | Reasonable 8.3% contingency reserve. |
| **Total** | **₹24,000** | Credible, modest prototype estimate — **should be tracked against actual ₹0+ spend log** as work progresses. |

### 10.2 75-Day Milestone Audit (Actual Status vs. Recorded Status)

| Period | Planned Work | Workbook Status | Actual Verified Status (26 Dec 2026) |
|---|---|---|---|
| **Days 1–10** | Requirements, user flow, taxonomy, privacy/data schema | `Not started / planning` | **Partially done informally** (flows & categories exist in dossiers/code, but no standalone formal data schema + privacy spec signed off). |
| **Days 11–25** | Citizen report form, validation, local/sample storage | `Not started / planning` | **Substantially built in browser PoC** (needs bug fixes, accessibility, image compression, and dated test evidence). |
| **Days 26–40** | Status list & minimal reviewer interface | `Not started / planning` | **Substantially built in browser PoC** (needs status history, duplicate visibility, and dated test evidence). |
| **Days 41–50** | Category suggestions & duplicate-candidate heuristic | `Not started / planning` | **Minimal stub only** (exact normalized text duplicate rule exists; **no** category suggestion, **no** labelled test dataset). |
| **Days 51–60** | Integration, error states, privacy/access checks | `Not started / planning` | **Not started** (no backend integration, no RBAC, unpatched XSS/storage edge cases). |
| **Days 61–70** | Field feedback, usability corrections, repeatable demo | `Not started / planning` | **Not started** (no recorded user walkthrough log or regression checklist yet). |
| **Days 71–75** | Demo freeze, evidence capture, dossier & pitch | `Not started / planning` | **Partial Stage-2 submission completed** (live site + 97s video), but formal TRL 3 test evidence pack remains unchecked. |

---

## 11. Technical Risks & Trade-Offs

| Risk | Severity | Impact | Mitigation Strategy |
|---|---|---|---|
| **1. Scope Creep (Native App + Custom ML + Municipal API at once)** | **High** | Solo Class XI developer stalls with half-finished code before DTU mentoring/next evaluation. | Follow strict 3-tier incremental delivery: harden static web app → add managed backend + PWA + OSM map → add evaluated advisory AI. |
| **2. Data Loss & Storage Quota Crash (`localStorage` + raw photos)** | **High** | Live demo breaks during jury evaluation after uploading 3–4 smartphone photos. | Add client-side Canvas image downscaling/JPEG compression (~100–150 KB) + IndexedDB or cloud object storage in Tier 2. |
| **3. Privacy & PII Exposure in Civic Photos / EXIF** | **High** | Citizen uploads contain faces, vehicle plates, home doors, or raw EXIF GPS metadata. | Strip EXIF metadata automatically via Canvas re-encoding; show explicit pre-upload privacy reminder; never publish reporter PII publicly; enforce server-side RBAC on reviewer views. |
| **4. Unauthenticated Reviewer Console Abuse (once online)** | **High** | Moving to a shared cloud DB without auth lets any visitor tamper with or delete all reports. | Never deploy a shared backend without server-side authentication & Row-Level Security (RLS) separating citizen submit/view from reviewer status mutation. |
| **5. API Key Leakage & Billing Overrun** | **Medium** | Calling paid map/AI APIs from client-side JS exposes keys and risks surprise bills. | Use free **OpenStreetMap + Leaflet** for maps (no billing card needed); route any AI API calls strictly through a serverless backend proxy with rate limits, budget caps, and rule-based fallback. |
| **6. Hindi / Hinglish Input & Duplicate False Positives/Negatives** | **Medium** | Residents in Dadri/Tilapata write in Hindi or varied landmarks (`Roop Vaas` vs `Roopvas`), breaking exact ASCII matching. | Upgrade normalization to Unicode (`\p{L}\p{N}`), token-overlap (Jaccard/Dice) scoring, exclude `Resolved` tickets, and add geospatial proximity once GPS pins are enabled. |
| **7. Lack of Real Municipal Operational Owner** | **Medium** | Evaluators ask *"Who actually fixes the pothole?"* and challenge real-world viability. | Maintain strict honesty (never claim municipal integration); design an exportable case-bundle / Open311-compatible report format and propose a realistic **school/RWA/ward-volunteer pilot workflow** first. |

---

## 12. Recommended Development Priorities & Phased Strategy

To evolve CivicPulse AI from a single-file browser PoC into a **reliable, testable, demo-ready civic technology platform** without unnecessary rewrites or enterprise bloat, here is a **3-tier phased roadmap**:

### Tier 1 — Stabilize & Harden the Existing Demonstrator *(Priority 1 | ~1–2 Weeks | ₹0 Cost)*
**Goal:** Turn the live GitHub Pages app into a rock-solid, accessible, bug-free, automatically tested **TRL 3 baseline** while preserving its visual identity and zero-login reporting-first simplicity.

- **Clean Repository & Modular Static Architecture:** Keep the original handover ZIP untouched; extract/clone the working repo into a dedicated working directory/branch and split the minified 12-line `index.html` into clean, readable `index.html`, `styles.css`, and modular ES modules (`js/storage.js`, `js/duplicate.js`, `js/media.js`, `js/app.js`) — still **zero-build** and directly deployable to GitHub Pages.
- **Fix Every Audited Bug:**
  - Sanitize/validate `photo` Data URLs strictly (`^data:image/(png|jpeg|webp|gif);base64,`) to eliminate the DOM XSS vector.
  - Replace `norm()` with Unicode-aware normalization + token-similarity scoring (Jaccard/Dice + category match), ignore `Resolved` reports, persist `duplicateOf` candidates onto the report record, and display a **"Possible Duplicate"** badge in the Reviewer Console.
  - Upgrade Reference IDs to collision-resistant format (e.g., `CP-YYYYMMDD-XXXX` using `crypto.getRandomValues`).
  - Add client-side Canvas image resize/compression (auto-scales large phone photos to <=120 KB JPEG and automatically **strips EXIF metadata** for privacy!) + a **"Remove photo"** button.
  - Harden storage loading (`Array.isArray` guard + schema migration) and wrap all writes in `try/catch`, plus add **Export JSON / Clear Demo Data / Load Sample Demo Reports** controls for effortless live demos.
- **UX, Accessibility & Workflow Polish:**
  - Restore proper `<label for="...">`, image `alt` attributes, ARIA tab roles, `aria-live="polite"` notifications, and explicit validation feedback on whitespace-only fields.
  - Color-code all 4 statuses distinctly (`Submitted`, `Under Review`, `Assigned`, `Resolved`), render formatted `created` timestamps, add a per-report **Status History timeline** + optional **Reviewer Note**, and add search/status/category filters + live counts in tabs.
- **Automated Testing & Documentation Alignment:**
  - Add automated unit tests (using built-in Node test runner `node --test`, zero heavy dependencies) covering validation, ID uniqueness, Unicode/Hindi duplicate detection, status transitions, and corrupted-storage recovery.
  - Run and record the 8-item verification matrix (with browser/device/date) so TRL 3 evidence is actually backed by logs.
  - Reconcile `README.md`, update `BOM_and_Milestones.xlsx` status tracking, and produce a clean **Mentoring / Stage-3 Presentation Update** so all docs agree on budget, platform, and roadmap.

### Tier 2 — Credible Multi-User Prototype Increment *(Priority 2 | ~3–5 Weeks | ₹0–₹2,000)*
**Goal:** Bridge the gap from browser-local demo to a **real multi-device, installable, map-enabled civic prototype** suitable for a controlled community pilot in Tilapata.

- **Architectural Decision — Mobile-First PWA (Recommended) vs. Native Android:**
  - **Recommended:** Convert the stabilized web app into a **Progressive Web App (PWA)** (`manifest.json`, service worker for offline app shell & queued draft saving, Add-to-Home-Screen on Android & iOS). *Why:* One codebase for a solo developer, works immediately via URL for DTU judges on any phone, supports camera & geolocation APIs, costs ₹0, and can later be wrapped into an Android APK via Capacitor/TWA if required.
  - *Trade-off:* Slightly less deep OS integration than native Kotlin/Flutter (e.g., background push notifications on older iOS), which is unnecessary for a Day-75 proof of concept.
- **Lightweight Managed Backend (Recommended: Supabase Free Tier):**
  - *Why Supabase (Postgres + Auth + Storage + RLS) over custom Express/MongoDB or Firebase:* Relational schema fits incident records + status audit logs naturally, built-in **Row-Level Security (RLS)** enforces citizen vs. reviewer permissions at the database layer without maintaining a separate backend server, includes object storage for compressed photos (ending `localStorage` limits), and supports PostGIS later for geospatial queries.
  - **Reporting-first UX preserved:** Citizens can submit reports and track them by Reference ID (or optional magic-link/anonymous session) without heavy onboarding friction, while the **Reviewer Console** requires authenticated Reviewer login enforced server-side.
- **Opt-In Geolocation & Hotspot Map (OpenStreetMap + Leaflet):**
  - Add an optional **"Use My Location"** button (Browser Geolocation API with explicit consent text) + interactive draggable map pin with manual address fallback.
  - Add a **Map / Hotspot View** clustering nearby active reports in Tilapata (using Leaflet + Leaflet.markercluster — completely free, no billing card or API key exposure).
- **Closure Evidence & Audit Trail:**
  - Reviewers can record assignment owner label, structured status-transition history (timestamped), and optional closure note/verification photo.

### Tier 3 — Evaluated AI Assistance & Pilot Validation *(Priority 3 | ~4–6 Weeks | ₹3,000–₹7,000)*
**Goal:** Responsibly implement, benchmark, and document the "AI" and field-validation pillars with **honest metrics and human-in-the-loop safeguards**.

- **Advisory AI Category & Preliminary Severity Assistant *(Experimental)*:**
  - Build a small serverless proxy endpoint (e.g., Supabase Edge Function / Netlify/Cloudflare Function — keeping API keys strictly server-side) that classifies report text + compressed photo into the 5 civic categories and proposes a transparent **Preliminary Severity Indicator** (`Low / Medium / High` with human-readable reasons such as obstruction/school proximity/corroboration count).
  - Always include a **deterministic keyword rule-based fallback** if the API is unavailable or over budget, display confidence/rationale clearly, and allow the citizen or reviewer to override with one click.
  - **Evaluation criteria (no fabricated accuracy):** Create a labelled test set of 30–50 realistic sample/consented civic descriptions & photos (including Hindi/Hinglish and ambiguous cases), run automated evaluation, and publish actual precision/recall/confusion matrix and failure modes.
- **Geospatial + Semantic Duplicate Detection *(Experimental)*:**
  - Combine Haversine distance (e.g., within 150 m) + category match + text/token similarity + recency window (active reports only) to surface ranked duplicate candidates with explainable match reasons (e.g., *"Same category · 85 m away · reported 2 days ago"*).
- **Safe Structured Field Validation (Tilapata Pilot):**
  - Define an explicit geographic pilot boundary in Tilapata, conduct safe daytime walkthroughs with documented anonymized consent forms, verify GPS coordinates of observed hazards, test submission on low-end Android phones over mobile data, and measure actual completion rate, triage time, and hosting/API usage to calculate a real **unit cost estimate**.
- **Authorized Municipal Integration Spec *(Design Only until Partner Secured)*:**
  - Export individual or clustered verified cases as structured **PDF / CSV / Open311-compatible JSON briefs** so a citizen group or local authority can ingest them immediately — keeping CivicPulse AI useful even before any formal government API agreement exists.

---

## 13. Decisions Needed Before Beginning Implementation

No files in `C:/Users/Student/Downloads/CIVICPULSEAI` have been modified. Before starting any edits or coding, please confirm:

1. **Workspace Setup:** Should we keep [CivicPulse_AI_AntiGravity_Complete_Handover (13).zip](file:///C:/Users/Student/Downloads/CIVICPULSEAI/CivicPulse_AI_AntiGravity_Complete_Handover%20(13).zip) untouched as an archive and create a clean working project folder (e.g., `c:\Users\Student\Downloads\CIVICPULSEAI\app\` or clone `https://github.com/vaibhuxd/CivicPulse-AI` on a new branch) for Tier-1 development?
2. **Starting Scope:** Do you approve beginning with **Tier 1 (Stabilize & Harden the Existing Demonstrator + Automated Tests + Documentation Alignment)** first, or would you like to jump straight into a combined Tier 1 + Tier 2 (PWA + Supabase + Leaflet Map) build?
3. **Platform Alignment:** Are you comfortable standardizing all upcoming documentation and pitches on **"Mobile-first Progressive Web App (installable on Android & iOS)"** instead of promising a separate native Android-only codebase?
4. **Repository Audit File:** Would you also like a copy of `PROJECT_AUDIT.md` saved into the project folder/repo once we initialize the working directory?
