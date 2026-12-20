import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = resolve(__dirname, '../public/icons');

// CRC32 lookup table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodeRgbaPng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // Filter type None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function sdRoundedRect(px, py, x, y, w, h, r) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const qx = Math.abs(px - cx) - (w / 2 - r);
  const qy = Math.abs(py - cy) - (h / 2 - r);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const denom = bax * bax + bay * bay;
  const h = denom === 0 ? 0 : Math.min(1, Math.max(0, (pax * bax + pay * bay) / denom));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function inTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

// Stacked pine tree used for the Pawnee park emblem (matches public/favicon.svg)
function inPineTree(px, py) {
  return (
    inTriangle(px, py, 32, 13, 23, 26, 41, 26) ||
    inTriangle(px, py, 32, 19, 20, 34, 44, 34) ||
    inTriangle(px, py, 32, 26, 17, 43, 47, 43)
  );
}

function inTrunk(px, py) {
  return sdRoundedRect(px, py, 29, 42, 6, 8, 1) <= 0;
}

const COLORS = {
  greenBg: [31, 74, 44, 255], // #1F4A2C Pawnee Parks green
  greenDark: [20, 51, 32, 255], // #143320
  paper: [252, 248, 235, 255], // #FCF8EB
  goldBorder: [201, 138, 28, 255], // #C98A1C
  goldBright: [246, 211, 101, 255], // #F6D365
  trunk: [122, 74, 29, 255], // #7A4A1D
  white: [255, 255, 255, 255],
  transparent: [0, 0, 0, 0],
};

function sampleArtwork(ux, uy, mode) {
  // Coordinate system matches 64x64 viewBox of public/favicon.svg
  if (mode === 'badge') {
    // Monochrome white tree silhouette on transparent background for Android status bar badge
    if (inPineTree(ux, uy) || inTrunk(ux, uy)) {
      return COLORS.white;
    }
    return COLORS.transparent;
  }

  let color = COLORS.transparent;

  if (mode === 'maskable' || mode === 'apple') {
    color = COLORS.greenBg;
    const frameDist = Math.abs(sdRoundedRect(ux, uy, 3.5, 3.5, 57, 57, 12));
    if (mode === 'apple' && frameDist <= 1.1) {
      color = COLORS.goldBorder;
    }
  } else {
    // Rounded app tile for 'any' icon so desktop docks and Android launchers look crisp
    const tileBorder = sdRoundedRect(ux, uy, 2, 2, 60, 60, 13);
    if (tileBorder <= 0) {
      color = tileBorder >= -2.0 ? COLORS.goldBorder : COLORS.greenBg;
    }
  }

  // Transform artwork inward slightly for maskable safe-zone (center 80% circle)
  const scale = mode === 'maskable' ? 0.76 : 0.9;
  const ax = (ux - 32) / scale + 32;
  const ay = (uy - 32) / scale + 32;

  // Cream park-emblem disc with a gold ring
  const discDist = Math.hypot(ax - 32, ay - 31) - 23;
  if (discDist <= 0) {
    color = discDist > -2.2 ? COLORS.goldBright : COLORS.paper;
  }

  if (inPineTree(ax, ay)) {
    color = COLORS.greenBg;
  } else if (inTrunk(ax, ay)) {
    color = COLORS.trunk;
  }

  // Ground line under the tree
  if (sdSegment(ax, ay, 21, 50, 43, 50) <= 1.1) {
    color = COLORS.greenDark;
  }

  return color;
}

function renderIcon(size, mode) {
  const samples = 4; // 4x4 supersampling
  const buf = Buffer.alloc(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;

      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const ux = ((x + (sx + 0.5) / samples) / size) * 64;
          const uy = ((y + (sy + 0.5) / samples) / size) * 64;
          const [sr, sg, sb, sa] = sampleArtwork(ux, uy, mode);
          // Premultiplied accumulation prevents dark fringes on transparent edges
          const alphaNorm = sa / 255;
          r += sr * alphaNorm;
          g += sg * alphaNorm;
          b += sb * alphaNorm;
          a += sa;
        }
      }

      const totalSamples = samples * samples;
      const outA = Math.round(a / totalSamples);
      const idx = (y * size + x) * 4;
      if (outA === 0) {
        buf[idx] = 0;
        buf[idx + 1] = 0;
        buf[idx + 2] = 0;
        buf[idx + 3] = 0;
      } else {
        const alphaSum = a / 255;
        buf[idx] = Math.min(255, Math.round(r / alphaSum));
        buf[idx + 1] = Math.min(255, Math.round(g / alphaSum));
        buf[idx + 2] = Math.min(255, Math.round(b / alphaSum));
        buf[idx + 3] = outA;
      }
    }
  }

  return encodeRgbaPng(size, size, buf);
}

mkdirSync(iconsDir, { recursive: true });

const targets = [
  { file: 'icon-192.png', size: 192, mode: 'any' },
  { file: 'icon-512.png', size: 512, mode: 'any' },
  { file: 'icon-maskable-512.png', size: 512, mode: 'maskable' },
  { file: 'apple-touch-icon.png', size: 180, mode: 'apple' },
  { file: 'notification-badge-96.png', size: 96, mode: 'badge' },
];

for (const target of targets) {
  const outPath = resolve(iconsDir, target.file);
  writeFileSync(outPath, renderIcon(target.size, target.mode));
  console.log(`Generated ${target.file} (${target.size}x${target.size})`);
}
