"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Storage = require("../js/storage.js");

function createMemoryStorage(options) {
  const opts = options || {};
  const map = new Map();
  return {
    getItem(k) {
      if (opts.throwOnRead) throw new Error("Read denied");
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      if (opts.quotaBytes && String(v).length > opts.quotaBytes) {
        const err = new Error("Quota exceeded");
        err.name = "QuotaExceededError";
        throw err;
      }
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    _dump() {
      return Object.fromEntries(map.entries());
    }
  };
}

describe("Storage — persistence, migration, corruption recovery, and quota rollback", function () {
  it("migrates legacy v1 records cleanly and strips unsafe photo payloads", function () {
    const mem = createMemoryStorage();
    mem.setItem(
      "civicpulse_stage2_v1",
      JSON.stringify([
        {
          id: "CP-OLD123",
          category: "Road damage",
          description: "Legacy report",
          location: "Tilapata",
          photo: '" onerror="alert(1)',
          status: "Under Review",
          created: "2026-11-03T13:58:00.000Z"
        }
      ])
    );

    const store = Storage.createReportStore(mem);
    const loaded = store.load();
    assert.equal(loaded.corrupted, false);
    assert.equal(loaded.rows.length, 1);
    assert.equal(loaded.rows[0].id, "CP-OLD123");
    assert.equal(loaded.rows[0].photo, ""); // XSS payload stripped
    assert.equal(loaded.rows[0].status, "Under Review");
    assert.equal(loaded.rows[0].history.length, 1);
    assert.equal(loaded.rows[0].history[0].status, "Under Review");
  });

  it("recovers gracefully when localStorage contains malformed or non-array JSON", function () {
    const mem1 = createMemoryStorage();
    mem1.setItem("civicpulse_stage2_v1", "{not valid json");
    const res1 = Storage.createReportStore(mem1).load();
    assert.equal(res1.corrupted, true);
    assert.deepEqual(res1.rows, []);

    const mem2 = createMemoryStorage();
    mem2.setItem("civicpulse_stage2_v1", JSON.stringify({ notAnArray: true }));
    const res2 = Storage.createReportStore(mem2).load();
    assert.equal(res2.corrupted, true);
    assert.deepEqual(res2.rows, []);
  });

  it("rolls back cleanly on QuotaExceededError without corrupting existing reports", function () {
    const mem = createMemoryStorage({ quotaBytes: 600 });
    const store = Storage.createReportStore(mem);

    const first = store.addReport(
      [],
      {
        category: "Road damage",
        description: "First report fits",
        location: "Tilapata",
        photo: ""
      },
      []
    );
    assert.equal(first.ok, true);
    assert.equal(first.rows.length, 1);

    const second = store.addReport(
      first.rows,
      {
        category: "Waterlogging",
        description: "Second report exceeds simulated tiny quota " + "x".repeat(300),
        location: "Roop Vaas Bypass",
        photo: ""
      },
      []
    );
    assert.equal(second.ok, false);
    assert.equal(second.quotaExceeded, true);
    assert.equal(second.rows.length, 1);
    assert.equal(store.load().rows.length, 1);
  });

  it("updates statuses with timestamped audit history, assignee queue, JSON import, and idempotent samples", function () {
    const mem = createMemoryStorage();
    const store = Storage.createReportStore(mem);

    const firstLoad = store.load();
    assert.equal(firstLoad.isFirstVisit, true);

    const s1 = store.loadSampleReports([]);
    assert.equal(s1.ok, true);
    assert.equal(s1.addedCount, 4);

    // Calling again should not duplicate sample records
    const s2 = store.loadSampleReports(s1.rows);
    assert.equal(s2.ok, true);
    assert.equal(s2.addedCount, 0);
    assert.equal(s2.rows.length, 4);

    const upd = store.updateReportStatus(
      s2.rows,
      "CP-SAMPLE-001",
      "Assigned",
      "Assigned for inspection",
      new Date("2026-12-26T12:00:00.000Z"),
      "Road Maintenance (Demo)"
    );
    assert.equal(upd.ok, true);
    assert.equal(upd.unchanged, false);
    const updatedReport = upd.rows.find((r) => r.id === "CP-SAMPLE-001");
    assert.equal(updatedReport.status, "Assigned");
    assert.equal(updatedReport.assignee, "Road Maintenance (Demo)");
    assert.equal(updatedReport.reviewerNote, "Assigned for inspection");
    assert.equal(updatedReport.history.length, 2);

    // Invalid status rejected
    const bad = store.updateReportStatus(upd.rows, "CP-SAMPLE-001", "ClosedForever", "");
    assert.equal(bad.ok, false);

    // JSON export includes schema metadata and disclosure
    const exportText = store.serializeExport(upd.rows);
    const exported = JSON.parse(exportText);
    assert.equal(exported.application, "CivicPulse AI");
    assert.equal(exported.reportCount, 4);

    // Clear and re-import safely; explicit clear keeps isFirstVisit false
    const cleared = store.clearAll();
    assert.equal(cleared.ok, true);
    const afterClear = store.load();
    assert.deepEqual(afterClear.rows, []);
    assert.equal(afterClear.isFirstVisit, false);

    const imp = store.importJson([], exportText);
    assert.equal(imp.ok, true);
    assert.equal(imp.importedCount, 4);
    assert.equal(store.load().rows.length, 4);

    const badImp = store.importJson([], "not-json");
    assert.equal(badImp.ok, false);
  });
});
