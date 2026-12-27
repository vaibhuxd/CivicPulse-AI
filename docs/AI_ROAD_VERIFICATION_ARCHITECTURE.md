# AI Architecture for Automated Road Issue & Fix Verification

**Document Type:** AI & Computer Vision System Architecture Blueprint *(Proposed Target Design — Not Currently Implemented in Browser-Local Prototype)*  
**Core Mandate:** The **reviewer only posts images** (initial road issue photo + follow-up fix photo); the **AI pipeline exclusively analyzes both images and renders the verification verdict**.  
**Core Assumption Preserved:** **GPS is exact and completely reliable.**

---

## 1. Why AI Visual Verification Is Still Critical When GPS Is Perfect

Even with a **100% perfect GPS system**, coordinates alone only confirm *where the device was located*—not *what the camera photographed*. Without visual verification, a valid GPS coordinate can still be paired with:
- **Somebody else's road:** Pointing the camera at an adjacent intact lane, a parallel service road, a clean driveway 2 meters away, or turning 180° away from the defect.
- **Gallery / recycled uploads:** Uploading a previously saved photo of a smooth road while physically standing at the exact GPS coordinate.
- **Hidden or obscured defects:** Photographing the exact road while a parked vehicle, puddle, shadow, or bystander hides the still-broken pothole.
- **Synthetic or irrelevant photos:** AI-generated "repaired road" images, blurry frames, or non-road shots.

The architecture below solves all four challenges automatically through a **5-stage computer vision and multimodal AI pipeline**, leaving the reviewer with zero judgment or approval responsibility.

---

## 2. End-to-End AI Pipeline Architecture

```mermaid
flowchart TD
    subgraph Inputs["Inputs (Reviewer Posts Images Only)"]
        I1["Image 1: Initial Road Issue Photo"]
        G1["Exact GPS 1 (Perfect)"]
        I2["Image 2: Follow-Up Fix Photo"]
        G2["Exact GPS 2 (Perfect)"]
    end

    subgraph S1["Stage 1: Validity, Authenticity & Road-Domain Gate"]
        Q["Quality Check (Blur, Exposure, Resolution)"]
        AUTH["AI-Generated & Replay-Hash Screening (C2PA + Forensic ML + pHash)"]
        DOM["Road Surface Segmentation Mask (SegFormer / Mask2Former)"]
    end

    subgraph S2["Stage 2: Initial Defect Detection & Visual Signature (Image 1)"]
        DET1["Road Defect Detector & Segmenter (YOLOv11-Seg / Mask2Former)"]
        SIG["Store Case Visual Signature: Defect Class, Mask M1, Static Keypoints K1, Scene Vector E1"]
    end

    subgraph S3["Stage 3: Same-Road Anti-Substitution Check (Image 1 vs. Image 2)"]
        GPSCHK["Exact GPS Match Gate (G1 == G2 Site Bounds)"]
        VPR["Coarse Background Place Recognition (DINOv2 / EigenPlaces, Defect Masked)"]
        HOMO["Fine Geometric Alignment (SuperPoint + LightGlue + RANSAC Homography H)"]
    end

    subgraph S4["Stage 4: Target-Spot Occlusion & Fix Verification (Image 2)"]
        WARP["Project Original Defect Mask M1 onto Image 2 via H -> Target ROI"]
        OCC["Occlusion Check inside Target ROI (Cars, People, Shadows)"]
        DET2["Re-Run Road Defect Segmenter on Image 2 -> Mask M2"]
        VLM["Multimodal Vision-Language Cross-Check (Aligned Before/After Pair)"]
    end

    subgraph S5["Stage 5: Automated AI Verdict Engine (No Reviewer Decision)"]
        DEC{"AI Decision Logic"}
        V_OK["VERIFIED_FIXED"]
        V_NO["NOT_FIXED / PARTIALLY_FIXED"]
        V_DIFF["INVALID: DIFFERENT_ROAD_OR_ANGLE"]
        V_BAD["INVALID: LOW_QUALITY / OCCLUDED / FAKE"]
    end

    I1 --> Q --> AUTH --> DOM --> DET1 --> SIG
    G1 --> SIG
    I2 --> Q
    G2 --> GPSCHK
    SIG --> GPSCHK --> VPR --> HOMO
    HOMO --> WARP --> OCC --> DET2 --> VLM --> DEC
    DEC --> V_OK
    DEC --> V_NO
    DEC --> V_DIFF
    DEC --> V_BAD
```

---

## 3. Stage-by-Stage Technical Breakdown

