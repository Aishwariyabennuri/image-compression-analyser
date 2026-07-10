// main.js — Application entry point: wires all modules together

import { loadSettings, saveSettings } from "./storage.js";
import { setupUpload, loadFileAsImage, validateFile } from "./upload.js";
import { createDebouncedCompressor, formatBytes, buildCompressedName } from "./compression.js";
import { renderMetrics, clearMetrics } from "./metrics.js";
import { renderSideBySide, renderCompareSlider, clearComparison } from "./comparison.js";
import { downloadCompressed } from "./download.js";
import { toast, applyTheme, attachRipple, openModal, observeReveal, showSpinner, hideSpinner } from "./ui.js";

const state = {
  settings: loadSettings(),
  file: null,
  img: null,
  dataUrl: null,
  compressed: null,
  compressor: null,
};

function $(id) { return document.getElementById(id); }

function init() {
  applyTheme(state.settings.theme);
  attachRipple(document);
  observeReveal(document);
  setupControls();
  setupUploadZone();
  setupAbout();
  updateStatusChip(false);
  renderMetrics({});
  const grid = $("preview-grid");
  if (grid) grid.innerHTML = emptyPreviewHtml();
  toast("Ready to compress images.", "info", "Welcome", 3000);
}

/* ===== Controls ===== */

function setupControls() {
  const slider = $("quality-slider");
  const sliderVal = $("quality-value");
  const formatSelect = $("format-select");
  const viewToggle = document.querySelectorAll(".view-toggle button");
  const themeToggle = $("theme-toggle");
  const downloadBtn = $("download-btn");
  const clearBtn = $("clear-btn");

  slider.value = state.settings.quality;
  sliderVal.textContent = `${state.settings.quality}%`;
  formatSelect.value = state.settings.format;
  setViewMode(state.settings.viewMode);

  slider.addEventListener("input", () => {
    const q = Number(slider.value);
    sliderVal.textContent = `${q}%`;
    state.settings = saveSettings({ quality: q });
    scheduleCompression();
  });

  formatSelect.addEventListener("change", () => {
    state.settings = saveSettings({ format: formatSelect.value });
    scheduleCompression();
  });

  viewToggle.forEach((btn) => {
    btn.addEventListener("click", () => {
      setViewMode(btn.dataset.view);
      state.settings = saveSettings({ viewMode: btn.dataset.view });
      rerenderPreview();
    });
  });

  themeToggle.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    state.settings = saveSettings({ theme: next });
  });

  downloadBtn.addEventListener("click", () => {
    if (!state.compressed) { toast("Upload an image first.", "warning", "No Image"); return; }
    downloadCompressed(state.compressed, state.file.name, state.settings.format);
  });

  clearBtn.addEventListener("click", () => clearAll());
}

function setViewMode(mode) {
  document.querySelectorAll(".view-toggle button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === mode);
  });
}

/* ===== Upload ===== */

function setupUploadZone() {
  const zone = $("upload-zone");
  const input = $("file-input");
  const browseBtn = $("browse-btn");

  browseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    input.click();
  });

  setupUpload(zone, input, handleFile);
}

async function handleFile(file) {
  const v = validateFile(file);
  if (!v.ok) { toast(v.error, "error", "Upload Error"); return; }

  clearAll();
  state.file = file;
  updateStatusChip(true, "Loading…");
  const zone = $("upload-zone");
  showSpinner(zone, "Loading image");
  try {
    const { img, dataUrl } = await loadFileAsImage(file);
    state.img = img;
    state.dataUrl = dataUrl;
    hideSpinner(zone);
    updateStatusChip(true, "Compressing…");
    state.compressor = createDebouncedCompressor(onCompressed, onCompressError, 80);
    runCompressionNow();
  } catch (err) {
    hideSpinner(zone);
    updateStatusChip(false);
    toast(err.message || "Failed to load image.", "error", "Load Error");
  }
}

/* ===== Compression flow ===== */

function scheduleCompression() {
  if (!state.img || !state.compressor) return;
  state.compressor.schedule(state.img, {
    quality: state.settings.quality,
    format: state.settings.format,
  });
}

function runCompressionNow() {
  if (!state.img) return;
  if (!state.compressor) {
    state.compressor = createDebouncedCompressor(onCompressed, onCompressError, 80);
  }
  state.compressor.schedule(state.img, {
    quality: state.settings.quality,
    format: state.settings.format,
  });
  state.compressor.flush();
}

function onCompressed(result) {
  // revoke previous url
  if (state.compressed && state.compressed.url) URL.revokeObjectURL(state.compressed.url);
  state.compressed = result;
  updateStatusChip(true, "Ready");
  rerenderPreview();
  updateMetrics();
}

