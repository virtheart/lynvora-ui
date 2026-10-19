/**
 * QR 码编码器（ISO/IEC 18004），零依赖。
 *
 * <p>本站只有一个用途：把 App 下载落地页的地址编成二维码画在首页。小程序码是后台上传的
 * 微信/抖音官方图片，不走这里。因此只实现字节模式（UTF-8），版本 1-40 自动选择，
 * 纠错等级 L/M/Q/H 可选——URL 再长也够用。
 *
 * <p>算法是标准的那套：位流打包 → 分块 Reed-Solomon → 交织 → 功能图案 → 数据之字填充 →
 * 8 种掩码按惩罚分选最优 → 格式/版本信息。块结构表与 Python 的 segno / qrcode 两个库
 * 逐版本核对过；成品矩阵在「同版本、同等级、同掩码」下与 python-qrcode 完全一致
 * （42 个用例覆盖 v1–v40 × L/M/Q/H，另用 OpenCV 解码器抽查过可读性）。
 */

/** 纠错等级 */
export type QrEcl = "L" | "M" | "Q" | "H";

const ECL_INDEX: Record<QrEcl, number> = { L: 0, M: 1, Q: 2, H: 3 };

/** 每块纠错码字数：[等级][版本-1] */
const ECC_CODEWORDS_PER_BLOCK: readonly number[][] = [
  // L
  [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  // M
  [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  // Q
  [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  // H
  [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
];

/** 纠错块数：[等级][版本-1] */
const NUM_EC_BLOCKS: readonly number[][] = [
  // L
  [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  // M
  [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  // Q
  [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  // H
  [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
];

const MIN_VERSION = 1;
const MAX_VERSION = 40;

/** GF(256) 乘法，模本原多项式 x^8 + x^4 + x^3 + x^2 + 1（0x11D） */
function gfMul(x: number, y: number): number {
  let a = x & 0xff;
  let b = y & 0xff;
  let product = 0;
  while (b !== 0) {
    if (b & 1) product ^= a;
    b >>= 1;
    a <<= 1;
    if (a & 0x100) a ^= 0x11d;
  }
  return product & 0xff;
}

/**
 * RS 生成多项式 g(x) = ∏(x - α^i)，i = 0..degree-1。
 * 返回完整系数（含首项 1），高次在前。
 */
function rsGenerator(degree: number): number[] {
  let poly = [1];
  let root = 1;
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j]; // × x
      next[j + 1] ^= gfMul(poly[j], root); // × α^i
    }
    poly = next;
    root = gfMul(root, 2);
  }
  return poly;
}

/** data 除以首一多项式 divisor 的余式；divisor 高次在前且 divisor[0] === 1 */
function rsRemainder(data: readonly number[], divisor: readonly number[]): number[] {
  const deg = divisor.length - 1;
  // 消息后补 deg 个零，然后按高位到低位逐位消除（GF(2) 长除法）
  const msg = [...data, ...new Array<number>(deg).fill(0)];
  for (let i = 0; i <= msg.length - divisor.length; i++) {
    const coef = msg[i];
    if (coef === 0) continue;
    for (let j = 0; j < divisor.length; j++) msg[i + j] ^= gfMul(divisor[j], coef);
  }
  return msg.slice(msg.length - deg);
}

/** 数据 + 纠错码字按块数交织后的完整码流（标准的分组交织，短块少一个数据码字） */
function addEccAndInterleave(data: readonly number[], version: number, ecl: QrEcl): number[] {
  const level = ECL_INDEX[ecl];
  const numBlocks = NUM_EC_BLOCKS[level][version - 1];
  const blockEccLen = ECC_CODEWORDS_PER_BLOCK[level][version - 1];
  const totalCodewords = numRawDataModules(version) >> 3;
  const numShortBlocks = numBlocks - (totalCodewords % numBlocks);
  const shortBlockLen = Math.floor(totalCodewords / numBlocks);
  const divisor = rsGenerator(blockEccLen);

  const blocks: number[][] = [];
  let cursor = 0;
  for (let i = 0; i < numBlocks; i++) {
    const dataLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
    const blockData = data.slice(cursor, cursor + dataLen);
    cursor += dataLen;
    // 块布局：[数据…, 占位(仅短块), 纠错…]，总长 shortBlockLen + 1。
    // 占位是交织算法的内部表示，最终不进码流（下面按列跳过）。
    const block = new Array<number>(shortBlockLen + 1).fill(0);
    for (let k = 0; k < blockData.length; k++) block[k] = blockData[k];
    const ecc = rsRemainder(blockData, divisor);
    for (let k = 0; k < ecc.length; k++) block[block.length - blockEccLen + k] = ecc[k];
    blocks.push(block);
  }

  const result: number[] = [];
  for (let i = 0; i < shortBlockLen + 1; i++) {
    for (let j = 0; j < blocks.length; j++) {
      // 跳过短块的占位码字
      if (i === shortBlockLen - blockEccLen && j < numShortBlocks) continue;
      result.push(blocks[j][i]);
    }
  }
  return result;
}

/** 该版本可用于数据的模块位数（含余数位） */
function numRawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

/** 该版本该等级的数据码字数 */
function numDataCodewords(version: number, ecl: QrEcl): number {
  const level = ECL_INDEX[ecl];
  return (numRawDataModules(version) >> 3)
    - ECC_CODEWORDS_PER_BLOCK[level][version - 1] * NUM_EC_BLOCKS[level][version - 1];
}

/** 字节模式容量（字节数） */
function byteCapacity(version: number, ecl: QrEcl): number {
  const countBits = version <= 9 ? 8 : 16;
  return (numDataCodewords(version, ecl) * 8 - 4 - countBits) >> 3;
}

function pickVersion(byteLength: number, ecl: QrEcl): number {
  for (let version = MIN_VERSION; version <= MAX_VERSION; version++) {
    if (byteCapacity(version, ecl) >= byteLength) return version;
  }
  throw new Error(`内容太长（${byteLength} 字节），QR 码最大容量为 ${byteCapacity(MAX_VERSION, ecl)} 字节`);
}

/** 位流追加：value 的低 count 位，高位在前 */
function appendBits(bits: number[], value: number, count: number): void {
  for (let i = count - 1; i >= 0; i--) bits.push((value >>> i) & 1);
}

/**
 * 画全部功能图案（定位/分隔/计时/校正/暗模块/格式信息位/版本信息位）。
 * 返回 [fn, modules]：fn 标记「是不是功能位」（数据填充与掩码都要跳过），
 * modules 是功能位的值（格式信息位先留 false，选完掩码再写）。
 */
function buildFunctionPatterns(version: number, size: number): [boolean[][], boolean[][]] {
  const fn: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const modules: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));

  const mark = (x: number, y: number, dark: boolean) => {
    if (x >= 0 && x < size && y >= 0 && y < size) {
      fn[y][x] = true;
      modules[y][x] = dark;
    }
  };

  // 三个定位图案 + 分隔线（9×9 范围内，切比雪夫距离 2/4 为亮）
  const centers: [number, number][] = [[3, 3], [size - 4, 3], [3, size - 4]];
  for (const [cx, cy] of centers) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        mark(cx + dx, cy + dy, dist !== 2 && dist !== 4);
      }
    }
  }

  // 计时图案：两个定位图案之间（跳过定位图案区域）
  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0;
    mark(i, 6, dark);
    mark(6, i, dark);
  }

  // 校正图案：位置表由版本推算，跳过三个定位角（(6,6)、(6,size-7)、(size-7,6)）。
  // 注意别多跳 (size-7, size-7)——右下角的定位图案在 (size-4, 3)，不挡那里
  const positions = alignmentPositions(version);
  for (const cy of positions) {
    for (const cx of positions) {
      const nearFinder =
        (cx === 6 && cy === 6) || (cx === 6 && cy === size - 7) || (cx === size - 7 && cy === 6);
      if (nearFinder) continue;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          mark(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
  }

  // 格式信息位置：先占位（值选完掩码再写）。
  // 第 6 行/列是计时图案，上面已经画过——占位不能拿 false 覆盖它，
  // 那两个重叠模块（(8,6) 与 (6,8)）的归属是计时图案。
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) mark(8, i, false);
    if (i !== 6) mark(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    mark(size - 1 - i, 8, false);
    mark(8, size - 1 - i, false);
  }
  // 暗模块
  mark(8, size - 8, true);

  // 版本信息（v ≥ 7）：BCH(18,6)
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = ((bits >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      mark(a, b, bit);
      mark(b, a, bit);
    }
  }

  return [fn, modules];
}

