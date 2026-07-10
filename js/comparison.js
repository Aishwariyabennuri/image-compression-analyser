// comparison.js — Side-by-side, before/after slider, magnifier, zoom, fullscreen

import { escapeHtml, openModal, closeModal } from "./ui.js";

export function renderSideBySide(originalUrl, compressedUrl, originalImg, compressedImg) {
  const container = document.getElementById("preview-grid");
  if (!container) return;
  container.innerHTML = `
    <div class="image-card glass-card original animate-fade-in-left">
      <div class="image-card-head">
        <div class="label"><span class="dot"></span>Original</div>
        <span class="size" data-size="original"></span>
      </div>
      <div class="image-frame" data-zoom>
        <img id="orig-img" src="${originalUrl}" alt="Original image preview" draggable="false" />
      </div>
    </div>
    <div class="image-card glass-card compressed animate-fade-in-right">
      <div class="image-card-head">
        <div class="label"><span class="dot"></span>Compressed</div>
        <span class="size" data-size="compressed"></span>
      </div>
      <div class="image-frame" data-zoom>
        <img id="comp-img" src="${compressedUrl}" alt="Compressed image preview" draggable="false" />
      </div>
    </div>
  `;
  attachZoomPan(container);
  attachMagnifier(container, originalUrl, compressedUrl);
  attachFullscreen(container, originalUrl, compressedUrl);
}

export function renderCompareSlider(originalUrl, compressedUrl) {
  const container = document.getElementById("preview-grid");
  if (!container) return;
  container.innerHTML = `
    <div class="glass-card animate-scale-in" style="padding:var(--space-2);grid-column:1/-1">
      <div class="compare-container" id="compare-slider" role="img" aria-label="Before and after comparison slider">
        <img class="compare-img" src="${compressedUrl}" alt="Compressed image" id="cmp-base" draggable="false" />
        <div class="compare-overlay" id="cmp-overlay">
          <img src="${originalUrl}" alt="Original image" id="cmp-over-img" draggable="false" />
        </div>
        <div class="compare-handle" id="cmp-handle"></div>
        <span class="compare-label left">Original</span>
        <span class="compare-label right">Compressed</span>
      </div>
    </div>
  `;
  initSliderDrag();
}

function initSliderDrag() {
  const slider = document.getElementById("compare-slider");
  const overlay = document.getElementById("cmp-overlay");
  const handle = document.getElementById("cmp-handle");
  if (!slider || !overlay || !handle) return;

  let pos = 50;

  function setPos(clientX) {
    const rect = slider.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    pos = (x / rect.width) * 100;
    overlay.style.width = `${pos}%`;
    handle.style.left = `${pos}%`;
  }

  let dragging = false;
  const onDown = (e) => {
    dragging = true;
    setPos((e.touches ? e.touches[0].clientX : e.clientX));
    e.preventDefault();
  };
  const onMove = (e) => {
    if (!dragging) return;
    setPos((e.touches ? e.touches[0].clientX : e.clientX));
  };
  const onUp = () => (dragging = false);

  slider.addEventListener("mousedown", onDown);
  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);
  slider.addEventListener("touchstart", onDown, { passive: false });
  window.addEventListener("touchmove", onMove, { passive: false });
  window.addEventListener("touchend", onUp);

  // keyboard
  slider.setAttribute("tabindex", "0");
  slider.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { pos = Math.max(0, pos - 5); }
    else if (e.key === "ArrowRight") { pos = Math.min(100, pos + 5); }
    else if (e.key === "Home") { pos = 0; }
    else if (e.key === "End") { pos = 100; }
    else return;
    overlay.style.width = `${pos}%`;
    handle.style.left = `${pos}%`;
    e.preventDefault();
  });

  overlay.style.width = "50%";
  handle.style.left = "50%";
}

/* ===== Zoom & Pan ===== */

function attachZoomPan(root) {
  root.querySelectorAll("[data-zoom]").forEach((frame) => {
    const img = frame.querySelector("img");
    if (!img) return;
    let scale = 1;
    let x = 0, y = 0;
    let dragging = false;
    let startX = 0, startY = 0;

    function apply() {
      img.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
      img.style.cursor = scale > 1 ? (dragging ? "grabbing" : "grab") : "";
    }

    frame.addEventListener("wheel", (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.15 : 0.15;
      scale = Math.max(1, Math.min(5, scale + delta));
      if (scale === 1) { x = 0; y = 0; }
      apply();
    }, { passive: false });

    frame.addEventListener("mousedown", (e) => {
      if (scale === 1) return;
      dragging = true;
      startX = e.clientX - x;
      startY = e.clientY - y;
      apply();
    });
    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      x = e.clientX - startX;
      y = e.clientY - startY;
      apply();
    });
    window.addEventListener("mouseup", () => {
      dragging = false;
      apply();
    });

    frame.addEventListener("dblclick", () => {
      scale = scale > 1 ? 1 : 2;
      if (scale === 1) { x = 0; y = 0; }
      apply();
    });
  });
}