function onCompressError(err) {
  updateStatusChip(false);
  toast(err.message || "Compression failed.", "error", "Compression Error");
}

function rerenderPreview() {
  if (!state.compressed) return;
  if (state.settings.viewMode === "compare") {
    renderCompareSlider(state.dataUrl, state.compressed.url);
  } else {
    renderSideBySide(state.dataUrl, state.compressed.url, state.img, state.compressed);
  }
  updateSizeLabels();
}

function updateSizeLabels() {
  const orig = document.querySelector('[data-size="original"]');
  const comp = document.querySelector('[data-size="compressed"]');
  if (orig) orig.textContent = formatBytes(state.file.size);
  if (comp) comp.textContent = formatBytes(state.compressed.size);
}

function updateMetrics() {
  if (!state.compressed || !state.file) return;
  renderMetrics({
    originalName: state.file.name,
    compressedName: buildCompressedName(state.file.name, state.settings.format),
    originalSize: state.file.size,
    compressedSize: state.compressed.size,
    width: state.compressed.width,
    height: state.compressed.height,
    format: state.compressed.format,
    quality: state.compressed.quality,
    processingTime: state.compressed.processingTime,
  });
  const badge = $("metrics-badge");
  if (badge) {
    const saved = state.file.size - state.compressed.size;
    const pct = state.file.size > 0 ? (saved / state.file.size) * 100 : 0;
    badge.textContent = pct > 0 ? `${pct.toFixed(1)}% saved` : "Ready";
    badge.className = pct > 0 ? "badge badge-success" : "badge badge-info";
  }
}

/* ===== Status chip ===== */

function updateStatusChip(active, label) {
  const chip = $("status-chip");
  if (!chip) return;
  chip.classList.toggle("active", !!active);
  const text = chip.querySelector(".chip-text");
  if (text) text.textContent = label || (active ? "Active" : "Idle");
}

/* ===== Clear ===== */

function clearAll() {
  if (state.compressed && state.compressed.url) URL.revokeObjectURL(state.compressed.url);
  if (state.compressor) state.compressor.cancel();
  state.file = null;
  state.img = null;
  state.dataUrl = null;
  state.compressed = null;
  clearComparison();
  clearMetrics();
  updateStatusChip(false);
  const badge = $("metrics-badge");
  if (badge) { badge.textContent = "Awaiting image"; badge.className = "badge badge-info"; }
  const grid = $("preview-grid");
  if (grid) grid.innerHTML = emptyPreviewHtml();
}

function emptyPreviewHtml() {
  return `
    <div class="image-card glass-card original">
      <div class="image-card-head"><div class="label"><span class="dot"></span>Original</div><span class="size"></span></div>
      <div class="image-frame">
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.5-3.5L9 20"/></svg>
          <p>Upload an image to see preview</p>
        </div>
      </div>
    </div>
    <div class="image-card glass-card compressed">
      <div class="image-card-head"><div class="label"><span class="dot"></span>Compressed</div><span class="size"></span></div>
      <div class="image-frame">
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.5-3.5L9 20"/></svg>
          <p>Compressed result appears here</p>
        </div>
      </div>
    </div>
  `;
}

/* ===== About modal ===== */

function setupAbout() {
  const aboutBtn = $("about-btn");
  aboutBtn.addEventListener("click", () => {
    openModal("About Image Compression Analyzer", `
      <p><strong>Image Compression Analyzer</strong> is a fully client-side tool that compresses images directly in your browser using the HTML5 Canvas API. No image ever leaves your device.</p>
      <h4 style="margin:var(--space-2) 0 var(--space-1)">Key Features</h4>
      <ul>
        <li>Drag & drop, browse, or paste images (JPEG, PNG, WEBP)</li>
        <li>Real-time compression with a 1–100% quality slider</li>
        <li>Side-by-side and before/after slider comparison</li>
        <li>Hover magnifier, zoom, pan, and fullscreen viewer</li>
        <li>13 detailed metrics including saved space and quality loss</li>
        <li>Download compressed images in JPEG, PNG, or WEBP</li>
        <li>Settings remembered via Local Storage</li>
        <li>Dark and light themes with glassmorphism design</li>
      </ul>
      <h4 style="margin:var(--space-2) 0 var(--space-1)">How It Works</h4>
      <p>The image is drawn onto an HTML5 canvas, then re-encoded via <code>canvas.toDataURL()</code> at your chosen quality and format. The resulting blob is displayed and made available for download — all without any server.</p>
      <h4 style="margin:var(--space-2) 0 var(--space-1)">Privacy</h4>
      <p>100% client-side. No uploads, no tracking, no backend. Your images stay on your computer.</p>
    `);
  });
}

/* ===== Boot ===== */

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