/** 校正图案中心坐标表 */
function alignmentPositions(version: number): number[] {
  if (version === 1) return [];
  const numAlign = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.floor((version * 4 + numAlign * 2 + 1) / (numAlign * 2 - 2)) * 2;
  const result = new Array<number>(numAlign);
  result[0] = 6;
  for (let i = numAlign - 1, pos = version * 4 + 10; i > 0; i--, pos -= step) {
    result[i] = pos;
  }
  return result;
}

/** 格式信息的 2 位等级指示 */
const ECL_FORMAT_BITS: Record<QrEcl, number> = { L: 1, M: 0, Q: 3, H: 2 };

function drawFormatBits(modules: boolean[][], ecl: QrEcl, mask: number): void {
  const size = modules.length;
  const data = (ECL_FORMAT_BITS[ecl] << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const bits = ((data << 10) | rem) ^ 0x5412;

  const put = (x: number, y: number, bit: boolean) => {
    modules[y][x] = bit;
  };

  for (let i = 0; i <= 5; i++) put(8, i, ((bits >>> i) & 1) !== 0);
  put(8, 7, ((bits >>> 6) & 1) !== 0);
  put(8, 8, ((bits >>> 7) & 1) !== 0);
  put(7, 8, ((bits >>> 8) & 1) !== 0);
  for (let i = 9; i < 15; i++) put(14 - i, 8, ((bits >>> i) & 1) !== 0);

  for (let i = 0; i < 8; i++) put(size - 1 - i, 8, ((bits >>> i) & 1) !== 0);
  for (let i = 8; i < 15; i++) put(8, size - 15 + i, ((bits >>> i) & 1) !== 0);
  put(8, size - 8, true);
}

/** 掩码图案：i 为列（x），j 为行（y） */
function maskBit(mask: number, x: number, y: number): boolean {
  switch (mask) {
    case 0: return (x + y) % 2 === 0;
    case 1: return y % 2 === 0;
    case 2: return x % 3 === 0;
    case 3: return (x + y) % 3 === 0;
    case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    default: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
  }
}

const PENALTY_N2 = 3;
const PENALTY_N3 = 40;
const PENALTY_N4 = 10;

function penaltyScore(modules: boolean[][]): number {
  const size = modules.length;
  let result = 0;

  // 规则 1：行/列方向同色游程，长度 ≥5 的每段记 (长度 - 2)（即 5 连记 3，每多 1 个加 1）
  for (let y = 0; y < size; y++) result += runPenalty(modules[y]);
  for (let x = 0; x < size; x++) {
    const column: boolean[] = [];
    for (let y = 0; y < size; y++) column.push(modules[y][x]);
    result += runPenalty(column);
  }

  // 规则 2：2×2 同色块
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const c = modules[y][x];
      if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) {
        result += PENALTY_N2;
      }
    }
  }

  // 规则 3：类定位图案 1:1:3:1:1 单侧带 4 个亮模块（00001011101 / 10111010000）
  result += finderLikePenalty(modules) * PENALTY_N3;

  // 规则 4：明暗比例偏离 50% 的部分，每 5% 记 10
  let dark = 0;
  for (const row of modules) for (const c of row) if (c) dark++;
  const total = size * size;
  result += Math.floor(Math.abs(dark * 20 - total * 10) / total) * PENALTY_N4;

  return result;
}

