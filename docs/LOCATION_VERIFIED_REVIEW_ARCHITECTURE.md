# Location-Verified Municipal Issue Review System — System Architecture

**Document Type:** Proposed System Architecture Specification *(Design Blueprint — Not Yet Implemented in Current Browser-Local PWA)*  
**Domain:** Civic Issue Reporting & Field-Verified Resolution (CivicPulse AI — Future Production / Tier 3+ Architecture)  
**Illustrative Use Case:** Waterlogging Complaint Lifecycle (`CP-20261227-9K4M2P`)

> [!NOTE]
> **Design Philosophy — Trustworthy Systems, Not Adversarial Assumptions**
> Municipal engineers, sanitation supervisors, and field staff manage high volumes of real infrastructure issues under tough conditions. This architecture does **not** assume officials are corrupt. Instead, it treats location-matched photo verification as **mutual institutional protection**:
> - It **prevents honest mistakes** (such as accidentally closing the wrong lane, wrong complaint ID, or an adjacent block).
> - It **gives citizens clear visual proof** that their complaint was genuinely addressed.
> - It **protects hardworking officials** with an auditable, tamper-evident record of completed public work.
> - It **raises the practical cost of rubber-stamping** ("dropdown-only" closures) without subjecting honest workers to invasive surveillance or brittle false rejections.

---

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Resident["Citizen Client (PWA / Mobile App)"]
        R_CAM["Live Camera or Photo Upload"]
        R_GPS["Opt-in GPS Capture + Accuracy"]
        R_FORM["Category + Description Form"]
    end

    subgraph Reviewer["Field Reviewer Client (Authenticated App)"]
        V_QUEUE["Assigned Case Queue"]
        V_CHAL["Request On-Site Fix Challenge"]
        V_CAM["Live In-App Camera Capture Only"]
        V_LOC["Live Device GPS + Sensor Reading"]
    end

    subgraph Backend["Application Backend & Verification Engine"]
        API["REST API + RBAC Auth Service"]
        NONCE["Single-Use Challenge & Device Binding"]
        GEO["Geospatial Proximity Verifier (Haversine + HDOP)"]
        AI["Media Authenticity & AI-Photo Screening Pipeline"]
        SM["Workflow State Machine (Blocks Status-Only Fix)"]
    end

    subgraph Storage["Immutable Evidence & Audit Storage"]
        DB[("Relational Database\nReports, Challenges, Audit Log")]
        OBJ[("Private Object Storage\nOriginal + Fix Photos + SHA-256")]
        PUB["Side-by-Side Case Dossier View\n(EXIF-Stripped Public Copies)"]
    end

    R_FORM --> API
    R_CAM --> API
    R_GPS --> API

    V_QUEUE --> API
    V_CHAL --> NONCE
    V_CAM --> API
    V_LOC --> API

    API --> NONCE
    API --> SM
    SM --> GEO
    SM --> AI
    GEO --> DB
    AI --> DB
    API --> OBJ
    DB --> PUB
    OBJ --> PUB