/* ===== Magnifier ===== */

function attachMagnifier(root, originalUrl, compressedUrl) {
  const lens = document.createElement("div");
  lens.className = "magnifier";
  lens.setAttribute("aria-hidden", "true");
  document.body.appendChild(lens);

  const ZOOM = 2.5;
  const SIZE = 160;

  root.querySelectorAll("[data-zoom]").forEach((frame, idx) => {
    const url = idx === 0 ? originalUrl : compressedUrl;
    frame.addEventListener("mouseenter", () => {
      lens.style.display = "block";
      lens.style.backgroundImage = `url(${url})`;
    });
    frame.addEventListener("mouseleave", () => {
      lens.style.display = "none";
    });
    frame.addEventListener("mousemove", (e) => {
      const rect = frame.getBoundingClientRect();
      const lx = e.clientX - SIZE / 2;
      const ly = e.clientY - SIZE / 2;
      lens.style.left = `${lx}px`;
      lens.style.top = `${ly}px`;
      const bgX = (e.clientX - rect.left) * ZOOM - SIZE / 2;
      const bgY = (e.clientY - rect.top) * ZOOM - SIZE / 2;
      lens.style.backgroundSize = `${rect.width * ZOOM}px ${rect.height * ZOOM}px`;
      lens.style.backgroundPosition = `${-bgX}px ${-bgY}px`;
    });
  });
}

/* ===== Fullscreen ===== */

function attachFullscreen(root, originalUrl, compressedUrl) {
  root.querySelectorAll(".image-card").forEach((card, idx) => {
    const url = idx === 0 ? originalUrl : compressedUrl;
    const head = card.querySelector(".image-card-head");
    if (!head) return;
    const btn = document.createElement("button");
    btn.className = "btn-icon tooltip";
    btn.setAttribute("data-tip", "Fullscreen");
    btn.setAttribute("aria-label", "View image in fullscreen");
    btn.innerHTML = `<span style="width:18px;height:18px;display:block"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg></span>`;
    btn.addEventListener("click", () => openFullscreen(url, idx === 0 ? "Original" : "Compressed"));
    head.appendChild(btn);
  });
}

function openFullscreen(url, label) {
  const backdrop = document.createElement("div");
  backdrop.className = "fullscreen-viewer";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-label", `${label} image fullscreen`);
  backdrop.innerHTML = `
    <div class="fs-bar">
      <span style="font-weight:700;color:#fff">${escapeHtml(label)}</span>
      <div class="toolbar">
        <button class="btn-icon" data-zoom-in aria-label="Zoom in"><span style="width:18px;height:18px;display:block"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg></span></button>
        <button class="btn-icon" data-zoom-out aria-label="Zoom out"><span style="width:18px;height:18px;display:block"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg></span></button>
        <button class="btn-icon" data-fit aria-label="Fit to screen"><span style="width:18px;height:18px;display:block"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg></span></button>
        <button class="btn-icon" data-close aria-label="Close fullscreen"><span style="width:18px;height:18px;display:block"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></span></button>
      </div>
    </div>
    <div class="fs-stage" data-stage>
      <img src="${url}" alt="${escapeHtml(label)} fullscreen" draggable="false" />
    </div>
  `;
  document.body.appendChild(backdrop);

  const stage = backdrop.querySelector("[data-stage]");
  const img = stage.querySelector("img");
  let scale = 1, x = 0, y = 0, dragging = false, sx = 0, sy = 0;

  function apply() {
    img.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }
  function setScale(s) {
    scale = Math.max(0.5, Math.min(8, s));
    if (scale === 1) { x = 0; y = 0; }
    apply();
  }

  backdrop.querySelector("[data-zoom-in]").addEventListener("click", () => setScale(scale + 0.25));
  backdrop.querySelector("[data-zoom-out]").addEventListener("click", () => setScale(scale - 0.25));
  backdrop.querySelector("[data-fit]").addEventListener("click", () => { scale = 1; x = 0; y = 0; apply(); });
  backdrop.querySelector("[data-close]").addEventListener("click", () => backdrop.remove());
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) backdrop.remove(); });

  stage.addEventListener("wheel", (e) => {
    e.preventDefault();
    setScale(scale + (e.deltaY > 0 ? -0.15 : 0.15));
  }, { passive: false });

  stage.addEventListener("mousedown", (e) => {
    dragging = true; sx = e.clientX - x; sy = e.clientY - y;
  });
  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    x = e.clientX - sx; y = e.clientY - sy; apply();
  });
  window.addEventListener("mouseup", () => (dragging = false));

  const escHandler = (e) => {
    if (e.key === "Escape") {
      backdrop.remove();
      document.removeEventListener("keydown", escHandler);
    }
  };
  document.addEventListener("keydown", escHandler);
}

export function clearComparison() {
  const container = document.getElementById("preview-grid");
  if (container) container.innerHTML = "";
  document.querySelectorAll(".magnifier").forEach((el) => el.remove());
}
