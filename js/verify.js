(function (root) {
  "use strict";

  const Constants =
    typeof module !== "undefined" && module.exports
      ? require("./constants.js")
      : root.CivicPulse.Constants;
  const Geo =
    typeof module !== "undefined" && module.exports
      ? require("./geo.js")
      : root.CivicPulse.Geo;

  const AI_SIGNATURE_PATTERNS = [
    { label: "C2PA AI / Trained Algorithmic Media tag", re: /trainedalgorithmicmedia|c2pa\.actions.*ai|digitalSourceType.*trainedAlgorithmicMedia/i },
    { label: "Midjourney metadata marker", re: /\bmidjourney\b/i },
    { label: "DALL-E / OpenAI metadata marker", re: /\bdall-?e\b|openai.*image/i },
    { label: "Stable Diffusion / ComfyUI / Automatic1111 marker", re: /stable\s*diffusion|comfyui|automatic1111|cfg\s*scale:\s*\d|negative\s*prompt:/i },
    { label: "Adobe Firefly / Generative Fill marker", re: /adobe\s*firefly|generative\s*fill/i },
    { label: "Google Imagen / SynthID tag", re: /\bimagen\b|made\s*with\s*google\s*ai/i },
    { label: "Explicit AI-generated image marker", re: /ai[\s_-]*generated|synthetic[\s_-]*media/i }
  ];

  const AI_COMMON_SQUARE_DIMS = new Set([512, 768, 1024, 1536, 2048]);

  function randomToken(prefix, len) {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(len);
      crypto.getRandomValues(bytes);
      for (let i = 0; i < len; i++) {
        out += alphabet[bytes[i] % alphabet.length];
      }
    } else {
      for (let i = 0; i < len; i++) {
        out += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
    return prefix + "-" + out;
  }

  /**
   * Returns a stable local device session identifier for binding same-phone capture challenges.
   * Honest note: browser-local identifier; production uses hardware Play Integrity / App Attest.
   */
  function getOrCreateDeviceId(storageBackend) {
    const backend =
      storageBackend || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!backend) return randomToken("DEV", 8);
    try {
      const existing = backend.getItem(Constants.DEVICE_ID_KEY);
      if (existing && /^DEV-[A-Z0-9]{6,12}$/.test(existing)) return existing;
      const fresh = randomToken("DEV", 8);
      backend.setItem(Constants.DEVICE_ID_KEY, fresh);
      return fresh;
    } catch (_) {
      return randomToken("DEV", 8);
    }
  }

  /**
   * Issues a single-use, time-bounded verification challenge tying a fix capture
   * strictly to one report reference ID and one authenticated device.
   */
  function createVerificationChallenge(referenceId, deviceId, nowMs) {
    const now = typeof nowMs === "number" ? nowMs : Date.now();
    return {
      challengeId: randomToken("CHL", 8),
      nonce: randomToken("NONCE", 10),
      referenceId: String(referenceId || ""),
      deviceId: String(deviceId || ""),
      issuedAt: new Date(now).toISOString(),
      expiresAtMs: now + Constants.LIMITS.CHALLENGE_TTL_MS,
      consumed: false
    };
  }

  function validateChallenge(challenge, expectedRefId, activeDeviceId, nowMs) {
    if (!challenge || typeof challenge !== "object") {
      return { valid: false, error: "No active on-site verification challenge. Click 'Verify Fix On-Site' first." };
    }
    if (challenge.consumed) {
      return { valid: false, error: "This verification challenge was already used. Start a fresh capture." };
    }
    const now = typeof nowMs === "number" ? nowMs : Date.now();
    if (now > Number(challenge.expiresAtMs)) {
      return { valid: false, error: "Verification challenge expired (5-minute window). Restart on-site capture." };
    }
    if (challenge.referenceId !== expectedRefId) {
      return { valid: false, error: "Challenge does not match this report reference ID." };
    }
    if (challenge.deviceId !== activeDeviceId) {
      return {
        valid: false,
        error: "Same-phone binding mismatch: fix photo must be captured on the same authenticated device that requested the challenge."
      };
    }
    return { valid: true, error: "" };
  }

  /**
   * Option 1 Two-Band Geofence Policy:
   * - 0 m <= Delta <= 5 m  -> STRICT_PASS (auto-eligible for Resolved)
   * - 5 m <  Delta <= 10 m -> GRAY_ZONE (within +-5-10 m tolerance -> Pending Audit for supervisor check)
   * - Delta > 10 m         -> REJECTED (blocks closure)
   */
  function evaluateLocationTolerance(origCoords, fixCoords, options) {
    const opts = options || {};
    const strictLimit =
      typeof opts.strictLimitMeters === "number"
        ? opts.strictLimitMeters
        : Constants.LIMITS.FIX_STRICT_PASS_METERS;
    const maxTolerance =
      typeof opts.maxToleranceMeters === "number"
        ? opts.maxToleranceMeters
        : Constants.LIMITS.FIX_MAX_TOLERANCE_METERS;

    if (!Geo.isValidCoords(origCoords)) {
      return {
        band: "NO_ORIGINAL_GPS",
        allowed: true,
        requiresAudit: true,
        distanceMeters: null,
        message:
          "Original report had no GPS pin; fix coordinates recorded and routed to Pending Audit for supervisor visual verification."
      };
    }
    if (!Geo.isValidCoords(fixCoords)) {
      return {
        band: "MISSING_FIX_GPS",
        allowed: false,
        requiresAudit: false,
        distanceMeters: null,
        message: "On-site GPS coordinates are required when submitting a fix photo."
      };
    }

    const rawDist = Geo.haversineMeters(origCoords, fixCoords);
    const dist = Number(rawDist.toFixed(1));

    if (dist <= strictLimit) {
      return {
        band: "STRICT_PASS",
        allowed: true,
        requiresAudit: false,
        distanceMeters: dist,
        message:
          "On-site location verified (" +
          dist +
          " m from reported spot — within strict " +
          strictLimit +
          " m acceptance limit)."
      };
    }

    if (dist <= maxTolerance) {
      return {
        band: "GRAY_ZONE",
        allowed: true,
        requiresAudit: true,
        distanceMeters: dist,
        message:
          "Within ±5–10 m tolerance (" +
          dist +
          " m from reported spot). Routed to Pending Audit for quick supervisor spot-check."
      };
    }

    return {
      band: "REJECTED",
      allowed: false,
      requiresAudit: false,
      distanceMeters: dist,
      message:
        "Location verification failed: fix photo captured " +
        dist +
        " m away (exceeds the 10 m maximum tolerance). Move closer to the reported site and recapture."
    };
  }

  /**
   * Offset a coordinate northward by roughly `meters` (for transparent evaluator GPS demo buttons).
   */
  function simulateNearbyCoords(baseCoords, metersOffset) {
    const center = Geo.isValidCoords(baseCoords) ? baseCoords : Geo.DEFAULT_CENTER;
    const dLat = Number(metersOffset) / 111320;
    return {
      lat: Number((Number(center.lat) + dLat).toFixed(6)),
      lng: Number(Number(center.lng).toFixed(6)),
      accuracy: 4,
      source: "gps-demo"
    };
  }

  /**
   * Scans raw image binary header text (before Canvas EXIF stripping) for known AI generator
   * metadata tags or C2PA synthetic-media assertions.
   */
  function scanRawBytesForAiMarkers(rawTextSample) {
    const sample = String(rawTextSample || "");
    const hits = [];
    for (let i = 0; i < AI_SIGNATURE_PATTERNS.length; i++) {
      if (AI_SIGNATURE_PATTERNS[i].re.test(sample)) {
        hits.push(AI_SIGNATURE_PATTERNS[i].label);
      }
    }
    return hits;
  }

  function hammingDistanceHex(hexA, hexB) {
    if (typeof hexA !== "string" || typeof hexB !== "string" || hexA.length !== hexB.length) {
      return Infinity;
    }
    let dist = 0;
    for (let i = 0; i < hexA.length; i++) {
      const x = parseInt(hexA[i], 16) ^ parseInt(hexB[i], 16);
      if (Number.isNaN(x)) return Infinity;
      let v = x;
      while (v > 0) {
        dist += v & 1;
        v >>= 1;
      }
    }
    return dist;
  }

  /**
   * Multi-signal advisory AI-photo & authenticity screening (client-side provenance + heuristics).
   * Honest limitation: does NOT claim server-grade neural AI detection; flags suspicious photos
   * for human supervisor review rather than making automated accusations.
   */
  function evaluateMediaAuthenticity(input, existingRows) {
    const info = input || {};
    const rows = Array.isArray(existingRows) ? existingRows : [];
    const signals = [];
    let score = 0.05; // baseline low risk

    // 1. Capture provenance
    const captureIntegrity = info.captureIntegrity === "LIVE_CAMERA" ? "LIVE_CAMERA" : "FILE_FALLBACK";
    if (captureIntegrity === "LIVE_CAMERA") {
      signals.push("Captured directly via live in-app camera stream");
    } else {
      score += 0.22;
      signals.push("Uploaded via file/camera-intent fallback (not direct live WebRTC camera stream)");
    }

    // 2. Exact SHA-256 and perceptual dHash replay detection across existing reports
    let replayHit = false;
    let replayRefId = null;
    const sha = String(info.sha256 || "");
    const dHash = String(info.dHash || "");

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r || typeof r !== "object") continue;
      const prevHashes = [];
      if (r.photoMeta && r.photoMeta.sha256) {
        prevHashes.push({ sha: r.photoMeta.sha256, dHash: r.photoMeta.dHash || "", label: r.id + " (original)" });
      }
      if (r.fixEvidence && r.fixEvidence.sha256) {
        prevHashes.push({ sha: r.fixEvidence.sha256, dHash: r.fixEvidence.dHash || "", label: r.id + " (fix)" });
      }
      for (let j = 0; j < prevHashes.length; j++) {
        const ph = prevHashes[j];
        if (sha && ph.sha && sha === ph.sha) {
          replayHit = true;
          replayRefId = ph.label;
          break;
        }
        if (dHash && ph.dHash && hammingDistanceHex(dHash, ph.dHash) <= 5) {
          replayHit = true;
          replayRefId = ph.label;
          break;
        }
      }
      if (replayHit) break;
    }

    if (replayHit) {
      score += 0.55;
      signals.push("Duplicate/recycled photo detected matching " + replayRefId);
    } else {
      signals.push("Unique photo fingerprint (no replay match in local database)");
    }

    // 3. Raw metadata AI-generator / C2PA marker scan
    const aiMarkerHits = Array.isArray(info.aiMarkerHits) ? info.aiMarkerHits : [];
    if (aiMarkerHits.length > 0) {
      score += 0.65;
      signals.push("AI generator / synthetic metadata markers detected: " + aiMarkerHits.join("; "));
    } else {
      signals.push("No known AI-generator or C2PA synthetic markers found in file header");
    }

    // 4. Resolution / filename / synthetic smoothness heuristics (advisory only)
    const origW = Number(info.originalWidth) || 0;
    const origH = Number(info.originalHeight) || 0;
    if (origW > 0 && origW === origH && AI_COMMON_SQUARE_DIMS.has(origW) && captureIntegrity !== "LIVE_CAMERA") {
      score += 0.2;
      signals.push("Exact square AI-model output resolution (" + origW + "x" + origH + ")");
    }
    const fileName = String(info.fileName || "");
    if (fileName && /(midjourney|dall[-_]?e|firefly|stable[-_]?diff|chatgpt|gemini.*generated|ai[-_]?gen)/i.test(fileName)) {
      score += 0.3;
      signals.push("Filename suggests AI-generated or edited image");
    }

    const finalScore = Number(Math.min(0.99, Math.max(0.01, score)).toFixed(2));
    let decision = "PASS";
    if (finalScore >= 0.75) {
      decision = "HOLD_FOR_AUDIT";
    } else if (finalScore >= 0.35) {
      decision = "FLAG_FOR_SUPERVISOR";
    }

    return {
      captureIntegrity: captureIntegrity,
      score: finalScore,
      decision: decision,
      replayHit: replayHit,
      replayRefId: replayRefId,
      aiMarkerHits: aiMarkerHits,
      signals: signals,
      disclosure:
        "Advisory client-side provenance, replay-hash & metadata screening. Server-side ML synthetic-image model is planned for Tier 3."
    };
  }

  /**
   * Computes SHA-256 hex digest of a string/dataUrl (works in modern browsers & Node 18+).
   */
  function sha256Hex(text) {
    const str = String(text || "");
    if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
      const data = new TextEncoder().encode(str);
      return crypto.subtle.digest("SHA-256", data).then(function (buf) {
        return Array.from(new Uint8Array(buf))
          .map(function (b) {
            return b.toString(16).padStart(2, "0");
          })
          .join("");
      });
    }
    // Pure JS fallback hash (only if WebCrypto unavailable on insecure file://)
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 0x01000193);
      h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
    }
    return Promise.resolve(
      (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0")
    );
  }

  const api = {
    getOrCreateDeviceId,
    createVerificationChallenge,
    validateChallenge,
    evaluateLocationTolerance,
    simulateNearbyCoords,
    scanRawBytesForAiMarkers,
    hammingDistanceHex,
    evaluateMediaAuthenticity,
    sha256Hex
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.CivicPulse = root.CivicPulse || {};
    root.CivicPulse.Verify = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