### Stage 1 — Image Validity, Authenticity & Road-Domain Gate *(Runs on Both Image 1 and Image 2)*
Before comparing roads or assessing repairs, every uploaded image passes three automated filters:
1. **Image Quality Assessment:** Measures sharpness (Laplacian variance / BRISQUE), dynamic range (rejects pitch-black or blown-out frames), and minimum resolution. Low-quality images immediately fail with `INVALID_LOW_QUALITY`.
2. **Authenticity & Anti-Replay Screening:**
   - **Global Replay Index:** Computes cryptographic `SHA-256`, perceptual hash (`pHash`), and deep visual embedding (`DINOv2`) and queries a vector database of all previously submitted photos. Exact or near-duplicate reuse of another case's photo fails immediately (`REJECTED_REPLAYED_IMAGE`).
   - **Synthetic / AI-Generated Image Detection:** Checks C2PA Content Credentials + raw metadata anomalies + an ensemble forensic classifier trained on diffusion/GAN artifacts (especially inpainting artifacts where a pothole was digitally erased!). High-confidence synthetic or edited images fail with `REJECTED_SYNTHETIC_OR_EDITED`.
3. **Road-Surface Semantic Gate:** Runs a semantic segmentation model (e.g., **SegFormer** or **Mask2Former** trained on Mapillary Vistas / Cityscapes) to compute a pixel-level **Road Mask ($R$)**. If drivable road/street surface accounts for less than a minimum frame threshold (e.g., `< 15%`), the photo is rejected as `INVALID_NOT_A_ROAD`.

---

### Stage 2 — Image 1 Analysis: Distinguishing Road Issues & Storing the Baseline Signature
To determine **whether the road is genuinely broken** and **what specific type of road issue is present**, the AI runs a specialized defect detection and pixel-segmentation model:

- **Model Choice:** Fine-tuned instance segmentation architecture (**YOLOv11-Seg** or **Mask2Former**) trained on **RDD2022 (Road Damage Dataset — includes India)** augmented with local Indian urban hazard classes:
  - `POTHOLE_CAVITY` (deep depressions / broken asphalt)
  - `SURFACE_CRACKING` (alligator, longitudinal, transverse cracks)
  - `ROAD_EDGE_EROSION` (crumbled shoulders / uneven pavement)
  - `WATERLOGGING` (standing water on road mask $R_1$)
  - `DRAIN_OVERFLOW_OR_DEBRIS` (choked curbside drains, mud/rubble obstructing lane)
- **Automated Gate on Image 1:**
  - If no defect class exceeds confidence threshold (e.g., `conf ≥ 0.45`) inside the road mask $R_1$, the AI rejects the initial report automatically as **`NO_DEFECT_DETECTED`**.
  - If one or more defects are confirmed, the AI computes:
    - **Defect Class(es) & Pixel Mask ($M_1$)**
    - **Severity Score** (based on defect pixel area relative to road mask, cavity depth cues via monocular depth estimation such as Depth Anything V2, and lane-center vs. edge position)
    - **Static Scene Anchor Fingerprint:** Extracts keypoints ($K_1$) and global scene embeddings ($E_1$) **exclusively from non-defect static background pixels** (curbs, building facades, compound walls, electric poles, signage, tree trunks—explicitly masking out the broken road area $M_1$ and movable objects like cars/pedestrians!).
  - Everything is stored immutably under the case ID alongside exact `GPS_1`.

---

### Stage 3 — Catching "Somebody Else's Road": Exact GPS + Geometric Same-Scene Verification
When the reviewer posts **Image 2** (with exact `GPS_2`), the AI performs a **3-tier spatial and visual lock** to prove Image 2 shows the *exact same physical road segment* as Image 1:

```mermaid
sequenceDiagram
    participant Reviewer as Reviewer (Posts Image Only)
    participant API as AI Verification Orchestrator
    participant Geo as Exact GPS Gate
    participant VPR as Same-Road Matcher (DINOv2 + LightGlue)
    participant FixAI as Defect & VLM Judge

    Reviewer->>API: Upload Image 2 + Exact GPS 2 (for Case ID)
    API->>Geo: Verify GPS 2 matches Case GPS 1
    alt Different Coordinates
        Geo-->>API: REJECTED_GPS_MISMATCH
    else Exact GPS Match
        API->>VPR: Mask dynamic regions (cars + original defect M1)
        VPR->>VPR: Coarse background similarity (DINOv2) + Fine feature matching (SuperPoint + LightGlue)
        VPR->>VPR: Estimate 2D Homography Matrix H via RANSAC
        alt Insufficient Geometric Inliers
            VPR-->>API: INVALID_DIFFERENT_ROAD_OR_ANGLE
        else Homography H Verified
            VPR->>FixAI: Warp Original Defect Mask M1 onto Image 2 -> Target ROI
            FixAI->>FixAI: Check ROI Occlusion + Re-run Defect Segmenter M2 + VLM Pair Check
            FixAI-->>API: Automated Verdict (VERIFIED_FIXED | NOT_FIXED | OCCLUDED)
        end
    end
```

