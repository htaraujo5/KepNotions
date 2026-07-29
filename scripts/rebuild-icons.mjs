/**
 * Ícones transparentes (taskbar) + bitmaps NSIS do instalador.
 * Uso: npm run icons
 */
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const logoPath = path.join(root, "src/assets/logo.png");
const outIconSrc = path.join(root, "src-tauri/icons/app-icon-source.png");
const outAppIcon = path.join(root, "app-icon.png");
const outPublic = path.join(root, "public/logo.png");
const outFaviconPng = path.join(root, "public/favicon.png");

async function transparentSquare(glyphPath, size, fillRatio) {
  const fitted = await sharp(glyphPath)
    .ensureAlpha()
    .resize({
      width: Math.round(size * fillRatio),
      height: Math.round(size * fillRatio),
      fit: "inside",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer({ resolveWithObject: true });

  const left = Math.round((size - fitted.info.width) / 2);
  const top = Math.round((size - fitted.info.height) / 2);

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: fitted.data, left, top }])
    .png()
    .toBuffer();
}

function encodeBmp24(width, height, rgba) {
  const rowSize = Math.floor((width * 3 + 3) / 4) * 4;
  const pixelSize = rowSize * height;
  const fileSize = 54 + pixelSize;
  const buf = Buffer.alloc(fileSize);

  buf.write("BM", 0);
  buf.writeUInt32LE(fileSize, 2);
  buf.writeUInt32LE(0, 6);
  buf.writeUInt32LE(54, 10);
  buf.writeUInt32LE(40, 14);
  buf.writeInt32LE(width, 18);
  buf.writeInt32LE(height, 22);
  buf.writeUInt16LE(1, 26);
  buf.writeUInt16LE(24, 28);
  buf.writeUInt32LE(0, 30);
  buf.writeUInt32LE(pixelSize, 34);

  for (let y = 0; y < height; y++) {
    const srcY = height - 1 - y;
    let dest = 54 + y * rowSize;
    for (let x = 0; x < width; x++) {
      const i = (srcY * width + x) * 4;
      const a = rgba[i + 3] / 255;
      const br = 22;
      const bg = 24;
      const bb = 32;
      const r = Math.round(rgba[i] * a + br * (1 - a));
      const g = Math.round(rgba[i + 1] * a + bg * (1 - a));
      const b = Math.round(rgba[i + 2] * a + bb * (1 - a));
      buf[dest++] = b;
      buf[dest++] = g;
      buf[dest++] = r;
    }
  }
  return buf;
}

async function writeNsisAssets(glyphPath) {
  const outDir = path.join(root, "src-tauri/icons/nsis");
  fs.mkdirSync(outDir, { recursive: true });

  const sideW = 164;
  const sideH = 314;
  const sideCanvas = await sharp({
    create: {
      width: sideW,
      height: sideH,
      channels: 4,
      background: { r: 22, g: 24, b: 32, alpha: 255 },
    },
  })
    .png()
    .toBuffer();

  const sideGlyph = await sharp(glyphPath)
    .resize({
      width: 110,
      height: 110,
      fit: "inside",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer({ resolveWithObject: true });

  const sideRgba = await sharp(sideCanvas)
    .composite([
      {
        input: sideGlyph.data,
        left: Math.round((sideW - sideGlyph.info.width) / 2),
        top: Math.round(sideH * 0.28 - sideGlyph.info.height / 2),
      },
    ])
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  fs.writeFileSync(
    path.join(outDir, "sidebar.bmp"),
    encodeBmp24(sideRgba.info.width, sideRgba.info.height, sideRgba.data),
  );

  const headW = 150;
  const headH = 57;
  const headCanvas = await sharp({
    create: {
      width: headW,
      height: headH,
      channels: 4,
      background: { r: 22, g: 24, b: 32, alpha: 255 },
    },
  })
    .png()
    .toBuffer();

  const headGlyph = await sharp(glyphPath)
    .resize({
      width: 40,
      height: 40,
      fit: "inside",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer({ resolveWithObject: true });

  const headRgba = await sharp(headCanvas)
    .composite([
      {
        input: headGlyph.data,
        left: 10,
        top: Math.round((headH - headGlyph.info.height) / 2),
      },
    ])
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  fs.writeFileSync(
    path.join(outDir, "header.bmp"),
    encodeBmp24(headRgba.info.width, headRgba.info.height, headRgba.data),
  );

  console.log(`NSIS → ${outDir}/sidebar.bmp + header.bmp`);
}

async function main() {
  if (!fs.existsSync(logoPath)) {
    throw new Error(`Logo não encontrado: ${logoPath}`);
  }

  const icon1024 = await transparentSquare(logoPath, 1024, 0.9);
  fs.writeFileSync(outIconSrc, icon1024);
  fs.writeFileSync(outAppIcon, icon1024);
  fs.writeFileSync(outPublic, await transparentSquare(logoPath, 512, 0.96));
  fs.writeFileSync(outFaviconPng, await transparentSquare(logoPath, 256, 0.96));

  console.log("Running tauri icon…");
  execFileSync("npx", ["tauri", "icon", outIconSrc], {
    cwd: root,
    stdio: "inherit",
    shell: true,
  });

  fs.copyFileSync(
    path.join(root, "src-tauri/icons/icon.ico"),
    path.join(root, "public/favicon.ico"),
  );

  await writeNsisAssets(logoPath);
  console.log("OK — reinicie o app (e o Explorer se o ícone da taskbar ficar em cache).");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
