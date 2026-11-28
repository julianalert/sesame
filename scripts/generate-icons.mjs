#!/usr/bin/env node
/**
 * Builds the browser and home-screen icons from the brand icon.
 *
 *   node scripts/generate-icons.mjs
 *
 * Reads public/brand/icon-sesame.png and writes src/app/favicon.ico,
 * src/app/icon.png and src/app/apple-icon.png. Run it again when the brand
 * icon changes. Uses sharp, which comes with Next.js.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const source = path.join(root, "public/brand/icon-sesame.png");
const app = path.join(root, "src/app");

/** Background of the brand icon. iOS shows a black corner where an icon is transparent. */
const BLUE = "#006cd8";

const png = (size) => sharp(source).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** An .ico file holding one PNG per size. */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size, 0);
    entry.writeUInt8(size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((image) => image.data)]);
}

const favicon = ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(size) }))));
const apple = await sharp(source).resize(180, 180).flatten({ background: BLUE }).png({ compressionLevel: 9 }).toBuffer();

await writeFile(path.join(app, "favicon.ico"), favicon);
await writeFile(path.join(app, "icon.png"), await png(192));
await writeFile(path.join(app, "apple-icon.png"), apple);

console.log("Wrote favicon.ico (16, 32, 48), icon.png (192) and apple-icon.png (180) to src/app.");
