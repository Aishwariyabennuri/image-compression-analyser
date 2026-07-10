// storage.js — Local Storage persistence for user settings

const STORAGE_KEY = "ica_settings_v1";

const DEFAULTS = Object.freeze({
  theme: "dark",
  quality: 70,
  format: "image/jpeg",
  viewMode: "side",
});

const VALID = Object.freeze({
  theme: new Set(["dark", "light"]),
  format: new Set(["image/jpeg", "image/png", "image/webp"]),
  viewMode: new Set(["side", "compare"]),
});

function safeParse(raw) {
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function loadSettings() {
  let stored = {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) stored = safeParse(raw);
  } catch {
    stored = {};
  }
  const merged = { ...DEFAULTS, ...stored };
  if (!VALID.theme.has(merged.theme)) merged.theme = DEFAULTS.theme;
  if (!VALID.format.has(merged.format)) merged.format = DEFAULTS.format;
  if (!VALID.viewMode.has(merged.viewMode)) merged.viewMode = DEFAULTS.viewMode;
  merged.quality = Number.isFinite(merged.quality)
    ? Math.min(100, Math.max(1, Math.round(merged.quality)))
    : DEFAULTS.quality;
  return merged;
}

export function saveSettings(patch) {
  try {
    const current = loadSettings();
    const next = { ...current, ...patch };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return loadSettings();
  }
}

export function clearSettings() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
