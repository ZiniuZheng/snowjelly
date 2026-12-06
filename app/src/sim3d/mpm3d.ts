/**
 * Host side of the 3D GPU MLS-MPM solver: owns the particle and grid
 * buffers, uploads parameters, and records substeps into a command encoder.
 * Particles live in the shared format (app/src/common/particleFormat.ts), so
 * the renderer can draw `particleBuffer` directly.
 */
import {
  PARTICLE_BUFFER_USAGE,
  PARTICLE_STRIDE_BYTES,
  createParticleData,
  type ParticleData,
} from '../common/particleFormat';
import { MPM3D_WGSL, MPM3D_WORKGROUP, SIM_PARAMS_BYTES } from './mpm3d.wgsl';

export interface SimParams3D {
  /** Grid cells per axis; dx = 1 / gridRes. Fixed at creation. */
  gridRes: number;
  /** Substep size in seconds. Overwritten every frame when autoDt is on. */
  dt: number;
  /** Pick dt from the elastic wave speed: dt = cfl * dx / c (see stableDt). */
  autoDt: boolean;
  /**
   * Fraction of dx / c to step. Measured on the jelly drop (E = 600): stable
   * up to 1.27 dx / c, unstable at 1.45, so 0.8 leaves a 1.6x margin.
   */
  cfl: number;
  gravity: number;
  /** Rest density. Only E / rho matters for the motion. */
  rho: number;
  /** Coulomb friction coefficient on the floor. */
  friction: number;
  jellyE: number;
  jellyNu: number;
  /**
   * Jelly viscosity eta (Kelvin-Voigt damping, stress eta (C + C^T)). Real
   * gelatin barely bounces; without this the jelly rings like rubber.
   */
  jellyViscosity: number;
  snowE: number;
  snowNu: number;
  /** Snow hardening coefficient xi (Stomakhin et al. use 10). */
  hardening: number;
  /** Cap on the hardening factor exp(xi (1 - Jp)), for stability. */
  maxHardening: number;
  /** Critical compression / stretch (Stomakhin et al.: 2.5e-2, 7.5e-3). */
  thetaC: number;
  thetaS: number;
}

export const DEFAULT_PARAMS_3D: SimParams3D = {
  gridRes: 64,
  dt: 2e-4,
  autoDt: true,
  cfl: 0.8,
  gravity: 9.8,
  rho: 1,
  friction: 0.4,
  // Real gelatin: E ~ 1-10 kPa at rho = 1000, so E / rho ~ 1-10, and it is
  // nearly incompressible. Jelly drop with E = 30, eta = 0.05: squashes 25%
  // on impact, rebounds to 25% of the drop height, sags 7% at rest. The old
  // E = 600, nu = 0.3, no damping, bounced like a rubber block.
  jellyE: 30,
  jellyNu: 0.45,
  jellyViscosity: 0.05,
  snowE: 600,
  snowNu: 0.2,
  hardening: 10,
  maxHardening: 4,
  // Stomakhin et al. use 2.5e-2. At this resolution that packs a snowball
  // into a dense lump on impact; 3.5e-2 lets it splat and crumble (tuned on
  // the snowball scene: 2.5e-2 packs, 5e-2 sprays into a thin sheet).
  thetaC: 3.5e-2,
  thetaS: 7.5e-3,
};

export interface SphereCollider {
  active: boolean;
  center: [number, number, number];
  velocity: [number, number, number];
  radius: number;
}

function lame(E: number, nu: number): [number, number] {
  return [E / (2 * (1 + nu)), (E * nu) / ((1 + nu) * (1 - 2 * nu))];
}

export class MPM3D {
  readonly device: GPUDevice;
  readonly params: SimParams3D;
  readonly N: number;
  readonly dx: number;
  readonly maxParticles: number;
  readonly collider: SphereCollider = { active: false, center: [0.5, 0.3, 0.5], velocity: [0, 0, 0], radius: 0.1 };
  count = 0;
  /** Simulated time since the last clear(). */
  time = 0;

  readonly particleBuffer: GPUBuffer;
  private readonly gridBuffer: GPUBuffer;
  /** Grid velocity (xyz) and mass (w) after the last grid update; the renderer reads it. */
  readonly gridVBuffer: GPUBuffer;
  private readonly paramsBuffer: GPUBuffer;
  private readonly paramsData = new ArrayBuffer(SIM_PARAMS_BYTES);
  private readonly bindGroup: GPUBindGroup;
  private readonly pipelines: { p2g: GPUComputePipeline; grid: GPUComputePipeline; g2p: GPUComputePipeline };

