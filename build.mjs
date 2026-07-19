import { copyFile, mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";

const distDir = "dist";
const files = [
  "index.html",
  "styles.css",
  "client.js",
  "sw.js",
  "manifest.webmanifest",
  "resumefit-preview.png",
];

await rm(distDir, { force: true, recursive: true });
await mkdir(distDir, { recursive: true });

for (const file of files) {
  const target = join(distDir, file);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(file, target);
}

console.log(`Copied ${files.length} static files to ${distDir}/`);
