// ui.js — Toasts, modal, spinner, ripple, theme toggle, and shared UI helpers

const ICONS = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
  warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
};

let toastContainer = null;

function ensureToastContainer() {
  if (toastContainer && document.body.contains(toastContainer)) return toastContainer;
  toastContainer = document.createElement("div");
  toastContainer.className = "toast-container";
  toastContainer.setAttribute("role", "region");
  toastContainer.setAttribute("aria-live", "polite");
  toastContainer.setAttribute("aria-label", "Notifications");
  document.body.appendChild(toastContainer);
  return toastContainer;
}

export function toast(message, type = "info", title = "", duration = 4000) {
  const container = ensureToastContainer();
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.setAttribute("role", "alert");
  const iconKey = type === "success" ? "check" : type;
  const icon = ICONS[iconKey] || ICONS.info;
  const titleText = title || type.charAt(0).toUpperCase() + type.slice(1);
  el.innerHTML = `
    <div class="toast-icon">${icon}</div>
    <div class="toast-body">
      <div class="toast-title">${escapeHtml(titleText)}</div>
      <div class="toast-msg">${escapeHtml(message)}</div>
    </div>
    <button class="btn-icon" style="width:28px;height:28px;flex-shrink:0" aria-label="Dismiss notification">
      <span style="width:14px;height:14px;display:block">${ICONS.close}</span>
    </button>
  `;
  const remove = () => {
    if (!el.parentNode) return;
    el.classList.add("removing");
    el.addEventListener("animationend", () => el.remove(), { once: true });
  };
  el.querySelector("button").addEventListener("click", remove);
  container.appendChild(el);
  if (duration > 0) setTimeout(remove, duration);
  return el;
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/* ===== Modal ===== */

let modalOpen = null;

export function openModal(title, bodyHtml) {
  closeModal();
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-labelledby", "modal-title");
  backdrop.innerHTML = `
    <div class="modal">
      <div class="modal-head">
        <h3 id="modal-title">${escapeHtml(title)}</h3>
        <button class="btn-icon" data-close aria-label="Close dialog">
          <span style="width:18px;height:18px;display:block">${ICONS.close}</span>
        </button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
    </div>
  `;
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop || e.target.closest("[data-close]")) closeModal();
  });
  document.addEventListener("keydown", modalEsc);
  document.body.appendChild(backdrop);
  modalOpen = backdrop;
  const firstFocus = backdrop.querySelector("button, [href], input, select, textarea");
  if (firstFocus) firstFocus.focus();
  return backdrop;
}

export function closeModal() {
  if (!modalOpen) return;
  modalOpen.classList.add("hidden");
  modalOpen.remove();
  modalOpen = null;
  document.removeEventListener("keydown", modalEsc);
}

function modalEsc(e) {
  if (e.key === "Escape") closeModal();
}

/* ===== Spinner ===== */

export function showSpinner(container, label = "Processing") {
  hideSpinner(container);
  const overlay = document.createElement("div");
  overlay.className = "spinner-overlay";
  overlay.style.cssText =
    "position:absolute;inset:0;display:grid;place-items:center;background:var(--bg-glass);backdrop-filter:var(--glass-blur);z-index:20;border-radius:inherit;gap:12px;";
  overlay.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:12px"><div class="spinner"></div><span style="font-size:0.85rem;color:var(--text-secondary);font-weight:600">${escapeHtml(label)}</span></div>`;
  const host = container;
  if (getComputedStyle(host).position === "static") host.style.position = "relative";
  host.appendChild(overlay);
  return overlay;
}

export function hideSpinner(container) {
  const existing = container.querySelector(".spinner-overlay");
  if (existing) existing.remove();
}

/* ===== Ripple effect ===== */

export function attachRipple(root = document) {
  root.addEventListener("pointerdown", (e) => {
    const target = e.target.closest(".btn, .btn-icon");
    if (!target || target.disabled) return;
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement("span");
    ripple.className = "ripple";
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    target.appendChild(ripple);
    ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
  });
}

/* ===== Theme toggle ===== */

export function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.setAttribute("aria-pressed", String(theme === "dark"));
    btn.querySelector(".theme-icon-sun")?.classList.toggle("hidden", theme === "dark");
    btn.querySelector(".theme-icon-moon")?.classList.toggle("hidden", theme === "light");
  }
}

/* ===== Number counter animation ===== */

export function animateNumber(el, to, formatter = (v) => v) {
  if (!el) return;
  const from = parseFloat(el.dataset.value || "0");
  const duration = 500;
  const start = performance.now();
  el.dataset.value = String(to);
  function frame(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const current = from + (to - from) * eased;
    el.textContent = formatter(current);
    el.classList.remove("animate-count");
    void el.offsetWidth;
    el.classList.add("animate-count");
    if (t < 1) requestAnimationFrame(frame);
    else el.textContent = formatter(to);
  }
  requestAnimationFrame(frame);
}

/* ===== Reveal on scroll ===== */

export function observeReveal(root = document) {
  const els = root.querySelectorAll("[data-reveal]");
  if (!els.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("animate-fade-in-up");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );
  els.forEach((el) => io.observe(el));
}
