/**
 * Minimal QR encoder (byte mode, ECC M) for table URLs.
 * No extra package: Track A A9 printable sheet.
 */

const ECC_M = 0;

type VersionInfo = {
  version: number;
  size: number;
  dataCodewords: number;
  eccPerBlock: number;
  blocks: number;
};

// Versions 1-8, error correction M. Enough for localhost and production table URLs.
const VERSIONS: VersionInfo[] = [
  { version: 1, size: 21, dataCodewords: 16, eccPerBlock: 10, blocks: 1 },
  { version: 2, size: 25, dataCodewords: 28, eccPerBlock: 16, blocks: 1 },
  { version: 3, size: 29, dataCodewords: 44, eccPerBlock: 26, blocks: 1 },
  { version: 4, size: 33, dataCodewords: 64, eccPerBlock: 18, blocks: 2 },
  { version: 5, size: 37, dataCodewords: 86, eccPerBlock: 24, blocks: 2 },
  { version: 6, size: 41, dataCodewords: 108, eccPerBlock: 16, blocks: 4 },
  { version: 7, size: 45, dataCodewords: 124, eccPerBlock: 18, blocks: 4 },
  { version: 8, size: 49, dataCodewords: 154, eccPerBlock: 22, blocks: 4 },
];

const ALIGNMENT: Record<number, number[]> = {
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
};

function gfTables() {
  const exp = new Uint8Array(512);
  const log = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    exp[i] = x;
    log[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) exp[i] = exp[i - 255];
  return { exp, log };
}

const GF = gfTables();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF.exp[GF.log[a] + GF.log[b]];
}

function rsGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF.exp[i]);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: Uint8Array, eccLen: number): Uint8Array {
  const gen = rsGenerator(eccLen);
  const ecc = new Uint8Array(eccLen);
  for (const byte of data) {
    const factor = byte ^ ecc[0];
    ecc.copyWithin(0, 1);
    ecc[eccLen - 1] = 0;
    for (let i = 0; i < eccLen; i += 1) {
      ecc[i] ^= gfMul(gen[i + 1], factor);
    }
  }
  return ecc;
}

function chooseVersion(byteLength: number): VersionInfo {
  for (const version of VERSIONS) {
    // mode(4) + length(8 or 16) + data + terminator
    const lengthBits = version.version >= 10 ? 16 : 8;
    const needed = 4 + lengthBits + byteLength * 8 + 4;
    if (needed <= version.dataCodewords * 8) return version;
  }
  throw new Error('QR payload is too long.');
}

function encodeData(text: string, version: VersionInfo): Uint8Array {
  const bytes = new TextEncoder().encode(text);
  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  };

  push(0b0100, 4);
  push(bytes.length, version.version >= 10 ? 16 : 8);
  for (const byte of bytes) push(byte, 8);

  const capacity = version.dataCodewords * 8;
  const terminator = Math.min(4, capacity - bits.length);
  for (let i = 0; i < terminator; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(version.dataCodewords);
  for (let i = 0; i < bits.length; i += 1) {
    data[i >> 3] |= bits[i] << (7 - (i & 7));
  }
  const pad = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < data.length; i += 1, p += 1) {
    data[i] = pad[p % 2];
  }
  return data;
}

function interleave(data: Uint8Array, version: VersionInfo): Uint8Array {
  const blockSize = Math.floor(version.dataCodewords / version.blocks);
  const shortBlocks = version.blocks - (version.dataCodewords % version.blocks);
  const dataBlocks: Uint8Array[] = [];
  const eccBlocks: Uint8Array[] = [];
  let offset = 0;

  for (let b = 0; b < version.blocks; b += 1) {
    const size = blockSize + (b < shortBlocks ? 0 : 1);
    const block = data.slice(offset, offset + size);
    offset += size;
    dataBlocks.push(block);
    eccBlocks.push(rsEncode(block, version.eccPerBlock));
  }

  const out: number[] = [];
  const maxData = Math.max(...dataBlocks.map((block) => block.length));
  for (let i = 0; i < maxData; i += 1) {
    for (const block of dataBlocks) {
      if (i < block.length) out.push(block[i]);
    }
  }
  for (let i = 0; i < version.eccPerBlock; i += 1) {
    for (const block of eccBlocks) out.push(block[i]);
  }
  return Uint8Array.from(out);
}