1. **Tier 3A — Exact GPS Match Gate (Fast Hard Filter):** Since GPS is assumed perfect, `GPS_2` must match `GPS_1` at the reported location. Any mismatch immediately rejects the upload as `INVALID_DIFFERENT_LOCATION` before running GPU vision models.
2. **Tier 3B — Masked Visual Place Recognition (Coarse Check):** Runs **DINOv2 / EigenPlaces** on Image 2 with dynamic classes (vehicles, people) masked out, comparing global background embedding $E_2$ against $E_1$. Quickly eliminates 180°-flipped views or completely different scenes taken from the same junction.
3. **Tier 3C — Local Feature Matching + RANSAC Homography (Gold-Standard Same-Road Proof):**
   - Extracts dense local visual features (**SuperPoint + LightGlue** or detector-free **LoFTR**) across **static background regions** (explicitly excluding the original defect area $M_1$ so the fact that the pothole was filled does *not* hurt matching, and excluding vehicles/sky!).
   - Estimates a geometric **2D Homography matrix ($H$)** using **RANSAC** that maps pixel coordinates from Image 1 onto Image 2.
   - **Why this defeats "somebody else's road":** Even two asphalt roads that look generically similar will fail geometric RANSAC consistency—curb angles, wall textures, pole positions, cracks outside the patch, and drain grates will not project consistently under a single valid Homography $H$.
   - If geometrically verified inliers fall below threshold (e.g., `< 25 inliers` or high reprojection error) → AI outputs **`INVALID_DIFFERENT_ROAD_OR_ANGLE`**.

---

### Stage 4 — Verifying Whether the Road Is Actually Fixed (Image 2 Analysis)
Once Stage 3 proves Image 2 shows the exact same road and yields the exact pixel-alignment matrix $H$, the AI verifies the repair specifically at the **exact spot that was broken**:

1. **Projecting the Original Damage Region:** Warps Image 1's exact defect mask $M_1$ through Homography $H$ onto Image 2, creating the **Target Repair Region of Interest ($M_{1 \to 2}$)**.
2. **Occlusion & Obstruction Guard:** Checks semantic segmentation inside $M_{1 \to 2}$ in Image 2 for vehicles, motorcycles, pedestrians, construction cones, tarps, or severe glare/shadow. If `> 30%` of the target repair area is covered → AI outputs **`INVALID_TARGET_AREA_OCCLUDED`** (*"Original defect area is obscured by a vehicle/object; post a clear unobstructed photo"*).
3. **Pixel-Level Defect Re-Detection & Surface Continuity Check:**
   - Runs the **exact same Road Defect Segmentation Model** from Stage 2 on Image 2, producing new defect mask $M_2$.
   - Computes two quantitative metrics inside $M_{1 \to 2}$ (expanded slightly by a small buffer to catch shifted water/debris):
     - **Defect Clearance Ratio:**
       $$\text{ClearanceRatio} = 1 - \frac{\text{Area}(M_2 \cap M_{1 \to 2})}{\text{Area}(M_{1 \to 2})}$$
     - **Road Surface Continuity Score:** Verifies that the pixels inside $M_{1 \to 2}$ are now classified as continuous drivable road surface (fresh asphalt/concrete patch inside $R_2$) rather than standing water, loose mud, or an open trench.
4. **Paired Vision-Language Model (VLM) Final Reasoning Check:**
   - Feeds the spatially aligned before/after pair—Image 1 with $M_1$ outlined and Image 2 with the projected $M_{1 \to 2}$ outlined—plus the quantitative scores into a **Multimodal VLM** (e.g., Gemini Vision / Qwen2.5-VL) constrained to a structured JSON rubric answering:
     1. *Do the static landmarks confirm the same road spot?*
     2. *Is the originally damaged region clearly repaired with solid road surface, partially repaired, or still damaged?*
     3. *Are there signs of digital editing or superficial concealment (e.g., temporary boards/mud)?*
   - The VLM acts as a high-level semantic verifier that catches edge cases pure segmentation models miss (such as a pothole merely filled with rainwater or loose bricks instead of paved asphalt!).

