# Image Compression Analyzer

A modern, professional, fully client-side image compression tool built with **only HTML, CSS, and Vanilla JavaScript**. Compress images directly in the browser using the HTML5 Canvas API — no backend, no uploads, no dependencies.

---

## Overview

Image Compression Analyzer lets you compress JPEG, PNG, and WEBP images in real time, compare the original and compressed results side-by-side or with a before/after slider, and inspect detailed compression metrics — all without sending a single byte to a server. Everything runs locally in your browser.

---

## Features

- **Drag & Drop Upload** — Drop files, click to browse, or paste from clipboard.
- **Real-Time Compression** — Live quality slider (1–100%) with instant updates.
- **Multiple Formats** — Output as JPEG, PNG, or WEBP.
- **Side-by-Side Preview** — Original and compressed images displayed together.
- **Before/After Slider** — Interactive comparison slider with keyboard support.
- **Hover Magnifier** — Zoom into details by hovering over either preview.
- **Zoom, Pan & Fullscreen** — Ctrl+scroll to zoom, drag to pan, double-click to toggle, fullscreen viewer.
- **Detailed Metrics Dashboard** — 13 statistics cards:
  - Original & compressed file names
  - Original & compressed sizes
  - Saved space
  - Compression ratio
  - Image width & height
  - Aspect ratio
  - Output format
  - Compression percentage
  - Estimated quality loss
  - Processing time
- **Download** — Download the compressed image with a `_compressed` suffix (e.g. `photo.jpg` → `photo_compressed.jpg`).
- **Settings Persistence** — Theme, quality, format, and view mode saved to Local Storage.
- **Dark & Light Themes** — Glassmorphism design with smooth transitions.
- **Toast Notifications** — Non-intrusive feedback for every action.
- **Responsive** — Works on desktop, laptop, tablet, and mobile.
- **Accessible** — Keyboard navigation, ARIA labels, focus-visible states, reduced-motion support, high-contrast mode.

---

## Technologies

- HTML5
- CSS3 (Glassmorphism, CSS animations, custom properties)
- Vanilla JavaScript (ES6 Modules)
- Canvas API (image compression)
- FileReader API (file reading)
- Blob & URL APIs (object URLs & downloads)
- Local Storage (settings persistence)

**No frameworks, no build tools, no npm, no backend.**

---

## Folder Structure

```
ImageCompressionAnalyzer/
│
├── index.html
│
├── css/
│     ├── style.css          # Theme tokens, base styles, layout
│     ├── components.css     # Cards, buttons, sliders, toasts, modals
│     ├── animations.css     # Keyframes & animation utilities
│     ├── responsive.css     # Breakpoints & media queries
│
├── js/
│     ├── main.js            # App entry — wires modules together
│     ├── upload.js          # Drag/drop, browse, paste, validation
│     ├── compression.js     # Canvas compression & debounced updates
│     ├── comparison.js      # Side-by-side, slider, magnifier, fullscreen
│     ├── metrics.js         # Statistics dashboard rendering
│     ├── download.js        # Download compressed image
│     ├── storage.js         # Local Storage settings
│     ├── ui.js              # Toasts, modal, spinner, ripple, theme
│
├── assets/
│     ├── favicon/
│     │     └── favicon.svg
│     └── icons/
│
└── README.md
```

---

## Screenshots

> _Add screenshots here once deployed._

| Light Mode | Dark Mode |
|------------|----------|
| _placeholder_ | _placeholder_ |

---

## How It Works

1. **Upload** — Drop an image (JPEG/PNG/WEBP), click to browse, or paste from clipboard. The file is validated for type and size (max 50 MB).
2. **Decode** — The image is read via `FileReader` and loaded into an `Image` object.
3. **Compress** — The image is drawn onto an HTML5 `<canvas>` and re-encoded with `canvas.toDataURL(format, quality)`. A debounced compressor (using `requestAnimationFrame`) ensures smooth live updates as you move the quality slider.
4. **Compare** — Original and compressed images are shown side-by-side or via a draggable before/after slider. A hover magnifier and fullscreen viewer let you inspect details.
5. **Analyze** — 13 metrics are computed and displayed in animated statistic cards.
6. **Download** — The compressed blob is downloaded with a `_compressed` suffix in your chosen format.
7. **Persist** — Your theme, quality, format, and view preferences are saved to Local Storage and restored on next visit.

---

## Browser Compatibility

| Browser | Support |
|---------|---------|
| Chrome 88+ | Full |
| Firefox 85+ | Full |
| Safari 14+ | Full |
| Edge 88+ | Full |
| Opera 74+ | Full |

Requires support for ES6 modules, Canvas, Blob, URL, and Local Storage APIs.

---

## Future Improvements

- Batch compression of multiple images
- ZIP download for compressed batches
- Adjustable output dimensions / resize presets
- EXIF metadata preservation
- Animated GIF / AVIF support
- Compression presets (web, social, print)
- Undo / history of compression settings

---

## License

MIT License — free to use, modify, and distribute.

---

## Author

Built as a production-quality frontend showcase using only HTML, CSS, and Vanilla JavaScript.
