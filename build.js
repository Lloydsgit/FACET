const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const DIST = path.join(ROOT, "dist");
const ENTRIES = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "assets",
  "vendor",
];

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

for (const entry of ENTRIES) {
  const source = path.join(ROOT, entry);
  if (!fs.existsSync(source)) throw new Error(`Missing build input: ${entry}`);
  fs.cpSync(source, path.join(DIST, entry), { recursive: true });
}

fs.copyFileSync(path.join(DIST, "index.html"), path.join(DIST, "404.html"));

function sizeOf(target) {
  const stat = fs.statSync(target);
  if (!stat.isDirectory()) return stat.size;
  return fs.readdirSync(target).reduce(
    (total, name) => total + sizeOf(path.join(target, name)),
    0
  );
}

const size = sizeOf(DIST);
console.log(`Built dist/ (${(size / 1024 / 1024).toFixed(1)} MB)`);
