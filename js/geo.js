(function (root) {
  "use strict";

  // Approximate Tilapata / Roop Vaas Bypass, Dadri, Uttar Pradesh (pilot context center)
  const DEFAULT_CENTER = Object.freeze({
    lat: 28.538,
    lng: 77.528,
    zoom: 14,
    label: "Tilapata / Roop Vaas Bypass, Dadri, UP (approx.)"
  });

  function isValidCoords(coords) {
    if (!coords || typeof coords !== "object") return false;
    const lat = Number(coords.lat);
    const lng = Number(coords.lng);
    return (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    );
  }

  function sanitizeCoords(coords) {
    if (!isValidCoords(coords)) return null;
    const lat = Number(Number(coords.lat).toFixed(6));
    const lng = Number(Number(coords.lng).toFixed(6));
    const accuracy =
      coords.accuracy != null && Number.isFinite(Number(coords.accuracy)) && Number(coords.accuracy) >= 0
        ? Math.round(Number(coords.accuracy))
        : null;
    const allowedSources = ["gps", "map-pin", "sample", "gps-demo"];
    const source = allowedSources.includes(coords.source) ? coords.source : "map-pin";
    return { lat: lat, lng: lng, accuracy: accuracy, source: source };
  }

  /**
   * Computes great-circle distance in meters between two {lat, lng} points using Haversine.
   */
  function haversineMeters(a, b) {
    if (!isValidCoords(a) || !isValidCoords(b)) return Infinity;
    const R = 6371000;
    const toRad = function (deg) {
      return (deg * Math.PI) / 180;
    };
    const dLat = toRad(Number(b.lat) - Number(a.lat));
    const dLng = toRad(Number(b.lng) - Number(a.lng));
    const lat1 = toRad(Number(a.lat));
    const lat2 = toRad(Number(b.lat));
    const h =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function formatCoords(coords) {
    if (!isValidCoords(coords)) return "";
    const lat = Number(coords.lat);
    const lng = Number(coords.lng);
    const latDir = lat >= 0 ? "N" : "S";
    const lngDir = lng >= 0 ? "E" : "W";
    return (
      Math.abs(lat).toFixed(5) +
      "° " +
      latDir +
      ", " +
      Math.abs(lng).toFixed(5) +
      "° " +
      lngDir
    );
  }

  function requestBrowserLocation(options) {
    const opts = Object.assign(
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
      options || {}
    );
    return new Promise(function (resolve, reject) {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        reject(new Error("Geolocation is not supported in this browser. Drop a pin on the map or enter location text manually."));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          resolve({
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
            accuracy: Math.round(pos.coords.accuracy || 0),
            source: "gps"
          });
        },
        function (err) {
          if (err && err.code === 1) {
            reject(new Error("Location permission was denied. You can still click on the map to place a pin or type your location manually."));
          } else if (err && err.code === 2) {
            reject(new Error("GPS signal is currently unavailable. Drop a pin on the map or enter the location manually."));
          } else if (err && err.code === 3) {
            reject(new Error("Location request timed out. Try again or place a pin directly on the map."));
          } else {
            reject(new Error("Unable to detect GPS coordinates. Use the map pin or manual location entry."));
          }
        },
        opts
      );
    });
  }

  const api = {
    DEFAULT_CENTER,
    isValidCoords,
    sanitizeCoords,
    haversineMeters,
    formatCoords,
    requestBrowserLocation
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.CivicPulse = root.CivicPulse || {};
    root.CivicPulse.Geo = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
