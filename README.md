# CivicPulse AI
### Screen-2 working browser prototype | SEVA FIRST Youth Innovation Challenge 2026

CivicPulse AI is a proposed civic-issue reporting platform. It is intended to help residents submit structured reports about local problems—such as road damage, waterlogging, overflowing drains/sewers, and streetlight issues—and follow the status of those reports.

This repository contains the **working, mobile-responsive HTML proof-of-concept** for the Stage-2 demonstration. It is a browser demo, not yet a native Android/iOS application or a live municipal reporting service.

## Project details

- **Project:** CivicPulse AI
- **Participation:** Individual / solo project
- **Project lead and sole developer:** Vaibhav Shishodia
- **Intended product platform:** Cross-platform Android and iOS
- **Current demonstration platform:** Mobile-responsive HTML, CSS and JavaScript running in a web browser
- **Login:** Not required for this demonstration; reporting is shown first
- **Initial field-research area:** Tilapata, near Roop Vaas Bypass and All India Container Depot, Dadri, Uttar Pradesh
- **Current maturity:** Concept formulated (entry TRL 2); target is a documented experimental proof-of-concept demonstration (TRL 3)

## What is included

```text
CivicPulse_AI_SCREEN2/
├── index.html     # Complete self-contained browser prototype
└── README.md      # Project explanation, workflow, setup and limitations
```

The prototype uses plain HTML, CSS and JavaScript. No package installation, build step, API key, database server or login is required.

## Features demonstrated

1. **Issue reporting**
   - Select a category: Road damage, Waterlogging, Overflowing drain/sewer, Streetlight issue, or Other.
   - Enter a description and a location.
   - Optionally select an image for a local preview.
   - Required fields are validated before submission.

2. **Reference ID**
   - A report receives a generated reference ID after it is saved successfully.
   - The confirmation is displayed in the reporting view.

3. **My Reports**
   - Submitted reports appear in the report list.
   - Each report displays its reference ID, category, location, description and current demo status.

4. **Reviewer Console**
   - A reviewer can change a report's demo status:
     `Submitted → Under Review → Assigned → Resolved`.
   - The updated status is reflected in the report list.
   - This is a demonstration control, not a secured authority account.

5. **Possible-duplicate warning**
   - The prototype checks whether an earlier report has the same category and normalized location text.
   - If a match is found, it displays a possible-duplicate warning.
   - This is a simple heuristic, not AI, geospatial matching, or proof that two reports describe the same issue.

6. **Local photo preview**
   - An image can be previewed in the browser.
   - The current implementation accepts image files up to 700 KB.
   - The image is stored only as part of the browser's local demo record; it is not uploaded to a server.

## Demo workflow: how to use it

### A. Run locally

1. Download and extract this ZIP.
2. Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari).
3. Use the **Report issue** tab.
4. Choose a category, enter a description and location, and optionally attach an image under 700 KB.
5. Select **Submit report**.
6. Note the generated `CP-...` reference ID in the confirmation message.

### B. Track a report

1. Open **My reports**.
2. Find the submitted record.
3. Check its reference ID and status.
4. The initial status is `Submitted`.

### C. Demonstrate the reviewer flow

1. Open **Reviewer console**.
2. Find the report you just submitted.
3. Change its status to `Under Review`, `Assigned`, or `Resolved`.
4. Return to **My reports** to see the updated status.

### D. Demonstrate a possible duplicate

1. Submit one report with a category and location, for example `Road damage` and `Tilapata Main Road`.
2. Submit another report with the same category and the same location text.
3. The second submission should show a possible-duplicate warning referencing the earlier report.
4. Explain that a human reviewer must decide whether the reports are genuinely duplicates.

### E. Demonstrate validation

Try submitting without selecting a category, entering a description, or entering a location. The browser's required-field validation should prevent an incomplete submission.

## Publish a demo link with GitHub Pages

This is a static website, so it can be hosted from a GitHub repository.

