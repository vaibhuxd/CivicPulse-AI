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
  const Verify =
    typeof module !== "undefined" && module.exports
      ? require("./verify.js")
      : root.CivicPulse.Verify;
  const Vision =
    typeof module !== "undefined" && module.exports
      ? require("./vision.js")
      : root.CivicPulse.Vision;

  function validateImageFile(file) {
    if (!file) {
      return { valid: false, error: "No image file selected." };
    }
    const type = String(file.type || "").toLowerCase();
    if (!Constants.ALLOWED_IMAGE_MIME_TYPES.includes(type)) {
      return {
        valid: false,
        error:
          "Unsupported image format. Please choose a JPEG, PNG, WebP, or GIF image (SVG is blocked for security)."
      };
    }
    const size = Number(file.size) || 0;
    if (size <= 0) {
      return { valid: false, error: "Selected image file appears empty." };
    }
    if (size > Constants.LIMITS.RAW_IMAGE_MAX_BYTES) {
      return {
        valid: false,
        error:
          "Image is too large (" +
          Utils.formatBytes(size) +
          "). Please choose a photo under " +
          Utils.formatBytes(Constants.LIMITS.RAW_IMAGE_MAX_BYTES) +
          "."
      };
    }
    return { valid: true, error: "" };
  }

  function estimateDataUrlBytes(dataUrl) {
    if (typeof dataUrl !== "string") return 0;
    const commaIdx = dataUrl.indexOf(",");
    if (commaIdx === -1) return dataUrl.length;
    const base64Len = dataUrl.length - commaIdx - 1;
    return Math.floor((base64Len * 3) / 4);
  }

  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () {
        resolve(String(reader.result || ""));
      };
      reader.onerror = function () {
        reject(new Error("Unable to read the selected image file."));
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Reads header/footer text slice from raw image bytes BEFORE Canvas strips EXIF/XMP/C2PA
   * so we can inspect for AI-generator markers honestly.
   */
  function readRawHeaderSample(file) {
    return new Promise(function (resolve) {
      if (!file || typeof file.slice !== "function") {
        resolve("");
        return;
      }
      const head = file.slice(0, 65536);
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const bytes = new Uint8Array(reader.result || new ArrayBuffer(0));
          let out = "";
          for (let i = 0; i < bytes.length; i++) {
            const b = bytes[i];
            out += b >= 32 && b <= 126 ? String.fromCharCode(b) : " ";
          }
          resolve(out);
        } catch (_) {
          resolve("");
        }
      };
      reader.onerror = function () {
        resolve("");
      };
      reader.readAsArrayBuffer(head);
    });
  }

  /**
   * Computes a 64-bit difference hash (dHash) over a 9x8 grayscale canvas for near-duplicate photo replay checks.
   */
  function computeCanvasDHash(sourceCanvas) {
    try {
      const c = document.createElement("canvas");
      c.width = 9;
      c.height = 8;
      const ctx = c.getContext("2d");
      if (!ctx) return "";
      ctx.drawImage(sourceCanvas, 0, 0, 9, 8);
      const pixels = ctx.getImageData(0, 0, 9, 8).data;
      let bits = "";
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const i1 = (y * 9 + x) * 4;
          const i2 = (y * 9 + x + 1) * 4;
          const l1 = pixels[i1] * 0.299 + pixels[i1 + 1] * 0.587 + pixels[i1 + 2] * 0.114;
          const l2 = pixels[i2] * 0.299 + pixels[i2 + 1] * 0.587 + pixels[i2 + 2] * 0.114;
          bits += l1 > l2 ? "1" : "0";
        }
      }
      let hex = "";
      for (let k = 0; k < 64; k += 4) {
        hex += parseInt(bits.slice(k, k + 4), 2).toString(16);
      }
      return hex;
    } catch (_) {
      return "";
    }
  }

  function encodeCanvasToJpeg(canvas, originalBytes, extraMeta) {
    let quality = 0.78;
    let outUrl = canvas.toDataURL("image/jpeg", quality);
    let outBytes = estimateDataUrlBytes(outUrl);

    if (outBytes > Constants.LIMITS.STORED_IMAGE_TARGET_BYTES) {
      quality = 0.6;
      outUrl = canvas.toDataURL("image/jpeg", quality);
      outBytes = estimateDataUrlBytes(outUrl);
    }

    if (outBytes > Constants.LIMITS.STORED_IMAGE_MAX_BYTES) {
      return Promise.reject(
        new Error(
          "Even after local resizing, the image is too large for browser storage. Try a smaller photo."
        )
      );
    }

    const safeUrl = Utils.sanitizePhotoDataUrl(outUrl);
    const dHash = computeCanvasDHash(canvas);
    const visualSig = Vision.extractCanvasVisualSignature(canvas);
    return Verify.sha256Hex(safeUrl).then(function (sha) {
      return {
        dataUrl: safeUrl,
        meta: Object.assign(
          {
            originalBytes: originalBytes,
            storedBytes: outBytes,
            width: canvas.width,
            height: canvas.height,
            compressed: true,
            exifStripped: true,
            sha256: sha,
            dHash: dHash,
            visualSig: visualSig
          },
          extraMeta || {}
        )
      };
    });
  }

  /**
   * Captures a live frame directly from a WebRTC <video> element (LIVE_CAMERA provenance).
   */
  function captureVideoFrame(videoEl) {
    if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
      return Promise.reject(new Error("Live camera stream is not ready yet."));
    }
    const maxDim = Constants.LIMITS.IMAGE_MAX_DIMENSION;
    let width = videoEl.videoWidth;
    let height = videoEl.videoHeight;
    if (width > maxDim || height > maxDim) {
      const scale = maxDim / Math.max(width, height);
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return Promise.reject(new Error("Canvas context unavailable."));
    ctx.drawImage(videoEl, 0, 0, width, height);
    return encodeCanvasToJpeg(canvas, 0, {
      originalWidth: videoEl.videoWidth,
      originalHeight: videoEl.videoHeight,
      captureIntegrity: "LIVE_CAMERA",
      aiMarkerHits: [],
      fileName: ""
    });
  }

  /**
   * Re-encodes image through an offscreen canvas to resize, strip EXIF, scan raw header for AI tags,
   * and compute SHA-256 + perceptual dHash fingerprints.
   */
  function compressImageFile(file) {
    const check = validateImageFile(file);
    if (!check.valid) {
      return Promise.reject(new Error(check.error));
    }

    return Promise.all([readFileAsDataUrl(file), readRawHeaderSample(file)]).then(function (pair) {
      const rawDataUrl = pair[0];
      const rawHeaderText = pair[1];
      const aiMarkerHits = Verify.scanRawBytesForAiMarkers(rawHeaderText);
      const safeRaw = Utils.sanitizePhotoDataUrl(rawDataUrl);
      if (!safeRaw) {
        throw new Error("Selected file could not be validated as a safe raster image.");
      }

      if (typeof document === "undefined" || typeof Image === "undefined") {
        if (file.size > Constants.LIMITS.STORED_IMAGE_MAX_BYTES) {
          throw new Error("Image exceeds local storage cap.");
        }
        return Verify.sha256Hex(safeRaw).then(function (sha) {
          return {
            dataUrl: safeRaw,
            meta: {
              originalBytes: file.size,
              storedBytes: estimateDataUrlBytes(safeRaw),
              compressed: false,
              exifStripped: false,
              sha256: sha,
              dHash: "",
              aiMarkerHits: aiMarkerHits,
              captureIntegrity: "FILE_FALLBACK",
              fileName: String(file.name || "")
            }
          };
        });
      }

      return new Promise(function (resolve, reject) {
        const img = new Image();
        img.onload = function () {
          try {
            const origW = img.naturalWidth || img.width;
            const origH = img.naturalHeight || img.height;
            if (origW <= 0 || origH <= 0) {
              reject(new Error("Unable to read image dimensions."));
              return;
            }
            const maxDim = Constants.LIMITS.IMAGE_MAX_DIMENSION;
            let width = origW;
            let height = origH;
            if (width > maxDim || height > maxDim) {
              const scale = maxDim / Math.max(width, height);
              width = Math.max(1, Math.round(width * scale));
              height = Math.max(1, Math.round(height * scale));
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error("Canvas context unavailable.");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);

            encodeCanvasToJpeg(canvas, file.size, {
              originalWidth: origW,
              originalHeight: origH,
              aiMarkerHits: aiMarkerHits,
              captureIntegrity: "FILE_FALLBACK",
              fileName: String(file.name || "")
            }).then(resolve, reject);
          } catch (_) {
            if (file.size <= Constants.LIMITS.STORED_IMAGE_MAX_BYTES) {
              Verify.sha256Hex(safeRaw).then(function (sha) {
                resolve({
                  dataUrl: safeRaw,
                  meta: {
                    originalBytes: file.size,
                    storedBytes: estimateDataUrlBytes(safeRaw),
                    compressed: false,
                    exifStripped: false,
                    sha256: sha,
                    dHash: "",
                    aiMarkerHits: aiMarkerHits,
                    captureIntegrity: "FILE_FALLBACK",
                    fileName: String(file.name || "")
                  }
                });
              });
            } else {
              reject(new Error("Could not resize image locally; try a smaller photo under 700 KB."));
            }
          }
        };
        img.onerror = function () {
          reject(new Error("The selected file could not be decoded as a valid image."));
        };
        img.src = safeRaw;
      });
    });
  }

  const api = {
    validateImageFile,
    estimateDataUrlBytes,
    captureVideoFrame,
    compressImageFile
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.CivicPulse = root.CivicPulse || {};
    root.CivicPulse.Media = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
