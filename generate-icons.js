import fs from 'fs';
import zlib from 'zlib';

function createCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) c = 0xedb88320 ^ (c >>> 1);
      else c = c >>> 1;
    }
    table[n] = c;
  }
  return table;
}

const crcTable = createCrcTable();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);

  const crcBuf = Buffer.alloc(4);
  const typeAndData = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(typeAndData), 0);

  return Buffer.concat([lenBuf, typeAndData, crcBuf]);
}

function createPng(width, height) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  // IHDR
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // color type: RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdrChunk = makeChunk('IHDR', ihdrData);

  // Raw image data with row filter (0 = None)
  const rawData = Buffer.alloc((width * 4 + 1) * height);
  const cx = width / 2;
  const cy = height / 2;
  const radius = width * 0.45;

  let offset = 0;
  for (let y = 0; y < height; y++) {
    rawData[offset++] = 0; // filter type
    for (let x = 0; x < width; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Deep modern blue gradient background
      const t = (x + y) / (width + height);
      let r = Math.round(29 + t * 15);   // ~#1d4ed8 to #2563eb
      let g = Math.round(78 + t * 40);
      let b = Math.round(216 + t * 30);
      let a = 255;

      // Rounded squircle icon background
      const cornerR = width * 0.22;
      const rx = Math.max(0, Math.abs(dx) - (cx - cornerR));
      const ry = Math.max(0, Math.abs(dy) - (cy - cornerR));
      const cornerDist = Math.sqrt(rx * rx + ry * ry);
      if (cornerDist > cornerR) {
        a = 0;
      }

      // Draw stylized white "T" letter in the center
      if (a > 0) {
        const barH = height * 0.12;
        const barW = width * 0.52;
        const stemW = width * 0.16;
        const stemH = height * 0.56;
        const topY = cy - height * 0.24;

        const inTopBar = (Math.abs(dx) <= barW / 2) && (y >= topY && y <= topY + barH);
        const inStem = (Math.abs(dx) <= stemW / 2) && (y >= topY + barH && y <= topY + stemH);

        // Small bottom decorative accent dot
        const dotDist = Math.sqrt(dx * dx + (y - (cy + height * 0.32)) ** 2);
        const inDot = dotDist <= width * 0.055;

        if (inTopBar || inStem || inDot) {
          r = 255;
          g = 255;
          b = 255;
        }
      }

      rawData[offset++] = r;
      rawData[offset++] = g;
      rawData[offset++] = b;
      rawData[offset++] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

fs.writeFileSync('pwa-192x192.png', createPng(192, 192));
fs.writeFileSync('pwa-512x512.png', createPng(512, 512));
fs.writeFileSync('apple-touch-icon.png', createPng(180, 180));
console.log('Generated PWA icon PNGs successfully');