1. Create a GitHub repository for the prototype.
2. Upload `index.html` and `README.md` to the repository's root.
3. In the repository, open **Settings → Pages**.
4. Under the build/deployment source, select **Deploy from a branch**.
5. Select the `main` branch and `/ (root)` folder, then save.
6. Wait for GitHub Pages to publish the site.
7. Open the published URL shown in the Pages settings and test the complete flow on a phone and desktop.
8. Put that actual published URL in the Stage-2 portal and pitch. Do not use a guessed URL.

If the repository uses a different default branch, select that branch instead of `main`.

## Data storage and reset

- Reports are saved in the browser's `localStorage` under the key `civicpulse_stage2_v1`.
- Data is local to the browser profile and device. It does not automatically synchronize between devices or users.
- Clearing browser site data may remove the demo reports.
- For a clean demonstration, use a fresh browser profile or clear this site's local storage before the demo.
- The selected image is previewed locally; it is not transmitted to a server.

## Technical architecture (current demo)

```text
Browser UI
  ├── Report form (category, description, location, optional image)
  ├── Required-field validation
  ├── Reference ID generation
  ├── Possible-duplicate heuristic
  ├── My Reports view
  └── Reviewer Console
          │
          ▼
Browser localStorage
  └── Demo report records and current statuses
```

The intended future architecture is a cross-platform Android/iOS client connected to a hosted backend and database, with controlled reviewer access. Those production components are not part of this HTML demo.

## Solo execution responsibilities

The project is an individual submission. Vaibhav Shishodia is responsible for all project functions:

1. Product management and system architecture
2. Mobile application development
3. Backend and database engineering
4. AI and data-processing research/implementation
5. Testing and quality assurance
6. Field research, documentation and presentation

These are assigned responsibilities, not a claim that every planned subsystem has already been implemented.

## Proposed BOM and budget

The following is the proposed 75-day development budget. These are planning estimates, not supplier quotations.

| Work item | Scope | Estimate |
|---|---|---:|
| App development and core screens | Citizen reporting flow, status list and reviewer companion interface | ₹10,000 |
| Database, hosting and mapping | Development environment, small hosted database/hosting and mapping allowance | ₹3,000 |
| AI/API and duplicate testing | Limited API/test allowance; rule-based fallback if APIs are unavailable | ₹4,000 |
| Field validation and user testing | Travel, communications and feedback allowance | ₹3,000 |
| Security, privacy and reliability | Validation, access separation, test time and remediation allowance | ₹2,000 |
| Documentation, deployment and contingency | Dossier, demo packaging and small unexpected expenses | ₹2,000 |
| **Total proposed project budget** |  | **₹24,000** |

**Important cost distinction:** ₹24,000 is the proposed development/prototype budget. It is not an established per-user or per-installation production cost. Unit production cost remains undetermined until deployment scale, hosting/API usage, support effort and report volume are measured.

## 75-day development milestones

| Period | Planned work | Exit evidence |
|---|---|---|
| Days 1–10 | Requirements, user flow, issue taxonomy, privacy and data schema | Reviewed scope and screens |
| Days 11–25 | Citizen report form, validation and local/sample storage | Sample report can be submitted and viewed |
| Days 26–40 | Report list, status tracking and reviewer interface | Reviewer can update a demo report |
| Days 41–50 | Category suggestions and duplicate-candidate heuristic | Labelled sample tests; advisory outputs |
| Days 51–60 | Integration, error states, privacy/access checks | Failure cases documented and addressed |
| Days 61–70 | Field feedback, usability corrections and repeatable demo | Feedback log and regression checklist |
| Days 71–75 | Demo freeze, evidence capture, dossier and pitch | Demonstrable proof-of-concept; assess target TRL 3 |

The milestone table is a plan. Do not mark a period complete unless there is dated evidence that its exit criteria were met.

## Field-research context and evidence discipline

