// BLOCK IN JAM — Shared 2.5D layered acrylic block primitives (zero hooks, GPU-friendly)
import type { BlockColorTokens, ThemeDefinition } from '../../core/ThemeConfig';

export interface MergedRectSpec {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

export function buildMergedCellRects(
  cells: ReadonlyArray<{ dx: number; dy: number }>,
  cellSize: number,
  inset: number,
  radius: number,
  offsetY = 0,
  cellH?: number,
  topYOverride?: number
): MergedRectSpec[] {
  const cellSet = new Set(cells.map((c) => `${c.dx},${c.dy}`));
  const sW = cellSize - inset * 2;
  const topY = topYOverride ?? inset;
  const sH = cellH ?? sW;
  const rects: MergedRectSpec[] = [];

  for (const c of cells) {
    const x = c.dx * cellSize + inset;
    const y = c.dy * cellSize + topY + offsetY;
    rects.push({ key: `c-${c.dx}-${c.dy}`, x, y, w: sW, h: sH, r: radius });

    const hasR = cellSet.has(`${c.dx + 1},${c.dy}`);
    const hasD = cellSet.has(`${c.dx},${c.dy + 1}`);
    const hasDR = cellSet.has(`${c.dx + 1},${c.dy + 1}`);

    if (hasR) {
      rects.push({
        key: `br-${c.dx}-${c.dy}`,
        x: x + sW / 2,
        y,
        w: cellSize,
        h: sH,
        r: 0,
      });
    }
    if (hasD) {
      rects.push({
        key: `bb-${c.dx}-${c.dy}`,
        x,
        y: y + sH / 2,
        w: sW,
        h: cellSize,
        r: 0,
      });
    }
    if (hasR && hasD && hasDR) {
      rects.push({
        key: `bq-${c.dx}-${c.dy}`,
        x: x + sW / 2,
        y: y + sH / 2,
        w: cellSize,
        h: cellSize,
        r: 0,
      });
    }
  }
  return rects;
}

export interface AcrylicIds {
  face: string;
  glow: string;
  spec: string;
  gloss: string;
  cheek: string;
}

export function acrylicIds(uid: string): AcrylicIds {
  return {
    face: `ta-face-${uid}`,
    glow: `ta-glow-${uid}`,
    spec: `ta-spec-${uid}`,
    gloss: `ta-gloss-${uid}`,
    cheek: `ta-cheek-${uid}`,
  };
}

export function contourColor(theme: ThemeDefinition): string {
  return theme.isDark ? 'rgba(4,8,16,0.92)' : 'rgba(18,22,30,0.62)';
}

export function AcrylicDefs({
  uid,
  w,
  h,
  tokens,
}: {
  uid: string;
  w: number;
  h: number;
  tokens: BlockColorTokens;
}) {
  const ids = acrylicIds(uid);
  return (
    <>
      {/* Sculpted 3-stop satin acrylic body gradient */}
      <linearGradient id={ids.face} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w * 0.25} y2={h}>
        <stop offset="0%" stopColor={tokens.face} />
        <stop offset="56%" stopColor={tokens.face} />
        <stop offset="100%" stopColor={tokens.faceGradientEnd} />
      </linearGradient>
      {/* Subtle satin inner cushion glow */}
      <radialGradient id={ids.glow} cx="42%" cy="28%" r="78%">
        <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
        <stop offset="52%" stopColor="rgba(255,255,255,0.03)" />
        <stop offset="100%" stopColor="rgba(0,0,0,0.18)" />
      </radialGradient>
      {/* Soft top-edge sheen (no harsh glare) */}
      <linearGradient
        id={ids.gloss}
        gradientUnits="userSpaceOnUse"
        x1="0"
        y1="0"
        x2="0"
        y2={Math.max(12, h * 0.42)}
      >
        <stop offset="0%" stopColor="rgba(255,255,255,0.24)" />
        <stop offset="100%" stopColor="rgba(255,255,255,0)" />
      </linearGradient>
      {/* Subtle micro-grain specular spot */}
      <radialGradient id={ids.spec} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
        <stop offset="100%" stopColor="rgba(255,255,255,0)" />
      </radialGradient>
      {/* Rich multi-tone molded 3D cheek bevel */}
      <linearGradient id={ids.cheek} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={tokens.sideDepth} />
        <stop offset="68%" stopColor="rgba(10,14,22,0.55)" />
        <stop offset="100%" stopColor="rgba(6,8,14,0.82)" />
      </linearGradient>
    </>
  );
}

