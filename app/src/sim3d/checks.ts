/**
 * Numerical checks for the 3D GPU solver, run from the sim page
 * ("run solver checks" button) so the numbers in the report can be
 * reproduced on any machine:
 *  1. Conservation: two jelly blocks collide in mid-air with no gravity and
 *     never reach a wall. Mass must be exact; momentum drifts only by f32 and
 *     fixed-point rounding.
 *  2. Stability: every demo scene for 3 s of simulated time stays finite and
 *     inside the domain.
 *  3. Timing: GPU time per substep for each scene.
 * The caller must pause its own frame loop first; this clears the sim.
 */
import { MATERIAL, PARTICLE_STRIDE_F32, type ParticleData } from '../common/particleFormat';
import type { MPM3D } from './mpm3d';
import { ParticleBuilder, SCENES_3D } from './scenes3d';

/** The benchmark block: a plain cube (the jelly drop's size), so counts are exact cubes. */
const BENCH_BLOCK = { center: [0.5, 0.45, 0.5] as [number, number, number], size: [0.3, 0.3, 0.3] as [number, number, number] };

interface Stats {
  mass: number;
  p: [number, number, number];
  nonFinite: number;
  minY: number;
  maxSpeed: number;
}

function stats(d: ParticleData): Stats {
  let mass = 0, px = 0, py = 0, pz = 0, nonFinite = 0, minY = Infinity, maxSpeed = 0;
  const f = d.f32;
  for (let i = 0; i < d.count; i++) {
    const b = i * PARTICLE_STRIDE_F32;
    const m = f[b + 3];
    const x = [f[b], f[b + 1], f[b + 2]], v = [f[b + 4], f[b + 5], f[b + 6]];
    if (![...x, ...v].every(Number.isFinite)) nonFinite++;
    mass += m;
    px += m * v[0]; py += m * v[1]; pz += m * v[2];
    minY = Math.min(minY, x[1]);
    maxSpeed = Math.max(maxSpeed, Math.hypot(v[0], v[1], v[2]));
  }
  return { mass, p: [px, py, pz], nonFinite, minY, maxSpeed };
}

async function run(sim: MPM3D, steps: number): Promise<number> {
  const t0 = performance.now();
  for (let s = 0; s < steps; s += 50) {
    sim.writeParams();
    const enc = sim.device.createCommandEncoder();
    sim.encode(enc, Math.min(50, steps - s));
    sim.device.queue.submit([enc.finish()]);
  }
  await sim.device.queue.onSubmittedWorkDone();
  return (performance.now() - t0) / steps;
}

export interface CheckReport {
  conservation: { particles: number; steps: number; massRelErr: number; momentumRelErr: number; nonFinite: number };
  scenes: { name: string; particles: number; nonFinite: number; minY: number; maxSpeed: number; msPerSubstep: number }[];
  pass: boolean;
}

export async function runSolverChecks(sim: MPM3D): Promise<CheckReport> {
  const gravity = sim.params.gravity;
  const autoDt = sim.params.autoDt;
  try {
    // Fixed dt: 1000 substeps must stay short enough (0.2 s) that the
    // blocks collide with each other but never reach a wall.
    sim.params.gravity = 0;
    sim.params.autoDt = false;
    sim.params.dt = 2e-4;
    sim.clear();
    const b = new ParticleBuilder(sim.dx, sim.params.rho, 3);
    b.box([0.38, 0.5, 0.5], [0.16, 0.16, 0.16], 0, [1.0, 0.2, 0.1]);
    b.box([0.6, 0.52, 0.48], [0.12, 0.12, 0.12], 0, [-0.9, 0, 0]);
    sim.addParticles(b.build());
    const s0 = stats(await sim.readParticles());
    const steps = 1000;
    await run(sim, steps);
    const s1 = stats(await sim.readParticles());
    const dp = Math.hypot(s1.p[0] - s0.p[0], s1.p[1] - s0.p[1], s1.p[2] - s0.p[2]);
    const conservation = {
      particles: sim.count,
      steps,
      massRelErr: Math.abs(s1.mass - s0.mass) / s0.mass,
      momentumRelErr: dp / Math.hypot(...s0.p),
      nonFinite: s1.nonFinite,
    };

    sim.params.gravity = gravity;
    sim.params.autoDt = autoDt;
    const scenes: CheckReport['scenes'] = [];
    for (const scene of SCENES_3D) {
      sim.clear();
      const sb = new ParticleBuilder(sim.dx, sim.params.rho);
      scene.build(sb);
      sim.addParticles(sb.build());
      const ms = await run(sim, Math.round(3 / (sim.params.autoDt ? sim.stableDt() : sim.params.dt)));
      const st = stats(await sim.readParticles());
      scenes.push({ name: scene.name, particles: sim.count, nonFinite: st.nonFinite, minY: st.minY, maxSpeed: st.maxSpeed, msPerSubstep: ms });
    }
    const pass = conservation.massRelErr < 1e-6 && conservation.momentumRelErr < 1e-3 && conservation.nonFinite === 0
      && scenes.every((s) => s.nonFinite === 0 && s.minY > 0);
    return { conservation, scenes, pass };
  } finally {
    sim.params.gravity = gravity;
    sim.params.autoDt = autoDt;
  }
}

