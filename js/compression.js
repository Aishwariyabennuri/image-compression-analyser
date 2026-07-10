// compression.js — Canvas-based image compression with debounced live updates

const MAX_DIMENSION = 8000; // guard against enormous images

export function compressImage(img, { quality, format }) {
  const start = performance.now();
  const canvas = document.createElement("canvas");
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (!width || !height) throw new Error("Image has no dimensions.");

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);

  const q = Math.min(1, Math.max(0.01, quality / 100));
  const dataUrl = canvas.toDataURL(format, q);

  const blob = dataUrlToBlob(dataUrl);
  const url = URL.createObjectURL(blob);
  const elapsed = performance.now() - start;

  return {
    blob,
    url,
    dataUrl,
    width,
    height,
    size: blob.size,
    format,
    quality,
    processingTime: elapsed,
  };
}

function dataUrlToBlob(dataUrl) {
  const [meta, base64] = dataUrl.split(",");
  const mime = (meta.match(/data:(.*?);/) || [])[1] || "image/jpeg";
  const bin = atob(base64);
  const len = bin.length;
  const arr = new Uint8Array(len);
  for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

export function createDebouncedCompressor(onResult, onError, delay = 120) {
  let rafId = null;
  let timer = null;
  let pending = null;

  function run() {
    if (!pending) return;
    const { img, opts } = pending;
    pending = null;
    try {
      const result = compressImage(img, opts);
      onResult(result);
    } catch (err) {
      onError(err);
    }
  }

  return {
    schedule(img, opts) {
      pending = { img, opts };
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(run);
      }, delay);
    },
    flush() {
      if (timer) { clearTimeout(timer); timer = null; }
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      run();
    },
    cancel() {
      pending = null;
      if (timer) { clearTimeout(timer); timer = null; }
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    },
  };
}

export function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  const val = bytes / Math.pow(k, i);
  return `${val.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
}

export function getFileNameWithoutExt(name) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}

export function getExtFromType(type) {
  if (type === "image/jpeg") return "jpg";
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  return "jpg";
}

export function buildCompressedName(originalName, format) {
  const base = getFileNameWithoutExt(originalName);
  return `${base}_compressed.${getExtFromType(format)}`;
}
