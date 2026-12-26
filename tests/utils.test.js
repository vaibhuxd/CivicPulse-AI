"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Utils = require("../js/utils.js");

describe("Utils — escaping, photo sanitization, IDs, and validation", function () {
  it("escapes HTML special characters safely", function () {
    assert.equal(
      Utils.esc(`<script>alert("x" & 'y')</script>`),
      "&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;"
    );
  });

  it("allows valid raster base64 Data URLs and blocks XSS / SVG / external URLs", function () {
    const validPng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB";
    const validJpeg = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/";
    assert.equal(Utils.sanitizePhotoDataUrl(validPng), validPng);
    assert.equal(Utils.sanitizePhotoDataUrl(validJpeg), validJpeg);

    // Block XSS payload injection via unescaped attribute breakout
    assert.equal(Utils.sanitizePhotoDataUrl('" onerror="alert(1)'), "");
    // Block SVG Data URLs (can execute embedded JavaScript)
    assert.equal(
      Utils.sanitizePhotoDataUrl("data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+"),
      ""
    );
    // Block external URLs and javascript: protocol
    assert.equal(Utils.sanitizePhotoDataUrl("https://evil.example/track.png"), "");
    assert.equal(Utils.sanitizePhotoDataUrl("javascript:alert(1)"), "");
  });

  it("normalizes English and Hindi/Devanagari locations without stripping Unicode matras", function () {
    assert.equal(
      Utils.normalizeLocation("  Tilapata, near Roop-Vaas Bypass!! "),
      "tilapata near roop vaas bypass"
    );
    const hindi1 = Utils.normalizeLocation("तिलपता रोड, दादरी!");
    const hindi2 = Utils.normalizeLocation("दादरी बाजार");
    assert.equal(hindi1, "तिलपता रोड दादरी");
    assert.equal(hindi2, "दादरी बाजार");
    assert.notEqual(hindi1, hindi2);
    assert.equal(Utils.normalizeLocation("   ---,,,   "), "");
  });

  it("generates unique collision-resistant reference IDs even within the same timestamp", function () {
    const fixedDate = new Date("2026-12-26T12:00:00.000Z");
    const ids = new Set();
    for (let i = 0; i < 500; i++) {
      const id = Utils.generateReportId(Array.from(ids), fixedDate);
      assert.match(id, /^CP-20261226-[A-Z2-9]{6}$/);
      assert.equal(ids.has(id), false, "Collision detected on ID " + id);
      ids.add(id);
    }
    assert.equal(ids.size, 500);
  });

  it("validates report inputs and rejects blank whitespace-only fields", function () {
    const ok = Utils.validateReportInput({
      category: "Road damage",
      description: "  Deep pothole near bypass edge  ",
      location: "  Tilapata Main Road  "
    });
    assert.equal(ok.valid, true);
    assert.equal(ok.cleaned.description, "Deep pothole near bypass edge");
    assert.equal(ok.cleaned.location, "Tilapata Main Road");

    const blank = Utils.validateReportInput({
      category: "Road damage",
      description: "     ",
      location: "\t\n  "
    });
    assert.equal(blank.valid, false);
    assert.equal(blank.errors.length, 2);

    const badCat = Utils.validateReportInput({
      category: "Made up category",
      description: "Valid description",
      location: "Tilapata"
    });
    assert.equal(badCat.valid, false);
    assert.equal(badCat.errors[0].field, "cat");

    const tooLong = Utils.validateReportInput({
      category: "Waterlogging",
      description: "a".repeat(501),
      location: "b".repeat(161)
    });
    assert.equal(tooLong.valid, false);
    assert.equal(tooLong.errors.length, 2);
  });
});
