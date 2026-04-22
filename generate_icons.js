// Run once: node generate_icons.js
// Requires: npm install canvas
const { createCanvas } = require("canvas");
const fs = require("fs");
const path = require("path");

function drawIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  const r = size / 2;

  // Orange circle background
  ctx.beginPath();
  ctx.arc(r, r, r, 0, Math.PI * 2);
  ctx.fillStyle = "#FF6B35";
  ctx.fill();

  // White "B" letter
  const fontSize = Math.round(size * 0.55);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `900 ${fontSize}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("B", r, r + size * 0.03);

  return canvas.toBuffer("image/png");
}

const sizes = [16, 48, 128];
const iconsDir = path.join(__dirname, "icons");

for (const size of sizes) {
  const buf = drawIcon(size);
  fs.writeFileSync(path.join(iconsDir, `icon${size}.png`), buf);
  console.log(`Created icon${size}.png`);
}

console.log("Done.");
