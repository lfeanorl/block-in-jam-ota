// BLOCK IN JAM — Endless & arcade 2.5D acrylic block renderer
import type { ThemeDefinition } from '../../core/ThemeConfig';
import type { BlockSkinId } from '../../core/CosmeticRegistry';
import type { EndlessPiece } from '../../core/EndlessEngine';
import {
  BlockSkinDefs,
  BlockSkinOverlay,
  getSkinCornerRadius,
} from '../visuals/BlockSkinOverlay';
import {
  AcrylicBase,
  AcrylicDefs,
  AcrylicFace,
  acrylicIds,
  buildMergedCellRects,
  contourColor,
} from '../art/AcrylicLayers';
import {
  IceArt,
  LightningArt,
  PrismArt,
  RiskCounterArt,
  TitaniumPlate,
} from '../art/BlockArt';

export interface EndlessPieceRenderOpts {
  distinctOutline?: boolean;
  riskCountdown?: number;
  petrifiedTurns?: number;
  specialKind?: 'lightning' | 'prism';
  settling?: boolean;
}

export function renderEndlessPieceSvg(
  piece: Pick<EndlessPiece, 'id' | 'cells' | 'width' | 'height' | 'colorKey' | 'axisLock' | 'iceCount'>,
  cellSize: number,
  theme: ThemeDefinition,
  skinId: BlockSkinId,
  isDragging = false,
  opts?: EndlessPieceRenderOpts
) {
  const tokens = theme.blocks[piece.colorKey];
  const cellSet = new Set(piece.cells.map((c) => `${c.dx},${c.dy}`));
  const distinctOutline = Boolean(opts?.distinctOutline);
  const riskCountdown = opts?.riskCountdown ?? 0;
  const petrifiedTurns = opts?.petrifiedTurns ?? 0;
  const specialKind = opts?.specialKind;
  const isPetrified = petrifiedTurns > 0;
  const isPrism = specialKind === 'prism';
  const isLightning = specialKind === 'lightning';
  const inset = distinctOutline
    ? Math.max(2.6, cellSize * 0.085)
    : Math.max(1.5, cellSize * 0.055);
  const r = getSkinCornerRadius(skinId, cellSize, 0.2, 5);
  const bevelH = Math.max(3.5, Math.min(5.5, Math.round(cellSize * 0.125)));
  const shadowH = 2;
  const topY = Math.max(1.5, inset * 0.65);
  const faceH = Math.max(8, cellSize - topY - bevelH - shadowH);
  const depth = bevelH;
  const w = piece.width * cellSize;
  const h = piece.height * cellSize;
  const topOffsetY = topY + faceH / 2 - cellSize / 2;
  const uid = piece.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `ep-clip-${uid}`;
  const railId = `ep-rail-${uid}`;
  const prismId = `ep-prism-${uid}`;
  const aIds = acrylicIds(`e-${uid}`);

  const bodyRects = buildMergedCellRects(piece.cells, cellSize, inset, r, 0, faceH, topY);
  const depthRects = buildMergedCellRects(piece.cells, cellSize, inset, r, bevelH, faceH, topY);

  const avgX = piece.cells.reduce((s, c) => s + c.dx + 0.5, 0) / piece.cells.length;
  const avgY = piece.cells.reduce((s, c) => s + c.dy + 0.5, 0) / piece.cells.length;
  let anchor = piece.cells[0];
  let bestDist = Infinity;
  for (const c of piece.cells) {
    const d = Math.hypot(c.dx + 0.5 - avgX, c.dy + 0.5 - avgY);
    if (d < bestDist) {
      bestDist = d;
      anchor = c;
    }
  }
  const ax = anchor.dx * cellSize + cellSize / 2;
  const ay = anchor.dy * cellSize + cellSize / 2 + topOffsetY;
  const sideFill = isPetrified ? '#1E293B' : isPrism ? '#5B21B6' : tokens.sideDepth;

  return (
    <svg
      data-block-skin={skinId}
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{
        display: 'block',
        overflow: 'visible',
        transform: isDragging ? 'scale(1.03) translateY(-2.5px)' : 'scale(1)',
        transition: 'transform 110ms cubic-bezier(0.22, 1, 0.36, 1)',
        filter: isDragging ? 'drop-shadow(0 12px 14px rgba(10,14,22,0.34))' : 'none',
        pointerEvents: 'none',
      }}
    >
      <defs>
        <clipPath id={clipId}>
          {bodyRects.map((rc) => (
            <rect key={`cp-${rc.key}`} x={rc.x} y={rc.y} width={rc.w} height={rc.h} rx={rc.r} ry={rc.r} />
          ))}
        </clipPath>
        <AcrylicDefs uid={`e-${uid}`} w={w} h={h} tokens={tokens} />
        {piece.axisLock && (
          <linearGradient id={railId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="50%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        )}
        {isPrism && (
          <linearGradient id={prismId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2={h}>
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="30%" stopColor="#A78BFA" />
            <stop offset="60%" stopColor="#F472B6" />
            <stop offset="85%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
        )}
        <BlockSkinDefs skinId={skinId} uniqueId={`e-${uid}`} width={w} height={h} />
      </defs>

      <AcrylicBase
        bodyRects={bodyRects}
        depthRects={depthRects}
        depth={depth}
        sideFill={sideFill}
        cheekId={aIds.cheek}
        contour={contourColor(theme)}
        settling={opts?.settling}
        isDragging={isDragging}
        shadowOffset={shadowH}
      />

      <g clipPath={`url(#${clipId})`}>
        {!isPetrified && (
          <AcrylicFace
            ids={aIds}
            w={w}
            h={h}
            depth={depth}
            cells={piece.cells}
            cellSet={cellSet}
            cellSize={cellSize}
            inset={inset}
            radius={r}
            topOffsetY={topOffsetY}
            faceH={faceH}
            topY={topY}
          />
        )}

        {isPrism && (
          <rect
            x={0}
            y={-depth}
            width={w}
            height={h + depth * 2}
            fill={`url(#${prismId})`}
            opacity={0.92}
          />
        )}

        {!isPetrified && (
          <BlockSkinOverlay
            skinId={skinId}
            cells={piece.cells}
            cellSize={cellSize}
            inset={inset}
            width={w}
            height={h}
            depth={depth}
            topOffsetY={topOffsetY}
            uniqueId={`e-${uid}`}
          />
        )}
      </g>

      {isPetrified && (
        <TitaniumPlate
          uid={uid}
          clipId={clipId}
          w={w}
          h={h}
          depth={depth}
          cells={piece.cells}
          cellSize={cellSize}
          inset={inset}
          topOffsetY={topOffsetY}
          ax={ax}
          ay={ay}
          turns={petrifiedTurns}
        />
      )}

      {!piece.axisLock && !isPetrified && !isLightning && !isPrism && riskCountdown <= 0 &&
        piece.cells.map((c) => (
          <circle
            key={`dim-${c.dx}-${c.dy}`}
            cx={c.dx * cellSize + cellSize / 2}
            cy={c.dy * cellSize + cellSize / 2 + topOffsetY}
            r={Math.max(2.2, cellSize * 0.11)}
            fill={tokens.innerRecess}
          />
        ))}

      {isLightning && (
        <LightningArt
          uid={uid}
          clipId={clipId}
          w={w}
          h={h}
          cx={ax}
          cy={ay}
          cellSize={cellSize}
          inset={inset}
          topOffsetY={topOffsetY}
        />
      )}

      {isPrism && (
        <PrismArt
          uid={uid}
          clipId={clipId}
          w={w}
          h={h}
          cx={ax}
          cy={ay}
          cellSize={cellSize}
          depth={depth}
        />
      )}

      {riskCountdown > 0 && !isPetrified && (
        <RiskCounterArt uid={uid} cx={ax} cy={ay} cellSize={cellSize} count={riskCountdown} />
      )}

      {piece.axisLock && (() => {
        const horiz = piece.axisLock === 'horizontal';
        const gw = horiz ? Math.max(20, cellSize * 0.72) : Math.max(10, cellSize * 0.36);
        const gh = horiz ? Math.max(10, cellSize * 0.36) : Math.max(20, cellSize * 0.72);
        return (
          <g>
            <rect
              x={ax - gw / 2}
              y={ay - gh / 2}
              width={gw}
              height={gh}
              rx={Math.min(gw, gh) / 2}
              fill={`url(#${railId})`}
              stroke="rgba(15,23,42,0.5)"
              strokeWidth={0.8}
            />
            <rect
              x={ax - gw / 2 + 1.2}
              y={ay - gh / 2 + 1.2}
              width={gw - 2.4}
              height={gh - 2.4}
              rx={Math.min(gw, gh) / 2}
              fill={theme.mechanics.railChannel}
            />
            <text
              x={ax}
              y={ay + 4}
              textAnchor="middle"
              fontSize={Math.max(11, cellSize * 0.4)}
              fontWeight={900}
              fill="#FFFFFF"
            >
              {horiz ? '↔' : '↕'}
            </text>
          </g>
        );
      })()}

      {(piece.iceCount ?? 0) > 0 && (
        <IceArt
          uid={`e-${uid}`}
          clipId={clipId}
          w={w}
          h={h}
          depth={depth}
          topOffsetY={topOffsetY}
          cx={ax}
          cy={ay}
          cellSize={cellSize}
          inset={inset}
          iceCount={piece.iceCount ?? 0}
          mechanics={theme.mechanics}
          compact
          cells={piece.cells}
        />
      )}
    </svg>
  );
}

export function renderMiniShape(
  cells: ReadonlyArray<{ dx: number; dy: number }>,
  wCells: number,
  hCells: number,
  maxPx: number,
  fill: string
) {
  const maxDim = Math.max(wCells, hCells);
  const c = maxPx / maxDim;
  const gap = Math.max(0.8, c * 0.14);
  const ox = (maxPx - wCells * c) / 2;
  const oy = (maxPx - hCells * c) / 2;
  return (
    <svg width={maxPx} height={maxPx} viewBox={`0 0 ${maxPx} ${maxPx}`} style={{ display: 'block', pointerEvents: 'none' }} aria-hidden="true">
      {cells.map((cell, i) => (
        <rect
          key={i}
          x={ox + cell.dx * c + gap / 2}
          y={oy + cell.dy * c + gap / 2}
          width={Math.max(1.6, c - gap)}
          height={Math.max(1.6, c - gap)}
          rx={Math.max(1, c * 0.25)}
          fill={fill}
          stroke="rgba(255,255,255,0.6)"
          strokeWidth={0.6}
        />
      ))}
    </svg>
  );
}
