import { readdirSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";

const dir = join(process.cwd(), "public", "bubbles");
const allowed = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]);

const files = readdirSync(dir)
  .filter((f) => allowed.has(extname(f).toLowerCase()))
  .map((f) => `/bubbles/${f}`);

writeFileSync(
  join(dir, "manifest.json"),
  JSON.stringify(files, null, 2)
);

console.log(`Wrote ${files.length} bubble files -> public/bubbles/manifest.json`);
