(function (root) {
  "use strict";

  const Constants =
    typeof module !== "undefined" && module.exports
      ? require("./constants.js")
      : root.CivicPulse.Constants;
  const Utils =
    typeof module !== "undefined" && module.exports
      ? require("./utils.js")
      : root.CivicPulse.Utils;
  const Geo =
    typeof module !== "undefined" && module.exports
      ? require("./geo.js")
      : root.CivicPulse.Geo;

  const STOP_WORDS = new Set([
    "near",
    "at",
    "in",
    "on",
    "the",
    "of",
    "to",
    "by",
    "and",
    "opp",
    "opposite",
    "behind",
    "front",
    "beside",
    "next",
    "outside",
    "inside",
    "ke",
    "ki",
    "ka",
    "paas",
    "pass",
    "mein",
    "me",
    "se",
    "par",
    "के",
    "की",
    "का",
    "पास",
    "में",
    "पर",
    "से",
    "सामने"
  ]);

  function tokenizeLocation(normalizedText) {
    if (!normalizedText) return [];
    const rawTokens = normalizedText.split(/\s+/).filter(Boolean);
    const filtered = rawTokens.filter(function (token) {
      return !STOP_WORDS.has(token);
    });
    const base = filtered.length > 0 ? filtered : rawTokens;
    return Array.from(new Set(base));
  }

  /**
   * Rule-based duplicate candidate check (non-AI, advisory only).
   * Combines:
   *  1. Exact Unicode-normalized location match in same category
   *  2. Geospatial proximity match via Haversine distance (<= 200 m) when both reports have GPS/map coordinates
   *  3. Strong Jaccard token overlap on normalized location text (English, Hinglish & Hindi/Devanagari)
   * Excludes Resolved reports by default so fixed locations do not suppress recurring issues.
   */
  function findDuplicateCandidates(existingRows, candidate, options) {
    const opts = options || {};
    const rows = Array.isArray(existingRows) ? existingRows : [];
    const category = String(candidate && candidate.category ? candidate.category : "").trim();
    const normLoc = Utils.normalizeLocation(candidate && candidate.location);
    const candCoords = Geo.sanitizeCoords(candidate && candidate.coords);

    if (!category || (!normLoc && !candCoords)) return [];

    const radiusMeters =
      typeof opts.radiusMeters === "number"
        ? opts.radiusMeters
        : Constants.LIMITS.GEO_DUPLICATE_RADIUS_METERS;
    const candidateTokens = tokenizeLocation(normLoc);
    const candidateTokenSet = new Set(candidateTokens);
    const excludeId = opts.excludeId || null;
    const includeResolved = Boolean(opts.includeResolved);
    const matches = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row || typeof row !== "object") continue;
      if (excludeId && row.id === excludeId) continue;
      if (!includeResolved && row.status === "Resolved") continue;
      if (row.category !== category) continue;

      const rowNorm = Utils.normalizeLocation(row.location);
      const rowCoords = Geo.sanitizeCoords(row.coords);

      let distMeters = null;
      if (candCoords && rowCoords) {
        distMeters = Math.round(Geo.haversineMeters(candCoords, rowCoords));
      }

      // 1. Exact normalized text match
      if (normLoc && rowNorm && rowNorm === normLoc) {
        matches.push({
          id: row.id,
          location: row.location,
          status: row.status,
          created: row.created || "",
          matchType: "exact",
          score: 1,
          distanceMeters: distMeters,
          reason:
            distMeters != null && distMeters <= radiusMeters
              ? "Same category, exact location text, and within " + distMeters + " m"
              : "Same category and matching normalized location text"
        });
        continue;
      }

      // 2. Geospatial proximity match (<= 200 m)
      if (distMeters != null && distMeters <= radiusMeters) {
        const geoScore = Number(Math.max(0.65, 1 - distMeters / (radiusMeters * 3)).toFixed(2));
        matches.push({
          id: row.id,
          location: row.location,
          status: row.status,
          created: row.created || "",
          matchType: "geo",
          score: geoScore,
          distanceMeters: distMeters,
          reason: "Same category within " + distMeters + " m (GPS/map proximity heuristic)"
        });
        continue;
      }

      // 3. Token-overlap text match
      if (!normLoc || !rowNorm) continue;
      const rowTokens = tokenizeLocation(rowNorm);
      if (candidateTokens.length === 0 || rowTokens.length === 0) continue;

      let intersection = 0;
      let longestShared = 0;
      for (let j = 0; j < rowTokens.length; j++) {
        if (candidateTokenSet.has(rowTokens[j])) {
          intersection++;
          if (rowTokens[j].length > longestShared) {
            longestShared = rowTokens[j].length;
          }
        }
      }

      if (intersection === 0) continue;

      const union = candidateTokenSet.size + rowTokens.length - intersection;
      const jaccard = intersection / union;

      const isStrongOverlap =
        jaccard >= 0.5 && (intersection >= 2 || (union <= 2 && longestShared >= 5));

      if (isStrongOverlap) {
        matches.push({
          id: row.id,
          location: row.location,
          status: row.status,
          created: row.created || "",
          matchType: "similar",
          score: Number(jaccard.toFixed(2)),
          distanceMeters: distMeters,
          reason:
            "Same category and overlapping location terms (" +
            Math.round(jaccard * 100) +
            "% token match)"
        });
      }
    }

    matches.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return String(b.created).localeCompare(String(a.created));
    });

    return matches;
  }

  const api = {
    STOP_WORDS,
    tokenizeLocation,
    findDuplicateCandidates
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.CivicPulse = root.CivicPulse || {};
    root.CivicPulse.Duplicate = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
