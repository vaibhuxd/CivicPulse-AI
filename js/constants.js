(function (root) {
  "use strict";

  const STORAGE_KEY = "civicpulse_stage2_v1";
  const REVIEWER_SESSION_KEY = "civicpulse_demo_reviewer_unlocked";
  const DEVICE_ID_KEY = "civicpulse_device_id_v1";
  const DEMO_REVIEWER_PASSCODE = "CIVIC2026";

  const CATEGORIES = Object.freeze([
    "Road damage",
    "Waterlogging",
    "Overflowing drain/sewer",
    "Streetlight issue",
    "Other"
  ]);

  const STATUSES = Object.freeze([
    "Submitted",
    "Under Review",
    "Assigned",
    "Pending Audit",
    "Resolved"
  ]);

  const ASSIGNMENT_QUEUES = Object.freeze([
    "Unassigned",
    "Road Maintenance (Demo)",
    "Drainage & Waterlogging (Demo)",
    "Streetlight & Electrical (Demo)",
    "General Civic Review (Demo)"
  ]);

  const LIMITS = Object.freeze({
    DESCRIPTION_MAX: 500,
    LOCATION_MAX: 160,
    REVIEWER_NOTE_MAX: 300,
    RAW_IMAGE_MAX_BYTES: 8 * 1024 * 1024,
    STORED_IMAGE_TARGET_BYTES: 180 * 1024,
    STORED_IMAGE_MAX_BYTES: 700 * 1024,
    IMAGE_MAX_DIMENSION: 960,
    ESTIMATED_LOCALSTORAGE_BYTES: 5 * 1024 * 1024,
    GEO_DUPLICATE_RADIUS_METERS: 200,
    // Option 1 Two-Band Fix Verification Policy (preserving both 5 m and +-5-10 m requirements)
    FIX_STRICT_PASS_METERS: 5,
    FIX_MAX_TOLERANCE_METERS: 10,
    CHALLENGE_TTL_MS: 5 * 60 * 1000
  });

  const ALLOWED_IMAGE_MIME_TYPES = Object.freeze([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif"
  ]);

  // Clearly labelled sample records anchored near Tilapata / Roop Vaas Bypass, Dadri, UP
  const SAMPLE_REPORTS = Object.freeze([
    {
      id: "CP-SAMPLE-001",
      category: "Road damage",
      description:
        "Sample report: uneven road surface and road-edge pothole observed along the bypass approach. Clearly labelled demo entry.",
      location: "Tilapata near Roop Vaas Bypass",
      coords: { lat: 28.5442, lng: 77.5298, accuracy: 5, source: "sample" },
      photo: "",
      photoMeta: null,
      status: "Submitted",
      assignee: "Unassigned",
      created: "2026-10-10T09:15:00.000Z",
      updated: "2026-10-10T09:15:00.000Z",
      history: [
        {
          status: "Submitted",
          at: "2026-10-10T09:15:00.000Z",
          note: "Sample demonstration record loaded locally."
        }
      ],
      reviewerNote: "",
      duplicateCandidates: [],
      fixEvidence: null,
      sample: true
    },
    {
      id: "CP-SAMPLE-002",
      category: "Waterlogging",
      description:
        "Sample report: standing water and muddy edges near the road beside local buildings. Demo entry for testing location-verified fix closure.",
      location: "Tilapata near All India Container Depot, Dadri",
      coords: { lat: 28.5326, lng: 77.5254, accuracy: 6, source: "sample" },
      photo: "",
      photoMeta: null,
      status: "Assigned",
      assignee: "Drainage & Waterlogging (Demo)",
      created: "2026-10-10T10:30:00.000Z",
      updated: "2026-10-10T11:00:00.000Z",
      history: [
        {
          status: "Submitted",
          at: "2026-10-10T10:30:00.000Z",
          note: "Sample demonstration record loaded locally."
        },
        {
          status: "Assigned",
          at: "2026-10-10T11:00:00.000Z",
          note: "Assigned to Drainage Maintenance (Demo) for on-site clearance."
        }
      ],
      reviewerNote: "Assigned to Drainage Maintenance (Demo) for on-site clearance.",
      duplicateCandidates: [],
      fixEvidence: null,
      sample: true
    },
    {
      id: "CP-SAMPLE-003",
      category: "Streetlight issue",
      description:
        "Sample report: reported dark stretch along local market/dhaba frontage requiring nighttime on-site verification.",
      location: "Tilapata Main Stretch, Dadri",
      coords: { lat: 28.5378, lng: 77.5282, accuracy: 5, source: "sample" },
      photo: "",
      photoMeta: null,
      status: "Under Review",
      assignee: "Streetlight & Electrical (Demo)",
      created: "2026-10-10T14:20:00.000Z",
      updated: "2026-10-10T15:10:00.000Z",
      history: [
        {
          status: "Submitted",
          at: "2026-10-10T14:20:00.000Z",
          note: "Sample demonstration record loaded locally."
        },
        {
          status: "Under Review",
          at: "2026-10-10T15:10:00.000Z",
          note: "Scheduled for evening operating-hours inspection (demo)."
        }
      ],
      reviewerNote: "Scheduled for evening operating-hours inspection (demo).",
      duplicateCandidates: [],
      fixEvidence: null,
      sample: true
    },
    {
      id: "CP-SAMPLE-004",
      category: "Overflowing drain/sewer",
      description:
        "Sample resolved record: illustrates how verified closed cases move automatically into the separate Resolved section (demonstration entry only; not an official repair claim).",
      location: "Tilapata near Government School Road, Dadri",
      coords: { lat: 28.5352, lng: 77.5268, accuracy: 5, source: "sample" },
      photo: "",
      photoMeta: null,
      status: "Resolved",
      assignee: "Drainage & Waterlogging (Demo)",
      created: "2026-10-09T08:00:00.000Z",
      updated: "2026-10-10T16:30:00.000Z",
      history: [
        {
          status: "Submitted",
          at: "2026-10-09T08:00:00.000Z",
          note: "Sample demonstration record loaded locally."
        },
        {
          status: "Assigned",
          at: "2026-10-09T11:30:00.000Z",
          note: "Assigned to Drainage & Waterlogging (Demo)."
        },
        {
          status: "Resolved",
          at: "2026-10-10T16:30:00.000Z",
          note: "Sample closed record demonstrating the separate Resolved archive section (not an official municipal repair)."
        }
      ],
      reviewerNote:
        "Sample closed record demonstrating the separate Resolved archive section (not an official municipal repair).",
      duplicateCandidates: [],
      fixEvidence: null,
      sample: true
    }
  ]);

  const api = {
    STORAGE_KEY,
    REVIEWER_SESSION_KEY,
    DEVICE_ID_KEY,
    DEMO_REVIEWER_PASSCODE,
    CATEGORIES,
    STATUSES,
    ASSIGNMENT_QUEUES,
    LIMITS,
    ALLOWED_IMAGE_MIME_TYPES,
    SAMPLE_REPORTS
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.CivicPulse = root.CivicPulse || {};
    root.CivicPulse.Constants = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
