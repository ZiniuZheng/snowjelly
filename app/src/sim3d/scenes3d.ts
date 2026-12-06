/**
 * Particle seeding and demo scenes for the 3D solver. Shapes are sampled on
 * a jittered lattice with `ppc` particles per cell per axis (default 2,
 * spacing dx/2, as in the particle format doc). Mass and volume per particle
 * scale with the spacing, so the material is the same at any density.
 */
import {
  MATERIAL,
  createParticleData,
  writeParticle,
  type MaterialId,
  type ParticleData,
} from '../common/particleFormat';

type Vec3 = [number, number, number];

/** Smooth 3D value noise in [-1, 1] (deterministic, for lumpy shapes). */
export function valueNoise(x: number, y: number, z: number, seed = 1): number {
  const h = (i: number, j: number, k: number): number => {
    let t = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647) ^ Math.imul(seed, 1274126177);
    t = Math.imul(t ^ (t >>> 13), 1274126177);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t: number): number => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number): number => h(xi + dx, yi + dy, zi + dz);
  return 2 * lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w) - 1;
}

/** Signed distance to a box with rounded edges (negative inside). */
function roundedBoxSdf(p: Vec3, center: Vec3, half: Vec3, r: number): number {
  const q = [0, 1, 2].map((k) => Math.abs(p[k] - center[k]) - (half[k] - r));
  const outside = Math.hypot(...q.map((v) => Math.max(v, 0)));
  return outside + Math.min(Math.max(q[0], q[1], q[2]), 0) - r;
}

export class ParticleBuilder {
  private readonly items: { x: Vec3; v: Vec3; material: MaterialId }[] = [];
  private seed: number;

  constructor(readonly dx: number, readonly rho: number, seed = 7, readonly ppc = 2) {
    this.seed = seed >>> 0;
  }

  get count(): number {
    return this.items.length;
  }

