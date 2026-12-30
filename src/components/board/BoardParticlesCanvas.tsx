import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { Wall } from '../../core/types';

export interface GateBurstOptions {
  x: number;
  y: number;
  color: string;
  wall: Wall;
  count?: number;
}

export interface BumpSparksOptions {
  x: number;
  y: number;
  color: string;
  axis: 'x' | 'y';
}

export interface WinCelebrationOptions {
  width: number;
  height: number;
  colors: ReadonlyArray<string>;
}

export interface BoardParticlesHandle {
  emitGateBurst: (opts: GateBurstOptions) => void;
  emitBumpSparks: (opts: BumpSparksOptions) => void;
  emitWinCelebration: (opts: WinCelebrationOptions) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  rot: number;
  vRot: number;
  shape: 'circle' | 'spark' | 'confetti';
}

interface RingWave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

const MAX_PARTICLES = 120;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const BoardParticlesCanvas = forwardRef<
  BoardParticlesHandle,
  { width: number; height: number }
>(function BoardParticlesCanvas({ width, height }, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const ringsRef = useRef<RingWave[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);

  const ensureLoop = () => {
    if (rafRef.current !== null || prefersReducedMotion()) return;
    lastTsRef.current = performance.now();

    const step = (ts: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = null;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.008, (ts - lastTsRef.current) / 1000));
      lastTsRef.current = ts;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const rings = ringsRef.current;
      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.life += dt;
        const p = Math.min(1, ring.life / ring.maxLife);
        if (p >= 1) {
          rings.splice(i, 1);
          continue;
        }
        const ease = 1 - Math.pow(1 - p, 3);
        const radius = ring.r + (ring.maxR - ring.r) * ease;
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = Math.max(1, ring.lineWidth * (1 - p * 0.7));
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.vy += pt.gravity * dt;
        pt.vx *= 0.965;
        pt.vy *= 0.965;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.vRot * dt;

        const t = pt.life / pt.maxLife;
        const alpha = (1 - t * t) * pt.alpha;

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;

        if (pt.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, pt.size * (1 - t * 0.45), 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.shape === 'spark') {
          const len = pt.size * 2.2 * (1 - t * 0.4);
          const thick = Math.max(1.2, pt.size * 0.72);
          ctx.fillRect(-len / 2, -thick / 2, len, thick);
        } else {
          ctx.fillRect(-pt.size / 2, -pt.size * 0.75, pt.size, pt.size * 1.5);
        }
        ctx.restore();
      }

      if (particles.length > 0 || rings.length > 0) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, width, height);
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  useImperativeHandle(ref, () => ({
    emitGateBurst({ x, y, color, wall, count = 16 }) {
      if (prefersReducedMotion()) return;
      const baseAngle =
        wall === 'top'
          ? Math.PI / 2
          : wall === 'bottom'
            ? -Math.PI / 2
            : wall === 'left'
              ? 0
              : Math.PI;

      ringsRef.current.push({
        x,
        y,
        r: 8,
        maxR: 48,
        color,
        life: 0,
        maxLife: 0.42,
        lineWidth: 3.5,
      });

      const particles = particlesRef.current;
      for (let i = 0; i < count && particles.length < MAX_PARTICLES; i++) {
        const spread = (Math.random() - 0.5) * 2.2;
        const angle = baseAngle + spread;
        const speed = 75 + Math.random() * 145;
        particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.5 + Math.random() * 3,
          color: i % 3 === 0 ? '#FFFFFF' : color,
          alpha: 0.95,
          life: 0,
          maxLife: 0.34 + Math.random() * 0.28,
          gravity: 120,
          rot: angle,
          vRot: (Math.random() - 0.5) * 6,
          shape: i % 2 === 0 ? 'spark' : 'circle',
        });
      }
      ensureLoop();
    },

    emitBumpSparks({ x, y, color, axis }) {
      if (prefersReducedMotion()) return;
      const particles = particlesRef.current;
      for (let i = 0; i < 5 && particles.length < MAX_PARTICLES; i++) {
        const angle =
          axis === 'x'
            ? (Math.random() > 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.1
            : (Math.random() > 0.5 ? Math.PI / 2 : -Math.PI / 2) + (Math.random() - 0.5) * 1.1;
        const speed = 45 + Math.random() * 75;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.8 + Math.random() * 1.8,
          color: i === 0 ? '#FFFFFF' : color,
          alpha: 0.78,
          life: 0,
          maxLife: 0.22 + Math.random() * 0.14,
          gravity: 40,
          rot: angle,
          vRot: 0,
          shape: 'circle',
        });
      }
      ensureLoop();
    },

    emitWinCelebration({ width: w, height: h, colors }) {
      if (prefersReducedMotion()) return;
      const cx = w / 2;
      const cy = h / 2;
      const palette = colors.length > 0 ? colors : ['#FDE047', '#34D399', '#38BDF8', '#FB7185'];

      ringsRef.current.push({
        x: cx,
        y: cy,
        r: 18,
        maxR: Math.max(w, h) * 0.58,
        color: '#FDE047',
        life: 0,
        maxLife: 0.62,
        lineWidth: 5,
      });

      const particles = particlesRef.current;
      for (let i = 0; i < 36 && particles.length < MAX_PARTICLES; i++) {
        const angle = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.18;
        const speed = 110 + Math.random() * 210;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: 4 + Math.random() * 4.5,
          color: palette[i % palette.length],
          alpha: 1,
          life: 0,
          maxLife: 0.62 + Math.random() * 0.36,
          gravity: 240,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 10,
          shape: i % 3 === 0 ? 'circle' : 'confetti',
        });
      }
      ensureLoop();
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }, [width, height]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 44,
      }}
    />
  );
});
