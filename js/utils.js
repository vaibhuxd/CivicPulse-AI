(function (root) {
  "use strict";

  const Constants =
    typeof module !== "undefined" && module.exports
      ? require("./constants.js")
      : root.CivicPulse.Constants;

  const SAFE_DATA_URL_RE =
    /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[ch];
    });
  }

  /**
   * Strictly validates raster image Data URLs to prevent XSS via tampered
   * localStorage payloads (explicitly blocks SVG and arbitrary URL schemes).
   */
  function sanitizePhotoDataUrl(value) {
    if (typeof value !== "string" || !value) return "";
    const trimmed = value.trim();
    return SAFE_DATA_URL_RE.test(trimmed) ? trimmed : "";
  }

  /**
   * Unicode-aware normalization preserving letters, combining marks (essential
   * for Devanagari/Hindi vowel signs), and digits.
   */
  function normalizeLocation(value) {
    return String(value == null ? "" : value)
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
      .trim();
  }

  /**
   * Generates a human-readable, collision-resistant reference ID:
   * CP-YYYYMMDD-XXXXXX (date prefix + cryptographically random Crockford-safe chars).
   */
  function generateReportId(existingIds, nowDate) {
    const existing = new Set(Array.isArray(existingIds) ? existingIds : []);
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const dt = nowDate instanceof Date ? nowDate : new Date();
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    const prefix = "CP-" + y + m + d + "-";

    for (let attempt = 0; attempt < 20; attempt++) {
      let suffix = "";
      if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
        const bytes = new Uint8Array(6);
        crypto.getRandomValues(bytes);
        for (let i = 0; i < bytes.length; i++) {
          suffix += alphabet[bytes[i] % alphabet.length];
        }
      } else {
        for (let i = 0; i < 6; i++) {
          suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
        }
      }
      const candidate = prefix + suffix;
      if (!existing.has(candidate)) return candidate;
    }

    return prefix + Date.now().toString(36).toUpperCase();
  }

  function validateReportInput(input) {
    const errors = [];
    const category = String(input && input.category ? input.category : "").trim();
    const description = String(input && input.description ? input.description : "").trim();
    const location = String(input && input.location ? input.location : "").trim();

    if (!category || !Constants.CATEGORIES.includes(category)) {
      errors.push({ field: "cat", message: "Please select a valid issue category." });
    }
    if (!description) {
      errors.push({
        field: "desc",
        message: "Please describe what you observed (cannot be blank)."
      });
    } else if (description.length > Constants.LIMITS.DESCRIPTION_MAX) {
      errors.push({
        field: "desc",
        message:
          "Description must be " + Constants.LIMITS.DESCRIPTION_MAX + " characters or fewer."
      });
    }
    if (!location) {
      errors.push({
        field: "loc",
        message: "Please enter the issue location or nearby landmark (cannot be blank)."
      });
    } else if (location.length > Constants.LIMITS.LOCATION_MAX) {
      errors.push({
        field: "loc",
        message: "Location must be " + Constants.LIMITS.LOCATION_MAX + " characters or fewer."
      });
    }

    return {
      valid: errors.length === 0,
      errors,
      cleaned: { category, description, location }
    };
  }

  function formatDateTime(isoString) {
    if (!isoString) return "Unknown time";
    const dt = new Date(isoString);
    if (Number.isNaN(dt.getTime())) return "Unknown time";
    try {
      return new Intl.DateTimeFormat(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }).format(dt);
    } catch (_) {
      return dt.toISOString().replace("T", " ").slice(0, 16) + " UTC";
    }
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
    return (n / (1024 * 1024)).toFixed(2) + " MB";
  }

  function statusSlug(status) {
    return String(status || "Submitted")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  const api = {
    esc,
    sanitizePhotoDataUrl,
    normalizeLocation,
    generateReportId,
    validateReportInput,
    formatDateTime,
    formatBytes,
    statusSlug
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.CivicPulse = root.CivicPulse || {};
    root.CivicPulse.Utils = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