export function AcrylicBase({
  bodyRects,
  depthRects,
  depth,
  sideFill,
  cheekId,
  contour,
  settling = false,
  isDragging = false,
  shadowOffset,
}: {
  bodyRects: MergedRectSpec[];
  depthRects: MergedRectSpec[];
  depth: number;
  sideFill: string;
  cheekId: string;
  contour: string;
  settling?: boolean;
  isDragging?: boolean;
  shadowOffset?: number;
}) {
  const contactY = shadowOffset ?? Math.max(1.5, depth * 0.35);
  return (
    <g>
      {settling && (
        <g className="ta-settle-glow" pointerEvents="none">
          {depthRects.map((r) => (
            <rect
              key={`sg-d-${r.key}`}
              x={r.x}
              y={r.y}
              width={r.w}
              height={r.h}
              rx={r.r}
              ry={r.r}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={5.5}
              strokeLinejoin="round"
            />
          ))}
          {bodyRects.map((r) => (
            <rect
              key={`sg-b-${r.key}`}
              x={r.x}
              y={r.y}
              width={r.w}
              height={r.h}
              rx={r.r}
              ry={r.r}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={5.5}
              strokeLinejoin="round"
            />
          ))}
        </g>
      )}

      {/* Grounded contact shadow (hidden when lifted/dragging) */}
      {!isDragging && (
        <g pointerEvents="none">
          {depthRects.map((r) => (
            <rect
              key={`cs-${r.key}`}
              x={r.x}
              y={r.y + contactY}
              width={r.w}
              height={r.h}
              rx={r.r}
              ry={r.r}
              fill="rgba(0,0,0,0.2)"
            />
          ))}
        </g>
      )}

      {/* Union contour pass — drawn before cheek/face fills so only outer silhouette shows */}
      <g pointerEvents="none">
        {depthRects.map((r) => (
          <rect
            key={`co-d-${r.key}`}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            rx={r.r}
            ry={r.r}
            fill={contour}
            stroke={contour}
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
        ))}
        {bodyRects.map((r) => (
          <rect
            key={`co-b-${r.key}`}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            rx={r.r}
            ry={r.r}
            fill={contour}
            stroke={contour}
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
        ))}
      </g>

      {/* 2.5D extruded bevel cheek */}
      <g>
        {depthRects.map((r) => (
          <rect
            key={`d-${r.key}`}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            rx={r.r}
            ry={r.r}
            fill={sideFill}
          />
        ))}
        {depthRects.map((r) => (
          <rect
            key={`ds-${r.key}`}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            rx={r.r}
            ry={r.r}
            fill={`url(#${cheekId})`}
            opacity={0.55}
          />
        ))}
      </g>
    </g>
  );
}

function buildHorizontalEdgeRuns(
  cells: ReadonlyArray<{ dx: number; dy: number }>,
  cellSet: Set<string>,
  side: 'top' | 'bottom'
): Array<{ row: number; startDx: number; endDx: number }> {
  const byRow = new Map<number, number[]>();
  for (const c of cells) {
    const neighborKey = side === 'top' ? `${c.dx},${c.dy - 1}` : `${c.dx},${c.dy + 1}`;
    if (cellSet.has(neighborKey)) continue;
    const list = byRow.get(c.dy);
    if (list) list.push(c.dx);
    else byRow.set(c.dy, [c.dx]);
  }
  const runs: Array<{ row: number; startDx: number; endDx: number }> = [];
  for (const [row, cols] of byRow.entries()) {
    cols.sort((a, b) => a - b);
    let start = cols[0];
    let prev = cols[0];
    for (let i = 1; i < cols.length; i++) {
      if (cols[i] === prev + 1) {
        prev = cols[i];
      } else {
        runs.push({ row, startDx: start, endDx: prev });
        start = cols[i];
        prev = cols[i];
      }
    }
    runs.push({ row, startDx: start, endDx: prev });
  }
  return runs;
}

