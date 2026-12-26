"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Geo = require("../js/geo.js");
const Duplicate = require("../js/duplicate.js");

describe("Geo — coordinate validation, Haversine distance, and geospatial duplicate checks", function () {
  it("validates and sanitizes latitude/longitude bounds strictly", function () {
    assert.equal(Geo.isValidCoords({ lat: 28.538, lng: 77.528 }), true);
    assert.equal(Geo.isValidCoords({ lat: 95, lng: 77.5 }), false);
    assert.equal(Geo.isValidCoords({ lat: 28.5, lng: -200 }), false);
    assert.equal(Geo.isValidCoords(null), false);

    const cleaned = Geo.sanitizeCoords({
      lat: 28.538123456,
      lng: 77.528987654,
      accuracy: 14.7,
      source: "gps"
    });
    assert.deepEqual(cleaned, {
      lat: 28.538123,
      lng: 77.528988,
      accuracy: 15,
      source: "gps"
    });
    assert.equal(Geo.formatCoords(cleaned), "28.53812° N, 77.52899° E");
  });

  it("computes accurate Haversine distances in meters", function () {
    const a = { lat: 28.538, lng: 77.528 };
    const same = Geo.haversineMeters(a, a);
    assert.equal(same, 0);

    // ~111 meters north (0.001 deg latitude)
    const b = { lat: 28.539, lng: 77.528 };
    const dist = Geo.haversineMeters(a, b);
    assert.equal(dist > 105 && dist < 118, true, "Expected ~111 m, got " + dist);
  });

  it("flags active same-category reports within 200 m even when location descriptions differ", function () {
    const existing = [
      {
        id: "CP-GEO-1",
        category: "Waterlogging",
        location: "Outside local school gate",
        coords: { lat: 28.538, lng: 77.528, source: "gps" },
        status: "Submitted",
        created: "2026-12-26T10:00:00.000Z"
      },
      {
        id: "CP-GEO-FAR",
        category: "Waterlogging",
        location: "Far away bypass stretch",
        coords: { lat: 28.56, lng: 77.55, source: "gps" },
        status: "Submitted",
        created: "2026-12-26T10:00:00.000Z"
      }
    ];

    const nearby = Duplicate.findDuplicateCandidates(existing, {
      category: "Waterlogging",
      location: "Deep puddle beside boundary wall",
      coords: { lat: 28.5387, lng: 77.5284, source: "map-pin" } // ~87 m away
    });
    assert.equal(nearby.length, 1);
    assert.equal(nearby[0].id, "CP-GEO-1");
    assert.equal(nearby[0].matchType, "geo");
    assert.equal(nearby[0].distanceMeters < 200, true);
  });
});
