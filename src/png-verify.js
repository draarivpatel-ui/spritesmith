import { adler32, crc32 } from './png.js';

const PNG_SIGNATURE = Object.freeze([137, 80, 78, 71, 13, 10, 26, 10]);
const EXPECTED_CHUNKS = Object.freeze(['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND']);

function readU32(bytes, at) {
  return ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0;
}

function concatBytes(parts) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

function chunkType(bytes, at) {
  return String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]);
}

export function inflateStoredZlib(data) {
  if (!(data instanceof Uint8Array)) throw new TypeError('zlib data must be a Uint8Array');
  if (data.length < 11) throw new TypeError('zlib data is too short');
  const cmf = data[0];
  const flg = data[1];
  if (((cmf << 8) + flg) % 31 !== 0) throw new TypeError('zlib header check failed');
  if ((cmf & 0x0F) !== 8) throw new TypeError('zlib compression method must be deflate');
  if ((flg & 0x20) !== 0) throw new TypeError('preset zlib dictionaries are not supported');

  const parts = [];
  let at = 2;
  let finalBlock = false;
  while (!finalBlock) {
    if (at + 5 > data.length - 4) throw new TypeError('stored deflate block is truncated');
    const header = data[at];
    at += 1;
    finalBlock = (header & 1) === 1;
    const blockType = (header >>> 1) & 3;
    if (blockType !== 0) throw new TypeError('only stored deflate blocks are supported');
    const length = data[at] | (data[at + 1] << 8);
    const inverse = data[at + 2] | (data[at + 3] << 8);
    if (((length ^ 0xFFFF) & 0xFFFF) !== inverse) throw new TypeError('stored deflate length check failed');
    at += 4;
    if (at + length > data.length - 4) throw new TypeError('stored deflate payload is truncated');
    parts.push(data.slice(at, at + length));
    at += length;
  }
  if (at !== data.length - 4) throw new TypeError('zlib stream has trailing compressed bytes');
  const inflated = concatBytes(parts);
  const expectedAdler = readU32(data, at);
  if (adler32(inflated) !== expectedAdler) throw new TypeError('zlib Adler-32 check failed');
  return inflated;
}

function parseChunks(bytes) {
  const chunks = [];
  let at = 8;
  while (at < bytes.length) {
    if (at + 12 > bytes.length) throw new TypeError('PNG chunk header is truncated');
    const length = readU32(bytes, at);
    const type = chunkType(bytes, at + 4);
    const dataStart = at + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > bytes.length) throw new TypeError(`PNG chunk ${type} is truncated`);
    const crcInput = bytes.subarray(at + 4, dataEnd);
    const expectedCrc = readU32(bytes, dataEnd);
    chunks.push({
      type,
      length,
      dataStart,
      dataEnd,
      crcValid: crc32(crcInput) === expectedCrc,
    });
    at = dataEnd + 4;
  }
  return chunks;
}

export function verifyIndexedPng(bytes, expected = {}) {
  if (!(bytes instanceof Uint8Array)) throw new TypeError('PNG bytes must be a Uint8Array');
  if (bytes.length < 8 || PNG_SIGNATURE.some((value, index) => bytes[index] !== value)) {
    throw new TypeError('PNG signature is invalid');
  }
  const chunks = parseChunks(bytes);
  const types = chunks.map((chunk) => chunk.type);
  if (types.length !== EXPECTED_CHUNKS.length || !EXPECTED_CHUNKS.every((type, index) => types[index] === type)) {
    throw new TypeError('indexed PNG chunk order is invalid');
  }
  const crcValid = chunks.every((chunk) => chunk.crcValid);
  if (!crcValid) throw new TypeError('at least one PNG CRC is invalid');

  const [ihdr, plte, trns, idat] = chunks;
  if (ihdr.length !== 13) throw new TypeError('IHDR length is invalid');
  const width = readU32(bytes, ihdr.dataStart);
  const height = readU32(bytes, ihdr.dataStart + 4);
  const bitDepth = bytes[ihdr.dataStart + 8];
  const colorType = bytes[ihdr.dataStart + 9];
  const compression = bytes[ihdr.dataStart + 10];
  const filterMethod = bytes[ihdr.dataStart + 11];
  const interlace = bytes[ihdr.dataStart + 12];
  if (bitDepth !== 8 || colorType !== 3 || compression !== 0 || filterMethod !== 0 || interlace !== 0) {
    throw new TypeError('indexed PNG header fields are invalid');
  }
  if (plte.length !== 48 || trns.length !== 16) throw new TypeError('indexed PNG palette chunks are invalid');

  const scanlines = inflateStoredZlib(bytes.subarray(idat.dataStart, idat.dataEnd));
  const expectedScanlineLength = height * (width + 1);
  if (scanlines.length !== expectedScanlineLength) throw new TypeError('inflated scanline length is invalid');
  let filterZero = true;
  for (let y = 0; y < height; y += 1) {
    if (scanlines[y * (width + 1)] !== 0) filterZero = false;
  }
  if (!filterZero) throw new TypeError('indexed PNG uses a nonzero scanline filter');

  let pixelBytesMatch = true;
  if (expected.pixels instanceof Uint8Array) {
    if (expected.pixels.length !== width * height) throw new TypeError('expected pixel data has the wrong length');
    for (let y = 0; y < height; y += 1) {
      const rowStart = y * (width + 1) + 1;
      for (let x = 0; x < width; x += 1) {
        if (scanlines[rowStart + x] !== expected.pixels[y * width + x]) pixelBytesMatch = false;
      }
    }
  }
  if (Number.isInteger(expected.width) && expected.width !== width) throw new TypeError('PNG width does not match the packed sheet');
  if (Number.isInteger(expected.height) && expected.height !== height) throw new TypeError('PNG height does not match the packed sheet');
  if (!pixelBytesMatch) throw new TypeError('inflated PNG pixels do not match the packed sheet');

  let transparentSlots = 0;
  for (let index = 0; index < 16; index += 1) {
    if (bytes[trns.dataStart + index] === 0) transparentSlots += 1;
  }

  return {
    width,
    height,
    chunkCount: chunks.length,
    crcValid,
    zlibValid: true,
    filterZero,
    paletteEntries: plte.length / 3,
    alphaEntries: trns.length,
    transparentSlots,
    scanlineBytes: scanlines.length,
    pixelBytesMatch,
  };
}
