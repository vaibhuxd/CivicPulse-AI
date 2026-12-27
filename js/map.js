(function (root) {
  "use strict";

  const Utils = root.CivicPulse.Utils;
  const Geo = root.CivicPulse.Geo;

  const STATUS_COLORS = {
    Submitted: "#1c6fb5",
    "Under Review": "#c77d00",
    Assigned: "#087e83",
    "Pending Audit": "#7c3aed",
    Resolved: "#1a874a"
  };

  let pickerMap = null;
  let pickerMarker = null;
  let hotspotMap = null;
  let hotspotLayer = null;

  function hasLeaflet() {
    return typeof root.L !== "undefined" && typeof root.L.map === "function";
  }

  function createTileLayer() {
    return root.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors"
    });
  }

  function initPickerMap(containerId, onSelectCoords) {
    const el = document.getElementById(containerId);
    if (!el) return false;
    if (!hasLeaflet()) {
      el.innerHTML =
        '<div class="map-fallback">Map tiles require an internet connection to OpenStreetMap. You can still enter location text or capture GPS coordinates directly.</div>';
      return false;
    }
    if (pickerMap) {
      setTimeout(function () {
        pickerMap.invalidateSize();
      }, 60);
      return true;
    }

    pickerMap = root.L.map(el, { scrollWheelZoom: false }).setView(
      [Geo.DEFAULT_CENTER.lat, Geo.DEFAULT_CENTER.lng],
      Geo.DEFAULT_CENTER.zoom
    );
    createTileLayer().addTo(pickerMap);

    pickerMap.on("click", function (ev) {
      const coords = {
        lat: Number(ev.latlng.lat.toFixed(6)),
        lng: Number(ev.latlng.lng.toFixed(6)),
        accuracy: null,
        source: "map-pin"
      };
      setPickerPin(coords);
      if (typeof onSelectCoords === "function") onSelectCoords(coords);
    });

    setTimeout(function () {
      if (pickerMap) pickerMap.invalidateSize();
    }, 120);
    return true;
  }

  function setPickerPin(coords) {
    if (!pickerMap || !hasLeaflet()) return;
    if (!Geo.isValidCoords(coords)) {
      if (pickerMarker) {
        pickerMap.removeLayer(pickerMarker);
        pickerMarker = null;
      }
      return;
    }
    const latlng = [Number(coords.lat), Number(coords.lng)];
    if (!pickerMarker) {
      pickerMarker = root.L.circleMarker(latlng, {
        radius: 9,
        color: "#102d3a",
        weight: 2.5,
        fillColor: "#087e83",
        fillOpacity: 0.9
      }).addTo(pickerMap);
    } else {
      pickerMarker.setLatLng(latlng);
    }
    pickerMap.setView(latlng, Math.max(pickerMap.getZoom(), 15));
  }

  function renderHotspotMap(containerId, reports) {
    const el = document.getElementById(containerId);
    if (!el) return { mappedCount: 0, hotspotClusters: 0, available: false };

    const pinned = (Array.isArray(reports) ? reports : []).filter(function (r) {
      return Geo.isValidCoords(r.coords);
    });

    if (!hasLeaflet()) {
      const listHtml = pinned.length
        ? "<ul>" +
          pinned
            .map(function (r) {
              return (
                "<li><strong>" +
                Utils.esc(r.id) +
                "</strong> (" +
                Utils.esc(r.category) +
                ", " +
                Utils.esc(r.status) +
                ") — " +
                Utils.esc(r.location) +
                " [" +
                Utils.esc(Geo.formatCoords(r.coords)) +
                "]</li>"
              );
            })
            .join("") +
          "</ul>"
        : "<p class=\"muted\">No pinned reports yet.</p>";
      el.innerHTML =
        '<div class="map-fallback"><strong>Interactive OpenStreetMap unavailable offline.</strong>' +
        listHtml +
        "</div>";
      return { mappedCount: pinned.length, hotspotClusters: 0, available: false };
    }

    if (!hotspotMap) {
      hotspotMap = root.L.map(el).setView(
        [Geo.DEFAULT_CENTER.lat, Geo.DEFAULT_CENTER.lng],
        Geo.DEFAULT_CENTER.zoom
      );
      createTileLayer().addTo(hotspotMap);
      hotspotLayer = root.L.layerGroup().addTo(hotspotMap);
    }

    hotspotLayer.clearLayers();
    const bounds = [];

    // Identify simple proximity hotspots: 2+ active reports within 250 m
    const activePinned = pinned.filter(function (r) {
      return r.status !== "Resolved";
    });
    const drawnHotspotCenters = [];
    for (let i = 0; i < activePinned.length; i++) {
      let neighbors = 0;
      for (let j = 0; j < activePinned.length; j++) {
        if (i !== j && Geo.haversineMeters(activePinned[i].coords, activePinned[j].coords) <= 250) {
          neighbors++;
        }
      }
      if (neighbors >= 1) {
        const alreadyNear = drawnHotspotCenters.some(function (c) {
          return Geo.haversineMeters(c, activePinned[i].coords) <= 200;
        });
        if (!alreadyNear) {
          drawnHotspotCenters.push(activePinned[i].coords);
          root.L.circle([activePinned[i].coords.lat, activePinned[i].coords.lng], {
            radius: 200,
            color: "#c75300",
            weight: 1.5,
            fillColor: "#ff9d5c",
            fillOpacity: 0.18
          })
            .bindTooltip("Recurring active cluster (<= 200 m)", { sticky: true })
            .addTo(hotspotLayer);
        }
      }
    }

    pinned.forEach(function (r) {
      const color = STATUS_COLORS[r.status] || "#087e83";
      const latlng = [Number(r.coords.lat), Number(r.coords.lng)];
      bounds.push(latlng);

      const safePhoto = Utils.sanitizePhotoDataUrl(r.photo);
      const popupHtml =
        '<div class="map-popup">' +
        "<div><strong>" +
        Utils.esc(r.category) +
        "</strong> · <code>" +
        Utils.esc(r.id) +
        "</code></div>" +
        '<div style="margin:3px 0;font-size:12px">Status: <strong>' +
        Utils.esc(r.status) +
        "</strong>" +
        (r.sample ? " · <em>SAMPLE DATA</em>" : "") +
        "</div>" +
        '<div style="font-size:12px">' +
        Utils.esc(r.location) +
        "</div>" +
        '<div style="font-size:11px;color:#546c77;margin-top:2px">' +
        Utils.esc(Geo.formatCoords(r.coords)) +
        "</div>" +
        '<p style="margin:6px 0 4px;font-size:12px">' +
        Utils.esc(r.description.slice(0, 140)) +
        (r.description.length > 140 ? "..." : "") +
        "</p>" +
        (safePhoto
          ? '<img src="' +
            safePhoto +
            '" alt="Report evidence" style="max-width:190px;max-height:110px;border-radius:6px;display:block;margin-top:4px">'
          : "") +
        "</div>";

      root.L.circleMarker(latlng, {
        radius: 9,
        color: "#102d3a",
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92
      })
        .bindPopup(popupHtml)
        .addTo(hotspotLayer);
    });

    setTimeout(function () {
      if (!hotspotMap) return;
      hotspotMap.invalidateSize();
      if (bounds.length === 1) {
        hotspotMap.setView(bounds[0], 15);
      } else if (bounds.length > 1) {
        hotspotMap.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
      } else {
        hotspotMap.setView(
          [Geo.DEFAULT_CENTER.lat, Geo.DEFAULT_CENTER.lng],
          Geo.DEFAULT_CENTER.zoom
        );
      }
    }, 90);

    return {
      mappedCount: pinned.length,
      hotspotClusters: drawnHotspotCenters.length,
      available: true
    };
  }

  function invalidatePickerSize() {
    if (pickerMap) {
      setTimeout(function () {
        pickerMap.invalidateSize();
      }, 60);
    }
  }

  root.CivicPulse = root.CivicPulse || {};
  root.CivicPulse.Map = {
    initPickerMap,
    setPickerPin,
    renderHotspotMap,
    invalidatePickerSize
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
