// upload.js — Drag & drop, browse, paste, validation, and image loading

import { toast } from "./ui.js";

export const SUPPORTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const SUPPORTED_EXT = [".jpg", ".jpeg", ".png", ".webp"];
export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

export function isSupported(file) {
  if (file.type && SUPPORTED_TYPES.includes(file.type)) return true;
  const name = (file.name || "").toLowerCase();
  return SUPPORTED_EXT.some((ext) => name.endsWith(ext));
}

export function validateFile(file) {
  if (!file) return { ok: false, error: "No file provided." };
  if (!isSupported(file)) {
    return { ok: false, error: `"${file.name || "file"}" is not a supported format. Use JPEG, PNG, or WEBP.` };
  }
  if (file.size > MAX_FILE_SIZE) {
    const mb = (file.size / 1048576).toFixed(1);
    return { ok: false, error: `File is ${mb} MB. Maximum allowed is 50 MB.` };
  }
  if (file.size === 0) {
    return { ok: false, error: `"${file.name}" appears to be empty.` };
  }
  return { ok: true };
}

export function loadFileAsImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve({ img, dataUrl: reader.result });
      img.onerror = () => reject(new Error("Failed to decode image. The file may be corrupted."));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

export function setupUpload(zone, input, onFile) {
  let dragCounter = 0;

  zone.addEventListener("click", (e) => {
    if (e.target.closest("button, .btn")) return;
    input.click();
  });

  zone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      input.click();
    }
  });

  zone.setAttribute("tabindex", "0");
  zone.setAttribute("role", "button");
  zone.setAttribute("aria-label", "Upload image: drag and drop, paste, or click to browse");

  input.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleFile(file, onFile);
    input.value = "";
  });

  ["dragenter", "dragover"].forEach((evt) => {
    zone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (evt === "dragenter") dragCounter++;
      zone.classList.add("dragover");
    });
  });

  ["dragleave", "dragend"].forEach((evt) => {
    zone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (evt === "dragleave") dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) zone.classList.remove("dragover");
    });
  });

  zone.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter = 0;
    zone.classList.remove("dragover");
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleFile(file, onFile);
    else if (e.dataTransfer.items) {
      for (const item of e.dataTransfer.items) {
        const f = item.getAsFile();
        if (f) { handleFile(f, onFile); break; }
      }
    }
  });

  // Paste support
  const pasteHandler = (e) => {
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (const item of items) {
      if (item.type && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          handleFile(file, onFile);
          e.preventDefault();
          break;
        }
      }
    }
  };
  document.addEventListener("paste", pasteHandler);
  return () => document.removeEventListener("paste", pasteHandler);
}

function handleFile(file, onFile) {
  const validation = validateFile(file);
  if (!validation.ok) {
    toast(validation.error, "error", "Upload Error");
    return;
  }
  onFile(file);
}
