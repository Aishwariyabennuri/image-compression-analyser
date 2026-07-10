// download.js — Download compressed image in chosen format with _compressed suffix

import { toast } from "./ui.js";
import { buildCompressedName } from "./compression.js";

export function downloadCompressed(compressed, originalName, format) {
  try {
    if (!compressed || !compressed.url) throw new Error("No compressed image available.");
    const name = buildCompressedName(originalName, format);
    triggerDownload(compressed.url, name);
    toast(`Downloaded ${name}`, "success", "Download Complete");
  } catch (err) {
    toast(err.message || "Download failed.", "error", "Download Error");
  }
}

function triggerDownload(url, name) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
