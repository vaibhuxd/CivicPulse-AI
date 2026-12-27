(function () {
  "use strict";

  const Constants = window.CivicPulse.Constants;
  const Utils = window.CivicPulse.Utils;
  const Geo = window.CivicPulse.Geo;
  const Verify = window.CivicPulse.Verify;
  const Vision = window.CivicPulse.Vision;
  const Duplicate = window.CivicPulse.Duplicate;
  const Media = window.CivicPulse.Media;
  const Storage = window.CivicPulse.Storage;
  const MapUI = window.CivicPulse.Map;

  const store = Storage.createReportStore();
  const deviceId = Verify.getOrCreateDeviceId();
  const initialLoad = store.load();
  let rows = initialLoad.rows;
  // Auto-seed clearly labelled Tilapata demo reports on first visit in a fresh browser
  if (initialLoad.isFirstVisit && initialLoad.storageAvailable && rows.length === 0) {
    const seeded = store.loadSampleReports([]);
    if (seeded.ok) rows = seeded.rows;
  }
  let pendingPhoto = "";
  let pendingPhotoMeta = null;
  let pendingCoords = null;
  let deferredInstallPrompt = null;
  let activeTab = "report";

  // On-site fix verification state
  let activeFixReportId = null;
  let activeChallenge = null;
  let fixPhotoDataUrl = "";
  let fixPhotoMeta = null;
  let fixCoords = null;
  let activeCameraStream = null;

  const el = function (id) {
    return document.getElementById(id);
  };

  /* ------------------------------------------------------------------
   * PWA Service Worker Registration, Online Status & Install Prompt
   * ------------------------------------------------------------------ */
  if (
    typeof navigator !== "undefined" &&
    "serviceWorker" in navigator &&
    window.location &&
    (window.location.protocol === "https:" ||
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname === "localhost")
  ) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function () {
        // Non-blocking
      });
    });
  }

  function updateOnlineBadge() {
    const badge = el("offlineBadge");
    if (!badge) return;
    badge.textContent = navigator.onLine ? "PWA · Local DB" : "Offline · Local DB";
  }

  window.addEventListener("online", updateOnlineBadge);
  window.addEventListener("offline", updateOnlineBadge);
  updateOnlineBadge();

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferredInstallPrompt = event;
    el("installPwaBtn").classList.remove("hidden");
  });

  el("installPwaBtn").addEventListener("click", function () {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.finally(function () {
      deferredInstallPrompt = null;
      el("installPwaBtn").classList.add("hidden");
    });
  });

  /* ------------------------------------------------------------------
   * Storage Warnings
   * ------------------------------------------------------------------ */
  function showStorageWarning(message) {
    const box = el("storageAlert");
    if (!box) return;
    if (!message) {
      box.classList.add("hidden");
      box.textContent = "";
      return;
    }
    box.textContent = message;
    box.classList.remove("hidden");
  }

  if (!initialLoad.storageAvailable) {
    showStorageWarning(
      "Browser local storage is unavailable (for example, restricted private mode). Reports cannot persist across page reloads."
    );
  } else if (initialLoad.corrupted) {
    showStorageWarning(
      "Previous local browser data could not be read cleanly and was ignored to keep the app working. Submitting a new report or clearing data will reset local storage."
    );
  }

  /* ------------------------------------------------------------------
   * Accessible Tab Management (Click + Arrow Keys)
   * ------------------------------------------------------------------ */
  const tabButtons = Array.from(document.querySelectorAll('[role="tab"]'));
  const tabPanels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  function activateTab(tabName, moveFocus) {
    if (tabName !== "review") stopLiveCamera();
    activeTab = tabName;
    tabButtons.forEach(function (btn) {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.setAttribute("tabindex", active ? "0" : "-1");
      if (active && moveFocus) btn.focus();
    });

    tabPanels.forEach(function (panel) {
      const active = panel.id === "panel-" + tabName;
      panel.classList.toggle("hidden", !active);
      panel.hidden = !active;
    });

    renderAll();

    if (tabName === "report") {
      MapUI.invalidatePickerSize();
    } else if (tabName === "map") {
      renderMapPanel();
    }
  }

  tabButtons.forEach(function (btn, index) {
    btn.addEventListener("click", function () {
      activateTab(btn.dataset.tab, false);
    });

    btn.addEventListener("keydown", function (event) {
      let nextIdx = null;
      if (event.key === "ArrowRight") nextIdx = (index + 1) % tabButtons.length;
      else if (event.key === "ArrowLeft")
        nextIdx = (index - 1 + tabButtons.length) % tabButtons.length;
      else if (event.key === "Home") nextIdx = 0;
      else if (event.key === "End") nextIdx = tabButtons.length - 1;

      if (nextIdx !== null) {
        event.preventDefault();
        activateTab(tabButtons[nextIdx].dataset.tab, true);
      }
    });
  });

  /* ------------------------------------------------------------------
   * Opt-In GPS & Leaflet Pin Picker
   * ------------------------------------------------------------------ */
  function setPendingCoords(coords, statusMessage) {
    pendingCoords = Geo.sanitizeCoords(coords);
    const readout = el("coordsReadout");
    const clearBtn = el("clearPinBtn");

    if (pendingCoords) {
      readout.textContent =
        Geo.formatCoords(pendingCoords) +
        (pendingCoords.source === "gps"
          ? pendingCoords.accuracy
            ? " (GPS ±" + pendingCoords.accuracy + " m)"
            : " (GPS)"
          : " (Map pin)");
      readout.classList.remove("hidden");
      clearBtn.classList.remove("hidden");
      MapUI.setPickerPin(pendingCoords);
    } else {
      readout.textContent = "";
      readout.classList.add("hidden");
      clearBtn.classList.add("hidden");
      MapUI.setPickerPin(null);
    }

    if (statusMessage !== undefined) {
      el("geoFeedback").innerHTML = statusMessage;
    }
  }

  MapUI.initPickerMap("pickerMap", function (coords) {
    setPendingCoords(
      coords,
      '<div class="muted">Map pin set locally at ' + Utils.esc(Geo.formatCoords(coords)) + ".</div>"
    );
  });

  el("gpsBtn").addEventListener("click", function () {
    el("geoFeedback").innerHTML =
      '<div class="muted">Requesting opt-in GPS coordinates from your browser...</div>';
    Geo.requestBrowserLocation()
      .then(function (coords) {
        setPendingCoords(
          coords,
          '<div class="muted">GPS coordinates captured locally (' +
            Utils.esc(Geo.formatCoords(coords)) +
            "). You can click the map to adjust the pin.</div>"
        );
      })
      .catch(function (err) {
        el("geoFeedback").innerHTML =
          '<div class="msg warn">' + Utils.esc(err.message || "GPS unavailable.") + "</div>";
      });
  });

  el("clearPinBtn").addEventListener("click", function () {
    setPendingCoords(null, '<div class="muted">Location pin cleared.</div>');
  });

  /* ------------------------------------------------------------------
   * Character Counters & Citizen Photo Handling
   * ------------------------------------------------------------------ */
  function updateCounters() {
    el("descCount").textContent =
      el("desc").value.length + " / " + Constants.LIMITS.DESCRIPTION_MAX;
    el("locCount").textContent =
      el("loc").value.length + " / " + Constants.LIMITS.LOCATION_MAX;
  }

  el("desc").addEventListener("input", updateCounters);
  el("loc").addEventListener("input", updateCounters);

  function clearPendingPhoto(clearFeedback) {
    pendingPhoto = "";
    pendingPhotoMeta = null;
    el("photo").value = "";
    el("preview").removeAttribute("src");
    el("previewWrap").classList.add("hidden");
    el("previewCaption").textContent = "";
    el("removePhotoBtn").classList.add("hidden");
    if (clearFeedback) {
      el("photoFeedback").innerHTML = "";
    }
  }

  el("removePhotoBtn").addEventListener("click", function () {
    clearPendingPhoto(true);
    el("photoFeedback").innerHTML =
      '<div class="muted">Photo removed. You can submit without a photo or pick another image.</div>';
  });

  el("photo").addEventListener("change", function (event) {
    const file = event.target.files && event.target.files[0];
    if (!file) {
      clearPendingPhoto(true);
      return;
    }

    el("photoFeedback").innerHTML =
      '<div class="muted">Validating, scanning metadata, and resizing photo locally...</div>';

    Media.compressImageFile(file)
      .then(function (processed) {
        pendingPhoto = processed.dataUrl;
        pendingPhotoMeta = processed.meta;
        el("preview").src = pendingPhoto;
        el("previewWrap").classList.remove("hidden");
        el("removePhotoBtn").classList.remove("hidden");
        el("previewCaption").textContent = processed.meta.compressed
          ? processed.meta.storedBytes < processed.meta.originalBytes
            ? "Resized locally (" +
              Utils.formatBytes(processed.meta.originalBytes) +
              " -> " +
              Utils.formatBytes(processed.meta.storedBytes) +
              ", EXIF stripped, SHA-256: " +
              String(processed.meta.sha256 || "").slice(0, 10) +
              ")."
            : "Processed locally (" +
              Utils.formatBytes(processed.meta.storedBytes) +
              " stored, EXIF stripped, SHA-256: " +
              String(processed.meta.sha256 || "").slice(0, 10) +
              ")."
          : "Local preview (" + Utils.formatBytes(processed.meta.storedBytes) + "; not uploaded).";

        if (processed.meta.aiMarkerHits && processed.meta.aiMarkerHits.length > 0) {
          el("photoFeedback").innerHTML =
            '<div class="msg warn"><strong>Advisory photo notice:</strong> ' +
            Utils.esc(processed.meta.aiMarkerHits.join("; ")) +
            " detected in image header. Human reviewer will be alerted.</div>";
        } else {
          el("photoFeedback").innerHTML = "";
        }
      })
      .catch(function (err) {
        clearPendingPhoto(false);
        el("photoFeedback").innerHTML =
          '<div class="msg warn">' + Utils.esc(err.message || "Invalid photo.") + "</div>";
      });
  });

  /* ------------------------------------------------------------------
   * Report Form Submission
   * ------------------------------------------------------------------ */
  el("reportForm").addEventListener("submit", function (event) {
    event.preventDefault();

    const check = Utils.validateReportInput({
      category: el("cat").value,
      description: el("desc").value,
      location: el("loc").value
    });

    if (!check.valid) {
      const items = check.errors
        .map(function (e) {
          return "<li>" + Utils.esc(e.message) + "</li>";
        })
        .join("");
      el("result").innerHTML =
        '<div class="msg err"><strong>Please fix the following before submitting:</strong><ul>' +
        items +
        "</ul></div>";
      const firstField = el(check.errors[0].field);
      if (firstField) firstField.focus();
      return;
    }

    const dupCandidates = Duplicate.findDuplicateCandidates(rows, {
      category: check.cleaned.category,
      location: check.cleaned.location,
      coords: pendingCoords
    });

    const saved = store.addReport(
      rows,
      {
        category: check.cleaned.category,
        description: check.cleaned.description,
        location: check.cleaned.location,
        coords: pendingCoords,
        photo: pendingPhoto,
        photoMeta: pendingPhotoMeta
      },
      dupCandidates
    );

    if (!saved.ok) {
      el("result").innerHTML =
        '<div class="msg warn"><strong>Could not save report:</strong> ' +
        Utils.esc(saved.error) +
        "</div>";
      return;
    }

    rows = saved.rows;
    const createdReport = saved.report;

    let html =
      '<div class="msg ok"><div class="msg-row"><div>' +
      "<strong>Report saved to local database!</strong><br>" +
      "Reference ID: <code>" +
      Utils.esc(createdReport.id) +
      "</code> · Status: <strong>" +
      Utils.esc(createdReport.status) +
      "</strong>" +
      (createdReport.coords
        ? " · Pin: <code>" + Utils.esc(Geo.formatCoords(createdReport.coords)) + "</code>"
        : "") +
      "</div>" +
      '<button type="button" class="btn secondary small" data-copy-id="' +
      Utils.esc(createdReport.id) +
      '">Copy ID</button></div></div>';

    if (dupCandidates.length > 0) {
      const dupLines = dupCandidates
        .slice(0, 3)
        .map(function (d) {
          return (
            "<li><code>" +
            Utils.esc(d.id) +
            "</code> (" +
            Utils.esc(d.status) +
            ") — " +
            Utils.esc(d.reason) +
            "</li>"
          );
        })
        .join("");
      html +=
        '<div class="msg warn"><strong>Possible duplicate candidate detected (rule-based heuristic):</strong>' +
        "<ul>" +
        dupLines +
        "</ul>" +
        '<div class="muted" style="margin-top:6px">Your report was still saved. A human reviewer must compare records to confirm whether they describe the same issue.</div></div>';
    }

    el("result").innerHTML = html;
    el("reportForm").reset();
    clearPendingPhoto(true);
    setPendingCoords(null, "");
    updateCounters();
    renderAll();
  });

  el("result").addEventListener("click", function (event) {
    const copyBtn = event.target.closest("[data-copy-id]");
    if (!copyBtn) return;
    const refId = copyBtn.dataset.copyId;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard
        .writeText(refId)
        .then(function () {
          copyBtn.textContent = "Copied!";
          setTimeout(function () {
            copyBtn.textContent = "Copy ID";
          }, 1800);
        })
        .catch(function () {
          copyBtn.textContent = "Select ID to copy";
        });
    } else {
      copyBtn.textContent = refId;
    }
  });

  /* ------------------------------------------------------------------
   * Simulated Demo Reviewer Gate (sessionStorage)
   * ------------------------------------------------------------------ */
  function isReviewerUnlocked() {
    try {
      return sessionStorage.getItem(Constants.REVIEWER_SESSION_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function setReviewerUnlocked(unlocked) {
    try {
      if (unlocked) sessionStorage.setItem(Constants.REVIEWER_SESSION_KEY, "1");
      else sessionStorage.removeItem(Constants.REVIEWER_SESSION_KEY);
    } catch (_) {
      // ignore
    }
    if (!unlocked) closeFixVerification();
    syncReviewerGate();
  }

  function syncReviewerGate() {
    const unlocked = isReviewerUnlocked();
    el("reviewerGateCard").classList.toggle("hidden", unlocked);
    el("reviewerWorkspace").classList.toggle("hidden", !unlocked);
  }

  el("reviewerLoginForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const entered = String(el("reviewerPasscode").value || "").trim().toUpperCase();
    if (entered === Constants.DEMO_REVIEWER_PASSCODE) {
      el("reviewerPasscode").value = "";
      el("gateFeedback").innerHTML = "";
      setReviewerUnlocked(true);
      el("reviewNotice").innerHTML =
        '<div class="msg ok">Demo Reviewer Console unlocked for this browser session (Device ID: <code>' +
        Utils.esc(deviceId) +
        "</code>).</div>";
      renderAll();
    } else {
      el("gateFeedback").innerHTML =
        '<div class="msg err">Incorrect demo passcode. Use <code>CIVIC2026</code> or click <strong>Quick Demo Unlock</strong>.</div>';
    }
  });

  el("quickUnlockBtn").addEventListener("click", function () {
    el("gateFeedback").innerHTML = "";
    setReviewerUnlocked(true);
    el("reviewNotice").innerHTML =
      '<div class="msg ok">Demo Reviewer Console unlocked for this browser session (Device ID: <code>' +
      Utils.esc(deviceId) +
      "</code>).</div>";
    renderAll();
  });

  el("lockReviewerBtn").addEventListener("click", function () {
    setReviewerUnlocked(false);
  });

  /* ------------------------------------------------------------------
   * On-Site Fix Verification Flow (Same-Device Challenge + GPS + AI Check)
   * ------------------------------------------------------------------ */
  function stopLiveCamera() {
    if (activeCameraStream) {
      activeCameraStream.getTracks().forEach(function (t) {
        t.stop();
      });
      activeCameraStream = null;
    }
    const video = el("liveCamVideo");
    if (video) {
      video.srcObject = null;
      video.classList.add("hidden");
    }
    if (el("snapCamBtn")) el("snapCamBtn").classList.add("hidden");
    if (el("stopCamBtn")) el("stopCamBtn").classList.add("hidden");
  }

  function closeFixVerification() {
    stopLiveCamera();
    activeFixReportId = null;
    activeChallenge = null;
    fixPhotoDataUrl = "";
    fixPhotoMeta = null;
    fixCoords = null;
    if (el("fixVerifyCard")) el("fixVerifyCard").classList.add("hidden");
  }

  function openFixVerification(reportId) {
    const report = rows.find(function (r) {
      return r.id === reportId;
    });
    if (!report) return;

    stopLiveCamera();
    activeFixReportId = report.id;
    activeChallenge = Verify.createVerificationChallenge(report.id, deviceId);
    fixPhotoDataUrl = "";
    fixPhotoMeta = null;
    fixCoords = null;

    el("fixRefId").textContent = report.id;
    el("fixCaseMeta").textContent = report.category + " · " + report.location;
    el("fixChallengeBanner").innerHTML =
      "<strong>Active Same-Device Capture Challenge:</strong> <code>" +
      Utils.esc(activeChallenge.challengeId) +
      "</code> bound to device <code>" +
      Utils.esc(deviceId) +
      "</code> (single-use, expires in 5 min).";

    el("fixOrigCoordsText").innerHTML = Geo.isValidCoords(report.coords)
      ? "<strong>Original report GPS:</strong> <code>" +
        Utils.esc(Geo.formatCoords(report.coords)) +
        "</code>"
      : "<strong>Original report had no GPS pin:</strong> fix photo will still be logged and routed to <em>Pending Audit</em> for supervisor verification.";

    el("fixPhotoInput").value = "";
    el("fixPreviewWrap").classList.add("hidden");
    el("fixPreviewImg").removeAttribute("src");
    el("fixPreviewCaption").textContent = "";
    el("fixAuthPreview").innerHTML = "";
    el("fixDistanceReadout").innerHTML = "";
    el("fixNoteInput").value = "";
    el("fixSubmitFeedback").innerHTML = "";

    el("fixVerifyCard").classList.remove("hidden");
    el("fixVerifyCard").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderFixAuthPreview() {
    if (!fixPhotoMeta) {
      el("fixAuthPreview").innerHTML = "";
      return;
    }
    const auth = Verify.evaluateMediaAuthenticity(fixPhotoMeta, rows);
    const report = rows.find(function (r) {
      return r.id === activeFixReportId;
    });
    const origSig = report && report.photoMeta ? report.photoMeta.visualSig : null;
    const dHashDist =
      report && report.photoMeta && report.photoMeta.dHash && fixPhotoMeta.dHash
        ? Verify.hammingDistanceHex(report.photoMeta.dHash, fixPhotoMeta.dHash)
        : Infinity;
    const vis = Vision.compareBeforeAfterImages(origSig, fixPhotoMeta.visualSig || null, {
      dHashDistance: dHashDist
    });

    const cls =
      !vis.allowed || auth.decision === "HOLD_FOR_AUDIT"
        ? "err"
        : auth.decision === "FLAG_FOR_SUPERVISOR" || vis.requiresAudit
          ? "warn"
          : "ok";
    const items = auth.signals
      .concat(vis.reasons || [])
      .map(function (s) {
        return "<li>" + Utils.esc(s) + "</li>";
      })
      .join("");
    el("fixAuthPreview").innerHTML =
      '<div class="msg ' +
      cls +
      '"><strong>Automated AI-Photo &amp; Visual Road Screen: ' +
      Utils.esc(vis.verdict) +
      " · Authenticity " +
      Utils.esc(auth.decision) +
      " (" +
      Math.round(auth.score * 100) +
      "% risk)</strong><ul>" +
      items +
      '</ul><div class="muted" style="margin-top:4px">' +
      Utils.esc(auth.disclosure) +
      "</div></div>";
  }

  function renderFixDistancePreview() {
    const report = rows.find(function (r) {
      return r.id === activeFixReportId;
    });
    if (!report || !fixCoords) {
      el("fixDistanceReadout").innerHTML = "";
      return;
    }
    const geoCheck = Verify.evaluateLocationTolerance(report.coords, fixCoords);
    const cls =
      geoCheck.band === "STRICT_PASS"
        ? "ok"
        : geoCheck.allowed
          ? "warn"
          : "err";
    el("fixDistanceReadout").innerHTML =
      '<div class="msg ' +
      cls +
      '"><strong>' +
      Utils.esc(geoCheck.band) +
      ":</strong> " +
      Utils.esc(geoCheck.message) +
      "<br><code>" +
      Utils.esc(Geo.formatCoords(fixCoords)) +
      "</code> (" +
      Utils.esc(fixCoords.source) +
      ")</div>";
  }

  el("closeFixVerifyBtn").addEventListener("click", closeFixVerification);
  el("cancelFixBtn2").addEventListener("click", closeFixVerification);

  el("startCamBtn").addEventListener("click", function () {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      el("fixAuthPreview").innerHTML =
        '<div class="msg warn">Live camera API is unavailable in this browser. Use the camera/file fallback picker below.</div>';
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then(function (stream) {
        activeCameraStream = stream;
        const video = el("liveCamVideo");
        video.srcObject = stream;
        video.classList.remove("hidden");
        el("snapCamBtn").classList.remove("hidden");
        el("stopCamBtn").classList.remove("hidden");
      })
      .catch(function () {
        el("fixAuthPreview").innerHTML =
          '<div class="msg warn">Could not access live webcam/camera (permission denied or no camera hardware). Use the file/camera fallback picker below — it will be logged transparently as <code>FILE_FALLBACK</code>.</div>';
      });
  });

  el("stopCamBtn").addEventListener("click", stopLiveCamera);

  el("snapCamBtn").addEventListener("click", function () {
    Media.captureVideoFrame(el("liveCamVideo"))
      .then(function (processed) {
        fixPhotoDataUrl = processed.dataUrl;
        fixPhotoMeta = processed.meta;
        el("fixPreviewImg").src = fixPhotoDataUrl;
        el("fixPreviewWrap").classList.remove("hidden");
        el("fixPreviewCaption").textContent =
          "Live camera capture (" +
          Utils.formatBytes(processed.meta.storedBytes) +
          ", SHA-256: " +
          String(processed.meta.sha256 || "").slice(0, 12) +
          ").";
        stopLiveCamera();
        el("fixSubmitFeedback").innerHTML = "";
        renderFixAuthPreview();
      })
      .catch(function (err) {
        el("fixAuthPreview").innerHTML =
          '<div class="msg warn">' + Utils.esc(err.message || "Capture failed.") + "</div>";
      });
  });

  el("fixPhotoInput").addEventListener("change", function (event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    Media.compressImageFile(file)
      .then(function (processed) {
        fixPhotoDataUrl = processed.dataUrl;
        fixPhotoMeta = processed.meta;
        el("fixPreviewImg").src = fixPhotoDataUrl;
        el("fixPreviewWrap").classList.remove("hidden");
        el("fixPreviewCaption").textContent =
          "Fix evidence ready (" +
          Utils.formatBytes(processed.meta.storedBytes) +
          ", EXIF stripped, SHA-256: " +
          String(processed.meta.sha256 || "").slice(0, 12) +
          ").";
        el("fixSubmitFeedback").innerHTML = "";
        renderFixAuthPreview();
      })
      .catch(function (err) {
        el("fixAuthPreview").innerHTML =
          '<div class="msg err">' + Utils.esc(err.message || "Invalid fix photo.") + "</div>";
      });
  });

  el("fixGpsBtn").addEventListener("click", function () {
    el("fixDistanceReadout").innerHTML =
      '<div class="muted">Reading live on-site GPS coordinates...</div>';
    Geo.requestBrowserLocation()
      .then(function (coords) {
        fixCoords = coords;
        el("fixSubmitFeedback").innerHTML = "";
        renderFixDistancePreview();
      })
      .catch(function (err) {
        el("fixDistanceReadout").innerHTML =
          '<div class="msg warn">' +
          Utils.esc(err.message || "GPS unavailable.") +
          " Remote evaluators can use the labelled Demo GPS test buttons below.</div>";
      });
  });

  el("fixVerifyCard").addEventListener("click", function (event) {
    const simBtn = event.target.closest("[data-sim-meters]");
    if (!simBtn) return;
    const report = rows.find(function (r) {
      return r.id === activeFixReportId;
    });
    if (!report) return;
    const meters = Number(simBtn.dataset.simMeters);
    fixCoords = Verify.simulateNearbyCoords(report.coords, meters);
    el("fixSubmitFeedback").innerHTML = "";
    renderFixDistancePreview();
  });

  el("submitFixBtn").addEventListener("click", function () {
    if (!activeFixReportId || !activeChallenge) return;
    const res = store.submitFixEvidence(rows, activeFixReportId, {
      challenge: activeChallenge,
      deviceId: deviceId,
      photo: fixPhotoDataUrl,
      coords: fixCoords,
      captureIntegrity: fixPhotoMeta ? fixPhotoMeta.captureIntegrity : "FILE_FALLBACK",
      sha256: fixPhotoMeta ? fixPhotoMeta.sha256 : "",
      dHash: fixPhotoMeta ? fixPhotoMeta.dHash : "",
      visualSig: fixPhotoMeta ? fixPhotoMeta.visualSig : null,
      aiMarkerHits: fixPhotoMeta ? fixPhotoMeta.aiMarkerHits : [],
      originalWidth: fixPhotoMeta ? fixPhotoMeta.originalWidth : 0,
      originalHeight: fixPhotoMeta ? fixPhotoMeta.originalHeight : 0,
      fileName: fixPhotoMeta ? fixPhotoMeta.fileName : "",
      note: el("fixNoteInput").value
    });

    if (!res.ok) {
      el("fixSubmitFeedback").innerHTML =
        '<div class="msg err"><strong>Verification blocked:</strong> ' +
        Utils.esc(res.error) +
        "</div>";
      return;
    }

    rows = res.rows;
    const savedId = activeFixReportId;
    closeFixVerification();

    el("reviewNotice").innerHTML = res.needsSupervisorAudit
      ? '<div class="msg warn"><strong>Routed to Pending Audit:</strong> <code>' +
        Utils.esc(savedId) +
        "</code> fix evidence attached (" +
        Utils.esc(res.geoCheck.band) +
        ", AI/authenticity: " +
        Utils.esc(res.authCheck.decision) +
        "). Review Before/After photos below to approve or request recapture.</div>"
      : '<div class="msg ok"><strong>Verified Fixed!</strong> <code>' +
        Utils.esc(savedId) +
        "</code> passed strict on-site location (" +
        res.geoCheck.distanceMeters +
        " m &le; 5 m) and authenticity checks, and is now marked <strong>Resolved</strong>.</div>";
    renderAll();
  });

  /* ------------------------------------------------------------------
   * Filtering & Rendering (Including Side-by-Side Before/After Dossier)
   * ------------------------------------------------------------------ */
  function filterRows(sourceRows, filters) {
    const query = String(filters.search || "").trim().toLowerCase();
    return sourceRows.filter(function (r) {
      if (filters.status && r.status !== filters.status) return false;
      if (filters.category && r.category !== filters.category) return false;
      if (filters.dupOnly && (!r.duplicateCandidates || r.duplicateCandidates.length === 0)) {
        return false;
      }
      if (query) {
        const hay = [
          r.id,
          r.category,
          r.location,
          r.description,
          r.assignee || "",
          r.reviewerNote || ""
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  function renderHistory(history) {
    const entries = Array.isArray(history) ? history : [];
    const items = entries
      .slice()
      .reverse()
      .map(function (entry) {
        return (
          "<li><strong>" +
          Utils.esc(entry.status) +
          "</strong> · " +
          Utils.esc(Utils.formatDateTime(entry.at)) +
          (entry.note ? " — " + Utils.esc(entry.note) : "") +
          "</li>"
        );
      })
      .join("");
    return (
      '<details class="history-details"><summary>Status history (' +
      entries.length +
      ')</summary><ul class="history-list">' +
      items +
      "</ul></details>"
    );
  }

  function renderBeforeAfterDossier(r, isReviewer) {
    const fix = r.fixEvidence;
    if (!fix) return "";
    const origPhoto = Utils.sanitizePhotoDataUrl(r.photo);
    const fixPhoto = Utils.sanitizePhotoDataUrl(fix.photo);
    const auth = fix.authenticity || { decision: "PASS", score: 0 };

    const distBadge =
      fix.distanceMeters != null
        ? fix.distanceMeters +
          " m (" +
          (fix.distanceBand === "STRICT_PASS" ? "Strict Pass ≤5 m" : "±5–10 m Tolerance") +
          ")"
        : "Original had no GPS pin";

    const auditBar =
      isReviewer && r.status === "Pending Audit"
        ? '<div class="audit-action-bar"><span><strong>Supervisor Spot-Check Required:</strong> Compare Before &amp; After photos, distance (' +
          Utils.esc(distBadge) +
          "), and AI/authenticity (" +
          Utils.esc(auth.decision) +
          " · " +
          Math.round((auth.score || 0) * 100) +
          '% risk).</span><div class="review-btn-group">' +
          '<button type="button" class="btn primary small" data-audit-approve="' +
          Utils.esc(r.id) +
          '">Approve Fix -> Resolved</button>' +
          '<button type="button" class="btn danger small" data-audit-reject="' +
          Utils.esc(r.id) +
          '">Reject &amp; Request Recapture</button>' +
          "</div></div>"
        : "";

    return (
      '<div class="dossier-grid" aria-label="Before and After verification dossier for ' +
      Utils.esc(r.id) +
      '">' +
      '<div class="dossier-pane"><div class="dossier-label">Before · Original Report (' +
      Utils.esc(r.id) +
      ")</div>" +
      (origPhoto
        ? '<img class="photo" src="' + origPhoto + '" alt="Original reported issue photo">'
        : '<div class="muted">No photo attached on initial report.</div>') +
      '<div class="muted" style="margin-top:6px">' +
      (Geo.isValidCoords(r.coords)
        ? "GPS: " + Utils.esc(Geo.formatCoords(r.coords))
        : "Manual location only") +
      " · " +
      Utils.esc(Utils.formatDateTime(r.created)) +
      "</div></div>" +
      '<div class="dossier-pane"><div class="dossier-label">After · Location-Verified Fix Evidence</div>' +
      (fixPhoto
        ? '<img class="photo" src="' + fixPhoto + '" alt="Verified on-site fix photo">'
        : "") +
      '<div class="muted" style="margin-top:6px">' +
      "<strong>Distance:</strong> " +
      Utils.esc(distBadge) +
      "<br><strong>AI/Authenticity:</strong> " +
      Utils.esc(auth.decision) +
      " (" +
      Math.round((auth.score || 0) * 100) +
      "% risk) · " +
      Utils.esc(fix.captureIntegrity) +
      (fix.visionCheck
        ? "<br><strong>Visual Road Check:</strong> " +
          Utils.esc(fix.visionCheck.verdict) +
          (fix.visionCheck.bgSimilarity != null
            ? " (background " + Math.round(fix.visionCheck.bgSimilarity * 100) + "% match)"
            : "")
        : "") +
      "<br><strong>Device &amp; Hash:</strong> <code>" +
      Utils.esc(fix.deviceId) +
      "</code> · <code>" +
      Utils.esc(String(fix.sha256 || "").slice(0, 12)) +
      "</code>" +
      (fix.coords && fix.coords.source === "gps-demo" ? " · <em>Demo GPS</em>" : "") +
      "</div></div></div>" +
      auditBar
    );
  }

  function renderReportCard(r, isReviewer) {
    const safePhoto = Utils.sanitizePhotoDataUrl(r.photo);
    const hasDups = Array.isArray(r.duplicateCandidates) && r.duplicateCandidates.length > 0;
    const hasPin = Geo.isValidCoords(r.coords);
    const hasFix = Boolean(r.fixEvidence);

    const dupHtml = hasDups
      ? '<div class="dup-box"><strong>Possible duplicate candidate(s):</strong> ' +
        r.duplicateCandidates
          .map(function (d) {
            return (
              "<code>" +
              Utils.esc(d.id) +
              "</code> (" +
              Utils.esc(d.matchType) +
              (d.distanceMeters != null ? ", " + d.distanceMeters + " m" : "") +
              ")"
            );
          })
          .join(", ") +
        " — human verification required.</div>"
      : "";

    const reviewerNoteHtml =
      !isReviewer && (r.reviewerNote || (r.assignee && r.assignee !== "Unassigned"))
        ? '<div class="reviewer-note-display">' +
          (r.assignee && r.assignee !== "Unassigned"
            ? "<strong>Demo queue:</strong> " + Utils.esc(r.assignee) + (r.reviewerNote ? "<br>" : "")
            : "") +
          (r.reviewerNote
            ? "<strong>Latest reviewer note:</strong> " + Utils.esc(r.reviewerNote)
            : "") +
          "</div>"
        : "";

    const statusOptions = Constants.STATUSES.map(function (st) {
      return (
        '<option value="' +
        Utils.esc(st) +
        '"' +
        (r.status === st ? " selected" : "") +
        ">" +
        Utils.esc(st) +
        "</option>"
      );
    }).join("");

    const queueOptions = Constants.ASSIGNMENT_QUEUES.map(function (qName) {
      return (
        '<option value="' +
        Utils.esc(qName) +
        '"' +
        ((r.assignee || "Unassigned") === qName ? " selected" : "") +
        ">" +
        Utils.esc(qName) +
        "</option>"
      );
    }).join("");

    const reviewerEditorHtml = isReviewer
      ? '<form class="review-controls" data-review-form="' +
        Utils.esc(r.id) +
        '">' +
        '<div><label for="status-' +
        Utils.esc(r.id) +
        '">Status</label>' +
        '<select id="status-' +
        Utils.esc(r.id) +
        '" name="status">' +
        statusOptions +
        "</select></div>" +
        '<div><label for="assignee-' +
        Utils.esc(r.id) +
        '">Demo queue</label>' +
        '<select id="assignee-' +
        Utils.esc(r.id) +
        '" name="assignee">' +
        queueOptions +
        "</select></div>" +
        '<div><label for="note-' +
        Utils.esc(r.id) +
        '">Reviewer note (optional)</label>' +
        '<input id="note-' +
        Utils.esc(r.id) +
        '" name="note" type="text" maxlength="' +
        Constants.LIMITS.REVIEWER_NOTE_MAX +
        '" value="' +
        Utils.esc(r.reviewerNote || "") +
        '" placeholder="e.g. Verified photo; assigned for inspection"></div>' +
        '<div class="review-btn-group">' +
        '<button type="submit" class="btn secondary small">Save triage</button>' +
        (r.status !== "Resolved"
          ? '<button type="button" class="btn primary small" data-open-fix="' +
            Utils.esc(r.id) +
            '">Verify Fix On-Site</button>'
          : "") +
        "</div></form>"
      : "";

    return (
      '<article class="report">' +
      '<div class="report-head"><div class="report-badges">' +
      '<span class="pill status-' +
      Utils.statusSlug(r.status) +
      '">' +
      Utils.esc(r.status) +
      "</span>" +
      (r.sample ? '<span class="pill sample-pill">SAMPLE DATA</span>' : "") +
      (hasPin ? '<span class="pill geo-pill">Pinned GPS</span>' : "") +
      (hasFix ? '<span class="pill status-resolved">Location-Verified Fix</span>' : "") +
      (hasDups ? '<span class="pill dup-pill">Possible duplicate</span>' : "") +
      "</div>" +
      '<span class="muted"><code>' +
      Utils.esc(r.id) +
      "</code></span></div>" +
      '<h3 class="report-title">' +
      Utils.esc(r.category) +
      "</h3>" +
      '<div class="report-meta">' +
      "<span><strong>Location:</strong> " +
      Utils.esc(r.location) +
      "</span>" +
      (hasPin
        ? "<span><strong>Coords:</strong> " + Utils.esc(Geo.formatCoords(r.coords)) + "</span>"
        : "") +
      "<span><strong>Reported:</strong> " +
      Utils.esc(Utils.formatDateTime(r.created)) +
      "</span>" +
      (r.updated && r.updated !== r.created
        ? "<span><strong>Updated:</strong> " + Utils.esc(Utils.formatDateTime(r.updated)) + "</span>"
        : "") +
      "</div>" +
      '<p class="report-desc">' +
      Utils.esc(r.description) +
      "</p>" +
      dupHtml +
      (hasFix
        ? renderBeforeAfterDossier(r, isReviewer)
        : safePhoto
          ? '<img class="photo" src="' +
            safePhoto +
            '" alt="Uploaded evidence photo for ' +
            Utils.esc(r.category) +
            " at " +
            Utils.esc(r.location) +
            '">'
          : "") +
      reviewerNoteHtml +
      reviewerEditorHtml +
      renderHistory(r.history) +
      "</article>"
    );
  }

  function renderStats() {
    const counts = {
      Total: rows.length,
      Submitted: 0,
      "Under Review": 0,
      Assigned: 0,
      "Pending Audit": 0,
      Resolved: 0,
      "Pinned on Map": 0
    };
    rows.forEach(function (r) {
      if (Object.prototype.hasOwnProperty.call(counts, r.status)) {
        counts[r.status]++;
      }
      if (Geo.isValidCoords(r.coords)) counts["Pinned on Map"]++;
    });

    el("reviewStats").innerHTML = Object.keys(counts)
      .map(function (label) {
        return (
          '<div class="stat-chip"><span class="stat-value">' +
          counts[label] +
          '</span><span class="stat-label">' +
          Utils.esc(label) +
          "</span></div>"
        );
      })
      .join("");
  }

  function renderMapPanel() {
    const filtered = filterRows(rows, {
      status: el("mapStatus").value,
      category: el("mapCategory").value
    });
    const info = MapUI.renderHotspotMap("hotspotMap", filtered);
    el("mapSummary").textContent =
      info.mappedCount === 0
        ? "No GPS-pinned reports match current filters. Submit with a map pin or click 'Load Tilapata samples'."
        : "Showing " +
          info.mappedCount +
          " pinned report(s)" +
          (info.hotspotClusters > 0
            ? " · " + info.hotspotClusters + " active 200 m hotspot cluster(s) highlighted"
            : "") +
          ".";
  }

  function renderStorageMeter() {
    const usage = store.getStorageUsage(rows);
    el("storageText").textContent =
      Utils.formatBytes(usage.estimatedBytes) +
      " / " +
      Utils.formatBytes(usage.limitBytes) +
      " (" +
      usage.percent +
      "%)";
    const fill = el("storageBarFill");
    fill.style.width = usage.percent + "%";
    fill.classList.toggle("high", usage.percent >= 75);
    el("storageBarTrack").setAttribute("aria-valuenow", String(usage.percent));
  }

  function renderAll() {
    const total = rows.length;
    const pinnedCount = rows.filter(function (r) {
      return Geo.isValidCoords(r.coords);
    }).length;

    el("headerCount").textContent = total + (total === 1 ? " report" : " reports");
    el("count-mine").textContent = String(total);
    el("count-map").textContent = String(pinnedCount);
    el("count-review").textContent = String(total);

    const ordered = rows.slice().reverse();

    const mineStatusFilter = el("mineStatus").value;
    const mineFiltered = filterRows(ordered, {
      search: el("mineSearch").value,
      status: mineStatusFilter,
      category: el("mineCategory").value
    });
    const mineActive = mineFiltered.filter(function (r) {
      return r.status !== "Resolved";
    });
    const mineResolved = mineFiltered.filter(function (r) {
      return r.status === "Resolved";
    });

    el("count-mine-active").textContent = String(mineActive.length);
    el("count-mine-resolved").textContent = String(mineResolved.length);
    el("mineSummary").textContent =
      total === 0
        ? ""
        : "Showing " +
          mineActive.length +
          " active and " +
          mineResolved.length +
          " resolved report(s) (of " +
          total +
          " stored locally).";

    const showMineActive = mineStatusFilter !== "Resolved";
    const showMineResolved = mineStatusFilter === "" || mineStatusFilter === "Resolved";
    el("mineActiveSection").classList.toggle("hidden", !showMineActive);
    el("mineResolvedSection").classList.toggle("hidden", !showMineResolved);

    if (total === 0) {
      el("mineList").innerHTML =
        '<div class="empty-state"><strong>No reports saved in this browser yet.</strong>' +
        '<p class="muted">Submit a new civic issue or load clearly labelled Tilapata sample records (with map pins) to explore the full workflow.</p>' +
        '<div class="empty-actions">' +
        '<button type="button" class="btn primary small" data-action="go-report">Report an issue</button>' +
        '<button type="button" class="btn secondary small" data-action="load-samples">Load Tilapata samples</button>' +
        "</div></div>";
      el("mineResolvedList").innerHTML =
        '<p class="muted" style="margin:4px 0">No resolved issues yet.</p>';
    } else {
      el("mineList").innerHTML =
        mineActive.length === 0
          ? '<div class="empty-state"><strong>No active reports match your current filters.</strong></div>'
          : mineActive
              .map(function (r) {
                return renderReportCard(r, false);
              })
              .join("");

      el("mineResolvedList").innerHTML =
        mineResolved.length === 0
          ? '<p class="muted" style="margin:4px 0">No resolved issues yet. Issues move here once verified fixed on-site.</p>'
          : mineResolved
              .map(function (r) {
                return renderReportCard(r, false);
              })
              .join("");
    }

    syncReviewerGate();
    renderStats();
    const reviewStatusFilter = el("reviewStatus").value;
    const reviewFiltered = filterRows(ordered, {
      search: el("reviewSearch").value,
      status: reviewStatusFilter,
      category: el("reviewCategory").value,
      dupOnly: el("reviewDupOnly").checked
    });
    const reviewActive = reviewFiltered.filter(function (r) {
      return r.status !== "Resolved";
    });
    const reviewResolved = reviewFiltered.filter(function (r) {
      return r.status === "Resolved";
    });

    el("count-review-active").textContent = String(reviewActive.length);
    el("count-review-resolved").textContent = String(reviewResolved.length);
    el("reviewSummary").textContent =
      total === 0
        ? ""
        : "Showing " +
          reviewActive.length +
          " active and " +
          reviewResolved.length +
          " resolved case(s) (of " +
          total +
          " stored locally).";

    const showReviewActive = reviewStatusFilter !== "Resolved";
    const showReviewResolved = reviewStatusFilter === "" || reviewStatusFilter === "Resolved";
    el("reviewActiveSection").classList.toggle("hidden", !showReviewActive);
    el("reviewResolvedSection").classList.toggle("hidden", !showReviewResolved);

    if (total === 0) {
      el("reviewQueue").innerHTML =
        '<div class="empty-state"><strong>Reviewer queue is empty.</strong>' +
        '<p class="muted">Submit a report or load Tilapata sample records to test triage and location-verified fix closures.</p>' +
        '<div class="empty-actions">' +
        '<button type="button" class="btn primary small" data-action="go-report">Report an issue</button>' +
        '<button type="button" class="btn secondary small" data-action="load-samples">Load Tilapata samples</button>' +
        "</div></div>";
      el("reviewResolvedQueue").innerHTML =
        '<p class="muted" style="margin:4px 0">No resolved cases archived yet.</p>';
    } else {
      el("reviewQueue").innerHTML =
        reviewActive.length === 0
          ? '<div class="empty-state"><strong>No active queue items match your filters.</strong></div>'
          : reviewActive
              .map(function (r) {
                return renderReportCard(r, true);
              })
              .join("");

      el("reviewResolvedQueue").innerHTML =
        reviewResolved.length === 0
          ? '<p class="muted" style="margin:4px 0">No resolved cases archived yet. Completed cases move here automatically once verified.</p>'
          : reviewResolved
              .map(function (r) {
                return renderReportCard(r, true);
              })
              .join("");
    }

    if (activeTab === "map") {
      renderMapPanel();
    }

    renderStorageMeter();
  }

  /* ------------------------------------------------------------------
   * Reviewer Actions, Supervisor Audit, Filters & Utility Controls
   * ------------------------------------------------------------------ */
  [
    "mineSearch",
    "mineStatus",
    "mineCategory",
    "mapStatus",
    "mapCategory",
    "reviewSearch",
    "reviewStatus",
    "reviewCategory",
    "reviewDupOnly"
  ].forEach(function (id) {
    const node = el(id);
    if (!node) return;
    node.addEventListener("input", renderAll);
    node.addEventListener("change", renderAll);
  });

  function handleReviewSubmit(event) {
    const form = event.target.closest("[data-review-form]");
    if (!form) return;
    event.preventDefault();

    const reportId = form.dataset.reviewForm;
    const nextStatus = form.elements.status.value;
    const nextAssignee = form.elements.assignee.value;
    const note = form.elements.note.value;

    const updated = store.updateReportStatus(
      rows,
      reportId,
      nextStatus,
      note,
      new Date(),
      nextAssignee
    );
    if (!updated.ok) {
      el("reviewNotice").innerHTML =
        '<div class="msg err"><strong>Action blocked:</strong> ' +
        Utils.esc(updated.error) +
        "</div>";
      return;
    }

    rows = updated.rows;
    el("reviewNotice").innerHTML = updated.unchanged
      ? '<div class="msg warn">No changes detected for <code>' +
        Utils.esc(reportId) +
        "</code>.</div>"
      : '<div class="msg ok">Updated <code>' +
        Utils.esc(reportId) +
        "</code> to <strong>" +
        Utils.esc(nextStatus) +
        "</strong> (Queue: " +
        Utils.esc(nextAssignee) +
        ", saved locally).</div>";
    renderAll();
  }

  function handleReviewClick(event) {
    const openFixBtn = event.target.closest("[data-open-fix]");
    if (openFixBtn) {
      openFixVerification(openFixBtn.dataset.openFix);
      return;
    }
    const approveBtn = event.target.closest("[data-audit-approve]");
    if (approveBtn) {
      const id = approveBtn.dataset.auditApprove;
      const res = store.reviewPendingFix(
        rows,
        id,
        true,
        "Supervisor verified Before/After dossier and approved fix."
      );
      if (res.ok) {
        rows = res.rows;
        el("reviewNotice").innerHTML =
          '<div class="msg ok">Supervisor approved fix for <code>' +
          Utils.esc(id) +
          "</code> — moved to <strong>Resolved archive</strong>.</div>";
        renderAll();
      }
      return;
    }
    const rejectBtn = event.target.closest("[data-audit-reject]");
    if (rejectBtn) {
      const id = rejectBtn.dataset.auditReject;
      const res = store.reviewPendingFix(
        rows,
        id,
        false,
        "Supervisor rejected fix evidence; fresh on-site recapture required."
      );
      if (res.ok) {
        rows = res.rows;
        el("reviewNotice").innerHTML =
          '<div class="msg warn">Supervisor rejected fix evidence for <code>' +
          Utils.esc(id) +
          "</code> — returned to <strong>Assigned</strong> for fresh on-site recapture.</div>";
        renderAll();
      }
    }
  }

  el("reviewQueue").addEventListener("submit", handleReviewSubmit);
  el("reviewResolvedQueue").addEventListener("submit", handleReviewSubmit);
  el("reviewQueue").addEventListener("click", handleReviewClick);
  el("reviewResolvedQueue").addEventListener("click", handleReviewClick);

  document.addEventListener("click", function (event) {
    const actionEl = event.target.closest("[data-action]");
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === "go-report") {
      activateTab("report", true);
    } else if (action === "load-samples") {
      const loaded = store.loadSampleReports(rows);
      if (!loaded.ok) {
        el("reviewNotice").innerHTML =
          '<div class="msg err">' + Utils.esc(loaded.error) + "</div>";
        return;
      }
      rows = loaded.rows;
      el("reviewNotice").innerHTML =
        loaded.addedCount > 0
          ? '<div class="msg ok">Loaded ' +
            loaded.addedCount +
            " clearly labelled Tilapata sample report(s) with map coordinates.</div>"
          : '<div class="msg warn">Tilapata sample demonstration reports are already loaded.</div>';
      renderAll();
    }
  });

  el("exportJsonBtn").addEventListener("click", function () {
    const jsonText = store.serializeExport(rows);
    const blob = new Blob([jsonText], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "civicpulse-local-db-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 500);
    el("reviewNotice").innerHTML =
      '<div class="msg ok">Exported ' + rows.length + " local report(s) as JSON.</div>";
  });

  el("importJsonInput").addEventListener("change", function (event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      const res = store.importJson(rows, String(reader.result || ""));
      if (!res.ok) {
        el("reviewNotice").innerHTML =
          '<div class="msg err">' + Utils.esc(res.error) + "</div>";
        return;
      }
      rows = res.rows;
      el("reviewNotice").innerHTML =
        res.importedCount > 0
          ? '<div class="msg ok">Imported ' + res.importedCount + " valid report(s) into local database.</div>"
          : '<div class="msg warn">No new reports were imported (duplicates skipped or file empty).</div>';
      renderAll();
    };
    reader.onerror = function () {
      el("reviewNotice").innerHTML =
        '<div class="msg err">Could not read selected JSON file.</div>';
    };
    reader.readAsText(file);
  });

  el("clearDataBtn").addEventListener("click", function () {
    el("clearConfirmBox").classList.remove("hidden");
  });

  el("cancelClearBtn").addEventListener("click", function () {
    el("clearConfirmBox").classList.add("hidden");
  });

  el("confirmClearBtn").addEventListener("click", function () {
    const cleared = store.clearAll();
    el("clearConfirmBox").classList.add("hidden");
    if (!cleared.ok) {
      el("reviewNotice").innerHTML =
        '<div class="msg err">' + Utils.esc(cleared.error) + "</div>";
      return;
    }
    rows = [];
    closeFixVerification();
    el("result").innerHTML = "";
    el("reviewNotice").innerHTML =
      '<div class="msg ok">All local demo reports have been cleared from this browser.</div>';
    renderAll();
  });

  updateCounters();
  syncReviewerGate();
  renderAll();
})();