/** 单行（或单列）的规则 1 惩罚 */
function runPenalty(line: boolean[]): number {
  let result = 0;
  let runColor = line[0];
  let runLen = 1;
  for (let i = 1; i < line.length; i++) {
    if (line[i] === runColor) {
      runLen++;
    } else {
      if (runLen >= 5) result += runLen - 2;
      runColor = line[i];
      runLen = 1;
    }
  }
  if (runLen >= 5) result += runLen - 2;
  return result;
}

/**
 * 规则 3：每行每列滑动 11 模块窗口，数类定位图案个数。
 * 两个形态：10111010000 与 00001011101（1:1:3:1:1 加单侧 4 亮模块）。
 */
function finderLikePenalty(modules: boolean[][]): number {
  const size = modules.length;
  let count = 0;
  const line = (get: (i: number) => boolean, length: number) => {
    for (let i = 0; i + 11 <= length; i++) {
      const a = get(i + 1);
      const b = get(i + 4);
      const c = get(i + 5);
      const d = get(i + 6);
      const e = get(i + 9);
      if (!a && b && !c && d && !e) {
        const dark = get(i) && get(i + 2) && get(i + 3) && !get(i + 7) && !get(i + 8) && !get(i + 10);
        const light = !get(i) && !get(i + 2) && !get(i + 3) && get(i + 7) && get(i + 8) && get(i + 10);
        if (dark || light) count++;
      }
    }
  };
  for (let y = 0; y < size; y++) {
    line((i) => modules[y][i], size);
  }
  for (let x = 0; x < size; x++) {
    line((i) => modules[i][x], size);
  }
  return count;
}

