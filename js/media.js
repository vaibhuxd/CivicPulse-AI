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
   * Re-encodes image through an offscreen canvas to:
   * 1. Resize large smartphone photos to fit browser localStorage reliably.
   * 2. Automatically strip camera EXIF metadata (GPS/device info) for privacy.
   */
  function compressImageFile(file) {
    const check = validateImageFile(file);
    if (!check.valid) {
      return Promise.reject(new Error(check.error));
    }

    return readFileAsDataUrl(file).then(function (rawDataUrl) {
      const safeRaw = Utils.sanitizePhotoDataUrl(rawDataUrl);
      if (!safeRaw) {
        throw new Error("Selected file could not be validated as a safe raster image.");
      }

      if (typeof document === "undefined" || typeof Image === "undefined") {
        if (file.size > Constants.LIMITS.STORED_IMAGE_MAX_BYTES) {
          throw new Error("Image exceeds local storage cap.");
        }
        return {
          dataUrl: safeRaw,
          meta: {
            originalBytes: file.size,
            storedBytes: estimateDataUrlBytes(safeRaw),
            compressed: false,
            exifStripped: false
          }
        };
      }

      return new Promise(function (resolve, reject) {
        const img = new Image();
        img.onload = function () {
          try {
            const maxDim = Constants.LIMITS.IMAGE_MAX_DIMENSION;
            let width = img.naturalWidth || img.width;
            let height = img.naturalHeight || img.height;

            if (width <= 0 || height <= 0) {
              reject(new Error("Unable to read image dimensions."));
              return;
            }

            if (width > maxDim || height > maxDim) {
              const scale = maxDim / Math.max(width, height);
              width = Math.max(1, Math.round(width * scale));
              height = Math.max(1, Math.round(height * scale));
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              throw new Error("Canvas context unavailable.");
            }
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);

            let quality = 0.78;
            let outUrl = canvas.toDataURL("image/jpeg", quality);
            let outBytes = estimateDataUrlBytes(outUrl);

            if (outBytes > Constants.LIMITS.STORED_IMAGE_TARGET_BYTES) {
              quality = 0.6;
              outUrl = canvas.toDataURL("image/jpeg", quality);
              outBytes = estimateDataUrlBytes(outUrl);
            }

            if (outBytes > Constants.LIMITS.STORED_IMAGE_MAX_BYTES) {
              reject(
                new Error(
                  "Even after local resizing, the image is too large for browser storage. Try a smaller photo."
                )
              );
              return;
            }

            resolve({
              dataUrl: Utils.sanitizePhotoDataUrl(outUrl),
              meta: {
                originalBytes: file.size,
                storedBytes: outBytes,
                width: width,
                height: height,
                compressed: true,
                exifStripped: true
              }
            });
          } catch (_) {
            if (file.size <= Constants.LIMITS.STORED_IMAGE_MAX_BYTES) {
              resolve({
                dataUrl: safeRaw,
                meta: {
                  originalBytes: file.size,
                  storedBytes: estimateDataUrlBytes(safeRaw),
                  compressed: false,
                  exifStripped: false
                }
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
    compressImageFile
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.CivicPulse = root.CivicPulse || {};
    root.CivicPulse.Media = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
