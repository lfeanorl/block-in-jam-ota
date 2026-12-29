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
      <linearGradient id={ids.face} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2={h}>
        <stop offset="0%" stopColor={tokens.face} />
        <stop offset="100%" stopColor={tokens.faceGradientEnd} />
      </linearGradient>
      <radialGradient id={ids.glow} cx="50%" cy="55%" r="72%">
        <stop offset="0%" stopColor="rgba(255,255,255,0.16)" />
        <stop offset="58%" stopColor="rgba(255,255,255,0)" />
        <stop offset="100%" stopColor="rgba(0,0,0,0.24)" />
      </radialGradient>
      <radialGradient id={ids.spec} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
        <stop offset="100%" stopColor="rgba(255,255,255,0)" />
      </radialGradient>
      <linearGradient
        id={ids.gloss}
        gradientUnits="userSpaceOnUse"
        x1="0"
        y1="0"
        x2={w * 0.72}
        y2={h * 0.72}
      >
        <stop offset="0%" stopColor="rgba(255,255,255,0.38)" />
        <stop offset="48%" stopColor="rgba(255,255,255,0.09)" />
        <stop offset="100%" stopColor="rgba(255,255,255,0)" />
      </linearGradient>
      <linearGradient id={ids.cheek} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={tokens.sideDepth} />
        <stop offset="100%" stopColor="rgba(8,10,16,0.78)" />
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

  return (
    <>
      <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={`url(#${ids.face})`} />
      <rect x={0} y={-depth} width={w} height={h + depth * 2} fill={`url(#${ids.glow})`} />
      <polygon
        points={`0,${-depth} ${w * 0.85},${-depth} ${w * 0.2},${h} 0,${h}`}
        fill={`url(#${ids.gloss})`}
      />
      {/* Top-left specular highlight on every exposed top-left corner cell */}
      {cells.map((c) => {
        if (cellSet.has(`${c.dx},${c.dy - 1}`) || cellSet.has(`${c.dx - 1},${c.dy}`)) return null;
        const specCx = c.dx * cellSize + inset + cellSize * 0.3;
        const specCy = c.dy * cellSize + stripYOffset + actualFaceH * 0.22;
        return (
          <ellipse
            key={`sp-${c.dx}-${c.dy}`}
            cx={specCx}
            cy={specCy}
            rx={cellSize * 0.32}
            ry={Math.max(2.5, actualFaceH * 0.14)}
            transform={`rotate(-18 ${specCx} ${specCy})`}
            fill={`url(#${ids.spec})`}
          />
        );
      })}
      {cells.map((c) => {
        if (cellSet.has(`${c.dx},${c.dy - 1}`)) return null;
        return (
          <rect
            key={`ts-${c.dx}-${c.dy}`}
            x={c.dx * cellSize + inset + radius * 0.45}
            y={c.dy * cellSize + stripYOffset + 1.2}
            width={Math.max(4, cellSize - inset * 2 - radius * 0.9)}
            height={Math.max(2, actualFaceH * 0.065)}
            rx={2}
            fill="rgba(255,255,255,0.6)"
          />
        );
      })}
      {cells.map((c) => {
        if (cellSet.has(`${c.dx},${c.dy + 1}`)) return null;
        const bx = c.dx * cellSize + inset + 2;
        const by = c.dy * cellSize + bottomYOffset - 1.4;
        return (
          <line
            key={`brim-${c.dx}-${c.dy}`}
            x1={bx}
            y1={by}
            x2={bx + Math.max(4, cellSize - inset * 2 - 4)}
            y2={by}
            stroke="rgba(0,0,0,0.26)"
            strokeWidth={1.5}
          />
        );
      })}
    </>
  );
}
