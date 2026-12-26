# CivicPulse AI — Data Schema, Workflow & Privacy Specification

**Document Status:** Active Baseline (Tier 1 + Tier 2 Local PWA Prototype)  
**Last Updated:** 26 December 2026  
**Milestone Coverage:** Days 1–10 Exit Deliverable + Tier 2 Geospatial & PWA Extensions

---

## 1. Issue Taxonomy

Citizens classify civic infrastructure reports into one of five standardized categories:

1. `Road damage`
2. `Waterlogging`
3. `Overflowing drain/sewer`
4. `Streetlight issue`
5. `Other`

---

## 2. Report Record Schema (`civicpulse_stage2_v1`)

All records are stored locally in the user's browser under `localStorage["civicpulse_stage2_v1"]` as a JSON array. Legacy Stage-2 v1 records created prior to Tier 1 are automatically upgraded on load without data loss.

```json
{
  "id": "CP-20261226-6EA9XE",
  "category": "Road damage",
  "description": "Deep pothole near bypass edge",
  "location": "Tilapata near Roop Vaas Bypass",
  "photo": "data:image/jpeg;base64,...",
  "photoMeta": {
    "originalBytes": 1842300,
    "storedBytes": 89410,
    "width": 960,
    "height": 720,
    "compressed": true,
    "exifStripped": true
  },
  "status": "Assigned",
  "created": "2026-12-26T13:57:00.000Z",
  "updated": "2026-12-26T13:58:12.000Z",
  "history": [
    {
      "status": "Submitted",
      "at": "2026-12-26T13:57:00.000Z",
      "note": "Report saved locally."
    },
    {
      "status": "Assigned",
      "at": "2026-12-26T13:58:12.000Z",
      "note": "Verified pothole photo; assigned for inspection"
    }
  ],
  "reviewerNote": "Verified pothole photo; assigned for inspection",
  "duplicateCandidates": [
    {
      "id": "CP-20261226-ABC123",
      "matchType": "similar",
      "score": 1,
      "reason": "Same category and overlapping location terms (100% token match)"
    }
  ],
  "sample": false
}
```

### Field Constraints

| Field | Type | Constraints / Rules |
|---|---|---|
| `id` | `string` | Unique identifier formatted `CP-YYYYMMDD-XXXXXX` using `crypto.getRandomValues` (collision-checked against existing records). |
| `category` | `string` | Required; must match one of the 5 allowed taxonomy values. |
| `description` | `string` | Required; trimmed non-empty text, max **500 characters**. |
| `location` | `string` | Required; trimmed non-empty text (supports English and Unicode/Hindi Devanagari), max **160 characters**. |
| `photo` | `string` | Optional; strictly validated against `/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i`. SVG and external URLs are rejected. |
| `status` | `string` | Enum: `Submitted`, `Under Review`, `Assigned`, `Resolved`. |
| `created` / `updated` | `string` | ISO-8601 UTC timestamps. |
| `history` | `array` | Append-only audit array recording `{ status, at, note }` for every transition. |
| `reviewerNote` | `string` | Optional text, max **300 characters**. |
| `duplicateCandidates` | `array` | Up to 3 active candidate references flagged at submission (`exact` or `similar` token overlap). |
| `sample` | `boolean` | `true` only for explicitly loaded demo sample records; rendered with a `SAMPLE DATA` pill. |

---

## 3. Status Lifecycle

```text
Submitted ──► Under Review ──► Assigned ──► Resolved
```

- Every report enters at `Submitted`.
- In Tier 1 (browser-local demo), the Reviewer Console simulates human triage transitions and logs each change into `history[]`.
- Resolved reports are excluded from active duplicate-candidate flagging so recurring future faults at the same location are not suppressed by old closed tickets.

---

## 4. Duplicate-Candidate Heuristic Rules (Rule-Based, Non-AI)

1. Normalize location text using Unicode NFKC + lowercase while preserving Unicode letters, combining marks (`\p{M}`, required for Devanagari vowel signs), and digits (`\p{N}`).
2. Compare only against active (non-`Resolved`) reports in the **same category**.
3. Flag as **`exact`** (`score = 1.0`) if normalized location strings are identical.
4. Otherwise strip common English/Hinglish/Hindi location connectors (`near`, `at`, `ke`, `paas`, `के`, `पास`, `में`, etc.) and compute Jaccard token overlap:
   - Flag as **`similar`** if `Jaccard >= 0.50` AND either `intersection >= 2` tokens OR (`union <= 2` and shared token length `>= 5`).
5. **Advisory policy:** The heuristic never blocks submission or deletes reports. Candidate links are saved onto the report for human reviewer inspection.

---

## 5. Privacy, Safety & Security Safeguards

### Implemented in Tier 1 (Browser PoC)
- **Data Minimization:** No name, phone number, email, Aadhaar, or account login is requested or stored.
- **No Unintended Data Transmission:** All form inputs and photos remain strictly inside the local browser (`localStorage`); zero third-party trackers, CDNs, or remote API calls exist.
- **Automatic EXIF Stripping:** Optional photos are re-encoded onto an HTML5 `<canvas>` (max 960 px JPEG), automatically discarding embedded camera EXIF metadata (device model, timestamps, raw GPS tags).
- **XSS Hardening:** All user-entered strings are HTML-escaped via `esc()`, and all stored/loaded `photo` values are strictly validated as raster base64 Data URLs (blocking `image/svg+xml` and script injection).
- **User Guidance:** Explicit reminders instruct reporters to avoid capturing identifiable faces, license plates, or private home details.

### Planned for Tier 2 (Multi-User Backend & Map Increment)
- Server-side authentication and Row-Level Security (RLS) separating anonymous/citizen report creation from authenticated reviewer status mutations.
- Explicit opt-in consent before requesting browser Geolocation API coordinates, with manual pin adjustment and address-only fallback.
- Defined retention/deletion policy and abuse rate-limiting prior to any public pilot.
- Strict server-side proxying for any future AI/API keys (never shipped in frontend source code).