  private constructor(
    device: GPUDevice,
    params: SimParams3D,
    maxParticles: number,
    pipelines: MPM3D['pipelines'],
  ) {
    this.device = device;
    this.params = params;
    this.N = params.gridRes;
    this.dx = 1 / this.N;
    this.maxParticles = maxParticles;
    this.pipelines = pipelines;

    const nodes = this.N ** 3;
    this.particleBuffer = device.createBuffer({
      label: 'particles',
      size: maxParticles * PARTICLE_STRIDE_BYTES,
      usage: PARTICLE_BUFFER_USAGE,
    });
    this.gridBuffer = device.createBuffer({
      label: 'grid (fixed-point atomics)',
      size: nodes * 16,
      usage: GPUBufferUsage.STORAGE,
    });
    this.gridVBuffer = device.createBuffer({
      label: 'grid velocity + mass',
      size: nodes * 16,
      usage: GPUBufferUsage.STORAGE,
    });
    this.paramsBuffer = device.createBuffer({
      label: 'sim params',
      size: SIM_PARAMS_BYTES,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    this.bindGroup = device.createBindGroup({
      label: 'mpm3d',
      layout: pipelines.p2g.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: this.paramsBuffer } },
        { binding: 1, resource: { buffer: this.particleBuffer } },
        { binding: 2, resource: { buffer: this.gridBuffer } },
        { binding: 3, resource: { buffer: this.gridVBuffer } },
      ],
    });
  }

  static async create(device: GPUDevice, params: Partial<SimParams3D> = {}, maxParticles = 200_000): Promise<MPM3D> {
    const full = { ...DEFAULT_PARAMS_3D, ...params };
    const module = device.createShaderModule({ label: 'mpm3d', code: MPM3D_WGSL });
    const info = await module.getCompilationInfo();
    for (const m of info.messages) {
      const msg = `mpm3d.wgsl ${m.type} at ${m.lineNum}:${m.linePos}: ${m.message}`;
      if (m.type === 'error') throw new Error(msg);
      console.warn(msg);
    }
    const layout = device.createBindGroupLayout({
      label: 'mpm3d',
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      ],
    });
    const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] });
    const make = (entryPoint: string) =>
      device.createComputePipelineAsync({ label: entryPoint, layout: pipelineLayout, compute: { module, entryPoint } });
    const [p2g, grid, g2p] = await Promise.all([make('p2g'), make('gridUpdate'), make('g2p')]);
    return new MPM3D(device, full, maxParticles, { p2g, grid, g2p });
  }

  /** Removes all particles. Grid buffers are cleared by every gridUpdate pass. */
  clear(): void {
    this.count = 0;
    this.time = 0;
  }

  /** Appends particles (shared format) after the existing ones. Returns how many were added. */
  addParticles(data: ParticleData): number {
    const n = Math.min(data.count, this.maxParticles - this.count);
    if (n <= 0) return 0;
    this.device.queue.writeBuffer(
      this.particleBuffer,
      this.count * PARTICLE_STRIDE_BYTES,
      data.buffer,
      0,
      n * PARTICLE_STRIDE_BYTES,
    );
    this.count += n;
    return n;
  }

  /**
   * Fixed-point multiplier for the grid atomics. A full grid node holds about
   * rho * dx^3 of mass; that maps to 1e7 counts. Rounding at low-mass nodes
   * is what breaks momentum conservation, and the drift falls with the scale
   * (measured over 1000 substeps: 1e6 -> 2e-3, 1e7 -> 9e-5, 5e7 -> 8e-6).
   * 1e7 keeps the worst case (2x compression at 30 m/s: ~6e8) 3.5x below
   * the i32 limit. Intermediate overflow during accumulation is harmless,
   * since i32 atomicAdd wraps and only the final sum has to fit.
   */
  fixedScale(): number {
    return 1e7 / (this.params.rho * this.dx ** 3);
  }

  /**
   * Largest substep the elastic wave speed allows: c = sqrt((lambda + 2 mu) / rho)
   * for jelly and for unhardened snow. Hardened snow is stiffer, but its
   * stress is bounded by the plastic clamp; the snowball scene stays stable
   * up to 1.5e-3. Capped at 5e-4 so a 15 m/s throw moves under half a cell
   * per substep.
   */
  stableDt(): number {
    const p = this.params;
    const wave = (E: number, nu: number): number => {
      const [mu, la] = lame(E, nu);
      return Math.sqrt((la + 2 * mu) / p.rho);
    };
    const c = Math.max(wave(p.jellyE, p.jellyNu), wave(p.snowE, p.snowNu));
    // Explicit viscosity is a diffusion: dt < rho dx^2 / (6 eta) in 3D.
    const viscous = p.jellyViscosity > 0 ? (p.rho * this.dx ** 2) / (6 * p.jellyViscosity) : Infinity;
    return Math.min(5e-4, (p.cfl * this.dx) / c, p.cfl * viscous);
  }

  /** Uploads parameters and collider state. Call once per frame before encode(). */
  writeParams(): void {
    const p = this.params;
    if (p.autoDt) p.dt = this.stableDt();
    const f = new Float32Array(this.paramsData);
    const u = new Uint32Array(this.paramsData);
    const [jMu, jLa] = lame(p.jellyE, p.jellyNu);
    const [sMu, sLa] = lame(p.snowE, p.snowNu);
    const c = this.collider;
    f[0] = p.dt;
    f[1] = p.gravity;
    f[2] = this.dx;
    f[3] = 1 / this.dx;
    u[4] = this.N;
    u[5] = this.count;
    f[6] = this.fixedScale();
    f[7] = p.friction;
    f.set([jMu, jLa, p.jellyViscosity, 0], 8);
    f.set([sMu, sLa, p.hardening, p.maxHardening], 12);
    f.set([p.thetaC, p.thetaS, 0, 0], 16);
    f.set([...c.center, c.radius], 20);
    f.set([...c.velocity, c.active ? 1 : 0], 24);
    this.device.queue.writeBuffer(this.paramsBuffer, 0, this.paramsData);
  }

  /** Records `substeps` solver substeps into one compute pass. */
  encode(encoder: GPUCommandEncoder, substeps: number): void {
    if (substeps <= 0) return;
    const particleGroups = Math.ceil(this.count / MPM3D_WORKGROUP);
    const nodeGroups = Math.ceil(this.N ** 3 / MPM3D_WORKGROUP);
    const pass = encoder.beginComputePass({ label: 'mpm3d substeps' });
    pass.setBindGroup(0, this.bindGroup);
    for (let s = 0; s < substeps; s++) {
      if (particleGroups > 0) {
        pass.setPipeline(this.pipelines.p2g);
        pass.dispatchWorkgroups(particleGroups);
      }
      pass.setPipeline(this.pipelines.grid);
      pass.dispatchWorkgroups(nodeGroups);
      if (particleGroups > 0) {
        pass.setPipeline(this.pipelines.g2p);
        pass.dispatchWorkgroups(particleGroups);
      }
    }
    pass.end();
    this.time += substeps * this.params.dt;
  }

  /** Profiling only: records `n` dispatches of one kernel (state is not meaningful afterwards). */
  encodeKernel(encoder: GPUCommandEncoder, kernel: 'p2g' | 'grid' | 'g2p', n: number): void {
    const groups = kernel === 'grid' ? Math.ceil(this.N ** 3 / MPM3D_WORKGROUP) : Math.ceil(this.count / MPM3D_WORKGROUP);
    const pass = encoder.beginComputePass({ label: `profile ${kernel}` });
    pass.setBindGroup(0, this.bindGroup);
    pass.setPipeline(this.pipelines[kernel]);
    for (let i = 0; i < n; i++) pass.dispatchWorkgroups(groups);
    pass.end();
  }

  /** Copies the particles back to the CPU (tests and diagnostics only; slow). */
  async readParticles(): Promise<ParticleData> {
    const size = Math.max(this.count, 1) * PARTICLE_STRIDE_BYTES;
    const staging = this.device.createBuffer({ size, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
    const enc = this.device.createCommandEncoder();
    enc.copyBufferToBuffer(this.particleBuffer, 0, staging, 0, size);
    this.device.queue.submit([enc.finish()]);
    await staging.mapAsync(GPUMapMode.READ);
    const data = createParticleData(this.count);
    new Uint8Array(data.buffer).set(new Uint8Array(staging.getMappedRange(), 0, this.count * PARTICLE_STRIDE_BYTES));
    staging.unmap();
    staging.destroy();
    return data;
  }
}
