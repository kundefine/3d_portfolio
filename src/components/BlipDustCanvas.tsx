import React, { useEffect, useRef } from 'react';
import { CinematicState } from '../types/cinematic';
import { getBlipFractureThreshold } from '../utils/blipMaskFrames';

interface BlipDustParticle {
  x0: number;
  y0: number;
  triggerT: number;
  driftSpan: number;
  windX: number;
  windY: number;
  swirlFreq: number;
  swirlAmp: number;
  phase: number;
  w: number;
  h: number;
  rot0: number;
  rotSpeed: number;
  sourceColor: string;
  ashColor: string;
  maxAlpha: number;
}

const ASH_PALETTE = [
  '#2c1e12', // Deep charred bark
  '#3e2a19', // Dark umber ash
  '#563c24', // Groot bark brown
  '#6e4e31', // Swirling wood dust
  '#86613e', // Warm dry dust
  '#9e764f', // Light sunlit ash
  '#4a3421', // Mid charcoal brown
];

const ITEM_VANISH_DURATION = 0.28;

function deterministicRand(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

interface ImagePixelSampler {
  rect: DOMRect;
  data: Uint8ClampedArray;
  w: number;
  h: number;
}

function createImageSampler(img: HTMLImageElement): ImagePixelSampler | null {
  if (!img.complete || img.naturalWidth <= 0) return null;
  const rect = img.getBoundingClientRect();
  if (rect.width <= 2 || rect.height <= 2) return null;

  const w = 44;
  const h = 28;
  try {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;
    g.drawImage(img, 0, 0, w, h);
    const imgData = g.getImageData(0, 0, w, h);
    return { rect, data: imgData.data, w, h };
  } catch {
    return null;
  }
}

interface BlipDustCanvasProps {
  cinematicStateRef: React.MutableRefObject<CinematicState>;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Emits 3,800+ pixel-matched & swirling brown ash particles synchronized directly
 * with getBlipFractureThreshold(nx, ny), detaching at the exact scroll frame
 * each hole opens in a project card or button and rising upward into the storm sky.
 */
export const BlipDustCanvas: React.FC<BlipDustCanvasProps> = ({
  cinematicStateRef,
  containerRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<BlipDustParticle[]>([]);
  const isSampledRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      isSampledRef.current = false;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const sampleElementsToParticles = (): boolean => {
      const container = containerRef.current;
      if (!container) return false;

      const items = Array.from(
        document.querySelectorAll<HTMLElement>('[data-blip-item]')
      );
      if (items.length === 0) return false;

      const hasSchedule = items.some((el) => el.dataset.blipDelay !== undefined);
      if (!hasSchedule) return false;

      const vw = window.innerWidth;
      const vh = window.innerHeight;

      interface VisibleBox {
        left: number;
        top: number;
        width: number;
        height: number;
        areaWeight: number;
        elStart: number;
        isButton: boolean;
        imgSampler: ImagePixelSampler | null;
      }

      const boxes: VisibleBox[] = [];
      let totalWeight = 0;

      items.forEach((el) => {
        const delayAttr = el.dataset.blipDelay;
        if (delayAttr === undefined) return;
        const elStart = parseFloat(delayAttr);
        if (!Number.isFinite(elStart)) return;

        const rect = el.getBoundingClientRect();
        if (
          rect.width <= 1 ||
          rect.height <= 1 ||
          rect.right < 0 ||
          rect.left > vw ||
          rect.bottom < 0 ||
          rect.top > vh
        ) {
          return;
        }

        const isButton =
          el.tagName === 'BUTTON' ||
          el.tagName === 'A' ||
          el.dataset.blipRole === 'button';

        const imgEl = !isButton ? el.querySelector<HTMLImageElement>('img') : null;
        const imgSampler = imgEl ? createImageSampler(imgEl) : null;

        const clampedArea = Math.min(rect.width * rect.height, 85000);
        const weight = isButton
          ? Math.max(4800, clampedArea * 2.4)
          : Math.max(7000, clampedArea);

        boxes.push({
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          areaWeight: weight,
          elStart,
          isButton,
          imgSampler,
        });
        totalWeight += weight;
      });

      if (boxes.length === 0 || totalWeight <= 0) return false;

      const TARGET_PARTICLES = 3800;
      const nextParticles: BlipDustParticle[] = [];
      let seedCounter = 1;

      boxes.forEach((box) => {
        const count = Math.max(
          box.isButton ? 48 : 160,
          Math.round((box.areaWeight / totalWeight) * TARGET_PARTICLES)
        );

        for (let i = 0; i < count; i++) {
          const r1 = deterministicRand(seedCounter++);
          const r2 = deterministicRand(seedCounter++);
          const r3 = deterministicRand(seedCounter++);
          const r4 = deterministicRand(seedCounter++);
          const r5 = deterministicRand(seedCounter++);
          const r6 = deterministicRand(seedCounter++);

          // Focus extra shard density along card neon rims and button borders
          const isEdge = i % 4 === 0;
          let rx = r1;
          let ry = r2;
          if (isEdge) {
            const side = Math.floor(r3 * 4);
            if (side === 0) ry = r2 * 0.04;
            else if (side === 1) ry = 1 - r2 * 0.04;
            else if (side === 2) rx = r1 * 0.04;
            else rx = 1 - r1 * 0.04;
          }

          const x0 = box.left + rx * box.width;
          const y0 = box.top + ry * box.height;

          // Match exact detachment frame of the DOM binary noise mask at (rx, ry)!
          const fractureThresh = getBlipFractureThreshold(rx, ry);
          const triggerT = Math.max(
            0.002,
            Math.min(0.92, box.elStart + fractureThresh * ITEM_VANISH_DURATION)
          );
          const driftSpan = 0.24 + r5 * 0.14;

          // Sample real pixel color from the project thumbnail or neon rim at birth
          let sourceColor = '#7dd3fc';
          if (isEdge) {
            sourceColor = box.isButton ? '#bae6fd' : '#38bdf8';
          } else if (box.imgSampler) {
            const ir = box.imgSampler.rect;
            if (
              x0 >= ir.left &&
              x0 <= ir.right &&
              y0 >= ir.top &&
              y0 <= ir.bottom
            ) {
              const ix = Math.min(
                box.imgSampler.w - 1,
                Math.max(0, Math.floor(((x0 - ir.left) / ir.width) * box.imgSampler.w))
              );
              const iy = Math.min(
                box.imgSampler.h - 1,
                Math.max(0, Math.floor(((y0 - ir.top) / ir.height) * box.imgSampler.h))
              );
              const pIdx = (iy * box.imgSampler.w + ix) * 4;
              const pr = box.imgSampler.data[pIdx];
              const pg = box.imgSampler.data[pIdx + 1];
              const pb = box.imgSampler.data[pIdx + 2];
              sourceColor = `rgb(${pr},${pg},${pb})`;
            } else {
              sourceColor = r4 > 0.55 ? '#e2e8f0' : '#563c24';
            }
          } else if (box.isButton) {
            sourceColor = r4 > 0.45 ? '#7dd3fc' : '#f8fafc';
          }

          const ashColor =
            ASH_PALETTE[Math.floor(r6 * ASH_PALETTE.length) % ASH_PALETTE.length];

          // Ascend high into the storm sky while swirling on wind currents
          const windX = (r3 - 0.34) * 195;
          const windY = -210 - r4 * 370;

          const sizeBase = 1.8 + r5 * 3.2;
          const aspect = 0.6 + r6 * 1.0;

          nextParticles.push({
            x0,
            y0,
            triggerT,
            driftSpan,
            windX,
            windY,
            swirlFreq: 4.8 + r1 * 6.5,
            swirlAmp: 18 + r2 * 46,
            phase: r3 * Math.PI * 2,
            w: sizeBase * aspect,
            h: sizeBase / aspect,
            rot0: r4 * Math.PI * 2,
            rotSpeed: (r5 - 0.5) * 14,
            sourceColor,
            ashColor,
            maxAlpha: 0.84 + r1 * 0.16,
          });
        }
      });

      particlesRef.current = nextParticles;
      isSampledRef.current = true;
      return true;
    };

    let rafId = 0;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      const elapsed = (now - startTime) * 0.001;
      const p = Math.max(0, Math.min(1, cinematicStateRef.current.itemsVanishProgress || 0));

      if (p <= 0.004) {
        if (isSampledRef.current) {
          isSampledRef.current = false;
          particlesRef.current = [];
          ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        }
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      if (!isSampledRef.current) {
        sampleElementsToParticles();
      }

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (p >= 0.995) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const particles = particlesRef.current;
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        const life = (p - pt.triggerT) / pt.driftSpan;
        if (life <= 0 || life >= 1) continue;

        const fadeOut = life < 0.62 ? 1 : 1 - (life - 0.62) / 0.38;
        const alpha = pt.maxAlpha * fadeOut * fadeOut;
        if (alpha <= 0.02) continue;

        const travel = Math.pow(life, 1.22);
        const breezePhase = pt.phase + elapsed * 1.4;
        const swirlX = Math.sin(life * pt.swirlFreq + breezePhase) * pt.swirlAmp * travel;
        const swirlY =
          Math.cos(life * (pt.swirlFreq * 0.85) + breezePhase * 1.15) *
          pt.swirlAmp *
          0.52 *
          travel;

        const x = pt.x0 + pt.windX * travel + swirlX;
        const y = pt.y0 + pt.windY * travel + swirlY;

        const scale = 1.0 - life * 0.48;
        const angle = pt.rot0 + pt.rotSpeed * travel;

        // First ~18% of particle flight flashes real pixel/neon color before scorching into brown ash
        const fill = life < 0.18 ? pt.sourceColor : pt.ashColor;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = fill;
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.fillRect(-pt.w * 0.5 * scale, -pt.h * 0.5 * scale, pt.w * scale, pt.h * scale);
        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [cinematicStateRef, containerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-27 pointer-events-none"
    />
  );
};