type Matrix = { size: number; modules: Uint8Array; reserved: Uint8Array };

function createMatrix(size: number): Matrix {
  return {
    size,
    modules: new Uint8Array(size * size),
    reserved: new Uint8Array(size * size),
  };
}

function setModule(matrix: Matrix, x: number, y: number, dark: boolean, reserve = true) {
  if (x < 0 || y < 0 || x >= matrix.size || y >= matrix.size) return;
  const i = y * matrix.size + x;
  matrix.modules[i] = dark ? 1 : 0;
  if (reserve) matrix.reserved[i] = 1;
}

function drawFinder(matrix: Matrix, x: number, y: number) {
  for (let dy = -1; dy <= 7; dy += 1) {
    for (let dx = -1; dx <= 7; dx += 1) {
      const xx = x + dx;
      const yy = y + dy;
      const dark =
        dx >= 0 &&
        dx <= 6 &&
        dy >= 0 &&
        dy <= 6 &&
        (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
      setModule(matrix, xx, yy, dark);
    }
  }
}

function drawAlignment(matrix: Matrix, cx: number, cy: number) {
  for (let dy = -2; dy <= 2; dy += 1) {
    for (let dx = -2; dx <= 2; dx += 1) {
      const dark = Math.max(Math.abs(dx), Math.abs(dy)) !== 1;
      setModule(matrix, cx + dx, cy + dy, dark);
    }
  }
}

function reserveFormat(matrix: Matrix) {
  for (let i = 0; i < 9; i += 1) {
    setModule(matrix, i, 8, false);
    setModule(matrix, 8, i, false);
  }
  for (let i = 0; i < 8; i += 1) {
    setModule(matrix, matrix.size - 1 - i, 8, false);
    setModule(matrix, 8, matrix.size - 1 - i, false);
  }
  setModule(matrix, 8, matrix.size - 8, true);
}

function drawFunctionPatterns(matrix: Matrix, version: VersionInfo) {
  drawFinder(matrix, 0, 0);
  drawFinder(matrix, matrix.size - 7, 0);
  drawFinder(matrix, 0, matrix.size - 7);

  for (let i = 8; i < matrix.size - 8; i += 1) {
    setModule(matrix, i, 6, i % 2 === 0);
    setModule(matrix, 6, i, i % 2 === 0);
  }

  const aligns = ALIGNMENT[version.version] ?? [];
  for (const y of aligns) {
    for (const x of aligns) {
      if (
        (x === 6 && y === 6) ||
        (x === 6 && y === matrix.size - 7) ||
        (x === matrix.size - 7 && y === 6)
      ) {
        continue;
      }
      drawAlignment(matrix, x, y);
    }
  }

  reserveFormat(matrix);

  if (version.version >= 7) {
    const versionBits = version.version === 7 ? 0x07c94 : 0x085bc;
    for (let i = 0; i < 18; i += 1) {
      const dark = ((versionBits >>> i) & 1) === 1;
      const a = matrix.size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setModule(matrix, a, b, dark);
      setModule(matrix, b, a, dark);
    }
  }
}

function maskBit(mask: number, x: number, y: number): boolean {
  switch (mask) {
    case 0:
      return (x + y) % 2 === 0;
    case 1:
      return y % 2 === 0;
    case 2:
      return x % 3 === 0;
    case 3:
      return (x + y) % 3 === 0;
    case 4:
      return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
    case 5:
      return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6:
      return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    default:
      return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
  }
}

function placeData(matrix: Matrix, data: Uint8Array, mask: number) {
  let bitIndex = 0;
  const totalBits = data.length * 8;
  let upward = true;

  for (let x = matrix.size - 1; x > 0; x -= 2) {
    if (x === 6) x -= 1;
    for (let i = 0; i < matrix.size; i += 1) {
      const y = upward ? matrix.size - 1 - i : i;
      for (const dx of [0, -1]) {
        const xx = x + dx;
        const idx = y * matrix.size + xx;
        if (matrix.reserved[idx]) continue;
        let dark = false;
        if (bitIndex < totalBits) {
          dark = ((data[bitIndex >> 3] >>> (7 - (bitIndex & 7))) & 1) === 1;
          bitIndex += 1;
        }
        if (maskBit(mask, xx, y)) dark = !dark;
        matrix.modules[idx] = dark ? 1 : 0;
      }
    }
    upward = !upward;
  }
}

function formatBits(mask: number): number {
  const data = (ECC_M << 3) | mask;
  let bits = data << 10;
  for (let i = 14; i >= 10; i -= 1) {
    if ((bits >>> i) & 1) bits ^= 0x537 << (i - 10);
  }
  return ((data << 10) | bits) ^ 0x5412;
}

function drawFormat(matrix: Matrix, mask: number) {
  const bits = formatBits(mask);
  const put = (x: number, y: number, i: number) => {
    setModule(matrix, x, y, ((bits >>> i) & 1) === 1);
  };

  for (let i = 0; i <= 5; i += 1) put(8, i, i);
  put(8, 7, 6);
  put(8, 8, 7);
  put(7, 8, 8);
  for (let i = 9; i <= 14; i += 1) put(14 - i, 8, i);

  for (let i = 0; i <= 7; i += 1) put(matrix.size - 1 - i, 8, i);
  for (let i = 8; i <= 14; i += 1) put(8, matrix.size - 15 + i, i);
}

function penalty(matrix: Matrix): number {
  const size = matrix.size;
  const at = (x: number, y: number) => matrix.modules[y * size + x];
  let score = 0;

  for (let y = 0; y < size; y += 1) {
    let run = 1;
    for (let x = 1; x < size; x += 1) {
      if (at(x, y) === at(x - 1, y)) run += 1;
      else {
        if (run >= 5) score += run - 2;
        run = 1;
      }
    }
    if (run >= 5) score += run - 2;
  }
  for (let x = 0; x < size; x += 1) {
    let run = 1;
    for (let y = 1; y < size; y += 1) {
      if (at(x, y) === at(x, y - 1)) run += 1;
      else {
        if (run >= 5) score += run - 2;
        run = 1;
      }
    }
    if (run >= 5) score += run - 2;
  }

  for (let y = 0; y < size - 1; y += 1) {
    for (let x = 0; x < size - 1; x += 1) {
      const v = at(x, y);
      if (v === at(x + 1, y) && v === at(x, y + 1) && v === at(x + 1, y + 1)) {
        score += 3;
      }
    }
  }

  return score;
}

function buildMatrix(text: string): Matrix {
  const version = chooseVersion(new TextEncoder().encode(text).length);
  const data = interleave(encodeData(text, version), version);

  let best: Matrix | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let mask = 0; mask < 8; mask += 1) {
    const matrix = createMatrix(version.size);
    drawFunctionPatterns(matrix, version);
    placeData(matrix, data, mask);
    drawFormat(matrix, mask);
    const score = penalty(matrix);
    if (score < bestScore) {
      best = matrix;
      bestScore = score;
    }
  }

  if (!best) throw new Error('Could not build QR matrix.');
  return best;
}

export function qrSvg(text: string, size = 192): string {
  const matrix = buildMatrix(text);
  const quiet = 4;
  const dim = matrix.size + quiet * 2;
  const cells: string[] = [];

  for (let y = 0; y < matrix.size; y += 1) {
    for (let x = 0; x < matrix.size; x += 1) {
      if (matrix.modules[y * matrix.size + x]) {
        cells.push(`M${x + quiet} ${y + quiet}h1v1h-1z`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${size}" height="${size}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="${cells.join('')}"/></svg>`;
}
