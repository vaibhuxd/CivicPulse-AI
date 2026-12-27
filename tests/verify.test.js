"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Verify = require("../js/verify.js");
const Storage = require("../js/storage.js");

function createMemBackend() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k)
  };
}

const SAMPLE_JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/";
const SAMPLE_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB";

describe("Verify — Option 1 GPS tolerances, same-phone challenge, and AI-photo screening", function () {
  it("enforces Option 1 two-band GPS tolerance (<=5m STRICT_PASS, 5-10m GRAY_ZONE, >10m REJECTED)", function () {
    const orig = { lat: 28.5326, lng: 77.5254, source: "gps" };

    const pass3m = Verify.evaluateLocationTolerance(orig, Verify.simulateNearbyCoords(orig, 3));
    assert.equal(pass3m.band, "STRICT_PASS");
    assert.equal(pass3m.allowed, true);
    assert.equal(pass3m.requiresAudit, false);

    const gray7m = Verify.evaluateLocationTolerance(orig, Verify.simulateNearbyCoords(orig, 7.5));
    assert.equal(gray7m.band, "GRAY_ZONE");
    assert.equal(gray7m.allowed, true);
    assert.equal(gray7m.requiresAudit, true);

    const far20m = Verify.evaluateLocationTolerance(orig, Verify.simulateNearbyCoords(orig, 20));
    assert.equal(far20m.band, "REJECTED");
    assert.equal(far20m.allowed, false);
  });

  it("enforces same-phone binding, expiry, and single-use consumption on verification challenges", function () {
    const now = Date.parse("2026-12-27T10:00:00.000Z");
    const chal = Verify.createVerificationChallenge("CP-TEST-1", "DEV-PHONE1", now);

    assert.equal(Verify.validateChallenge(chal, "CP-TEST-1", "DEV-PHONE1", now + 1000).valid, true);
    // Different phone rejected
    assert.equal(Verify.validateChallenge(chal, "CP-TEST-1", "DEV-OTHER2", now + 1000).valid, false);
    // Wrong reference ID rejected
    assert.equal(Verify.validateChallenge(chal, "CP-TEST-2", "DEV-PHONE1", now + 1000).valid, false);
    // Expired after 5 minutes rejected
    assert.equal(Verify.validateChallenge(chal, "CP-TEST-1", "DEV-PHONE1", now + 6 * 60 * 1000).valid, false);
    // Consumed challenge rejected
    chal.consumed = true;
    assert.equal(Verify.validateChallenge(chal, "CP-TEST-1", "DEV-PHONE1", now + 1000).valid, false);
  });

  it("detects AI-generator metadata markers and duplicate photo replay hashes", function () {
    const markers = Verify.scanRawBytesForAiMarkers("...XMP... Adobe Firefly ... trainedAlgorithmicMedia ...");
    assert.equal(markers.length >= 2, true);

    const cleanLive = Verify.evaluateMediaAuthenticity(
      { captureIntegrity: "LIVE_CAMERA", sha256: "abc123", dHash: "0011223344556677", aiMarkerHits: [] },
      []
    );
    assert.equal(cleanLive.decision, "PASS");
    assert.equal(cleanLive.score < 0.35, true);

    const aiTagged = Verify.evaluateMediaAuthenticity(
      { captureIntegrity: "FILE_FALLBACK", sha256: "xyz999", dHash: "ffeeddccbbaa9988", aiMarkerHits: ["Midjourney metadata marker"] },
      []
    );
    assert.equal(aiTagged.decision, "HOLD_FOR_AUDIT");
    assert.equal(aiTagged.score >= 0.75, true);

    // Replay detection against an existing ticket
    const existingRows = [
      { id: "CP-PREV-1", photoMeta: { sha256: "dup-sha-1", dHash: "1122334455667788" } }
    ];
    const replay = Verify.evaluateMediaAuthenticity(
      { captureIntegrity: "LIVE_CAMERA", sha256: "dup-sha-1", dHash: "1122334455667788", aiMarkerHits: [] },
      existingRows
    );
    assert.equal(replay.replayHit, true);
    assert.equal(replay.decision !== "PASS", true);
  });

  it("blocks dropdown-only Resolved closure and enforces on-site fix + supervisor audit workflow", function () {
    const store = Storage.createReportStore(createMemBackend());
    const added = store.addReport(
      [],
      {
        category: "Waterlogging",
        description: "Standing water outside school gate",
        location: "Tilapata School Road",
        coords: { lat: 28.5326, lng: 77.5254, source: "gps" },
        photo: SAMPLE_PNG,
        photoMeta: { sha256: "orig-hash-1", dHash: "0000000000000000" }
      },
      []
    );
    let rows = added.rows;
    const id = added.report.id;

    // 1. Status-only Resolved MUST be blocked
    const blocked = store.updateReportStatus(rows, id, "Resolved", "Trying shortcut");
    assert.equal(blocked.ok, false);
    assert.equal(blocked.blockedByPolicy, true);

    // 2. Fix photo > 10 m away MUST be rejected
    const device = "DEV-FIELD01";
    const cFar = Verify.createVerificationChallenge(id, device);
    const farRes = store.submitFixEvidence(rows, id, {
      challenge: cFar,
      deviceId: device,
      photo: SAMPLE_JPEG,
      coords: Verify.simulateNearbyCoords(added.report.coords, 24),
      captureIntegrity: "LIVE_CAMERA",
      sha256: "fix-hash-far",
      dHash: "ffffffffffffffff"
    });
    assert.equal(farRes.ok, false);
    assert.equal(farRes.stage, "location");

    // 3. Fix photo in Gray Zone (7.4 m) routes to Pending Audit, keeping original photo intact
    const cGray = Verify.createVerificationChallenge(id, device);
    const grayRes = store.submitFixEvidence(rows, id, {
      challenge: cGray,
      deviceId: device,
      photo: SAMPLE_JPEG,
      coords: Verify.simulateNearbyCoords(added.report.coords, 7.4),
      captureIntegrity: "LIVE_CAMERA",
      sha256: "fix-hash-gray",
      dHash: "ffffffffffffffff",
      note: "Drain cleared"
    });
    assert.equal(grayRes.ok, true);
    assert.equal(grayRes.status, "Pending Audit");
    assert.equal(grayRes.needsSupervisorAudit, true);
    assert.equal(cGray.consumed, true);
    rows = grayRes.rows;

    // Original photo and reference ID are preserved alongside fix evidence
    const auditedRec = rows.find((r) => r.id === id);
    assert.equal(auditedRec.photo, SAMPLE_PNG);
    assert.equal(auditedRec.fixEvidence.photo, SAMPLE_JPEG);

    // 4. Supervisor rejects -> returns to Assigned and clears fixEvidence
    const rej = store.reviewPendingFix(rows, id, false, "Please recapture closer");
    assert.equal(rej.ok, true);
    rows = rej.rows;
    assert.equal(rows[0].status, "Assigned");
    assert.equal(rows[0].fixEvidence, null);

    // 5. Fix photo <= 5 m (2.8 m) with LIVE_CAMERA & clean authenticity -> auto-Resolved
    const cStrict = Verify.createVerificationChallenge(id, device);
    const passRes = store.submitFixEvidence(rows, id, {
      challenge: cStrict,
      deviceId: device,
      photo: SAMPLE_JPEG,
      coords: Verify.simulateNearbyCoords(added.report.coords, 2.8),
      captureIntegrity: "LIVE_CAMERA",
      sha256: "fix-hash-pass",
      dHash: "aaaaaaaaaaaaaaaa",
      note: "Culvert cleared and dry"
    });
    assert.equal(passRes.ok, true);
    assert.equal(passRes.status, "Resolved");
    assert.equal(passRes.needsSupervisorAudit, false);
    assert.equal(passRes.report.fixEvidence.distanceBand, "STRICT_PASS");
  });
});