export function AcrylicFace({
  ids,
  w,
  h,
  depth,
  cells,
  cellSet,
  cellSize,
  inset,
  radius,
  topOffsetY,
  faceH,
  topY,
}: {
  ids: AcrylicIds;
  w: number;
  h: number;
  depth: number;
  cells: ReadonlyArray<{ dx: number; dy: number }>;
  cellSet: Set<string>;
  cellSize: number;
  inset: number;
  radius: number;
  topOffsetY: number;
  faceH?: number;
  topY?: number;
}) {
  const actualTopY = topY ?? inset + topOffsetY;
  const actualFaceH = faceH ?? cellSize - inset * 2;
  const stripYOffset = topY !== undefined ? actualTopY : inset + topOffsetY;
  const bottomYOffset = topY !== undefined ? actualTopY + actualFaceH : cellSize - inset + topOffsetY;
  const topRuns = buildHorizontalEdgeRuns(cells, cellSet, 'top');
  const bottomRuns = buildHorizontalEdgeRuns(cells, cellSet, 'bottom');

  return (
    <>
      {/* Unified satin-acrylic fill (zero internal seams) */}
      <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={`url(#${ids.face})`} />
      <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={`url(#${ids.glow})`} />
      {/* Subtle overhead ambient satin sheen */}
      <rect x={0} y={-depth} width={w} height={Math.max(12, h * 0.42)} fill={`url(#${ids.gloss})`} />
      {/* Contiguous specular top rim light across merged horizontal spans */}
      {topRuns.map((run) => {
        const hasLeftOpen = !cellSet.has(`${run.startDx - 1},${run.row}`);
        const hasRightOpen = !cellSet.has(`${run.endDx + 1},${run.row}`);
        const x0 = run.startDx * cellSize + inset + (hasLeftOpen ? radius * 0.48 : 0);
        const x1 = (run.endDx + 1) * cellSize - inset - (hasRightOpen ? radius * 0.48 : 0);
        const runW = Math.max(4, x1 - x0);
        return (
          <g key={`tr-${run.row}-${run.startDx}`}>
            <rect
              x={x0}
              y={run.row * cellSize + stripYOffset + 1.1}
              width={runW}
              height={Math.max(2, actualFaceH * 0.085)}
              rx={Math.max(1.2, radius * 0.2)}
              fill="rgba(255,255,255,0.46)"
            />
            <rect
              x={x0 + 1}
              y={run.row * cellSize + stripYOffset + 0.5}
              width={Math.max(2, runW - 2)}
              height={1}
              rx={0.5}
              fill="rgba(255,255,255,0.72)"
            />
          </g>
        );
      })}
      {/* Contiguous bottom ambient occlusion chamfer across merged horizontal spans */}
      {bottomRuns.map((run) => {
        const hasLeftOpen = !cellSet.has(`${run.startDx - 1},${run.row}`);
        const hasRightOpen = !cellSet.has(`${run.endDx + 1},${run.row}`);
        const x0 = run.startDx * cellSize + inset + (hasLeftOpen ? radius * 0.35 : 0);
        const x1 = (run.endDx + 1) * cellSize - inset - (hasRightOpen ? radius * 0.35 : 0);
        const by = run.row * cellSize + bottomYOffset - 1.5;
        return (
          <line
            key={`br-${run.row}-${run.startDx}`}
            x1={x0}
            y1={by}
            x2={Math.max(x0 + 2, x1)}
            y2={by}
            stroke="rgba(0,0,0,0.28)"
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        );
      })}
      {/* Subtle satin micro-reflection dot on top-most left exposed corner only */}
      {cells.map((c) => {
        if (cellSet.has(`${c.dx},${c.dy - 1}`) || cellSet.has(`${c.dx - 1},${c.dy}`)) return null;
        const specCx = c.dx * cellSize + inset + Math.max(7, radius * 0.9);
        const specCy = c.dy * cellSize + stripYOffset + Math.max(6, actualFaceH * 0.2);
        return (
          <ellipse
            key={`sp-${c.dx}-${c.dy}`}
            cx={specCx}
            cy={specCy}
            rx={Math.max(4, cellSize * 0.16)}
            ry={Math.max(2, actualFaceH * 0.08)}
            transform={`rotate(-16 ${specCx} ${specCy})`}
            fill={`url(#${ids.spec})`}
          />
        );
      })}
    </>
  );
}
