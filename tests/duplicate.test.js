"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Duplicate = require("../js/duplicate.js");

describe("Duplicate — Unicode-aware rule-based candidate matching", function () {
  const baseRows = [
    {
      id: "CP-1",
      category: "Road damage",
      location: "Tilapata near Roop Vaas Bypass",
      status: "Submitted",
      created: "2026-12-20T10:00:00.000Z"
    },
    {
      id: "CP-2",
      category: "Road damage",
      location: "Tilapata Main Road",
      status: "Under Review",
      created: "2026-12-21T10:00:00.000Z"
    },
    {
      id: "CP-3",
      category: "Road damage",
      location: "Old Resolved Street",
      status: "Resolved",
      created: "2026-12-19T10:00:00.000Z"
    },
    {
      id: "CP-4",
      category: "Streetlight issue",
      location: "तिलपता रोड",
      status: "Submitted",
      created: "2026-12-22T10:00:00.000Z"
    }
  ];

  it("detects exact normalized location matches regardless of case/punctuation", function () {
    const matches = Duplicate.findDuplicateCandidates(baseRows, {
      category: "Road damage",
      location: "  TILAPATA, near roop-vaas bypass! "
    });
    assert.equal(matches.length >= 1, true);
    assert.equal(matches[0].id, "CP-1");
    assert.equal(matches[0].matchType, "exact");
    assert.equal(matches[0].score, 1);
  });

  it("detects strong token overlap when phrasing or word order varies", function () {
    const matches = Duplicate.findDuplicateCandidates(baseRows, {
      category: "Road damage",
      location: "Roop Vaas Bypass, Tilapata"
    });
    assert.equal(matches.some((m) => m.id === "CP-1" && m.matchType === "similar"), true);

    const roadMatches = Duplicate.findDuplicateCandidates(baseRows, {
      category: "Road damage",
      location: "Tilapata Road"
    });
    assert.equal(roadMatches.some((m) => m.id === "CP-2"), true);
  });

  it("does not falsely match unrelated locations sharing only generic words", function () {
    const matches = Duplicate.findDuplicateCandidates(
      [
        {
          id: "CP-10",
          category: "Road damage",
          location: "Main Road",
          status: "Submitted",
          created: "2026-12-20T10:00:00.000Z"
        }
      ],
      {
        category: "Road damage",
        location: "Station Road"
      }
    );
    assert.equal(matches.length, 0);
  });

  it("handles Hindi/Devanagari locations accurately without collapsing to empty strings", function () {
    const distinctHindi = Duplicate.findDuplicateCandidates(baseRows, {
      category: "Streetlight issue",
      location: "दादरी बाजार"
    });
    assert.equal(distinctHindi.length, 0);

    const matchingHindi = Duplicate.findDuplicateCandidates(baseRows, {
      category: "Streetlight issue",
      location: "तिलपता रोड!"
    });
    assert.equal(matchingHindi.length, 1);
    assert.equal(matchingHindi[0].id, "CP-4");
    assert.equal(matchingHindi[0].matchType, "exact");
  });

  it("excludes Resolved reports by default and respects category boundaries", function () {
    const resolvedCheck = Duplicate.findDuplicateCandidates(baseRows, {
      category: "Road damage",
      location: "Old Resolved Street"
    });
    assert.equal(resolvedCheck.length, 0);

    const diffCategory = Duplicate.findDuplicateCandidates(baseRows, {
      category: "Waterlogging",
      location: "Tilapata near Roop Vaas Bypass"
    });
    assert.equal(diffCategory.length, 0);
  });
});
