import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

function createPngBuffer(width: number, height: number, rgbaDraw: (x: number, y: number) => [number, number, number, number]): Buffer {
  const bytesPerPixel = 4;
  const scanlineLength = 1 + width * bytesPerPixel;
  const rawData = Buffer.alloc(height * scanlineLength);

  let offset = 0;
  for (let y = 0; y < height; y++) {
    rawData[offset++] = 0; // Filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = rgbaDraw(x, y);
      rawData[offset++] = r;
      rawData[offset++] = g;
      rawData[offset++] = b;
      rawData[offset++] = a;
    }
  }

  const compressedData = deflateSync(rawData);

  function crc32(buffer: Buffer): number {
    let crc = 0xffffffff;
    for (let i = 0; i < buffer.length; i++) {
      const byte = buffer[i];
      for (let j = 0; j < 8; j++) {
        const bit = (crc ^ (byte >> j)) & 1;
        crc = (crc >>> 1) ^ (bit ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function makeChunk(type: string, data: Buffer): Buffer {
    const chunkLength = Buffer.alloc(4);
    chunkLength.writeUInt32BE(data.length, 0);

    const chunkType = Buffer.from(type, 'ascii');
    const typeAndData = Buffer.concat([chunkType, data]);

    const chunkCrc = Buffer.alloc(4);
    chunkCrc.writeUInt32BE(crc32(typeAndData), 0);

    return Buffer.concat([chunkLength, typeAndData, chunkCrc]);
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // Bit depth: 8
  ihdrData[9] = 6; // Color type: RGBA (6)
  ihdrData[10] = 0; // Compression method
  ihdrData[11] = 0; // Filter method
  ihdrData[12] = 0; // Interlace method

  const ihdrChunk = makeChunk('IHDR', ihdrData);
  const idatChunk = makeChunk('IDAT', compressedData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// Desenha o logotipo estilizado da Steam em círculo azul degradê escuro
function drawSteamIcon(size: number, x: number, y: number): [number, number, number, number] {
  const centerX = size / 2;
  const centerY = size / 2;
  const radius = size * 0.46;

  const dx = x - centerX;
  const dy = y - centerY;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist > radius) {
    return [0, 0, 0, 0]; // Transparente
  }

  // Fundo circular azul Steam (#171d25 -> #1b2838)
  const normY = y / size;
  const baseR = Math.round(23 + normY * 10);
  const baseG = Math.round(35 + normY * 15);
  const baseB = Math.round(55 + normY * 30);

  // Anel ou engrenagem interna da Steam
  const smallCenterDist = Math.sqrt((x - size * 0.52) ** 2 + (y - size * 0.48) ** 2);
  if (smallCenterDist <= size * 0.22 && smallCenterDist >= size * 0.12) {
    return [102, 192, 244, 255]; // Azul ciano Steam (#66c0f4)
  }

  // Ponto central
  if (smallCenterDist < size * 0.08) {
    return [255, 255, 255, 255]; // Branco
  }

  // Haste de conexão
  if (x > size * 0.25 && x < size * 0.45 && y > size * 0.55 && y < size * 0.72) {
    return [102, 192, 244, 255];
  }

  return [baseR, baseG, baseB, 255];
}

const publicDir = join(import.meta.dir, '..', 'public');
mkdirSync(publicDir, { recursive: true });

for (const size of [16, 48, 128]) {
  const buffer = createPngBuffer(size, size, (x, y) => drawSteamIcon(size, x, y));
  const filePath = join(publicDir, `icon-${size}.png`);
  writeFileSync(filePath, buffer);
  console.log(`Gerado: ${filePath} (${buffer.length} bytes)`);
}
