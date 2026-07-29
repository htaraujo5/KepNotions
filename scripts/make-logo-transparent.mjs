import sharp from "sharp";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = ["src/assets/logo.png", "src/assets/brand.png", "public/logo.png", "public/brand.png"];

/**
 * Remove fundo preto apenas onde conectado às bordas (flood-fill),
 * preservando detalhes pretos internos (ex.: cadeado).
 */
async function knockOutEdgeBlack(filePath) {
  // Reprocessar a partir do original se existir backup; senão do arquivo atual.
  const backup = filePath + ".orig.png";
  let source = filePath;
  try {
    await fs.access(backup);
    source = backup;
  } catch {
    await fs.copyFile(filePath, backup);
  }

  const img = sharp(source);
  const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const out = Buffer.from(data);
  const threshold = 40;
  const n = w * h;
  const visited = new Uint8Array(n);

  const isBg = (i) => {
    const o = i * 4;
    return out[o] <= threshold && out[o + 1] <= threshold && out[o + 2] <= threshold;
  };

  const queue = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x;
    if (visited[i]) return;
    if (!isBg(i)) return;
    visited[i] = 1;
    queue.push(i);
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (queue.length) {
    const i = queue.pop();
    out[i * 4 + 3] = 0;
    const x = i % w;
    const y = (i / w) | 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  // Suaviza borda: pixels quase-pretos vizinhos a transparente ficam semi-transparentes
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (out[i * 4 + 3] === 0) continue;
      if (!isBg(i)) continue;
      let nearClear = false;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const j = (y + dy) * w + (x + dx);
        if (out[j * 4 + 3] === 0) {
          nearClear = true;
          break;
        }
      }
      if (nearClear) out[i * 4 + 3] = 0;
    }
  }

  // Crop ao conteúdo opaco (com padding leve)
  let minX = w,
    minY = h,
    maxX = 0,
    maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (out[(y * w + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.04);
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const cropped = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const si = ((minY + y) * w + (minX + x)) * 4;
      const di = (y * cw + x) * 4;
      cropped[di] = out[si];
      cropped[di + 1] = out[si + 1];
      cropped[di + 2] = out[si + 2];
      cropped[di + 3] = out[si + 3];
    }
  }

  const tmp = filePath + ".tmp.png";
  await sharp(cropped, { raw: { width: cw, height: ch, channels: 4 } })
    .png()
    .toFile(tmp);
  await fs.rm(filePath, { force: true });
  await fs.rename(tmp, filePath);
  console.log("ok", filePath, `${cw}x${ch}`);
}

for (const rel of files) {
  const abs = path.join(root, rel);
  try {
    await knockOutEdgeBlack(abs);
  } catch (e) {
    console.warn("skip", rel, e);
  }
}
