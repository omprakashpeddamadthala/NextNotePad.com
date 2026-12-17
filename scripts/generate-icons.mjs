/**
 * Generates all PWA, Apple Touch, and favicon raster assets from the single
 * central vector logo at `public/logo.svg`.
 *
 * Usage:
 *   npm run generate:icons
 *
 * Requirements:
 *   A local Chromium-based browser (Chrome, Edge, or Chromium) for crisp SVG
 *   rendering of filters, gradients, and shadows.
 */
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const logoSvgPath = path.join(publicDir, "logo.svg");

const THEME_BG = "#0a0d1a";

function findBrowser() {
  const candidates = [
    process.env.CHROME_BIN,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }

  throw new Error(
    "No Chrome/Edge/Chromium binary found. Set CHROME_BIN to your browser executable.",
  );
}

/**
 * Packs PNG buffers into a standard multi-resolution ICO file.
 * Windows Vista+ and all modern browsers natively support PNG-encoded frames inside .ico.
 */
function buildIcoFromPngs(frames) {
  const count = frames.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  let offset = headerSize + count * dirEntrySize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type: 1 = ICO
  header.writeUInt16LE(count, 4);

  const entries = [];
  for (const { size, buffer } of frames) {
    const entry = Buffer.alloc(dirEntrySize);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // Width (0 = 256)
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // Height
    entry.writeUInt8(0, 2); // Palette count
    entry.writeUInt8(0, 3); // Reserved
    entry.writeUInt16LE(1, 4); // Color planes
    entry.writeUInt16LE(32, 6); // Bits per pixel
    entry.writeUInt32LE(buffer.length, 8); // Image size in bytes
    entry.writeUInt32LE(offset, 12); // Offset from start of file
    offset += buffer.length;
    entries.push(entry);
  }

  return Buffer.concat([header, ...entries, ...frames.map((f) => f.buffer)]);
}

function renderTarget({
  browser,
  tmpDir,
  svgDataUri,
  outputPath,
  canvasSize,
  innerSize,
  background,
}) {
  const htmlPath = path.join(tmpDir, `render-${path.basename(outputPath)}.html`);
  const userDataDir = path.join(tmpDir, "chrome-profile");
  const bgCss = background ?? "transparent";
  const pad = Math.round((canvasSize - innerSize) / 2);

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: ${canvasSize}px;
        height: ${canvasSize}px;
        background: ${bgCss};
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      img {
        width: ${innerSize}px;
        height: ${innerSize}px;
        display: block;
      }
    </style>
  </head>
  <body>
    <img src="${svgDataUri}" alt="" />
  </body>
</html>`;

  writeFileSync(htmlPath, html, "utf8");

  execFileSync(
    browser,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      `--user-data-dir=${userDataDir}`,
      background ? `--default-background-color=ff0a0d1a` : "--default-background-color=00000000",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      `--window-size=${canvasSize},${canvasSize}`,
      `--screenshot=${outputPath}`,
      pathToFileURL(htmlPath).href,
    ],
    { stdio: "pipe" },
  );
}

function makeFullBleedSvg(svgRaw) {
  return svgRaw
    .replace(/<rect[^>]*id="icon-tile-bg"[^>]*\/>\s*/g, "")
    .replace(/<rect[^>]*id="icon-tile-border"[^>]*\/>\s*/g, "");
}

function main() {
  if (!existsSync(logoSvgPath)) {
    throw new Error(`Central logo SVG not found at ${logoSvgPath}`);
  }

  const browser = findBrowser();
  const svgRaw = readFileSync(logoSvgPath, "utf8");
  const svgDataUri = `data:image/svg+xml;base64,${Buffer.from(svgRaw, "utf8").toString("base64")}`;
  const fullBleedSvgDataUri = `data:image/svg+xml;base64,${Buffer.from(makeFullBleedSvg(svgRaw), "utf8").toString("base64")}`;
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "nnp-icons-"));

  try {
    const targets = [
      { file: "icon-512.png", canvasSize: 512, innerSize: 512, background: null },
      { file: "icon-192.png", canvasSize: 192, innerSize: 192, background: null },
      {
        file: "icon-512-maskable.png",
        canvasSize: 512,
        innerSize: 384, // Fits cleanly inside PWA 80% safe zone
        background: THEME_BG,
        fullBleed: true,
      },
      {
        file: "apple-touch-icon.png",
        canvasSize: 180,
        innerSize: 170, // Full-bleed dark backdrop for iOS auto-squircle mask
        background: THEME_BG,
        fullBleed: true,
      },
      { file: "favicon-32x32.png", canvasSize: 32, innerSize: 32, background: null },
      { file: "favicon-16x16.png", canvasSize: 16, innerSize: 16, background: null },
    ];

    for (const target of targets) {
      const outputPath = path.join(publicDir, target.file);
      renderTarget({
        browser,
        tmpDir,
        svgDataUri: target.fullBleed ? fullBleedSvgDataUri : svgDataUri,
        outputPath,
        canvasSize: target.canvasSize,
        innerSize: target.innerSize,
        background: target.background,
      });
      console.log(`[generate-icons] wrote public/${target.file} (${target.canvasSize}x${target.canvasSize})`);
    }

    const icoBuffer = buildIcoFromPngs([
      { size: 16, buffer: readFileSync(path.join(publicDir, "favicon-16x16.png")) },
      { size: 32, buffer: readFileSync(path.join(publicDir, "favicon-32x32.png")) },
    ]);
    writeFileSync(path.join(publicDir, "favicon.ico"), icoBuffer);
    console.log("[generate-icons] wrote public/favicon.ico (16x16 + 32x32)");
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
