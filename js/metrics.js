// metrics.js — Render and update the statistics dashboard

import { animateNumber, escapeHtml } from "./ui.js";
import { formatBytes } from "./compression.js";

const METRIC_DEFS = [
  { key: "originalName", label: "Original File", icon: "file", text: true },
  { key: "compressedName", label: "Compressed File", icon: "file-check", text: true },
  { key: "originalSize", label: "Original Size", icon: "database", bytes: true },
  { key: "compressedSize", label: "Compressed Size", icon: "database", bytes: true },
  { key: "savedSpace", label: "Saved Space", icon: "save", bytes: true, highlight: true },
  { key: "compressionRatio", label: "Compression Ratio", icon: "ratio", suffix: ":1" },
  { key: "width", label: "Width", icon: "ruler", suffix: "px" },
  { key: "height", label: "Height", icon: "ruler", suffix: "px" },
  { key: "aspectRatio", label: "Aspect Ratio", icon: "aspect", text: true },
  { key: "outputFormat", label: "Output Format", icon: "tag", text: true },
  { key: "compressionPct", label: "Compression", icon: "percent", suffix: "%" },
  { key: "qualityLoss", label: "Est. Quality Loss", icon: "alert", suffix: "%" },
  { key: "processingTime", label: "Processing Time", icon: "clock", suffix: "ms" },
];

const ICON_SVG = {
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
  "file-check": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>',
  database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>',
  save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
  ratio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 16h6"/><path d="M2 8h6"/><path d="M12 3v18"/><circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/></svg>',
  ruler: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.3 8.7 8.7 21.3a1 1 0 0 1-1.4 0l-4.6-4.6a1 1 0 0 1 0-1.4L15.3 2.7a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4Z"/><path d="m7.5 10.5 2 2"/><path d="m10.5 7.5 2 2"/><path d="m13.5 4.5 2 2"/><path d="m4.5 13.5 2 2"/></svg>',
  aspect: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 3v18"/></svg>',
  tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.39.39 1.02.39 1.41 0l8.59-8.59c.39-.39.39-1.02 0-1.41L12 2Z"/><circle cx="7" cy="7" r="1.5" fill="currentColor"/></svg>',
  percent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
};

function buildGrid() {
  const grid = document.getElementById("metrics-grid");
  if (!grid) return;
  grid.innerHTML = METRIC_DEFS.map(
    (m) => `
    <div class="metric-card ${m.highlight ? "highlight" : ""}" data-metric="${m.key}">
      <div class="metric-label">${ICON_SVG[m.icon] || ""}<span>${m.label}</span></div>
      <div class="metric-value" data-value="0">—</div>
      <div class="metric-sub"></div>
    </div>`
  ).join("");
}

export function renderMetrics(data) {
  const grid = document.getElementById("metrics-grid");
  if (!grid) return;
  if (!grid.children.length) buildGrid();

  const values = computeValues(data);
  for (const def of METRIC_DEFS) {
    const card = grid.querySelector(`[data-metric="${def.key}"]`);
    if (!card) continue;
    const valueEl = card.querySelector(".metric-value");
    const subEl = card.querySelector(".metric-sub");
    const val = values[def.key];

    if (val == null || val === "") {
      valueEl.textContent = "—";
      subEl.textContent = "";
      continue;
    }

    if (def.text) {
      valueEl.textContent = def.suffix ? `${val}${def.suffix}` : String(val);
      valueEl.classList.remove("animate-count");
      void valueEl.offsetWidth;
      valueEl.classList.add("animate-count");
    } else if (def.bytes) {
      animateNumber(valueEl, Number(val) || 0, (v) => formatBytes(v));
    } else {
      animateNumber(valueEl, Number(val) || 0, (v) =>
        def.suffix ? `${v.toFixed(def.key === "processingTime" ? 0 : def.key === "compressionRatio" ? 2 : 1)}${def.suffix}` : String(v)
      );
    }

    // sub labels
    if (def.key === "savedSpace" && values.originalSize > 0) {
      subEl.textContent = `${values.compressionPct.toFixed(1)}% smaller`;
    } else if (def.key === "compressionPct") {
      subEl.textContent = values.compressionPct > 0 ? "reduction" : "no change";
    } else if (def.key === "qualityLoss") {
      subEl.textContent = values.qualityLoss > 30 ? "noticeable" : values.qualityLoss > 10 ? "minor" : "minimal";
      card.classList.toggle("warning", values.qualityLoss > 30);
    } else if (def.key === "processingTime") {
      subEl.textContent = values.processingTime < 100 ? "fast" : values.processingTime < 500 ? "moderate" : "slow";
    } else {
      subEl.textContent = "";
    }
  }
}

export function clearMetrics() {
  const grid = document.getElementById("metrics-grid");
  if (!grid) return;
  grid.querySelectorAll(".metric-value").forEach((el) => {
    el.textContent = "—";
    el.dataset.value = "0";
  });
  grid.querySelectorAll(".metric-sub").forEach((el) => (el.textContent = ""));
}

function computeValues(d) {
  const out = {};
  out.originalName = d.originalName || "—";
  out.compressedName = d.compressedName || "—";
  out.originalSize = d.originalSize || 0;
  out.compressedSize = d.compressedSize || 0;
  const saved = Math.max(0, (d.originalSize || 0) - (d.compressedSize || 0));
  out.savedSpace = saved;
  out.compressionRatio = d.compressedSize > 0 ? d.originalSize / d.compressedSize : 0;
  out.width = d.width || 0;
  out.height = d.height || 0;
  out.aspectRatio = d.width && d.height ? simplifyRatio(d.width, d.height) : "—";
  out.outputFormat = d.format ? d.format.replace("image/", "").toUpperCase() : "—";
  out.compressionPct = d.originalSize > 0 ? (saved / d.originalSize) * 100 : 0;
  out.qualityLoss = d.quality != null ? Math.max(0, 100 - d.quality) : 0;
  out.processingTime = d.processingTime || 0;
  return out;
}

function simplifyRatio(w, h) {
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const g = gcd(w, h);
  return `${w / g}:${h / g}`;
}
