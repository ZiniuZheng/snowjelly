/**
 * WGSL shared by the particle renderer and the screen-space surface passes:
 * the per-frame scene uniforms, the particle and grid bindings, the shadow
 * map, and the lighting helpers. Both shader modules start with this text, so
 * group 0 and group 1 mean the same thing in every pipeline.
 */
import { PARTICLE_WGSL } from '../common/particleFormat';

/** Size of the Scene uniform struct below, in bytes. */
export const SCENE_BYTES = 336;

export const SCENE_WGSL = /* wgsl */ `
${PARTICLE_WGSL}

struct Scene {
  viewProj: mat4x4f,
  lightViewProj: mat4x4f,
  camRight: vec4f,   // xyz, w = particle radius
  camUp: vec4f,
  camBack: vec4f,    // toward the eye; w = 1 / shadow map size
  camPos: vec4f,
  lightDir: vec4f,   // toward the light
  lightRight: vec4f,
  lightUp: vec4f,
  collider: vec4f,   // center xyz, radius
  colliderOn: vec4f, // x > 0.5: draw it
  grid: vec4f,       // resolution, dx, 1 / (rho dx^3), > 0.5 if bound
  proj: vec4f,       // P[0][0], P[1][1], near, far
  viewport: vec4f,   // width, height, 1 / width, 1 / height (pixels)
  surf: vec4f,       // thickness scale, refraction strength
};
@group(0) @binding(0) var<uniform> scene: Scene;
@group(0) @binding(1) var<storage, read> particles: array<Particle>;
@group(0) @binding(2) var<storage, read> gridV: array<vec4f>; // xyz velocity, w mass
@group(1) @binding(0) var shadowMap: texture_depth_2d;
@group(1) @binding(1) var shadowSampler: sampler_comparison;

const CORNERS = array<vec2f, 6>(
  vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1),
  vec2f(-1, 1), vec2f(1, -1), vec2f(1, 1),
);

const SKY = vec3f(0.3, 0.36, 0.48);
const GROUND = vec3f(0.08, 0.075, 0.07);
const SUN = vec3f(0.95, 0.9, 0.82);

/** Linear radiance to display: Narkowicz ACES fit, then gamma 2.2. */
fn display(c: vec3f) -> vec3f {
  let x = c * 0.9;
  let t = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
  return pow(t, vec3f(1.0 / 2.2));
}

fn ambient(n: vec3f) -> vec3f {
  return mix(GROUND, SKY, 0.5 + 0.5 * n.y);
}

/** Grid mass at a world point, trilinear over nodes, 1 = fully packed. */
fn gridMass(p: vec3f) -> f32 {
  let n = i32(scene.grid.x);
  let g = p / scene.grid.y;
  let b = vec3i(floor(g));
  let f = g - vec3f(b);
  var m = 0.0;
  for (var k = 0u; k < 8u; k++) {
    let o = vec3i(i32(k & 1u), i32((k >> 1u) & 1u), i32((k >> 2u) & 1u));
    let c = b + o;
    if (any(c < vec3i(0)) || any(c >= vec3i(n))) { continue; }
    let w = select(1.0 - f, f, vec3<bool>(o == vec3i(1)));
    m += w.x * w.y * w.z * gridV[u32(c.x + n * (c.y + n * c.z))].w;
  }
  return m * scene.grid.z;
}

fn shadowFactor(world: vec3f) -> f32 {
  let lc = scene.lightViewProj * vec4f(world, 1.0);
  let uv = vec2f(lc.x * 0.5 + 0.5, 0.5 - lc.y * 0.5);
  if (any(uv < vec2f(0.0)) || any(uv > vec2f(1.0)) || lc.z > 1.0) { return 1.0; }
  let texel = scene.camBack.w;
  var lit = 0.0;
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      lit += textureSampleCompareLevel(shadowMap, shadowSampler, uv + vec2f(f32(x), f32(y)) * texel, lc.z - 0.0015);
    }
  }
  return lit / 9.0;
}

fn hash(i: u32) -> f32 {
  var x = i * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return f32((x >> 22u) ^ x) / 4294967295.0;
}
`;

/** Inverse of display() for one channel (bisection), to clear a linear target to a display-space color. */
export function displayToLinear(v: number): number {
  const aces = (x: number) => Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));
  const target = Math.pow(v, 2.2);
  let lo = 0, hi = 16;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (aces(mid * 0.9) < target) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
