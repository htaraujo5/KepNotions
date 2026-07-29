import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const logoPath = path.join(root, "src/assets/logo.png");
const outPath = path.join(root, "app-icon.png");

const size = 1024;
const pad = Math.round(size * 0.12);
const inner = size - pad * 2;

const logo = await sharp(logoPath)
  .resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();

await sharp({
  create: {
    width: size,
    height: size,
    channels: 4,
    background: { r: 15, g: 16, b: 20, alpha: 1 },
  },
})
  .composite([{ input: logo, left: pad, top: pad }])
  .png()
  .toFile(outPath);

console.log("wrote", outPath);