  private rand(): number {
    this.seed = (this.seed + 0x6d2b79f5) >>> 0;
    let t = this.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Samples every lattice point inside `inside`, within the box [lo, hi]. */
  private fill(lo: Vec3, hi: Vec3, inside: (x: number, y: number, z: number) => boolean,
               material: MaterialId, v: Vec3): this {
    const s = this.dx / this.ppc;
    const jitter = 0.3 * s;
    const minX = 2.5 * this.dx, maxX = 1 - 2.5 * this.dx; // stay clear of the solver's wall clamp
    for (let z = lo[2] + s / 2; z < hi[2]; z += s) {
      for (let y = lo[1] + s / 2; y < hi[1]; y += s) {
        for (let x = lo[0] + s / 2; x < hi[0]; x += s) {
          if (!inside(x, y, z)) continue;
          const p: Vec3 = [
            x + (this.rand() - 0.5) * jitter,
            y + (this.rand() - 0.5) * jitter,
            z + (this.rand() - 0.5) * jitter,
          ];
          if (p.some((c) => c < minX || c > maxX)) continue;
          this.items.push({ x: p, v, material });
        }
      }
    }
    return this;
  }

  box(center: Vec3, size: Vec3, material: MaterialId, v: Vec3 = [0, 0, 0]): this {
    const lo: Vec3 = [center[0] - size[0] / 2, center[1] - size[1] / 2, center[2] - size[2] / 2];
    const hi: Vec3 = [center[0] + size[0] / 2, center[1] + size[1] / 2, center[2] + size[2] / 2];
    return this.fill(lo, hi, () => true, material, v);
  }

  /**
   * Box with rounded edges and corners (radius r). With `lumps` > 0 the
   * surface is pushed in and out by up to that distance (value noise with
   * feature size ~ 1 / freq), for hand-packed snow.
   */
  roundedBox(center: Vec3, size: Vec3, r: number, material: MaterialId, v: Vec3 = [0, 0, 0],
             lumps = 0, freq = 14, seed = 1): this {
    const half: Vec3 = [size[0] / 2, size[1] / 2, size[2] / 2];
    const pad = lumps;
    const lo: Vec3 = [center[0] - half[0] - pad, center[1] - half[1] - pad, center[2] - half[2] - pad];
    const hi: Vec3 = [center[0] + half[0] + pad, center[1] + half[1] + pad, center[2] + half[2] + pad];
    return this.fill(lo, hi, (x, y, z) =>
      roundedBoxSdf([x, y, z], center, half, r) + lumps * valueNoise(x * freq, y * freq, z * freq, seed) <= 0,
    material, v);
  }

  /** Sphere, optionally lumpy like `roundedBox`. */
  lumpySphere(center: Vec3, r: number, material: MaterialId, v: Vec3, lumps: number, freq = 14, seed = 1): this {
    const R = r + lumps;
    const lo: Vec3 = [center[0] - R, center[1] - R, center[2] - R];
    const hi: Vec3 = [center[0] + R, center[1] + R, center[2] + R];
    return this.fill(lo, hi, (x, y, z) =>
      Math.hypot(x - center[0], y - center[1], z - center[2]) - r + lumps * valueNoise(x * freq, y * freq, z * freq, seed) <= 0,
    material, v);
  }

  /**
   * Snow cover: a layer over [x0, x1] x [z0, z1] whose top is at
   * `height` +- `lumps` (2D value noise), with rounded-off edges.
   */
  snowLayer(x0: number, x1: number, z0: number, z1: number, height: number, lumps: number, seed = 1): this {
    const top = (x: number, z: number): number => {
      const edge = Math.min(x - x0, x1 - x, z - z0, z1 - z);
      const slope = Math.min(1, Math.max(0, edge / height)); // fall off toward the edges
      const n = 0.65 * valueNoise(x * 9, 0.5, z * 9, seed) + 0.35 * valueNoise(x * 23, 1.5, z * 23, seed + 1);
      return (height + lumps * n) * Math.sqrt(slope);
    };
    return this.fill([x0, 0, z0], [x1, height + lumps, z1], (x, y, z) => y <= top(x, z), MATERIAL.SNOW, [0, 0, 0]);
  }

  sphere(center: Vec3, r: number, material: MaterialId, v: Vec3 = [0, 0, 0]): this {
    const lo: Vec3 = [center[0] - r, center[1] - r, center[2] - r];
    const hi: Vec3 = [center[0] + r, center[1] + r, center[2] + r];
    return this.fill(lo, hi, (x, y, z) =>
      (x - center[0]) ** 2 + (y - center[1]) ** 2 + (z - center[2]) ** 2 <= r * r, material, v);
  }

  build(): ParticleData {
    const d = createParticleData(this.items.length);
    const vol0 = (this.dx / this.ppc) ** 3;
    this.items.forEach((it, i) =>
      writeParticle(d, i, { x: it.x, v: it.v, mass: this.rho * vol0, vol0, material: it.material }));
    return d;
  }
}

export interface Scene3D {
  /** Shown in the GUI. */
  name: string;
  build: (b: ParticleBuilder) => void;
  /** Starts the scene with the sphere collider on, at this center and radius. */
  collider?: { center: Vec3; radius: number };
}

const J = MATERIAL.JELLY;
const S = MATERIAL.SNOW;

export const SCENES_3D: Scene3D[] = [
  {
    // Proposal demo 1: a jelly block drops, squashes and wobbles.
    name: 'Jelly drop',
    build: (b) => {
      b.roundedBox([0.5, 0.45, 0.5], [0.3, 0.3, 0.3], 0.045, J, [0, -1, 0]);
    },
  },
  {
    // Proposal demo 2: a snowball smashes into a wall and fractures.
    name: 'Snowball vs wall',
    build: (b) => {
      b.lumpySphere([0.7, 0.45, 0.5], 0.13, S, [-8, 1.2, 0], 0.012); // toward the far (x = 0) wall
    },
  },
  {
    // Proposal demo 3: the same shape as jelly and as snow, side by side.
    name: 'Jelly vs snow',
    build: (b) => {
      // Dropped from rest, well apart: the jelly squashes and wobbles back
      // to its shape, the snow compacts and stays flattened.
      b.roundedBox([0.27, 0.75, 0.5], [0.2, 0.2, 0.2], 0.035, J);
      // No lumps here: an uneven landing cracks the block and it slumps sideways.
      b.roundedBox([0.73, 0.75, 0.5], [0.2, 0.2, 0.2], 0.03, S);
    },
  },
  {
    // Interaction demo: shift+drag the sphere through the snow cover to plow it.
    name: 'Snow field + sphere',
    build: (b) => {
      b.snowLayer(0.12, 0.88, 0.12, 0.88, 0.075, 0.025, 5);
    },
    collider: { center: [0.93, 0.07, 0.5], radius: 0.055 },
  },
];
