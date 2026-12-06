/**
 * 3D MLS-MPM (Hu et al. 2018) in WGSL: APIC transfers, quadratic B-spline
 * weights, fixed corotated elasticity (jelly) and Stomakhin et al. 2013
 * snow plasticity with hardening. Same math as the 2D CPU reference in
 * app/src/sim2d/mpm2d.ts, extended to 3D.
 *
 * Three kernels per substep:
 *  p2g        particle -> grid scatter. WGSL atomics are integer-only, so
 *             mass and momentum are accumulated in fixed point (i32).
 *  gridUpdate fixed point -> velocity, gravity, collider, walls. Also clears
 *             the atomic grid for the next substep, so no separate clear pass.
 *  g2p        grid -> particle gather, advection, F update, snow plasticity.
 */
import { MATERIAL, PARTICLE_WGSL } from '../common/particleFormat';
import { SVD3_WGSL } from '../gpu/svd3.wgsl';

export const MPM3D_WORKGROUP = 64;

/** Byte size of the SimParams uniform below. */
export const SIM_PARAMS_BYTES = 112;

export const MPM3D_WGSL = /* wgsl */ `
${PARTICLE_WGSL}
${SVD3_WGSL}

struct SimParams {
  dt: f32,
  gravity: f32,
  dx: f32,
  invDx: f32,
  gridRes: u32,
  numParticles: u32,
  fixedScale: f32,     // fixed-point multiplier for grid atomics
  friction: f32,       // Coulomb friction on the floor
  jelly: vec4f,        // mu, lambda, viscosity eta, -
  snow: vec4f,         // mu0, lambda0, hardening xi, max hardening factor
  snowClamp: vec4f,    // theta_c (compression), theta_s (stretch), -, -
  collider: vec4f,     // center xyz, radius
  colliderVel: vec4f,  // velocity xyz, active (> 0.5)
};

struct GridNode {
  vx: atomic<i32>,
  vy: atomic<i32>,
  vz: atomic<i32>,
  m: atomic<i32>,
};

@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read_write> particles: array<Particle>;
@group(0) @binding(2) var<storage, read_write> grid: array<GridNode>;
@group(0) @binding(3) var<storage, read_write> gridV: array<vec4f>;

const SNOW: u32 = ${MATERIAL.SNOW}u;
const IDENTITY3 = mat3x3f(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 1.0, 0.0), vec3f(0.0, 0.0, 1.0));
const BOUNDARY: u32 = 3u;

fn nodeIndex(c: vec3i) -> u32 {
  let n = i32(params.gridRes);
  return u32(c.x + n * (c.y + n * c.z));
}

fn bsplineWeights(fx: vec3f) -> array<vec3f, 3> {
  let a = 1.5 - fx;
  let b = fx - 1.0;
  let c = fx - 0.5;
  return array<vec3f, 3>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

/** J F^{-T}, computed without dividing by J. */
fn cofactor(F: mat3x3f) -> mat3x3f {
  return mat3x3f(cross(F[1], F[2]), cross(F[2], F[0]), cross(F[0], F[1]));
}

/** Lame parameters (mu, lambda) for a particle, with snow hardening. */
fn lameFor(p: Particle) -> vec2f {
  if (p.material == SNOW) {
    let h = clamp(exp(params.snow.z * (1.0 - p.Jp)), 0.1, params.snow.w);
    return params.snow.xy * h;
  }
  return params.jelly.xy;
}

/** Fixed corotated first Piola-Kirchhoff stress: 2 mu (F - R) + lambda (J - 1) J F^{-T}. */
fn fixedCorotated(F: mat3x3f, mu: f32, lambda: f32) -> mat3x3f {
  let s = svd3(F);
  let R = s.U * transpose(s.V);
  let J = determinant(F);
  return 2.0 * mu * (F - R) + lambda * (J - 1.0) * cofactor(F);
}

fn toFixed(v: f32) -> i32 {
  return i32(round(v * params.fixedScale));
}

@compute @workgroup_size(${MPM3D_WORKGROUP})
fn p2g(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= params.numParticles) { return; }
  let p = particles[i];

  let gx = p.x * params.invDx;
  let base = vec3i(floor(gx - 0.5));
  let fx = gx - vec3f(base);
  let w = bsplineWeights(fx);

  let lm = lameFor(p);
  let P = fixedCorotated(p.F, lm.x, lm.y);
  var tau = P * transpose(p.F);
  if (p.material != SNOW) {
    // Kelvin-Voigt damping: Kirchhoff stress J eta (grad v + grad v^T), with C ~ grad v.
    tau += determinant(p.F) * params.jelly.z * (p.C + transpose(p.C));
  }
  let stressScale = -params.dt * p.vol0 * 4.0 * params.invDx * params.invDx;
  let affine = stressScale * tau + p.mass * p.C;
  let mv = p.mass * p.v;

  for (var a = 0; a < 3; a++) {
    for (var b = 0; b < 3; b++) {
      for (var c = 0; c < 3; c++) {
        let off = vec3i(a, b, c);
        let weight = w[a].x * w[b].y * w[c].z;
        let dpos = (vec3f(off) - fx) * params.dx;
        let mom = weight * (mv + affine * dpos);
        let idx = nodeIndex(base + off);
        atomicAdd(&grid[idx].vx, toFixed(mom.x));
        atomicAdd(&grid[idx].vy, toFixed(mom.y));
        atomicAdd(&grid[idx].vz, toFixed(mom.z));
        atomicAdd(&grid[idx].m, toFixed(weight * p.mass));
      }
    }
  }
}

@compute @workgroup_size(${MPM3D_WORKGROUP})
fn gridUpdate(@builtin(global_invocation_id) id: vec3u) {
  let n = params.gridRes;
  let idx = id.x;
  if (idx >= n * n * n) { return; }

  let mi = atomicLoad(&grid[idx].m);
  var out = vec4f(0.0);
  if (mi > 0) {
    let m = f32(mi);
    var v = vec3f(f32(atomicLoad(&grid[idx].vx)), f32(atomicLoad(&grid[idx].vy)),
                  f32(atomicLoad(&grid[idx].vz))) / m;
    v.y -= params.dt * params.gravity;

    let cell = vec3u(idx % n, (idx / n) % n, idx / (n * n));

    // Kinematic sphere collider: remove the approaching relative velocity.
    if (params.colliderVel.w > 0.5) {
      let offset = vec3f(cell) * params.dx - params.collider.xyz;
      let d = length(offset);
      if (d < params.collider.w && d > 1e-6) {
        let normal = offset / d;
        let rel = v - params.colliderVel.xyz;
        let vn = dot(rel, normal);
        if (vn < 0.0) { v = rel - vn * normal + params.colliderVel.xyz; }
      }
    }

    // Domain walls: slip, no penetration. Floor has Coulomb friction.
    if (cell.x < BOUNDARY && v.x < 0.0) { v.x = 0.0; }
    if (cell.x + BOUNDARY >= n && v.x > 0.0) { v.x = 0.0; }
    if (cell.z < BOUNDARY && v.z < 0.0) { v.z = 0.0; }
    if (cell.z + BOUNDARY >= n && v.z > 0.0) { v.z = 0.0; }
    if (cell.y + BOUNDARY >= n && v.y > 0.0) { v.y = 0.0; }
    if (cell.y < BOUNDARY && v.y < 0.0) {
      let vt = length(v.xz);
      if (vt > 0.0) {
        v = vec3f(v.x * max(0.0, vt + params.friction * v.y) / vt, 0.0,
                  v.z * max(0.0, vt + params.friction * v.y) / vt);
      } else {
        v = vec3f(0.0);
      }
    }
    out = vec4f(v, m / params.fixedScale);
  }
  gridV[idx] = out;

  atomicStore(&grid[idx].vx, 0);
  atomicStore(&grid[idx].vy, 0);
  atomicStore(&grid[idx].vz, 0);
  atomicStore(&grid[idx].m, 0);
}

@compute @workgroup_size(${MPM3D_WORKGROUP})
fn g2p(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= params.numParticles) { return; }
  var p = particles[i];

  let gx = p.x * params.invDx;
  let base = vec3i(floor(gx - 0.5));
  let fx = gx - vec3f(base);
  let w = bsplineWeights(fx);

  var v = vec3f(0.0);
  var B = mat3x3f(vec3f(0.0), vec3f(0.0), vec3f(0.0));
  for (var a = 0; a < 3; a++) {
    for (var b = 0; b < 3; b++) {
      for (var c = 0; c < 3; c++) {
        let off = vec3i(a, b, c);
        let weight = w[a].x * w[b].y * w[c].z;
        let dpos = (vec3f(off) - fx) * params.dx;
        let gv = gridV[nodeIndex(base + off)].xyz;
        v += weight * gv;
        // outer(gv, dpos), column-major
        B += weight * mat3x3f(gv * dpos.x, gv * dpos.y, gv * dpos.z);
      }
    }
  }
  let C = (4.0 * params.invDx * params.invDx) * B;
  p.v = v;
  p.C = C;
  let lo = 2.0 * params.dx;
  p.x = clamp(p.x + params.dt * v, vec3f(lo), vec3f(1.0 - lo));

  var F = (IDENTITY3 + params.dt * C) * p.F;
  if (p.material == SNOW) {
    // Plasticity (Stomakhin et al. 2013): clamp the elastic singular values
    // and push the excess into Jp = det(Fp).
    let s = svd3(F);
    let clamped = clamp(s.S, vec3f(1.0 - params.snowClamp.x), vec3f(1.0 + params.snowClamp.y));
    let Jratio = (s.S.x * s.S.y * s.S.z) / (clamped.x * clamped.y * clamped.z);
    p.Jp = clamp(p.Jp * Jratio, 0.05, 20.0);
    let D = mat3x3f(vec3f(clamped.x, 0.0, 0.0), vec3f(0.0, clamped.y, 0.0), vec3f(0.0, 0.0, clamped.z));
    F = s.U * D * transpose(s.V);
  }
  p.F = F;
  particles[i] = p;
}
`;
