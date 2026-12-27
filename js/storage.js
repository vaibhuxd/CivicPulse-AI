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
  const Verify =
    typeof module !== "undefined" && module.exports
      ? require("./verify.js")
      : root.CivicPulse.Verify;
  const Vision =
    typeof module !== "undefined" && module.exports
      ? require("./vision.js")
      : root.CivicPulse.Vision;

  function sanitizeFixEvidence(rawFix) {
    if (!rawFix || typeof rawFix !== "object") return null;
    const photo = Utils.sanitizePhotoDataUrl(rawFix.photo);
    if (!photo) return null;
    const coords = Geo.sanitizeCoords(rawFix.coords);
    const allowedBands = ["STRICT_PASS", "GRAY_ZONE", "NO_ORIGINAL_GPS"];
    const band = allowedBands.includes(rawFix.distanceBand) ? rawFix.distanceBand : "GRAY_ZONE";

    return {
      challengeId: String(rawFix.challengeId || ""),
      deviceId: String(rawFix.deviceId || ""),
      captureIntegrity: rawFix.captureIntegrity === "LIVE_CAMERA" ? "LIVE_CAMERA" : "FILE_FALLBACK",
      photo: photo,
      sha256: String(rawFix.sha256 || ""),
      dHash: String(rawFix.dHash || ""),
      coords: coords,
      distanceMeters:
        rawFix.distanceMeters != null && Number.isFinite(Number(rawFix.distanceMeters))
          ? Number(Number(rawFix.distanceMeters).toFixed(1))
          : null,
      distanceBand: band,
      capturedAt:
        typeof rawFix.capturedAt === "string" && !Number.isNaN(new Date(rawFix.capturedAt).getTime())
          ? rawFix.capturedAt
          : new Date().toISOString(),
      authenticity:
        rawFix.authenticity && typeof rawFix.authenticity === "object"
          ? {
              captureIntegrity: String(rawFix.authenticity.captureIntegrity || "FILE_FALLBACK"),
              score: Number(rawFix.authenticity.score) || 0,
              decision: String(rawFix.authenticity.decision || "PASS"),
              replayHit: Boolean(rawFix.authenticity.replayHit),
              replayRefId: rawFix.authenticity.replayRefId ? String(rawFix.authenticity.replayRefId) : null,
              aiMarkerHits: Array.isArray(rawFix.authenticity.aiMarkerHits)
                ? rawFix.authenticity.aiMarkerHits.map(String)
                : [],
              signals: Array.isArray(rawFix.authenticity.signals)
                ? rawFix.authenticity.signals.map(String)
                : []
            }
          : null,
      visionCheck:
        rawFix.visionCheck && typeof rawFix.visionCheck === "object"
          ? {
              verdict: String(rawFix.visionCheck.verdict || "NO_BASELINE_IMAGE"),
              sameRoadStatus: String(rawFix.visionCheck.sameRoadStatus || "UNVERIFIED"),
              bgSimilarity:
                rawFix.visionCheck.bgSimilarity != null ? Number(rawFix.visionCheck.bgSimilarity) : null,
              roadChangeScore:
                rawFix.visionCheck.roadChangeScore != null ? Number(rawFix.visionCheck.roadChangeScore) : null,
              summary: String(rawFix.visionCheck.summary || "")
            }
          : null,
      supervisorApproved: Boolean(rawFix.supervisorApproved),
      note: String(rawFix.note || "").slice(0, Constants.LIMITS.REVIEWER_NOTE_MAX)
    };
  }

  function normalizeRecord(raw) {
    if (!raw || typeof raw !== "object") return null;

    const id = String(raw.id || "").trim();
    const category = Constants.CATEGORIES.includes(raw.category) ? raw.category : "Other";
    const description = String(raw.description || "").trim();
    const location = String(raw.location || "").trim();
    if (!id || !description || !location) return null;

    const status = Constants.STATUSES.includes(raw.status) ? raw.status : "Submitted";
    const assignee = Constants.ASSIGNMENT_QUEUES.includes(raw.assignee)
      ? raw.assignee
      : "Unassigned";
    const created =
      typeof raw.created === "string" && !Number.isNaN(new Date(raw.created).getTime())
        ? raw.created
        : new Date().toISOString();
    const updated =
      typeof raw.updated === "string" && !Number.isNaN(new Date(raw.updated).getTime())
        ? raw.updated
        : created;

    const coords = Geo.sanitizeCoords(raw.coords);
    const photo = Utils.sanitizePhotoDataUrl(raw.photo);
    const photoMeta =
      photo && raw.photoMeta && typeof raw.photoMeta === "object" ? raw.photoMeta : null;
    const fixEvidence = sanitizeFixEvidence(raw.fixEvidence);

    let history = [];
    if (Array.isArray(raw.history) && raw.history.length > 0) {
      history = raw.history
        .filter(function (entry) {
          return entry && typeof entry === "object" && Constants.STATUSES.includes(entry.status);
        })
        .map(function (entry) {
          return {
            status: entry.status,
            at:
              typeof entry.at === "string" && !Number.isNaN(new Date(entry.at).getTime())
                ? entry.at
                : created,
            note: String(entry.note || "").slice(0, Constants.LIMITS.REVIEWER_NOTE_MAX)
          };
        });
    }
    if (history.length === 0) {
      history = [
        {
          status: status,
          at: created,
          note: "Imported from existing browser record."
        }
      ];
    }

    const duplicateCandidates = Array.isArray(raw.duplicateCandidates)
      ? raw.duplicateCandidates
          .filter(function (d) {
            return d && typeof d === "object" && typeof d.id === "string";
          })
          .map(function (d) {
            const mt = ["exact", "geo", "similar"].includes(d.matchType)
              ? d.matchType
              : "similar";
            return {
              id: String(d.id),
              matchType: mt,
              score: Number(d.score) || 0,
              distanceMeters:
                d.distanceMeters != null && Number.isFinite(Number(d.distanceMeters))
                  ? Math.round(Number(d.distanceMeters))
                  : null,
              reason: String(d.reason || "")
            };
          })
      : [];

    return {
      id: id,
      category: category,
      description: description.slice(0, Constants.LIMITS.DESCRIPTION_MAX),
      location: location.slice(0, Constants.LIMITS.LOCATION_MAX),
      coords: coords,
      photo: photo,
      photoMeta: photoMeta,
      status: status,
      assignee: assignee,
      created: created,
      updated: updated,
      history: history,
      reviewerNote: String(raw.reviewerNote || "").slice(0, Constants.LIMITS.REVIEWER_NOTE_MAX),
      duplicateCandidates: duplicateCandidates,
      fixEvidence: fixEvidence,
      sample: Boolean(raw.sample)
    };
  }

  function cloneRows(currentRows) {
    return Array.isArray(currentRows)
      ? currentRows.map(function (r) {
          return Object.assign({}, r, {
            history: Array.isArray(r.history) ? r.history.slice() : [],
            fixEvidence: r.fixEvidence ? Object.assign({}, r.fixEvidence) : null
          });
        })
      : [];
  }

  function createReportStore(storageBackend, key) {
    const storageKey = key || Constants.STORAGE_KEY;
    const backend =
      storageBackend ||
      (typeof localStorage !== "undefined" ? localStorage : null);

    function load() {
      if (!backend) {
        return { rows: [], corrupted: false, storageAvailable: false, isFirstVisit: false };
      }
      let rawText = null;
      try {
        rawText = backend.getItem(storageKey);
      } catch (_) {
        return { rows: [], corrupted: false, storageAvailable: false, isFirstVisit: false };
      }
      if (rawText === null || rawText === undefined) {
        return { rows: [], corrupted: false, storageAvailable: true, isFirstVisit: true };
      }
      if (!rawText) {
        return { rows: [], corrupted: false, storageAvailable: true, isFirstVisit: false };
      }
      try {
        const parsed = JSON.parse(rawText);
        if (!Array.isArray(parsed)) {
          return { rows: [], corrupted: true, storageAvailable: true, isFirstVisit: false };
        }
        const normalized = [];
        for (let i = 0; i < parsed.length; i++) {
          const rec = normalizeRecord(parsed[i]);
          if (rec) normalized.push(rec);
        }
        return { rows: normalized, corrupted: false, storageAvailable: true, isFirstVisit: false };
      } catch (_) {
        return { rows: [], corrupted: true, storageAvailable: true, isFirstVisit: false };
      }
    }

    function save(rows) {
      if (!backend) {
        return {
          ok: false,
          error: "Browser local storage is unavailable in this environment."
        };
      }
      try {
        const serialized = JSON.stringify(rows);
        backend.setItem(storageKey, serialized);
        return { ok: true, bytes: serialized.length * 2 };
      } catch (err) {
        const isQuota =
          err &&
          (err.name === "QuotaExceededError" ||
            err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
            err.code === 22 ||
            err.code === 1014);
        return {
          ok: false,
          quotaExceeded: Boolean(isQuota),
          error: isQuota
            ? "Browser storage is full. Remove the photo or clear older demo reports, then retry."
            : "Could not save to browser storage. Check private browsing or storage permissions."
        };
      }
    }

    function addReport(currentRows, draft, duplicateCandidates, nowDate) {
      const rows = Array.isArray(currentRows) ? currentRows.slice() : [];
      const dt = nowDate instanceof Date ? nowDate : new Date();
      const iso = dt.toISOString();
      const id = Utils.generateReportId(
        rows.map(function (r) {
          return r.id;
        }),
        dt
      );
      const safePhoto = Utils.sanitizePhotoDataUrl(draft.photo);
      const safeCoords = Geo.sanitizeCoords(draft.coords);
      const cleanedDups = Array.isArray(duplicateCandidates)
        ? duplicateCandidates.slice(0, 3).map(function (d) {
            return {
              id: d.id,
              matchType: d.matchType,
              score: d.score,
              distanceMeters: d.distanceMeters != null ? d.distanceMeters : null,
              reason: d.reason
            };
          })
        : [];

      const record = {
        id: id,
        category: draft.category,
        description: draft.description,
        location: draft.location,
        coords: safeCoords,
        photo: safePhoto,
        photoMeta: safePhoto && draft.photoMeta ? draft.photoMeta : null,
        status: "Submitted",
        assignee: "Unassigned",
        created: iso,
        updated: iso,
        history: [
          {
            status: "Submitted",
            at: iso,
            note:
              cleanedDups.length > 0
                ? "Report saved locally (possible duplicate candidate flagged for human review)."
                : "Report saved locally."
          }
        ],
        reviewerNote: "",
        duplicateCandidates: cleanedDups,
        fixEvidence: null,
        sample: false
      };

      const nextRows = rows.concat([record]);
      const result = save(nextRows);
      if (!result.ok) {
        return { ok: false, error: result.error, quotaExceeded: result.quotaExceeded, rows: currentRows };
      }
      return { ok: true, report: record, rows: nextRows };
    }

    /**
     * Office triage status updates (Submitted, Under Review, Assigned).
     * Hard invariant: blocks status-only transition to Resolved/Pending Audit without verified fix evidence.
     */
    function updateReportStatus(currentRows, reportId, nextStatus, note, nowDate, nextAssignee) {
      if (!Constants.STATUSES.includes(nextStatus)) {
        return { ok: false, error: "Invalid status value.", rows: currentRows };
      }
      const rows = cloneRows(currentRows);
      const idx = rows.findIndex(function (r) {
        return r.id === reportId;
      });
      if (idx === -1) {
        return { ok: false, error: "Report not found.", rows: currentRows };
      }

      const target = rows[idx];

      // Block dropdown-only closure to Fixed/Resolved without location-verified fix evidence
      if ((nextStatus === "Resolved" || nextStatus === "Pending Audit") && !target.fixEvidence) {
        return {
          ok: false,
          blockedByPolicy: true,
          error:
            "Status-only closure is blocked. To mark " +
            reportId +
            " as Fixed/Resolved, click 'Verify Fix On-Site' to capture a same-phone, location-matched fix photo.",
          rows: currentRows
        };
      }

      const cleanedNote = String(note || "")
        .trim()
        .slice(0, Constants.LIMITS.REVIEWER_NOTE_MAX);
      const cleanedAssignee =
        typeof nextAssignee === "string" && Constants.ASSIGNMENT_QUEUES.includes(nextAssignee)
          ? nextAssignee
          : target.assignee || "Unassigned";

      const dt = nowDate instanceof Date ? nowDate : new Date();
      const iso = dt.toISOString();

      const statusChanged = target.status !== nextStatus;
      const noteChanged = cleanedNote !== target.reviewerNote;
      const assigneeChanged = cleanedAssignee !== (target.assignee || "Unassigned");
      if (!statusChanged && !noteChanged && !assigneeChanged) {
        return { ok: true, unchanged: true, report: target, rows: currentRows };
      }

      target.status = nextStatus;
      target.assignee = cleanedAssignee;
      target.updated = iso;
      target.reviewerNote = cleanedNote;
      const autoSummary = assigneeChanged
        ? "Updated in demo Reviewer Console (Queue: " + cleanedAssignee + ")."
        : statusChanged
          ? "Status updated in demo Reviewer Console."
          : "Reviewer note updated.";
      target.history.push({
        status: nextStatus,
        at: iso,
        note: cleanedNote || autoSummary
      });

      const result = save(rows);
      if (!result.ok) {
        return { ok: false, error: result.error, rows: currentRows };
      }
      return { ok: true, unchanged: false, report: target, rows: rows };
    }

    /**
     * Submits on-site fix evidence bound to a single-use same-device challenge.
     * Enforces Option 1 Two-Band Location Policy (<= 5 m auto-pass, 5-10 m Pending Audit, > 10 m reject)
     * and multi-signal AI-photo & replay screening while preserving original photo & reference ID.
     */
    function submitFixEvidence(currentRows, reportId, payload, nowDate) {
      const rows = cloneRows(currentRows);
      const idx = rows.findIndex(function (r) {
        return r.id === reportId;
      });
      if (idx === -1) {
        return { ok: false, error: "Report not found.", rows: currentRows };
      }

      const dt = nowDate instanceof Date ? nowDate : new Date();
      const nowMs = dt.getTime();
      const iso = dt.toISOString();
      const target = rows[idx];

      // 1. Validate single-use same-device challenge
      const chalCheck = Verify.validateChallenge(
        payload && payload.challenge,
        reportId,
        payload && payload.deviceId,
        nowMs
      );
      if (!chalCheck.valid) {
        return { ok: false, error: chalCheck.error, stage: "challenge", rows: currentRows };
      }

      // 2. Validate fix photo
      const safePhoto = Utils.sanitizePhotoDataUrl(payload && payload.photo);
      if (!safePhoto) {
        return {
          ok: false,
          error: "A valid live fix photo is required before marking this issue Fixed.",
          stage: "photo",
          rows: currentRows
        };
      }

      // 3. Evaluate Option 1 Two-Band GPS Tolerance (<=5 m strict pass, 5-10 m Pending Audit, >10 m reject)
      const safeFixCoords = Geo.sanitizeCoords(payload && payload.coords);
      const geoCheck = Verify.evaluateLocationTolerance(target.coords, safeFixCoords);
      if (!geoCheck.allowed) {
        return {
          ok: false,
          error: geoCheck.message,
          stage: "location",
          geoCheck: geoCheck,
          rows: currentRows
        };
      }

      // 4. Multi-signal AI-photo & replay screening
      const authCheck = Verify.evaluateMediaAuthenticity(
        {
          captureIntegrity: payload.captureIntegrity,
          sha256: payload.sha256,
          dHash: payload.dHash,
          aiMarkerHits: payload.aiMarkerHits,
          originalWidth: payload.originalWidth,
          originalHeight: payload.originalHeight,
          fileName: payload.fileName
        },
        currentRows
      );

      // 5. Automated Before-vs-After Visual Road & Same-Scene Assessment
      const origSig = target.photoMeta && target.photoMeta.visualSig ? target.photoMeta.visualSig : null;
      const fixSig = payload.visualSig || null;
      const dHashDist =
        target.photoMeta && target.photoMeta.dHash && payload.dHash
          ? Verify.hammingDistanceHex(target.photoMeta.dHash, payload.dHash)
          : Infinity;
      const visionCheck = Vision.compareBeforeAfterImages(origSig, fixSig, {
        dHashDistance: dHashDist
      });
      if (!visionCheck.allowed) {
        return {
          ok: false,
          error: visionCheck.summary,
          stage: "vision",
          visionCheck: visionCheck,
          rows: currentRows
        };
      }

      const needsSupervisorAudit =
        geoCheck.requiresAudit ||
        authCheck.decision !== "PASS" ||
        visionCheck.requiresAudit;
      const nextStatus = needsSupervisorAudit ? "Pending Audit" : "Resolved";
      const cleanedNote = String((payload && payload.note) || "")
        .trim()
        .slice(0, Constants.LIMITS.REVIEWER_NOTE_MAX);

      const fixRecord = sanitizeFixEvidence({
        challengeId: payload.challenge.challengeId,
        deviceId: payload.deviceId,
        captureIntegrity: authCheck.captureIntegrity,
        photo: safePhoto,
        sha256: payload.sha256 || "",
        dHash: payload.dHash || "",
        coords: safeFixCoords,
        distanceMeters: geoCheck.distanceMeters,
        distanceBand: geoCheck.band,
        capturedAt: iso,
        authenticity: authCheck,
        visionCheck: visionCheck,
        supervisorApproved: !needsSupervisorAudit,
        note: cleanedNote
      });

      target.fixEvidence = fixRecord;
      target.status = nextStatus;
      target.updated = iso;
      if (cleanedNote) target.reviewerNote = cleanedNote;

      const auditParts = [];
      if (geoCheck.distanceMeters != null) {
        auditParts.push("Fix photo verified " + geoCheck.distanceMeters + " m from reported spot (" + geoCheck.band + ")");
      } else {
        auditParts.push("Fix photo attached (original report had no GPS pin)");
      }
      auditParts.push("AI/authenticity: " + authCheck.decision + " (" + Math.round(authCheck.score * 100) + "% risk)");
      auditParts.push("Visual check: " + visionCheck.verdict + (visionCheck.bgSimilarity != null ? " (bg " + Math.round(visionCheck.bgSimilarity * 100) + "%)" : ""));
      if (cleanedNote) auditParts.push("Note: " + cleanedNote);

      target.history.push({
        status: nextStatus,
        at: iso,
        note: auditParts.join(" · ")
      });

      const result = save(rows);
      if (!result.ok) {
        return { ok: false, error: result.error, quotaExceeded: result.quotaExceeded, rows: currentRows };
      }

      // Mark challenge consumed only after atomic save succeeds
      payload.challenge.consumed = true;

      return {
        ok: true,
        status: nextStatus,
        needsSupervisorAudit: needsSupervisorAudit,
        geoCheck: geoCheck,
        authCheck: authCheck,
        visionCheck: visionCheck,
        report: target,
        rows: rows
      };
    }

    /**
     * Supervisor spot-check decision for cases routed to Pending Audit (5-10 m Gray Zone or AI/authenticity flag).
     */
    function reviewPendingFix(currentRows, reportId, approve, note, nowDate) {
      const rows = cloneRows(currentRows);
      const idx = rows.findIndex(function (r) {
        return r.id === reportId;
      });
      if (idx === -1) {
        return { ok: false, error: "Report not found.", rows: currentRows };
      }
      const target = rows[idx];
      if (target.status !== "Pending Audit" || !target.fixEvidence) {
        return { ok: false, error: "This report is not awaiting supervisor audit.", rows: currentRows };
      }

      const dt = nowDate instanceof Date ? nowDate : new Date();
      const iso = dt.toISOString();
      const cleanedNote = String(note || "")
        .trim()
        .slice(0, Constants.LIMITS.REVIEWER_NOTE_MAX);

      if (approve) {
        target.status = "Resolved";
        target.fixEvidence.supervisorApproved = true;
        target.updated = iso;
        if (cleanedNote) target.reviewerNote = cleanedNote;
        target.history.push({
          status: "Resolved",
          at: iso,
          note: cleanedNote || "Supervisor reviewed Before/After dossier and approved fix."
        });
      } else {
        target.status = "Assigned";
        target.fixEvidence = null;
        target.updated = iso;
        target.reviewerNote =
          cleanedNote || "Supervisor rejected fix evidence; fresh on-site recapture requested.";
        target.history.push({
          status: "Assigned",
          at: iso,
          note: target.reviewerNote
        });
      }

      const result = save(rows);
      if (!result.ok) {
        return { ok: false, error: result.error, rows: currentRows };
      }
      return { ok: true, approved: Boolean(approve), report: target, rows: rows };
    }

    function loadSampleReports(currentRows) {
      const rows = Array.isArray(currentRows) ? currentRows.slice() : [];
      const existingIds = new Set(
        rows.map(function (r) {
          return r.id;
        })
      );
      let addedCount = 0;
      for (let i = 0; i < Constants.SAMPLE_REPORTS.length; i++) {
        const sample = Constants.SAMPLE_REPORTS[i];
        if (!existingIds.has(sample.id)) {
          rows.push(normalizeRecord(sample));
          addedCount++;
        }
      }
      if (addedCount === 0) {
        return { ok: true, addedCount: 0, rows: currentRows };
      }
      const result = save(rows);
      if (!result.ok) {
        return { ok: false, error: result.error, rows: currentRows };
      }
      return { ok: true, addedCount: addedCount, rows: rows };
    }

    function importJson(currentRows, jsonText) {
      let parsed;
      try {
        parsed = JSON.parse(String(jsonText || ""));
      } catch (_) {
        return { ok: false, error: "Invalid JSON file format.", rows: currentRows };
      }
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && Array.isArray(parsed.reports)
          ? parsed.reports
          : null;
      if (!list) {
        return {
          ok: false,
          error: "JSON must be an array of reports or a CivicPulse AI export object.",
          rows: currentRows
        };
      }

      const rows = Array.isArray(currentRows) ? currentRows.slice() : [];
      const existingIds = new Set(
        rows.map(function (r) {
          return r.id;
        })
      );
      let importedCount = 0;
      for (let i = 0; i < list.length; i++) {
        const rec = normalizeRecord(list[i]);
        if (rec && !existingIds.has(rec.id)) {
          rows.push(rec);
          existingIds.add(rec.id);
          importedCount++;
        }
      }
      if (importedCount === 0) {
        return { ok: true, importedCount: 0, rows: currentRows };
      }
      const result = save(rows);
      if (!result.ok) {
        return { ok: false, error: result.error, rows: currentRows };
      }
      return { ok: true, importedCount: importedCount, rows: rows };
    }

    function clearAll() {
      if (!backend) {
        return { ok: false, error: "Browser local storage is unavailable.", rows: [] };
      }
      try {
        // Persist an empty array so an explicit user clear does not re-trigger first-visit demo auto-seeding
        backend.setItem(storageKey, "[]");
        return { ok: true, rows: [] };
      } catch (_) {
        return { ok: false, error: "Could not clear browser storage.", rows: [] };
      }
    }

    function getStorageUsage(rows) {
      let chars = 0;
      try {
        chars = JSON.stringify(rows || []).length;
      } catch (_) {
        chars = 0;
      }
      const estimatedBytes = chars * 2;
      const limitBytes = Constants.LIMITS.ESTIMATED_LOCALSTORAGE_BYTES;
      const percent = Math.min(100, Math.round((estimatedBytes / limitBytes) * 100));
      return {
        estimatedBytes: estimatedBytes,
        limitBytes: limitBytes,
        percent: percent
      };
    }

    function serializeExport(rows) {
      return JSON.stringify(
        {
          application: "CivicPulse AI",
          schemaVersion: "2.1-location-verified-pwa",
          exportedAt: new Date().toISOString(),
          disclosure:
            "Browser-local database export (localStorage simulation). Not synced with any municipal authority.",
          reportCount: Array.isArray(rows) ? rows.length : 0,
          reports: Array.isArray(rows) ? rows : []
        },
        null,
        2
      );
    }

    return {
      load,
      save,
      addReport,
      updateReportStatus,
      submitFixEvidence,
      reviewPendingFix,
      loadSampleReports,
      importJson,
      clearAll,
      getStorageUsage,
      serializeExport
    };
  }

  const api = {
    sanitizeFixEvidence,
    normalizeRecord,
    createReportStore
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.CivicPulse = root.CivicPulse || {};
    root.CivicPulse.Storage = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
