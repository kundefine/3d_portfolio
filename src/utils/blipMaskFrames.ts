const FRAME_COUNT = 24;
const MASK_SIZE = 128;

let cachedFrames: string[] | null = null;

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/**
 * Deterministic spatial fracture threshold [0..1] for normalized coordinates (nx, ny)
 * inside any card or button. Lower values detach into particles first (bottom-right -> top-left
 * with jagged cellular ash clusters and fine micro-specks).
 */
export function getBlipFractureThreshold(nx: number, ny: number): number {
  const cx = Math.floor(nx * 48);
  const cy = Math.floor(ny * 48);

  const coarse = smoothNoise(nx * 6.5, ny * 6.5);
  const medium = smoothNoise(nx * 15.0 + 11.3, ny * 15.0 + 7.1);
  const grain = hash2(cx, cy);

  // Bottom/right peels first while turbulent clusters bite across the entire surface
  const directional = (1 - ny) * 0.34 + (1 - nx) * 0.14;
  const raw = directional + coarse * 0.24 + medium * 0.16 + grain * 0.16;

  return Math.max(0.01, Math.min(0.99, (raw - 0.04) / 0.96));
}

/**
 * Generates and caches 24 binary alpha PNG mask frames (0% -> 100% crumbled)
 * once per session so DOM cards & buttons shatter cleanly into jagged holes
 * without any smooth fading or wavy text distortion.
 */
export function getBlipMaskFrames(): string[] {
  if (cachedFrames) return cachedFrames;
  if (typeof document === 'undefined') return [];

  const canvas = document.createElement('canvas');
  canvas.width = MASK_SIZE;
  canvas.height = MASK_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  // Precompute spatial threshold grid once
  const thresholds = new Float32Array(MASK_SIZE * MASK_SIZE);
  for (let y = 0; y < MASK_SIZE; y++) {
    const ny = y / (MASK_SIZE - 1);
    for (let x = 0; x < MASK_SIZE; x++) {
      const nx = x / (MASK_SIZE - 1);
      thresholds[y * MASK_SIZE + x] = getBlipFractureThreshold(nx, ny);
    }
  }

  const frames: string[] = [];
  const imgData = ctx.createImageData(MASK_SIZE, MASK_SIZE);
  const data = imgData.data;

  for (let f = 0; f < FRAME_COUNT; f++) {
    const cutoff = f / (FRAME_COUNT - 1);

    for (let i = 0; i < thresholds.length; i++) {
      const px = i * 4;
      const alive = f === 0 ? true : f === FRAME_COUNT - 1 ? false : thresholds[i] >= cutoff;
      data[px] = 255;
      data[px + 1] = 255;
      data[px + 2] = 255;
      data[px + 3] = alive ? 255 : 0;
    }

    ctx.putImageData(imgData, 0, 0);
    frames.push(`url("${canvas.toDataURL('image/png')}")`);
  }

  cachedFrames = frames;
  return frames;
}
