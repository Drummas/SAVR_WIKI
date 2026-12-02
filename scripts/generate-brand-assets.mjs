/**
 * Builds the Goth alliance brand assets from the vector sources.
 *
 * Sources:
 *   assets/brand/goth-wordmark-source.png  "GOTH" lettering, transparent or on black
 *   assets/brand/goth-mark-source.svg      hexagonal "G" crest, transparent
 *
 * Outputs:
 *   public/brand/goth-wordmark-420.avif / -840.avif   wordmark (primary)
 *   public/brand/goth-wordmark.webp                   webp fallback, 420px wide
 *   public/brand/goth-mark.png                        square crest, 192px
 *   public/icon-192.png             PWA icon
 *   public/icon-512.png             PWA icon
 *   public/favicon-32.png           legacy favicon
 *   app/icon.png                    Next.js metadata icon
 *   app/apple-icon.png              iOS home-screen icon
 *   assets/brand/goth-wordmark.png  full-resolution transparent master (OG art)
 *
 * The wordmark is painted artwork rather than live type, so it is trimmed and
 * downsampled once here and committed. Run `npm run assets:brand` after
 * replacing either source.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const assetBrand = path.join(root, "assets", "brand");
const publicBrand = path.join(root, "public", "brand");
const publicDir = path.join(root, "public");
const appDir = path.join(root, "app");

for (const dir of [publicBrand, assetBrand]) {
  fs.mkdirSync(dir, { recursive: true });
}

const RED = "#e01b26";
const STEEL = "#8b9099";

const wordmarkSource = path.join(assetBrand, "goth-wordmark-source.png");
const markSource = path.join(assetBrand, "goth-mark-source.svg");

if (!fs.existsSync(wordmarkSource) || !fs.existsSync(markSource)) {
  console.error("Brand assets: goth-wordmark-source.png or goth-mark-source.svg is missing");
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 1. Wordmark. Sources arrive either pre-keyed (transparent) or painted on a
//    flat black plate. Art on black is additive, so the plate is keyed out by
//    luminance; either way the result is then cropped to the ink.
// ---------------------------------------------------------------------------
const { data: wordmarkPixels, info: wordmarkSourceInfo } = await sharp(wordmarkSource)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const wordmarkChannels = wordmarkSourceInfo.channels;
const lumaAt = (index) =>
  0.2126 * wordmarkPixels[index] +
  0.7152 * wordmarkPixels[index + 1] +
  0.0722 * wordmarkPixels[index + 2];

// An opaque corner with black ink behind it means the art sits on a black
// plate. The plate's noise floor is ~2/255, so anything under 3 is empty and
// the halo above 10 keeps full opacity — the glow survives the key.
if (wordmarkPixels[3] > 250 && lumaAt(0) < 8) {
  for (let i = 0; i < wordmarkPixels.length; i += wordmarkChannels) {
    const alpha = Math.round(((lumaAt(i) - 3) / 7) * 255);
    wordmarkPixels[i + 3] = Math.max(0, Math.min(255, alpha));
  }
}

let minX = wordmarkSourceInfo.width;
let minY = wordmarkSourceInfo.height;
let maxX = -1;
let maxY = -1;
for (let y = 0; y < wordmarkSourceInfo.height; y += 1) {
  for (let x = 0; x < wordmarkSourceInfo.width; x += 1) {
    if (wordmarkPixels[(y * wordmarkSourceInfo.width + x) * wordmarkChannels + 3] > 40) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
}

const pad = Math.round(wordmarkSourceInfo.width * 0.006);
const left = Math.max(0, minX - pad);
const top = Math.max(0, minY - pad);
const width = Math.min(wordmarkSourceInfo.width - left, maxX - minX + 1 + pad * 2);
const height = Math.min(wordmarkSourceInfo.height - top, maxY - minY + 1 + pad * 2);

const { data: wordmarkPng, info: wordmarkInfo } = await sharp(wordmarkPixels, {
  raw: {
    width: wordmarkSourceInfo.width,
    height: wordmarkSourceInfo.height,
    channels: wordmarkChannels,
  },
})
  .extract({ left, top, width, height })
  .png({ compressionLevel: 9 })
  .toBuffer({ resolveWithObject: true });

fs.writeFileSync(path.join(assetBrand, "goth-wordmark.png"), wordmarkPng);

for (const width of [420, 840]) {
  await sharp(wordmarkPng)
    .resize({ width })
    .avif({ quality: 62, effort: 6 })
    .toFile(path.join(publicBrand, `goth-wordmark-${width}.avif`));
}

await sharp(wordmarkPng)
  .resize({ width: 420 })
  .webp({ quality: 86, alphaQuality: 90, effort: 6 })
  .toFile(path.join(publicBrand, "goth-wordmark.webp"));

// ---------------------------------------------------------------------------
// 2. Square crest.
// ---------------------------------------------------------------------------
const crestMaster = await sharp(markSource, { density: 144 })
  .resize({ width: 384, height: 384, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png({ compressionLevel: 9 })
  .toBuffer();

fs.writeFileSync(path.join(assetBrand, "goth-mark.png"), crestMaster);

// The crest is shown at ~44px, so 192px is generous — palettising it keeps the
// file in single-digit KB without visible banding.
const crest = await sharp(crestMaster)
  .resize({ width: 192, height: 192, fit: "contain" })
  .png({ palette: true, colors: 128, compressionLevel: 9 })
  .toBuffer();
fs.writeFileSync(path.join(publicBrand, "goth-mark.png"), crest);

// ---------------------------------------------------------------------------
// 3. App icons: black plate + crimson halo + hexagon rails + crest.
// ---------------------------------------------------------------------------
const iconBackground = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="44%" r="62%">
      <stop offset="0" stop-color="#19181b" />
      <stop offset="0.62" stop-color="#0b0b0d" />
      <stop offset="1" stop-color="#040405" />
    </radialGradient>
    <radialGradient id="halo" cx="50%" cy="46%" r="44%">
      <stop offset="0" stop-color="${RED}" stop-opacity="0.3" />
      <stop offset="1" stop-color="${RED}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)" />
  <rect width="512" height="512" fill="url(#halo)" />
  <path d="M256 26 470 150v212L256 486 42 362V150L256 26Z" fill="none" stroke="${RED}" stroke-opacity="0.18" stroke-width="3" />
  <path d="M256 74 430 174v164L256 438 82 338V174L256 74Z" fill="none" stroke="${STEEL}" stroke-opacity="0.1" stroke-width="2" />
</svg>`;

const emblem = await sharp(crestMaster)
  .resize({ width: 360, height: 360, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .toBuffer();

const icon512 = await sharp(Buffer.from(iconBackground))
  .composite([{ input: emblem, gravity: "centre" }])
  .png({ palette: true, colors: 128, compressionLevel: 9 })
  .toBuffer();

fs.writeFileSync(path.join(publicDir, "icon-512.png"), icon512);
fs.writeFileSync(path.join(appDir, "icon.png"), icon512);

for (const [file, size] of [
  [path.join(publicDir, "icon-192.png"), 192],
  [path.join(appDir, "apple-icon.png"), 180],
  [path.join(publicDir, "favicon-32.png"), 32],
]) {
  await sharp(icon512)
    .resize({ width: size, height: size, fit: "cover" })
    .png({ palette: true, colors: 128, compressionLevel: 9 })
    .toFile(file);
}

const legacyIcon = path.join(appDir, "icon.svg");
if (fs.existsSync(legacyIcon)) fs.rmSync(legacyIcon);

const wordmarkKb = Math.round(
  fs.statSync(path.join(publicBrand, "goth-wordmark-420.avif")).size / 1024,
);
console.log(
  `Brand assets: wordmark ${wordmarkInfo.width}x${wordmarkInfo.height} ` +
    `(420px avif ${wordmarkKb} KB), crest, icons`,
);
