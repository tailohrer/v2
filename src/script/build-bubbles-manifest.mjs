import { promises as fs } from "node:fs";
import path from "node:path";

const dir = path.resolve("public/bubbles");
const out = path.resolve("public/bubbles/manifest.json");

const exts = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]);

const files = (await fs.readdir(dir, { withFileTypes: true }))
  .filter(d => d.isFile())
  .map(d => d.name)
  .filter(name => exts.has(path.extname(name).toLowerCase()))
  .map(name => `/bubbles/${name}`);

await fs.writeFile(out, JSON.stringify(files, null, 2));
console.log(`Wrote ${files.length} bubble paths -> ${out}`);