export function formatReport(r: CheckReport): string {
  const c = r.conservation;
  const lines = [
    `solver checks: ${r.pass ? 'PASS' : 'FAIL'}`,
    `conservation (${c.particles} particles, ${c.steps} substeps, no gravity): mass rel err ${c.massRelErr.toExponential(1)}, ` +
      `momentum rel err ${c.momentumRelErr.toExponential(1)}, non-finite ${c.nonFinite}`,
    ...r.scenes.map((s) => `${s.name}: ${s.particles} particles, 3 s stable=${s.nonFinite === 0}, ` +
      `min y ${s.minY.toFixed(3)}, ${s.msPerSubstep.toFixed(3)} ms/substep`),
  ];
  return lines.join('\n');
}

export interface BenchRow {
  particlesPerCell: number;
  particles: number;
  msPerSubstep: number;
  msPerRender: number;
  /** Frames per second at `substeps` substeps per frame, from the two timings. */
  fps: number;
}

/**
 * Throughput benchmark for the report: the "Jelly drop" block at several
 * particle densities on the same 64^3 grid. Times are wall-clock over many
 * queued submissions (GPU throughput, not latency). `renderOnce` must record
 * and submit one full render (shadow pass + camera pass).
 * The caller must pause its own frame loop first; this clears the sim.
 */
export async function runBenchmark(
  sim: MPM3D,
  renderOnce: () => void,
  densities = [1, 1.5, 2, 2.5, 3],
  substeps = 40,
): Promise<BenchRow[]> {
  const rows: BenchRow[] = [];
  for (const ppc of densities) {
    sim.clear();
    const b = new ParticleBuilder(sim.dx, sim.params.rho, 7, ppc);
    b.box(BENCH_BLOCK.center, BENCH_BLOCK.size, MATERIAL.JELLY, [0, -1, 0]);
    sim.addParticles(b.build());
    await run(sim, 500); // warm-up: pipelines hot, block in motion
    const msPerSubstep = await run(sim, 2000);
    for (let i = 0; i < 5; i++) renderOnce();
    await sim.device.queue.onSubmittedWorkDone();
    const t0 = performance.now();
    const renders = 60;
    for (let i = 0; i < renders; i++) renderOnce();
    await sim.device.queue.onSubmittedWorkDone();
    const msPerRender = (performance.now() - t0) / renders;
    rows.push({
      particlesPerCell: ppc, particles: sim.count, msPerSubstep, msPerRender,
      fps: 1000 / (substeps * msPerSubstep + msPerRender),
    });
  }
  return rows;
}

export function formatBenchmark(rows: BenchRow[], substeps = 40): string {
  return [`benchmark (Jelly drop, 64³ grid, ${substeps} substeps/frame):`,
    ...rows.map((r) => `${r.particles.toLocaleString('en-US')} particles (ppc ${r.particlesPerCell}): ` +
      `${r.msPerSubstep.toFixed(3)} ms/substep, render ${r.msPerRender.toFixed(2)} ms -> ${r.fps.toFixed(0)} fps`)].join('\n');
}

export interface KernelProfile {
  particles: number;
  ms: { p2g: number; grid: number; g2p: number; substep: number };
}

/**
 * Time of each kernel alone (many back-to-back dispatches of one pipeline),
 * on the jelly-drop block after it has landed. Leaves the sim in a
 * meaningless state: the caller reloads its scene afterwards.
 */
export async function profileKernels(sim: MPM3D, particlesPerCell = 2): Promise<KernelProfile> {
  sim.clear();
  const b = new ParticleBuilder(sim.dx, sim.params.rho, 7, particlesPerCell);
  b.box(BENCH_BLOCK.center, BENCH_BLOCK.size, MATERIAL.JELLY, [0, -1, 0]);
  sim.addParticles(b.build());
  await run(sim, Math.round(0.5 / (sim.params.autoDt ? sim.stableDt() : sim.params.dt)));
  const time = async (kernel: 'p2g' | 'grid' | 'g2p'): Promise<number> => {
    const n = 1000;
    const warm = sim.device.createCommandEncoder();
    sim.encodeKernel(warm, kernel, 50);
    sim.device.queue.submit([warm.finish()]);
    await sim.device.queue.onSubmittedWorkDone();
    const t0 = performance.now();
    for (let i = 0; i < n; i += 100) {
      const enc = sim.device.createCommandEncoder();
      sim.encodeKernel(enc, kernel, 100);
      sim.device.queue.submit([enc.finish()]);
    }
    await sim.device.queue.onSubmittedWorkDone();
    return (performance.now() - t0) / n;
  };
  // Full substeps first, while the state is still physical.
  const substep = await run(sim, 1000);
  const g2p = await time('g2p');
  const p2g = await time('p2g');
  const grid = await time('grid');
  return { particles: sim.count, ms: { p2g, grid, g2p, substep } };
}

export function formatProfile(p: KernelProfile): string {
  const { p2g, grid, g2p, substep } = p.ms;
  return `per-kernel (${p.particles.toLocaleString('en-US')} particles): P2G ${p2g.toFixed(3)} ms, ` +
    `grid ${grid.toFixed(3)} ms, G2P ${g2p.toFixed(3)} ms; full substep ${substep.toFixed(3)} ms`;
}
