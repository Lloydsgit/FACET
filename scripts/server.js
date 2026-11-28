#!/usr/bin/env node
"use strict";

const http = require("node:http");
const fs = require("node:fs");
const fsp = fs.promises;
const path = require("node:path");
const os = require("node:os");
const { spawn } = require("node:child_process");
const { pipeline } = require("node:stream");

const ROOT = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const PORT = Number(process.env.PORT || valueFor("--port") || 12000);
const HOST = process.env.HOST || "0.0.0.0";
const OPEN = args.includes("--open");
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  console.error("Facet cannot start: PORT must be a number from 1 to 65535.");
  process.exit(1);
}

const MIME = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function valueFor(flag) {
  const index = args.indexOf(flag);
  return index === -1 ? "" : args[index + 1] || "";
}

function isPrivatePath(relative) {
  return relative.split("/").some((part) => part.startsWith("."));
}

function safeFile(requestPath) {
  let pathname;
  try {
    pathname = decodeURIComponent(requestPath.split("?")[0]);
  } catch (error) {
    return null;
  }
  if (pathname.includes("\0")) return null;
  const relative = pathname.replace(/^\/+/, "") || "index.html";
  if (isPrivatePath(relative)) return null;
  const file = path.resolve(ROOT, relative);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return null;
  return file;
}

function cacheFor(relative) {
  if (relative === "index.html" || relative === "sw.js" || relative === "manifest.webmanifest") {
    return "no-cache";
  }
  if (relative.startsWith("vendor/models/")) return "public, max-age=31536000, immutable";
  if (relative.startsWith("assets/")) return "public, max-age=3600";
  return "public, max-age=600";
}

function baseHeaders(relative) {
  const headers = {
    "Content-Type": MIME[path.extname(relative).toLowerCase()] || "application/octet-stream",
    "Cache-Control": cacheFor(relative),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "SAMEORIGIN",
    "Accept-Ranges": "bytes",
  };
  if (relative === "sw.js") headers["Service-Worker-Allowed"] = "/";
  return headers;
}

async function fileForRequest(requestPath) {
  const file = safeFile(requestPath);
  if (!file) return null;
  try {
    let stat = await fsp.stat(file);
    if (stat.isDirectory()) {
      const index = path.join(file, "index.html");
      stat = await fsp.stat(index);
      return { file: index, relative: path.relative(ROOT, index).split(path.sep).join("/"), stat };
    }
    return { file, relative: path.relative(ROOT, file).split(path.sep).join("/"), stat };
  } catch (error) {
    return null;
  }
}

function rangeFrom(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header || "");
  if (!match) return null;
  let start = match[1] === "" ? null : Number(match[1]);
  let end = match[2] === "" ? null : Number(match[2]);
  if (start === null) {
    const suffix = end;
    if (!suffix) return null;
    start = Math.max(size - suffix, 0);
    end = size - 1;
  } else {
    if (start >= size) return { invalid: true };
    if (end === null || end >= size) end = size - 1;
  }
  if (start > end) return { invalid: true };
  return { start, end };
}

async function sendFile(req, res, entry) {
  const { file, relative, stat } = entry;
  const headers = baseHeaders(relative);
  const range = req.headers.range ? rangeFrom(req.headers.range, stat.size) : null;
  if (range && range.invalid) {
    res.writeHead(416, { ...headers, "Content-Range": "bytes */" + stat.size });
    res.end();
    return;
  }
  if (range) {
    headers["Content-Range"] = "bytes " + range.start + "-" + range.end + "/" + stat.size;
    headers["Content-Length"] = range.end - range.start + 1;
    res.writeHead(206, headers);
    if (req.method === "HEAD") return res.end();
    pipeline(fs.createReadStream(file, { start: range.start, end: range.end }), res, (error) => {
      if (error && !res.destroyed) res.destroy(error);
    });
    return;
  }
  headers["Content-Length"] = stat.size;
  res.writeHead(200, headers);
  if (req.method === "HEAD") return res.end();
  pipeline(fs.createReadStream(file), res, (error) => {
    if (error && !res.destroyed) res.destroy(error);
  });
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

function networkUrls(port) {
  const urls = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries || []) {
      if (entry.family === "IPv4" && !entry.internal) urls.push("http://" + entry.address + ":" + port);
    }
  }
  return urls;
}

function openBrowser(url) {
  const command = process.platform === "win32"
    ? 'start "" "' + url + '"'
    : process.platform === "darwin"
      ? 'open "' + url + '"'
      : 'xdg-open "' + url + '"';
  const child = spawn(command, { detached: true, shell: true, stdio: "ignore" });
  child.unref();
}

const server = http.createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD", "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method not allowed");
    return;
  }
  const url = new URL(req.url || "/", "http://localhost");
  if (url.pathname === "/healthz") {
    sendJson(res, 200, { ok: true, app: "facet" });
    return;
  }
  const entry = await fileForRequest(url.pathname);
  if (!entry) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    res.end("Not found");
    return;
  }
  await sendFile(req, res, entry);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error("Facet cannot start: port " + PORT + " is already in use.");
    console.error("Stop the other process or run: PORT=12001 npm start");
  } else {
    console.error("Facet server error:", error.message);
  }
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  const local = "http://localhost:" + PORT;
  console.log("Facet is running.");
  console.log("  Local:   " + local);
  for (const url of networkUrls(PORT)) console.log("  Network: " + url + "  (camera needs localhost or HTTPS)");
  console.log("  Health:  " + local + "/healthz");
  console.log("Press Ctrl+C to stop.");
  if (OPEN) openBrowser(local);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
