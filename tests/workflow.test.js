"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Utils = require("../js/utils.js");
const Duplicate = require("../js/duplicate.js");
const Media = require("../js/media.js");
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

describe("End-to-end report lifecycle & media validation", function () {
  it("runs complete submit -> duplicate flag -> status progression -> resolved non-duplicate workflow", function () {
    const store = Storage.createReportStore(createMemBackend());
    let rows = store.load().rows;

    // 1. Submit initial road-damage report
    const v1 = Utils.validateReportInput({
      category: "Road damage",
      description: "Large pothole at bypass turn",
      location: "Tilapata near Roop Vaas Bypass"
    });
    assert.equal(v1.valid, true);
    const d1 = Duplicate.findDuplicateCandidates(rows, v1.cleaned);
    assert.equal(d1.length, 0);

    const r1 = store.addReport(
      rows,
      { ...v1.cleaned, coords: { lat: 28.5442, lng: 77.5298, source: "gps" }, photo: "" },
      d1
    );
    assert.equal(r1.ok, true);
    rows = r1.rows;

    // 2. Submit second similar report -> should flag r1 as duplicate candidate & persist flag
    const v2 = Utils.validateReportInput({
      category: "Road damage",
      description: "Broken road surface near bypass",
      location: "Roop Vaas Bypass, Tilapata"
    });
    const d2 = Duplicate.findDuplicateCandidates(rows, v2.cleaned);
    assert.equal(d2.length, 1);
    assert.equal(d2[0].id, r1.report.id);

    const r2 = store.addReport(rows, { ...v2.cleaned, photo: "" }, d2);
    assert.equal(r2.ok, true);
    assert.equal(r2.report.duplicateCandidates.length, 1);
    assert.equal(r2.report.duplicateCandidates[0].id, r1.report.id);
    rows = r2.rows;

    // 3. Reviewer progresses r1 through Submitted -> Under Review -> Assigned (office triage)
    for (const nextStatus of ["Under Review", "Assigned"]) {
      const u = store.updateReportStatus(rows, r1.report.id, nextStatus, "Moved to " + nextStatus);
      assert.equal(u.ok, true);
      rows = u.rows;
    }

    // 3b. Verify Fix On-Site (<= 5 m, same device, live camera) transitions r1 -> Resolved
    const chal = Verify.createVerificationChallenge(r1.report.id, "DEV-WORKFLOW");
    const fixed = store.submitFixEvidence(rows, r1.report.id, {
      challenge: chal,
      deviceId: "DEV-WORKFLOW",
      photo: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/",
      coords: Verify.simulateNearbyCoords(r1.report.coords, 2.5),
      captureIntegrity: "LIVE_CAMERA",
      sha256: "wf-fix-hash",
      dHash: "1234567890abcdef",
      note: "Pothole patched on site"
    });
    assert.equal(fixed.ok, true);
    assert.equal(fixed.status, "Resolved");
    rows = fixed.rows;

    const finalR1 = rows.find((x) => x.id === r1.report.id);
    assert.equal(finalR1.status, "Resolved");
    assert.equal(finalR1.history.length, 4); // Submitted + Under Review + Assigned + Verified Resolved

    // 4. New report at same location should now match active r2 ONLY (not resolved r1)
    const d3 = Duplicate.findDuplicateCandidates(rows, {
      category: "Road damage",
      location: "Tilapata near Roop Vaas Bypass"
    });
    assert.equal(d3.some((m) => m.id === r1.report.id), false);
    assert.equal(d3.some((m) => m.id === r2.report.id), true);

    // 5. Reload from storage confirms full persistence
    const reloaded = store.load().rows;
    assert.equal(reloaded.length, 2);
    assert.equal(reloaded[0].status, "Resolved");
    assert.equal(reloaded[1].duplicateCandidates[0].id, r1.report.id);
  });

  it("validates image types and enforces 8 MB raw limit while blocking SVG", function () {
    assert.equal(Media.validateImageFile({ type: "image/jpeg", size: 250000 }).valid, true);
    assert.equal(Media.validateImageFile({ type: "image/png", size: 1200000 }).valid, true);
    assert.equal(Media.validateImageFile({ type: "image/webp", size: 500000 }).valid, true);

    const svgRes = Media.validateImageFile({ type: "image/svg+xml", size: 1024 });
    assert.equal(svgRes.valid, false);
    assert.match(svgRes.error, /SVG/i);

    const hugeRes = Media.validateImageFile({ type: "image/jpeg", size: 9 * 1024 * 1024 });
    assert.equal(hugeRes.valid, false);
    assert.match(hugeRes.error, /too large/i);

    const emptyRes = Media.validateImageFile({ type: "image/png", size: 0 });
    assert.equal(emptyRes.valid, false);
  });
});