```

### Core Architectural Principle: No Status-Only Closures

In a basic review console, changing a dropdown from `Under Review` to `Fixed` and clicking **Submit** immediately closes the case. In this architecture, the **Workflow State Machine** enforces a hard server-side invariant:

- `Submitted → Under Review → Assigned` **may** be performed from an office console by an authorized official.
- `Assigned → Fixed` (or `Pending Verification → Fixed`) is **rejected by the API (`HTTP 422 Unprocessable Entity`)** unless accompanied by a **valid, server-verified Fix Evidence Bundle** bound to:
  1. The exact `reference_id`,
  2. An active **same-device on-site capture challenge**,
  3. A **live-captured evidence photo** passing **GPS proximity checks**, and
  4. **Media authenticity / AI-photo screening**.

---

## 2. Reference ID & Evidence Association Data Model

To ensure the original complaint, its reference ID, and the fix photo can **never be detached or quietly swapped**, every piece of evidence is linked by immutable foreign keys and cryptographic content hashes (`SHA-256`).

```mermaid
erDiagram
    REPORTS ||--o{ EVIDENCE_ASSETS : "links via reference_id"
    REPORTS ||--o{ VERIFICATION_CHALLENGES : "issues for fix capture"
    REPORTS ||--o{ STATUS_AUDIT_LOG : "records immutable transitions"
    EVIDENCE_ASSETS ||--o{ AUTHENTICITY_CHECKS : "evaluated by"
    VERIFICATION_CHALLENGES ||--o| EVIDENCE_ASSETS : "binds same-device fix photo"

    REPORTS {
        string reference_id PK "e.g. CP-20261227-9K4M2P"
        string category "e.g. Waterlogging"
        string description
        decimal orig_lat
        decimal orig_lng
        int orig_gps_accuracy_m
        string current_status "Submitted|Under_Review|Assigned|Pending_Audit|Fixed"
        string assigned_official_id
        timestamp created_at
        timestamp fixed_at
    }

    VERIFICATION_CHALLENGES {
        uuid challenge_id PK
        string reference_id FK
        string reviewer_user_id
        string device_fingerprint_hash
        string nonce_token "Single-use, expires in 5 min"
        boolean consumed
        timestamp expires_at
    }

    EVIDENCE_ASSETS {
        uuid asset_id PK
        string reference_id FK
        string role "ORIGINAL_REPORT | FIX_EVIDENCE"
        uuid challenge_id FK "Required when role=FIX_EVIDENCE"
        string raw_storage_key "Private audit vault (with metadata)"
        string public_storage_key "EXIF-stripped display copy"
        string sha256_hash "Tamper-evident integrity digest"
        decimal capture_lat
        decimal capture_lng
        int capture_gps_accuracy_m
        decimal distance_from_orig_m
        string distance_band "STRICT_PASS | GRAY_ZONE | REJECTED"
        string capture_device_id
        timestamp captured_at
    }

    AUTHENTICITY_CHECKS {
        uuid check_id PK
        uuid asset_id FK
        string capture_integrity "LIVE_CAMERA | GALLERY_BLOCKED | UNVERIFIED"
        boolean c2pa_present
        boolean duplicate_replay_hit
        decimal ai_generated_score "0.00 to 1.00 advisory risk"
        decimal scene_continuity_score "Optional before/after visual check"
        string decision "PASS | FLAG_FOR_SUPERVISOR | REJECT"
        json signal_details
    }

    STATUS_AUDIT_LOG {
        uuid log_id PK
        string reference_id FK
        string from_status
        string to_status
        string actor_user_id
        uuid fix_asset_id FK
        string note
        timestamp created_at
    }
```

### How Original Report, Reference ID, and Fix Photo Stay Together

1. **Single Primary Key (`reference_id`):** Generated server-side upon resident submission (e.g., `CP-20261227-9K4M2P`). Both `ORIGINAL_REPORT` and `FIX_EVIDENCE` rows in `EVIDENCE_ASSETS` reference this exact key.
2. **Append-Only Immutability:** Original resident photos and original GPS coordinates are write-once (`UPDATE`/`DELETE` forbidden at the database role level). Submitting a fix photo appends a new `FIX_EVIDENCE` record rather than overwriting the original photo.
3. **Cryptographic Integrity (`sha256_hash`):** Both photos are hashed upon upload; the hash is stored alongside `reference_id` in `STATUS_AUDIT_LOG`, making post-hoc image replacement detectable.
4. **Side-by-Side Review View:** Citizens and municipal supervisors inspect one unified **Case Verification Dossier** displaying `reference_id`, **Before Photo + Original GPS Pin** next to **After (Fix) Photo + Fix GPS Pin + Distance Delta + Verification Badge**.

---

## 3. End-to-End Workflows

```mermaid
sequenceDiagram
    actor Citizen
    participant App as CivicPulse Client
    participant API as Backend API & State Machine
    participant Verifier as Geo + AI Authenticity Pipeline
    actor Official as Reviewer / Field Device

    Citizen->>App: Capture waterlogging photo + GPS + description
    App->>API: POST /api/reports (photo, lat, lng, accuracy)
    API->>Verifier: Screen photo (hash, basic AI/synthetic flag)
    API-->>Citizen: 201 Created (reference_id = CP-20261227-9K4M2P)

    Official->>API: PATCH /status -> Under Review / Assigned
    API-->>Official: 200 OK (office triage allowed)

    Note over Official,API: Fix Verification Flow (On-Site Required)
    Official->>API: POST /reports/{ref}/fix-challenge (device_id)
    API-->>Official: Single-use challenge_id + nonce (TTL 5 min)
    Official->>App: Take LIVE fix photo on SAME phone at site (anyone may hold/frame shot)
    App->>API: POST /reports/{ref}/submit-fix (challenge_id, nonce, photo, live GPS, device_attestation)
    API->>Verifier: Verify same-device binding + GPS tolerance + AI-photo check
    alt Strict Pass (<= 5 m & authentic)
        Verifier-->>API: VERIFIED_PASS
        API-->>Official: 200 OK -> Status = Fixed (side-by-side dossier published)
    else Gray Zone (5-10 m) or Advisory AI Flag
        Verifier-->>API: CONDITIONAL_REVIEW
        API-->>Official: 202 Accepted -> Status = Fixed (Pending Audit) + supervisor review
    else Outside Tolerance (> 10 m) or Stale/Tampered Capture
        Verifier-->>API: REJECTED
        API-->>Official: 422 Unprocessable Entity (status remains Assigned; explains reason)
    end
```

### 3.1 Resident Report Submission Workflow
1. Citizen opens the app at the waterlogged street, captures/attaches a photo, confirms opt-in GPS coordinates (plus device-reported `accuracy` in meters), selects category (`Waterlogging`), and writes a short description.
2. Backend validates inputs, stores the raw photo in private audit storage + an EXIF-stripped public copy, runs a lightweight **synthetic-photo & duplicate-hash screen** (so citizen prank/AI fake complaints are also flagged early!), and issues a permanent `reference_id` (e.g., `CP-20261227-9K4M2P`).

### 3.2 Reviewer Triage & On-Site Fix Verification Workflow
1. **Office Triage (Allowed remotely):** Reviewer inspects the report, verifies jurisdiction, and moves status to `Under Review` or `Assigned` with notes.
2. **Selecting "Fixed" Triggers On-Site Evidence Mode:** Attempting to submit `Fixed` without evidence is blocked in both the UI and the backend API.
3. **Same-Phone Live Capture Challenge:**
   - The reviewer's authenticated app requests a **single-use `verification_challenge`** bound to `(reference_id, reviewer_user_id, device_fingerprint_hash)` with a short expiry (e.g., 5 minutes).
   - The app opens a **live camera viewfinder** (gallery picker disabled for `FIX_EVIDENCE`) and captures the photo + fresh live GPS coordinates **on that exact same phone**.
   - **No Reviewer-in-Frame Requirement:** Anyone on-site (a field assistant, sanitation worker, junior engineer, or contractor) can hold the device or appear in/out of the frame; no facial recognition or selfie check is used. The proof binds the **authenticated field device + physical site + live capture time + visual scene**.
4. **Server Verification & Atomic Transition:** The backend verifies the unconsumed challenge, same-device binding, GPS proximity tolerance, and AI-photo authenticity signals before allowing the status transition and logging the audit record.

---

## 4. Same-Phone & Anti-Gallery Verification Design

How do we practically enforce **"taken with the same phone at the reported location"** without breaking usability?

| Layer | Mechanism | What It Prevents | Honest Trade-Off / Limitation |
|---|---|---|---|
| **1. Server-Issued Capture Nonce** | Before opening the camera, the backend issues a cryptographic `challenge_id` + `nonce` tied to the logged-in reviewer's `device_id` (valid 5 min, single use). | Prevents pre-uploading old gallery photos or replaying a photo taken yesterday. | Requires brief online handshake (or signed offline token window if connectivity is poor at the site). |
| **2. Live Camera-Only Capture** | Mobile app uses native camera capture API (`CameraX` / `AVFoundation`) or Web `MediaDevices.getUserMedia()` directly rather than a file picker. | Prevents choosing downloaded or AI-generated images from the phone's gallery. | In a **web browser PWA**, a technical attacker can still spoof virtual webcams; strong enforcement requires a **native Android/iOS wrapper** in production. |
| **3. Hardware & Device Attestation** | Native app attaches **Android Play Integrity API** / **iOS App Attest** token + device-bound cryptographic signature over `(nonce, photo_sha256, lat, lng, timestamp)`. | Proves the capture came from the genuine, unrooted app on the same registered field phone and was not modified in transit. | Requires native app build (planned future phase; cannot be enforced solely in browser JS). |
| **4. GPS Spoofing Sanity Signals** | Check OS `isMockLocation` flag (Android), GPS horizontal accuracy (`accuracy_m`), satellite/network-location cross-check, and rapid teleportation detection (impossible travel speed between two fix submissions by the same device). | Catches basic mock-GPS apps and impossible multi-site closures within seconds. | Legitimate poor GPS signal near tall buildings/trees must degrade gracefully to **retry or supervisor review**, not punish honest staff. |

---

## 5. Preserving & Addressing Both Location Tolerances (5 m vs. ±5–10 m)

> [!IMPORTANT]
> **Explicit Conflict Preservation & Clarification Needed**
> Your requirements contain **two distinct proximity thresholds**:
> 1. **Strict 5 m acceptance limit** (initial specification: *"within near 5 m. More than that, no, it won't be accepted"*).
> 2. **±5 to 10 m tolerance for the fix photo** (later specification: *"plus or minus 5 to 10 m"*).
>
> Rather than silently discarding one, this architecture **preserves both as a configurable two-band geofence policy** and flags the final single cutoff as a policy decision to confirm before implementation.

### Why Real-World Smartphone GPS Physics Matters (Waterlogging Example)
Consumer smartphone GPS in Indian urban/semi-urban corridors (trees, overhead wires, narrow lanes, concrete buildings) typically achieves **3–8 m accuracy in open sky** and **8–15 m under partial cover**. Furthermore, for a **waterlogging** report, a resident may stand on the dry roadside edge 4 m north of the puddle, while the municipal engineer stands safely on the opposite curb 7 m south to frame the cleared drain! A rigid 5 m hard rejection could reject an honest official standing safely at the exact site.

### Two-Band Configurable Verification Policy

```text
Distance Δ = Haversine(Original GPS, Fix Capture GPS)

├── Band A: 0 m ≤ Δ ≤ 5 m   ──► STRICT PASS (Satisfies the strict 5 m limit)
│                               Auto-eligible for status = "Fixed" (if photo checks pass).
│
├── Band B: 5 m < Δ ≤ 10 m  ──► TOLERANCE / CONDITIONAL BAND (Preserves ±5–10 m rule)
│                               Two policy modes (configurable by municipality):
│                               • Mode 1 (Strict): Flag as "Fixed — Pending Supervisor Check"
│                                 recording exact Δ (e.g., 7.4 m) and GPS accuracy (±6 m).
│                               • Mode 2 (Standard ±10 m): Accept automatically if reported
│                                 GPS accuracy circle overlaps the 5 m zone (Δ - accuracy ≤ 5 m).
│
└── Band C: Δ > 10 m        ──► HARD REJECT (HTTP 422)
                                Status cannot change to Fixed. App displays current distance
                                (e.g., "You are 38 m from the reported point — move closer").
```

### Clarification Needed Before Coding This Feature
Before implementing production geofencing, stakeholders should explicitly confirm **one** rule for **Band B (`5 m < Δ ≤ 10 m`)**:
- **Option 1 (Strict 5 m auto-pass + 5–10 m supervisor review):** Auto-accepts `≤ 5 m`, sends `5–10 m` to quick supervisor spot-check with exact distance shown, rejects `> 10 m`. *(Recommended — respects both stated rules without unfairly blocking honest staff during GPS drift.)*
- **Option 2 (Hard 5 m rejection):** Rejects everything `> 5 m` outright (may require officials to retry multiple times under weak GPS or add an explicit supervisor override for obstructed sites).
- **Option 3 (Uniform 10 m acceptance):** Auto-accepts everything `≤ 10 m` and rejects `> 10 m`.

---

## 6. AI-Generated Photo Detection & Media Authenticity Pipeline

No single AI-image detector is 100% accurate—especially on compressed, low-light, or wet smartphone photos—so accusing an official based solely on one ML score would create unfair false alarms. Instead, the system uses a **multi-layered authenticity pipeline** combining **hard provenance signals** with **advisory AI detection**:

### Layer 1 — Capture Provenance & Replay Prevention (High Confidence)
1. **In-App Capture & Attestation Check:** Confirms the photo came from the live capture session bound to the single-use `challenge_id` (not a downloaded file).
2. **Perceptual Hash (`pHash` / `dHash`) & Exact `SHA-256` Deduplication:** Checks whether the exact or near-identical fix photo was already submitted on another complaint ID or by another user (catches photo recycling across multiple tickets).
3. **Server-Side Metadata Consistency (Before Stripping Public EXIF):** Inspects raw capture timestamp, resolution, camera sensor metadata, and software tags (e.g., flags images carrying AI generator / editing tool signatures or missing camera pipeline traits), then strips EXIF before storing the public display copy.
4. **Content Credentials (C2PA) Inspection:** Checks for emerging C2PA manifests—both positive (hardware-signed camera photo) and negative (explicitly tagged as AI-generated by compliant generative tools).

### Layer 2 — ML Synthetic-Image & Manipulation Classifier (Advisory Risk Score)
- Runs an asynchronous server-side forensic / neural AI-image detector (e.g., frequency-domain artifact + diffusion/GAN detector API or self-hosted lightweight ensemble) producing an **`ai_generated_score` (`0.00` to `1.00`)** and reason codes.
- **Crucial Fairness Rule:** Because synthetic-image detectors can misclassify heavily compressed or nighttime road photos:
  - `score < 0.35`: **Pass** (normal closure).
  - `0.35 ≤ score < 0.75`: **Advisory Flag** — case moves to `Fixed (Pending Audit)` so a human supervisor compares Before/After photos side-by-side; does **not** accuse the official of misconduct.
  - `score ≥ 0.75` **combined with** provenance anomalies (e.g., failed capture attestation, missing live-camera pipeline, or C2PA AI tag): **Hold for Mandatory Audit** — blocks automatic closure until supervisor review or fresh live re-capture.

### Layer 3 — Before-vs-After Scene Continuity Check (Optional Enhancement)
- Compares permanent background anchors (building edges, poles, road geometry, signage) between the `ORIGINAL_REPORT` photo and `FIX_EVIDENCE` photo using feature matching / vision embeddings.
- Helps catch honest mistakes (e.g., photographing the wrong side of the street 8 m away) as well as deliberate mismatching, again surfacing a transparent **advisory similarity note** to reviewers rather than auto-punishing.

---

## 7. Concrete Walkthrough: Waterlogging Complaint (`CP-20261227-9K4M2P`)

1. **Report Submitted (Day 1, 08:15):**
   - Resident stands near a flooded lane outside a school in Tilapata, submits category `Waterlogging`, description *"Knee-deep standing water blocking school gate"*, photo of flooded road, and GPS `(28.53260, 77.52540, ±6 m)`.
   - System saves immutable `ORIGINAL_REPORT` asset (`sha256: a8f3...`), links it to `CP-20261227-9K4M2P`, and sets status `Submitted`.
2. **Triage & Dispatch (Day 1, 10:30):**
   - Municipal reviewer checks the report from the office, marks `Under Review`, then `Assigned` to the local Drainage Maintenance crew. *(Allowed remotely—no on-site photo required yet.)*
3. **Attempted Dropdown-Only Closure (Blocked):**
   - If anyone selects `Fixed` from an office desk and clicks Submit, the API returns `HTTP 422`: *"On-site live fix photo bound to an active verification challenge is required to mark CP-20261227-9K4M2P as Fixed."*
4. **On-Site Fix Capture (Day 2, 14:20):**
   - Drainage crew clears the choked culvert; water drains away. A field staffer using the reviewer's authenticated field phone opens `CP-20261227-9K4M2P`, taps **"Verify Fix On-Site"**.
   - Server issues a 5-minute single-use `challenge_id` tied to that phone. Live camera opens; staffer photographs the cleared, dry road (nobody needs to pose in the photo). Live GPS records `(28.53265, 77.52542, ±5 m)`.
5. **Automated Server Verification:**
   - **Same-phone binding:** Challenge valid, unconsumed, matches authenticated device → **PASS**.
   - **Geospatial check:** Haversine distance = **`5.9 m`** → falls in **Band B (`5–10 m`)**, with GPS accuracy circle overlapping the 5 m zone.
   - **AI-photo & replay check:** Live camera capture confirmed, no replay hash match, `ai_generated_score = 0.08` → **PASS**.
6. **Outcome & Unified Dossier:**
   - Under **Mode 2** (or after quick supervisor tap under **Mode 1**), `CP-20261227-9K4M2P` transitions to `Fixed`, recording an immutable entry in `STATUS_AUDIT_LOG`.
   - The resident opens `CP-20261227-9K4M2P` and sees **Before (Waterlogged)** side-by-side with **After (Drained Road)**, distance badge (`5.9 m from reported spot`), and verification timestamp — closing the trust loop cleanly for both the citizen and the municipal team.

---

## 8. Key Risks, Practical Edge Cases & Clarifications Needed

| Edge Case / Risk | Practical Mitigation |
|---|---|
| **Poor mobile signal at the fix site** | Support an **offline signed capture queue** (short-lived device-signed bundle with local monotonic clock + GPS fix, uploaded once connectivity returns, flagged clearly as *Offline-Captured* for supervisor visibility). |
| **Urban GPS drift > 10 m near flyovers/dense alleys** | Never silently trap an honest engineer: provide a **"GPS Drift Exception Request"** that attaches the live photo + raw GPS accuracy reading (`±22 m`) and routes to a supervisor for manual visual comparison against the original photo. |
| **False positives in AI-photo detectors** | Never auto-accuse or penalize staff from a single ML score; combine provenance + replay hash + advisory AI score with human supervisor review. |
| **Web PWA vs. Native App security gap** | Today's browser-local CivicPulse AI PWA cannot enforce hardware device attestation or prevent virtual-camera spoofing; production rollout of same-phone cryptographic binding requires a lightweight **native Android/iOS client (or Capacitor/Flutter wrapper)** + backend server. |

### Open Decisions for Clarification
1. **Definitive GPS Tolerance Policy:** Which Band B (`5–10 m`) policy do you prefer — **Option 1** (`≤ 5 m` auto-pass + `5–10 m` supervisor spot-check + `> 10 m` reject), **Option 2** (strict `≤ 5 m` hard cutoff), or **Option 3** (uniform `≤ 10 m` auto-pass)?
2. **Target Depth / Next Step:** Would you like to keep this purely as an architectural design blueprint for your DTU mentoring / Finale dossier, or eventually plan a phased implementation (e.g., backend schema + simulated verification flow in Tier 3)?
