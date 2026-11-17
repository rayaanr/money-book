// Runs before every `wrangler deploy` (see [build] in wrangler.toml): gives the service worker a
// fresh VERSION so phones fetch the new pages, styles and code exactly once per deploy.
import { readFileSync, writeFileSync } from "node:fs";
const file = new URL("../public/sw.js", import.meta.url);
const src = readFileSync(file, "utf8");
const next = src.replace(/const VERSION = "[^"]*";/, `const VERSION = "money-book-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}";`);
if (next === src) throw new Error("VERSION line not found in public/sw.js");
writeFileSync(file, next);
