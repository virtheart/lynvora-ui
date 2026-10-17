// 未同意协议时展示的装饰性码图：形状像二维码，但明确不可扫（父级施加模糊与遮罩）。
// 图案由固定种子算出，服务端与客户端算的是同一张，避免 hydration 对不上。
const SIZE = 25;
const QUIET = 2;

function modules(): boolean[][] {
  let seed = 0x19e8;
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };

  const grid = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => next() > 0.52),
  );

  const finder = (row: number, col: number) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const edge = r === 0 || r === 6 || c === 0 || c === 6;
        const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[row + r][col + c] = edge || core;
      }
    }
    for (let i = -1; i < 8; i += 1) {
      const clear = (r: number, c: number) => {
        if (grid[r]?.[c] !== undefined) grid[r][c] = false;
      };
      clear(row - 1, col + i);
      clear(row + 7, col + i);
      clear(row + i, col - 1);
      clear(row + i, col + 7);
    }
  };

  finder(0, 0);
  finder(0, SIZE - 7);
  finder(SIZE - 7, 0);
  return grid;
}

const GRID = modules();

export default function QrPlaceholder({ size = 240 }: { size?: number }) {
  const side = SIZE + QUIET * 2;

  return (
    <svg
      viewBox={`0 0 ${side} ${side}`}
      width={size}
      height={size}
      aria-hidden="true"
      shapeRendering="crispEdges"
      className="blur-[7px]"
    >
      <rect width={side} height={side} fill="#fff" />
      {GRID.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={c + QUIET}
              y={r + QUIET}
              width={1}
              height={1}
              fill="#0b0b12"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}