/**
 * 把文本编成 QR 码模块矩阵（不含静默区，true = 黑）。
 *
 * @param text  编码内容（UTF-8）
 * @param ecl   纠错等级，默认 M（15% 纠错，URL 场景的常规选择）
 * @returns 二维布尔数组，modules[y][x]
 */
export function encodeQrMatrix(text: string, ecl: QrEcl = "M"): boolean[][] {
  const data = new TextEncoder().encode(text);
  const version = pickVersion(data.length, ecl);
  const dataCodewords = numDataCodewords(version, ecl);

  // 位流：模式指示（0100 字节模式）+ 字符计数 + 数据 + 终结 + 填充
  const bits: number[] = [];
  appendBits(bits, 0b0100, 4);
  appendBits(bits, data.length, version <= 9 ? 8 : 16);
  for (const b of data) appendBits(bits, b, 8);
  const capacityBits = dataCodewords * 8;
  appendBits(bits, 0, Math.min(4, capacityBits - bits.length));
  appendBits(bits, 0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacityBits; pad ^= 0xec ^ 0x11) {
    appendBits(bits, pad, 8);
  }

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    codewords.push(byte);
  }

  const allCodewords = addEccAndInterleave(codewords, version, ecl);

  // 功能图案 + 数据之字填充
  const size = version * 4 + 17;
  const [fn, modules] = buildFunctionPatterns(version, size);
  let bitIndex = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; // 跳过计时列
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!fn[y][x] && bitIndex < allCodewords.length * 8) {
          modules[y][x] = ((allCodewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) !== 0;
          bitIndex++;
        }
      }
    }
  }

  // 选掩码：惩罚分最小者，平分取小编号
  let bestMask = 0;
  let bestPenalty = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!fn[y][x] && maskBit(mask, x, y)) modules[y][x] = !modules[y][x];
      }
    }
    drawFormatBits(modules, ecl, mask);
    const penalty = penaltyScore(modules);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
    }
    // 撤销掩码，进入下一个候选（格式位下一次会被覆写）
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!fn[y][x] && maskBit(mask, x, y)) modules[y][x] = !modules[y][x];
      }
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!fn[y][x] && maskBit(bestMask, x, y)) modules[y][x] = !modules[y][x];
    }
  }
  drawFormatBits(modules, ecl, bestMask);

  return modules;
}
