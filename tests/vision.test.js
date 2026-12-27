"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Vision = require("../js/vision.js");

function makeSyntheticScene(w, h, topRgb, bottomFn) {
  const buf = new Uint8ClampedArray(w * h * 4);
  const splitY = Math.floor(h * 0.45);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      let rgb;
      if (y < splitY) {
        // Textured static background (buildings / sky / poles)
        const stripe = ((x >> 2) % 2 === 0 ? 14 : -14);
        rgb = [
          Math.max(0, Math.min(255, topRgb[0] + stripe)),
          Math.max(0, Math.min(255, topRgb[1] + stripe)),
          Math.max(0, Math.min(255, topRgb[2] + stripe))
        ];
      } else {
        rgb = bottomFn(x, y);
      }
      buf[idx] = rgb[0];
      buf[idx + 1] = rgb[1];
      buf[idx + 2] = rgb[2];
      buf[idx + 3] = 255;
    }
  }
  return buf;
}

describe("Vision — automated quality, same-road background match, and repair change checks", function () {
  const W = 64;
  const H = 48;

  // Image 1: Blue-gray skyline background + rough potholed/muddy road below
  const brokenRoadBuf = makeSyntheticScene(W, H, [110, 150, 195], function (x, y) {
    // High-contrast dark pothole cavity + rough gravel edges
    if (x > 20 && x < 44 && y > 26 && y < 42) {
      return (x + y) % 2 === 0 ? [20, 22, 24] : [145, 110, 80];
    }
    return [95, 95, 98];
  });

  // Image 2 (Valid Repair): SAME skyline background + smooth paved dark-gray asphalt road
  const fixedRoadBuf = makeSyntheticScene(W, H, [110, 150, 195], function (x, y) {
    const grain = (x + y) % 2 === 0 ? 4 : -4;
    return [72 + grain, 74 + grain, 78 + grain];
  });

  // Image 2 (Somebody Else's Road): Completely different warm brick/green background
  const differentRoadBuf = makeSyntheticScene(W, H, [215, 70, 45], function () {
    return [80, 82, 85];
  });

  // Blank pitch-black image
  const darkBuf = new Uint8ClampedArray(W * H * 4).fill(5);

  it("rejects pitch-black or flat/unusable images in Stage 1 quality check", function () {
    const darkSig = Vision.analyzePixelBuffer(darkBuf, W, H);
    const q = Vision.evaluateImageQuality(darkSig);
    assert.equal(q.usable, false);

    const res = Vision.compareBeforeAfterImages(
      Vision.analyzePixelBuffer(brokenRoadBuf, W, H),
      darkSig
    );
    assert.equal(res.verdict, "INVALID_LOW_QUALITY");
    assert.equal(res.allowed, false);
  });

  it("rejects unchanged/identical photo submitted as a fix (NOT_FIXED_UNCHANGED)", function () {
    const sig1 = Vision.analyzePixelBuffer(brokenRoadBuf, W, H);
    const res = Vision.compareBeforeAfterImages(sig1, sig1, { dHashDistance: 0 });
    assert.equal(res.verdict, "NOT_FIXED_UNCHANGED");
    assert.equal(res.allowed, false);
  });

  it("rejects photos depicting a different road background (INVALID_DIFFERENT_ROAD)", function () {
    const sig1 = Vision.analyzePixelBuffer(brokenRoadBuf, W, H);
    const sigDiff = Vision.analyzePixelBuffer(differentRoadBuf, W, H);
    const res = Vision.compareBeforeAfterImages(sig1, sigDiff, { dHashDistance: 32 });
    assert.equal(res.verdict, "INVALID_DIFFERENT_ROAD");
    assert.equal(res.allowed, false);
    assert.equal(res.bgSimilarity < 0.42, true);
  });

  it("verifies same-road repaired photo automatically (VERIFIED_FIXED)", function () {
    const sig1 = Vision.analyzePixelBuffer(brokenRoadBuf, W, H);
    const sigFixed = Vision.analyzePixelBuffer(fixedRoadBuf, W, H);
    const res = Vision.compareBeforeAfterImages(sig1, sigFixed, { dHashDistance: 18 });
    assert.equal(res.verdict, "VERIFIED_FIXED");
    assert.equal(res.allowed, true);
    assert.equal(res.requiresAudit, false);
    assert.equal(res.bgSimilarity >= 0.65, true);
    assert.equal(res.roughnessDelta > 0, true);
  });
});