The project was motivated by applicant-reported observations around Tilapata, near Roop Vaas Bypass and All India Container Depot, Dadri, Uttar Pradesh. Reported concerns include long-standing road damage, waterlogging, overflowing drains/sewers, and inadequate street lighting. A local vendor reportedly described people taking photographs of road damage without follow-up; a dhaba owner reportedly raised the streetlight issue; and waterlogging was reported near a government school.

These are field observations and informal reports, not a municipal audit or independently verified incident dataset. The reported estimate of approximately three accidents per day is unverified and must not be presented as an official statistic. No affected-population total is established.

## Technical limitations — disclose during the demo

- No login or user identity verification.
- No cloud database or cross-device synchronization.
- No live GPS; location is entered manually.
- No AI classification or AI-generated severity score.
- Duplicate detection is exact normalized category/location text matching only.
- No municipal, Vahan, police, emergency-service or government integration.
- No authority is notified and no real-world service request is created.
- Reviewer status changes are local demo actions and are not protected by role-based access.
- Local browser storage is not a production data-protection architecture.
- This HTML page is not a compiled native Android/iOS application.

## Testing and verification record

The project owner reports that they manually tested the existing HTML workflow and it worked in their test. This package does not claim an independent device/browser test by the package creator. Before recording or submitting, repeat the following and capture screenshots or a short screen recording:

- [ ] Valid report submission and generated reference ID
- [ ] Report appears in My Reports
- [ ] Status change in Reviewer Console is reflected in My Reports
- [ ] Possible-duplicate warning appears for matching category/location
- [ ] Required-field validation blocks incomplete submission
- [ ] Optional image preview works with a permitted image under 700 KB
- [ ] Refresh the page and confirm records persist in the same browser
- [ ] Test the published GitHub Pages URL on a phone and desktop

Record actual pass/fail results, browser/device, date and any defects. Do not label unchecked items as passed.

## Risks and mitigations for the planned real service

| Risk | Planned mitigation |
|---|---|
| False or malicious reports | Human review, rate limits/abuse controls, audit history and correction/closure process |
| Incorrect AI suggestion or severity | Treat outputs as provisional; human override; no automated enforcement or emergency dispatch |
| Personal information in photos/location | Consent, data minimization, warnings about faces/identifiers, restricted access and retention/deletion policy |
| Unauthorized status changes | Role-based access, server-side authorization, secure transport and access-boundary testing |
| Poor connectivity or failed uploads | Clear retry/error states, image compression and local draft handling |
| No operational owner for reports | Define a pilot partner and responsibility model before claiming service delivery |

## Suggested five-minute demo sequence

- **0:00–0:35** — Explain the civic reporting problem and field-research context.
- **0:35–1:10** — Explain the gap: reports may be captured without a trackable follow-up process.
- **1:10–2:00** — Explain the intended system and clearly distinguish current demo from future backend/AI.
- **2:00–3:15** — Live demo: submit a report, show its reference ID, track it, update status, and demonstrate a duplicate warning.
- **3:15–4:00** — Explain the ₹24,000 proposed budget and why unit production cost is not yet established.
- **4:00–4:35** — Explain the 75-day plan, technical hurdles and mitigations.
- **4:35–5:00** — Close with the target TRL 3 proof-of-concept outcome.

## Submission checklist

- [ ] Upload `index.html` and `README.md` to GitHub.
- [ ] Enable GitHub Pages and test the real public URL.
- [ ] Add the actual demo URL to the Stage-2 portal.
- [ ] Record a pitch of no more than five minutes.
- [ ] Attach the technical evidence dossier and BOM if requested.
- [ ] Ensure team type is Individual and all six responsibilities are assigned to the sole participant.
- [ ] Ensure the platform is described as intended Android+iOS, while the current artifact is accurately described as a browser prototype.
- [ ] Do not claim unimplemented AI, GPS, cloud, authentication or government integration.

---
**CivicPulse AI — Stage-2 working demonstration package**  
Prepared for prototype demonstration; not a production civic-reporting service.
