const { existsSync, readFileSync } = require("node:fs");
const { extname, join, normalize } = require("node:path");

const projectRoot = process.cwd();
const staticRoots = [join(projectRoot, "dist"), projectRoot, __dirname];
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

let ollamaHandler;

function getSafeFileName(requestUrl = "/") {
  const { pathname } = new URL(requestUrl, "https://resumefit.local");
  const decodedPath = decodeURIComponent(pathname);
  const requested = decodedPath === "/" || decodedPath === "/favicon.ico" ? "/index.html" : decodedPath;
  const normalized = normalize(requested).replace(/^(\.\.(\/|\\|$))+/, "");

  if (normalized.includes("\0") || normalized.startsWith("..")) {
    return null;
  }

  return normalized.replace(/^\/+/, "");
}

function sendFile(res, filePath) {
  const extension = extname(filePath);
  res.statusCode = 200;
  res.setHeader("Content-Type", contentTypes[extension] || "application/octet-stream");
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  res.end(readFileSync(filePath));
}

module.exports = function handler(req, res) {
  if (req.url?.startsWith("/api/ollama")) {
    ollamaHandler ||= require("./api/ollama.js");
    return ollamaHandler(req, res);
  }

  const fileName = getSafeFileName(req.url);

  if (!fileName) {
    res.statusCode = 400;
    res.end("Bad request");
    return;
  }

  for (const root of staticRoots) {
    const filePath = join(root, fileName);
    if (existsSync(filePath)) {
      sendFile(res, filePath);
      return;
    }
  }

  const fallback = staticRoots.map((root) => join(root, "index.html")).find((filePath) => existsSync(filePath));
  if (fallback) {
    sendFile(res, fallback);
    return;
  }

  res.statusCode = 404;
  res.end("Not found");
};