---

## 4. Automated AI Verdict Matrix (Zero Reviewer Assessment)

The reviewer never selects "Fixed" or "Rejected"—the reviewer solely uploads Image 1 and Image 2. The AI autonomously assigns the final state:

| AI Verdict | Triggering Condition | Automated System Action |
|---|---|---|
| **`VERIFIED_FIXED`** | Valid road + Authentic + Exact GPS + Homography $H$ verified + Target ROI unobstructed + `ClearanceRatio ≥ 0.85` + Road surface continuous + VLM confirms repair. | Automatically marks case **Fixed** and publishes the aligned Before/After AI verification report (overlay + confidence + explanation). |
| **`PARTIALLY_FIXED`** | Same road confirmed & unobstructed, but `0.40 ≤ ClearanceRatio < 0.85` or minor residual cracking/water remains in $M_{1 \to 2}$. | Keeps case **Open (Partial Repair)** with a visual bounding-box overlay showing remaining damaged area. |
| **`NOT_FIXED`** | Same road confirmed & unobstructed, but `ClearanceRatio < 0.40` or same defect still detected inside $M_{1 \to 2}$. | Keeps case **Open (Unresolved)** and flags the follow-up photo as showing persistent damage. |
| **`INVALID_DIFFERENT_ROAD`** | Exact GPS mismatch **or** VPR + LightGlue Homography fails geometric landmark alignment. | Rejects Image 2 cleanly (*"Photo does not visually match the original road scene/angle"*) without closing the case. |
| **`INVALID_OCCLUDED_OR_QUALITY`** | Blurry/dark image, non-road scene, or >30% of $M_{1 \to 2}$ hidden by a car/person/object. | Rejects Image 2 cleanly and instructs the uploader to capture a clear, unobstructed frame of the exact spot. |
| **`REJECTED_SYNTHETIC_OR_REPLAY`** | Duplicate `pHash`/embedding replay from another ticket, C2PA AI tag, or high-confidence inpainting/synthetic manipulation. | Rejects image, logs an automated integrity alert, and keeps the case **Open**. |

---

## 5. Practical Deployment, Cost & Performance Architecture

To keep inference fast, accurate, and affordable rather than running expensive heavy models on every bad image, deploy the pipeline as a **cascading GPU/CPU microservice funnel**:

| Funnel Layer | Compute Tier | Typical Latency | Purpose |
|---|---|---:|---|
| **1. GPS Match + Quality + `pHash` Replay** | CPU Serverless / API | `< 50 ms` | Eliminates wrong-GPS, blurry, or recycled photos instantly at near-zero cost. |
| **2. Road & Defect Segmentation (`YOLOv11-Seg`)** | Lightweight GPU (T4 / L4) | `~120 ms` | Verifies road presence, classifies defect type, extracts $M_1$ / $M_2$ and road mask. |
| **3. Same-Road Alignment (`DINOv2` + `LightGlue` + RANSAC)** | Lightweight GPU | `~250 ms` | Proves Image 2 is the exact same road and computes Homography $H$ to map $M_1 \to M_{1 \to 2}$. |
| **4. Forensic AI-Photo Detector + Paired VLM Check** | Async Worker / Managed Vision API | `~1–3 s` | Runs only on images passing Stages 1–3; catches synthetic edits & subtle fake repairs. |

### Crucial Engineering Safeguards for Real-World Reliability
1. **Lighting & Seasonal Drift Tolerance:** Road repairs happen days or weeks later (day vs. overcast, dry vs. wet). Using **LightGlue / LoFTR** (trained across extreme illumination and viewpoint changes) plus masking out the road surface during alignment ensures legitimate repairs taken at different times of day still match reliably.
2. **Training & Hard-Negative Evaluation:** Before trusting 100% autonomous closure, benchmark on a labelled local validation set containing **hard negatives**:
   - Same GPS junction photographed facing the wrong direction;
   - Adjacent smooth lane 3 meters away;
   - Pothole temporarily covered by muddy water or a parked scooter;
   - Inpainted / AI-edited "fake fixed" versions of real broken road photos.
   Track **Same-Road False Acceptance Rate (`FAR < 1%`)** and **Fix Precision (`> 95%`)** as mandatory release gates.
3. **Explainable Output Artifact:** Every verdict stores the **projected ROI overlay image**, exact defect clearance percentage, matched keypoint count, authenticity score, and VLM rationale so citizens and auditors can immediately verify *why* the AI decided `VERIFIED_FIXED` or `INVALID_DIFFERENT_ROAD`.
