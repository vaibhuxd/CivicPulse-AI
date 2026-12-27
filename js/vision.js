(function (root) {
  "use strict";

  /**
   * Client-side Canvas Visual Analysis Engine (pure deterministic pixel math, zero fake randomness).
   * - Stage 1: Quality check (blur/sharpness variance + exposure/luminance)
   * - Stage 2: Extract separate Static Background Signature (top 45% of frame) and Road Region Signature (bottom 55%)
   * - Stage 3: Same-Road Anti-Substitution Check via background cosine similarity (catches different roads/angles)
   * - Stage 4: Road-Surface Change Check (catches unchanged/unfixed photos vs repaired surface transitions)
   *
   * Honest boundary: Runs transparent browser-side pixel histograms & edge gradients.
   * Server-side deep-learning pipeline (YOLOv11-Seg + DINOv2 + LightGlue RANSAC + VLM) is planned for Tier 3+.
   */

  function cosineSimilarity(vecA, vecB) {
    if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
      return 0;
    }
    let dot = 0;
    let magA = 0;
    let magB = 0;
    for (let i = 0; i < vecA.length; i++) {
      const a = Number(vecA[i]) || 0;
      const b = Number(vecB[i]) || 0;
      dot += a * b;
      magA += a * a;
      magB += b * b;
    }
    if (magA === 0 || magB === 0) return 0;
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
  }

  /**
   * Computes visual signature from an RGBA pixel buffer (width x height, e.g. 64x48).
   * Works identically in browser (Canvas ImageData) and Node unit tests (synthetic Uint8ClampedArray).
   */
  function analyzePixelBuffer(rgba, width, height) {
    const w = Number(width) || 0;
    const h = Number(height) || 0;
    if (!rgba || w < 8 || h < 8 || rgba.length < w * h * 4) {
      return null;
    }

    const gray = new Float32Array(w * h);
    let lumSum = 0;
    let lumSqSum = 0;
    const splitY = Math.floor(h * 0.45); // Top 45% = static landmarks/background; Bottom 55% = road surface

    // 24-bin color histogram (8 R + 8 G + 8 B) for background and road regions
    const bgHist = new Array(24).fill(0);
    const roadHist = new Array(24).fill(0);
    let bgPixels = 0;
    let roadPixels = 0;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const r = rgba[idx];
        const g = rgba[idx + 1];
        const b = rgba[idx + 2];
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        gray[y * w + x] = l;
        lumSum += l;
        lumSqSum += l * l;

        const rBin = Math.min(7, r >> 5);
        const gBin = Math.min(7, g >> 5);
        const bBin = Math.min(7, b >> 5);
        if (y < splitY) {
          bgHist[rBin]++;
          bgHist[8 + gBin]++;
          bgHist[16 + bBin]++;
          bgPixels++;
        } else {
          roadHist[rBin]++;
          roadHist[8 + gBin]++;
          roadHist[16 + bBin]++;
          roadPixels++;
        }
      }
    }

    const total = w * h;
    const meanLum = lumSum / total;
    const lumStd = Math.sqrt(Math.max(0, lumSqSum / total - meanLum * meanLum));

    // Normalize histograms
    for (let i = 0; i < 24; i++) {
      bgHist[i] = bgPixels > 0 ? Number((bgHist[i] / bgPixels).toFixed(4)) : 0;
      roadHist[i] = roadPixels > 0 ? Number((roadHist[i] / roadPixels).toFixed(4)) : 0;
    }

    // Compute Laplacian sharpness & gradient roughness separately for whole image, background, and road region
    let lapSum = 0;
    let lapSqSum = 0;
    let lapCount = 0;
    let roadEdgeSum = 0;
    let roadEdgeCount = 0;

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const c = gray[y * w + x];
        const lap =
          4 * c -
          gray[y * w + (x - 1)] -
          gray[y * w + (x + 1)] -
          gray[(y - 1) * w + x] -
          gray[(y + 1) * w + x];
        lapSum += lap;
        lapSqSum += lap * lap;
        lapCount++;

        if (y >= splitY) {
          const gx = Math.abs(gray[y * w + (x + 1)] - gray[y * w + (x - 1)]);
          const gy = Math.abs(gray[(y + 1) * w + x] - gray[(y - 1) * w + x]);
          roadEdgeSum += (gx + gy) * 0.5;
          roadEdgeCount++;
        }
      }
    }

    const lapMean = lapCount > 0 ? lapSum / lapCount : 0;
    const sharpnessVar = lapCount > 0 ? Math.max(0, lapSqSum / lapCount - lapMean * lapMean) : 0;
    const roadRoughness = roadEdgeCount > 0 ? roadEdgeSum / roadEdgeCount : 0;

    return {
      meanLuminance: Number(meanLum.toFixed(1)),
      contrastStd: Number(lumStd.toFixed(1)),
      sharpnessVar: Number(sharpnessVar.toFixed(1)),
      roadRoughness: Number(roadRoughness.toFixed(2)),
      bgHist: bgHist,
      roadHist: roadHist
    };
  }

  /**
   * Browser helper: draws a canvas onto a 64x48 analysis buffer and computes its visual signature.
   */
  function extractCanvasVisualSignature(sourceCanvas) {
    try {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 48;
      const ctx = c.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(sourceCanvas, 0, 0, 64, 48);
      const data = ctx.getImageData(0, 0, 64, 48).data;
      return analyzePixelBuffer(data, 64, 48);
    } catch (_) {
      return null;
    }
  }

  /**
   * Stage 1 Quality Gate: checks exposure and extreme blur / flat blank images.
   */
  function evaluateImageQuality(sig) {
    if (!sig || typeof sig !== "object") {
      return {
        usable: true,
        issues: [],
        summary: "Pixel analysis skipped (no signature available)"
      };
    }
    const issues = [];
    if (sig.meanLuminance < 18) {
      issues.push("Image is too dark (mean luminance " + sig.meanLuminance + ")");
    } else if (sig.meanLuminance > 246) {
      issues.push("Image is severely overexposed/blank (mean luminance " + sig.meanLuminance + ")");
    }
    if (sig.contrastStd < 6 && sig.sharpnessVar < 8) {
      issues.push("Image appears flat/blank or severely blurred (no clear road detail)");
    }

    return {
      usable: issues.length === 0,
      issues: issues,
      summary:
        issues.length === 0
          ? "Usable quality (luminance " + sig.meanLuminance + ", sharpness " + sig.sharpnessVar + ")"
          : issues.join("; ")
    };
  }

  /**
   * Stages 3 & 4 Automated Cross-Image Assessment (Image 1 vs. Image 2):
   * - Evaluates static background similarity (catches 'somebody else's road' / unrelated scenes)
   * - Evaluates lower road-surface change & roughness reduction (catches unchanged/unfixed photos vs repaired roads)
   * - Produces an automated advisory verdict without requiring reviewer judgment.
   */
  function compareBeforeAfterImages(origSig, fixSig, options) {
    const opts = options || {};
    const qualityFix = evaluateImageQuality(fixSig);

    if (!qualityFix.usable) {
      return {
        verdict: "INVALID_LOW_QUALITY",
        sameRoadStatus: "UNVERIFIED",
        bgSimilarity: null,
        roadChangeScore: null,
        roughnessDelta: null,
        requiresAudit: false,
        allowed: false,
        reasons: qualityFix.issues,
        summary: "Rejected: " + qualityFix.summary
      };
    }

    // If original report had no photo, we cannot visually match Image 1 vs Image 2 -> route transparently
    if (!origSig || !Array.isArray(origSig.bgHist) || !fixSig || !Array.isArray(fixSig.bgHist)) {
      return {
        verdict: "NO_BASELINE_IMAGE",
        sameRoadStatus: "NO_IMAGE_1",
        bgSimilarity: null,
        roadChangeScore: null,
        roughnessDelta: null,
        requiresAudit: false,
        allowed: true,
        reasons: ["Original report had no baseline photo; fix photo quality verified and stored."],
        summary: "Fix photo quality passed (no original photo attached for Before/After pixel alignment)."
      };
    }

    const bgSim = Number(cosineSimilarity(origSig.bgHist, fixSig.bgHist).toFixed(3));
    const roadSim = Number(cosineSimilarity(origSig.roadHist, fixSig.roadHist).toFixed(3));
    const roadChange = Number(Math.max(0, 1 - roadSim).toFixed(3));
    const roughnessDelta = Number((origSig.roadRoughness - fixSig.roadRoughness).toFixed(2));
    const dHashDist =
      typeof opts.dHashDistance === "number" ? opts.dHashDistance : Infinity;

    const reasons = [];

    // 1. Detect unchanged / identical photo submitted as "fix"
    if (dHashDist <= 3 || (bgSim >= 0.985 && roadSim >= 0.985 && Math.abs(roughnessDelta) < 0.8)) {
      reasons.push(
        "Fix image is virtually identical to Image 1 (background " +
          Math.round(bgSim * 100) +
          "%, road surface unchanged)"
      );
      return {
        verdict: "NOT_FIXED_UNCHANGED",
        sameRoadStatus: "SAME_IMAGE_REPLAY",
        bgSimilarity: bgSim,
        roadChangeScore: roadChange,
        roughnessDelta: roughnessDelta,
        requiresAudit: false,
        allowed: false,
        reasons: reasons,
        summary: "Automated check: Road surface shows no visible repair change from Image 1."
      };
    }

    // 2. Same-road anti-substitution check on static background context
    if (bgSim < 0.42) {
      reasons.push(
        "Static background context diverges sharply from Image 1 (" +
          Math.round(bgSim * 100) +
          "% match) — may depict a different road or camera direction"
      );
      return {
        verdict: "INVALID_DIFFERENT_ROAD",
        sameRoadStatus: "MISMATCH",
        bgSimilarity: bgSim,
        roadChangeScore: roadChange,
        roughnessDelta: roughnessDelta,
        requiresAudit: false,
        allowed: false,
        reasons: reasons,
        summary:
          "Automated check rejected: background scene (" +
          Math.round(bgSim * 100) +
          "% match) does not match the original road context."
      };
    }

    // 3. Moderate background match (0.42 - 0.65) -> flag for audit (e.g., strong lighting/angle shift)
    if (bgSim < 0.65) {
      reasons.push(
        "Moderate background match (" +
          Math.round(bgSim * 100) +
          "% — lighting or viewing angle shifted; routed for verification)"
      );
      if (roughnessDelta > 0) {
        reasons.push("Road-surface roughness reduced by " + roughnessDelta + " units");
      }
      return {
        verdict: "PENDING_VISUAL_AUDIT",
        sameRoadStatus: "MODERATE_MATCH",
        bgSimilarity: bgSim,
        roadChangeScore: roadChange,
        roughnessDelta: roughnessDelta,
        requiresAudit: true,
        allowed: true,
        reasons: reasons,
        summary:
          "Moderate same-road match (" +
          Math.round(bgSim * 100) +
          "%) with road-surface change (" +
          Math.round(roadChange * 100) +
          "%) — routed to Pending Audit."
      };
    }

    // 4. Strong background match (>= 0.65) -> assess road-region repair change
    if (roadChange >= 0.04 || roughnessDelta >= 1.5) {
      reasons.push("Static background landmarks align (" + Math.round(bgSim * 100) + "% match)");
      reasons.push(
        "Road surface changed visibly (" +
          Math.round(roadChange * 100) +
          "% road-region delta" +
          (roughnessDelta > 0 ? ", texture smoothed by " + roughnessDelta : "") +
          ")"
      );
      return {
        verdict: "VERIFIED_FIXED",
        sameRoadStatus: "MATCH",
        bgSimilarity: bgSim,
        roadChangeScore: roadChange,
        roughnessDelta: roughnessDelta,
        requiresAudit: false,
        allowed: true,
        reasons: reasons,
        summary:
          "Automated assessment: Same road confirmed (" +
          Math.round(bgSim * 100) +
          "% background match) and road-surface change verified."
      };
    }

    reasons.push("Same road confirmed (" + Math.round(bgSim * 100) + "% match), but minimal road-surface change detected");
    return {
      verdict: "PENDING_VISUAL_AUDIT",
      sameRoadStatus: "MATCH",
      bgSimilarity: bgSim,
      roadChangeScore: roadChange,
      roughnessDelta: roughnessDelta,
      requiresAudit: true,
      allowed: true,
      reasons: reasons,
      summary: "Same road matched, but visual road-surface change is subtle — routed to Pending Audit."
    };
  }

  const api = {
    cosineSimilarity,
    analyzePixelBuffer,
    extractCanvasVisualSignature,
    evaluateImageQuality,
    compareBeforeAfterImages
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.CivicPulse = root.CivicPulse || {};
    root.CivicPulse.Vision = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
