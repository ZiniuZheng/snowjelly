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
    // Proposal demo 1: a jelly block drops, squashes and bounces back.
    name: 'Jelly drop',
    build: (b) => {
      b.box([0.5, 0.45, 0.5], [0.3, 0.3, 0.3], J, [0, -1, 0]);
    },
  },
  {
    // Proposal demo 2: a snowball smashes into a wall and fractures.
    name: 'Snowball vs wall',
    build: (b) => {
      b.sphere([0.7, 0.45, 0.5], 0.13, S, [-8, 1.2, 0]); // toward the far (x = 0) wall
    },
  },
  {
    // Proposal demo 3: the same shape as jelly and as snow, side by side.
    name: 'Jelly vs snow',
    build: (b) => {
      // Dropped from rest and well apart: the jelly rebounds almost
      // elastically, so it needs room to wobble without reaching the snow.
      b.box([0.27, 0.75, 0.5], [0.2, 0.2, 0.2], J);
      b.box([0.73, 0.75, 0.5], [0.2, 0.2, 0.2], S);
    },
  },
  {
    // Interaction demo: shift+drag the sphere through a snow slab to carve it.
    name: 'Snow field + sphere',
    build: (b) => {
      b.box([0.5, 0.09, 0.5], [0.5, 0.08, 0.5], S);
    },
    collider: { center: [0.85, 0.13, 0.5], radius: 0.06 },
  },
];
