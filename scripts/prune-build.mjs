import fs from 'node:fs';
import path from 'node:path';

/**
 * Safely prunes non-runtime build bloat inside node_modules after `vite build`:
 * - @napi-rs (optional Node-only canvas binary from pdfjs-dist; unused in browsers)
 * - pdfjs-dist/legacy (unused ES5 fallback build)
 * - @tailwindcss/oxide-wasm32-wasi (unused WASM fallback on Linux x64)
 * - *.map sourcemaps inside node_modules
 */
const ROOT = process.cwd();
const NM = path.join(ROOT, 'node_modules');

const REMOVE_DIRS = [
  path.join(NM, '@napi-rs'),
  path.join(NM, 'pdfjs-dist', 'legacy'),
  path.join(NM, '@tailwindcss', 'oxide-wasm32-wasi'),
  path.join(NM, 'autoprefixer'),
];

for (const dir of REMOVE_DIRS) {
  try {
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  } catch {
    // Ignore read-only or locked paths
  }
}

function removeSourceMaps(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      removeSourceMaps(full);
    } else if (entry.isFile() && entry.name.endsWith('.map')) {
      try {
        fs.unlinkSync(full);
      } catch {
        // Ignore locked files
      }
    }
  }
}

if (fs.existsSync(NM)) {
  removeSourceMaps(NM);
}
