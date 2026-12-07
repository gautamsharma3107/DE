// Copies the built site (../docs) into www/, which Capacitor bundles inside the app.
// Everything the site needs (CSS, JS, sql.js wasm, practice DB) is already local, so the app works offline.
import { cpSync, rmSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "..", "..", "docs");
const dest = join(here, "..", "www");
if (!existsSync(join(src, "index.html"))) {
  console.error("docs/index.html not found. Run `python build.py` in the repo root first.");
  process.exit(1);
}
rmSync(dest, { recursive: true, force: true });
cpSync(src, dest, { recursive: true });
console.log(`Copied site from ${src} to ${dest}`);
