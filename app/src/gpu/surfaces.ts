/**
 * Screen-space surface reconstruction for the particles (in the spirit of
 * van der Laan et al. 2009, "Screen Space Fluid Rendering with Curvature
 * Flow"), one surface per material:
 *
 *   1. opaque pass: walls and collider into a linear HDR color target and a
 *      depth target (sampled later for occlusion);
 *   2. per material, a depth pass: each particle is a sphere impostor, the
 *      nearest one per pixel writes its linear view depth plus its own sphere
 *      normal and a random number ("detail");
 *   3. jelly only, a thickness pass: additive sum of sphere chord lengths;
 *   4. separable bilateral blur of each depth image (smooths the bumps
 *      between particles but keeps silhouettes and depth jumps), a Gaussian
 *      blur of the thickness;
 *   5. composite: normals from the smoothed depth, snow shaded as a bright,
 *      matte, slightly grainy surface, jelly as an absorbing and refracting
 *      medium (Beer-Lambert over the thickness, background looked up at a
 *      normal-dependent offset), with Fresnel reflection and the shadow map.
 *
 * Isolated particles (splashes) have nothing to blend with, so they keep
 * their sphere shape.
 */
import { MATERIAL } from '../common/particleFormat';
import { SCENE_WGSL } from './sceneShader';

const LIN_DEPTH: GPUTextureFormat = 'r32float';
const DETAIL: GPUTextureFormat = 'rgba16float';
const THICK: GPUTextureFormat = 'r16float';
export const HDR_FORMAT: GPUTextureFormat = 'rgba16float';
export const OPAQUE_DEPTH: GPUTextureFormat = 'depth32float';

const shader = /* wgsl */ `
${SCENE_WGSL}

override surfSnow: bool = true;   // which material this depth / thickness pipeline draws
override blurAxis: u32 = 0u;      // 0: horizontal, 1: vertical
override blurWidth: f32 = 2.0;    // depth: Gaussian sigma in particle radii; thickness: sigma in pixels at 1080p
override blurRange: f32 = 8.0;    // depth jump (particle radii) treated as another surface; 0 = thickness blur

@group(2) @binding(0) var opaqueDepth: texture_depth_2d;
@group(2) @binding(1) var blurSrc: texture_2d<f32>;
@group(2) @binding(2) var opaqueColor: texture_2d<f32>;
@group(2) @binding(3) var snowZ: texture_2d<f32>;
@group(2) @binding(4) var snowDetail: texture_2d<f32>;
@group(2) @binding(5) var jellyZ: texture_2d<f32>;
@group(2) @binding(6) var jellyThick: texture_2d<f32>;

/** Linear view depth of the opaque scene at a pixel (far plane where empty). */
fn opaqueZ(p: vec2i) -> f32 {
  let d = textureLoad(opaqueDepth, p, 0);
  let n = scene.proj.z;
  let f = scene.proj.w;
  return n * f / (f - d * (f - n));
}

// ---------------- particle depth and thickness ----------------
struct SurfVertex {
  @builtin(position) position: vec4f,
  @location(0) corner: vec2f,
  @location(1) @interpolate(flat) center: vec3f,
  @location(2) @interpolate(flat) rnd: f32,
};

@vertex fn surfaceVertex(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> SurfVertex {
  let p = particles[ii];
  var out: SurfVertex;
  if ((p.material == ${MATERIAL.SNOW}u) != surfSnow) {
    out.position = vec4f(0.0, 0.0, 2.0, 1.0); // outside the clip volume: culled
    return out;
  }
  let c = CORNERS[vi];
  let r = scene.camRight.w;
  let world = p.x + (scene.camRight.xyz * c.x + scene.camUp.xyz * c.y) * r * 1.15;
  out.position = scene.viewProj * vec4f(world, 1.0);
  out.corner = c * 1.15;
  out.center = p.x;
  out.rnd = hash(ii);
  return out;
}

struct DepthOut {
  @location(0) z: vec4f,
  @location(1) detail: vec4f,
  @builtin(frag_depth) depth: f32,
};

@fragment fn surfaceDepth(in: SurfVertex) -> DepthOut {
  let r2 = dot(in.corner, in.corner);
  if (r2 > 1.0) { discard; }
  let n = normalize(scene.camRight.xyz * in.corner.x + scene.camUp.xyz * in.corner.y + scene.camBack.xyz * sqrt(1.0 - r2));
  let s = in.center + n * scene.camRight.w;
  let z = dot(scene.camPos.xyz - s, scene.camBack.xyz);
  if (z > opaqueZ(vec2i(in.position.xy))) { discard; }
  let clip = scene.viewProj * vec4f(s, 1.0);
  return DepthOut(vec4f(z, 0.0, 0.0, 0.0), vec4f(n, in.rnd), clip.z / clip.w);
}

@fragment fn surfaceThickness(in: SurfVertex) -> @location(0) vec4f {
  let r2 = dot(in.corner, in.corner);
  if (r2 > 1.0) { discard; }
  let h = sqrt(1.0 - r2) * scene.camRight.w;
  let front = in.center + (scene.camRight.xyz * in.corner.x + scene.camUp.xyz * in.corner.y) * scene.camRight.w
    + scene.camBack.xyz * h;
  if (dot(scene.camPos.xyz - front, scene.camBack.xyz) > opaqueZ(vec2i(in.position.xy))) { discard; }
  return vec4f(2.0 * h * scene.surf.x, 0.0, 0.0, 0.0);
}

// ---------------- blurs ----------------
@vertex fn fullscreen(@builtin(vertex_index) vi: u32) -> @builtin(position) vec4f {
  let uv = vec2f(f32((vi << 1u) & 2u), f32(vi & 2u));
  return vec4f(uv * 2.0 - 1.0, 0.0, 1.0);
}

@fragment fn blur(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let p = vec2i(pos.xy);
  let size = vec2i(textureDimensions(blurSrc));
  let v0 = textureLoad(blurSrc, p, 0).r;
  let dir = select(vec2i(0, 1), vec2i(1, 0), blurAxis == 0u);
  var sigma: f32;
  var rangeSigma = 1.0;
  if (blurRange > 0.0) {
    // Depth: the empty background stays empty, the kernel is a fixed size in world units.
    if (v0 <= 0.0) { return vec4f(0.0); }
    let radiusPx = scene.camRight.w * scene.proj.y * 0.5 * scene.viewport.y / v0;
    sigma = clamp(blurWidth * radiusPx, 0.5, 40.0);
    rangeSigma = blurRange * scene.camRight.w;
  } else {
    sigma = blurWidth * scene.viewport.y / 1080.0;
  }
  let reach = 2.5 * sigma;
  let stride = max(1.0, reach / 14.0);
  let taps = i32(ceil(reach / stride));
  var sum = 0.0;
  var wsum = 0.0;
  for (var k = -taps; k <= taps; k++) {
    let off = f32(k) * stride;
    let q = clamp(p + dir * i32(round(off)), vec2i(0), size - 1);
    let v = textureLoad(blurSrc, q, 0).r;
    var w = exp(-0.5 * off * off / (sigma * sigma));
    if (blurRange > 0.0) {
      if (v <= 0.0) { continue; }
      // Plane-preserving: a plain Gaussian over one surface, cut off at depth jumps.
      w *= 1.0 - smoothstep(0.5, 1.0, abs(v - v0) / rangeSigma);
    }
    sum += v * w;
    wsum += w;
  }
  return vec4f(sum / max(wsum, 1e-6), 0.0, 0.0, 0.0);
}

// ---------------- composite ----------------
fn viewPos(p: vec2i, z: f32) -> vec3f {
  let ndc = vec2f((f32(p.x) + 0.5) * scene.viewport.z * 2.0 - 1.0, 1.0 - (f32(p.y) + 0.5) * scene.viewport.w * 2.0);
  return vec3f(ndc.x * z / scene.proj.x, ndc.y * z / scene.proj.y, -z);
}

fn toWorldDir(v: vec3f) -> vec3f {
  return scene.camRight.xyz * v.x + scene.camUp.xyz * v.y + scene.camBack.xyz * v.z;
}

fn toWorld(p: vec2i, z: f32) -> vec3f {
  return scene.camPos.xyz + toWorldDir(viewPos(p, z));
}

/** View-space step to the neighbour along d, picking the side with the smaller depth jump. */
fn sideStep(tex: texture_2d<f32>, p: vec2i, d: vec2i, c: vec3f, z: f32) -> vec3f {
  let size = vec2i(textureDimensions(tex));
  let qa = clamp(p + d, vec2i(0), size - 1);
  let qb = clamp(p - d, vec2i(0), size - 1);
  let za = textureLoad(tex, qa, 0).r;
  let zb = textureLoad(tex, qb, 0).r;
  let a = viewPos(p + d, za) - c;
  let b = c - viewPos(p - d, zb);
  let okA = za > 0.0 && abs(za - z) < 8.0 * scene.camRight.w;
  let okB = zb > 0.0 && abs(zb - z) < 8.0 * scene.camRight.w;
  if (okA && (!okB || abs(a.z) <= abs(b.z))) { return a; }
  if (okB) { return b; }
  return viewPos(p + d, z) - c; // isolated pixel: facing the camera
}

/** World-space normal of a smoothed depth surface, from differences over s pixels. */
fn surfaceNormal(tex: texture_2d<f32>, p: vec2i, z: f32, s: i32) -> vec3f {
  let c = viewPos(p, z);
  let dx = sideStep(tex, p, vec2i(s, 0), c, z);
  let dy = sideStep(tex, p, vec2i(0, s), c, z);
  return normalize(toWorldDir(cross(dy, dx)));
}

/** Surface normal averaged over a 3x3 neighbourhood (stride 2 px): steadier at silhouettes. */
fn smoothNormal(tex: texture_2d<f32>, p: vec2i, z: f32) -> vec3f {
  let size = vec2i(textureDimensions(tex));
  var n = vec3f(0.0);
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let q = clamp(p + 2 * vec2i(x, y), vec2i(0), size - 1);
      let zq = textureLoad(tex, q, 0).r;
      if (zq <= 0.0 || abs(zq - z) > 4.0 * scene.camRight.w) { continue; }
      n += surfaceNormal(tex, q, zq, 2);
    }
  }
  return normalize(n);
}

fn occlusion(world: vec3f, n: vec3f) -> f32 {
  if (scene.grid.w < 0.5) { return 1.0; }
  let h = scene.grid.y;
  let occ = 0.5 * gridMass(world + n * 1.5 * h) + 0.5 * gridMass(world + n * 3.5 * h);
  return 1.0 - 0.7 * clamp(occ * 1.6, 0.0, 1.0);
}

fn hash3(c: vec3i) -> f32 {
  return hash((u32(c.x) * 73856093u) ^ (u32(c.y) * 19349663u) ^ (u32(c.z) * 83492791u));
}

fn valueNoise(x: vec3f) -> f32 {
  let b = vec3i(floor(x));
  let f = x - floor(x);
  let u = f * f * (3.0 - 2.0 * f);
  var v = 0.0;
  for (var k = 0u; k < 8u; k++) {
    let o = vec3i(i32(k & 1u), i32((k >> 1u) & 1u), i32((k >> 2u) & 1u));
    let w = select(1.0 - u, u, vec3<bool>(o == vec3i(1)));
    v += w.x * w.y * w.z * hash3(b + o);
  }
  return v;
}

/** Bumps the normal with the gradient of 3D noise at the surface point (snow grain). */
fn grain(n: vec3f, world: vec3f, freq: f32, amount: f32) -> vec3f {
  let x = world * freq;
  let e = 0.35;
  let v0 = valueNoise(x);
  let g = vec3f(valueNoise(x + vec3f(e, 0.0, 0.0)) - v0, valueNoise(x + vec3f(0.0, e, 0.0)) - v0,
    valueNoise(x + vec3f(0.0, 0.0, e)) - v0) / e;
  return normalize(n - amount * (g - n * dot(g, n)));
}

fn shadeSnow(p: vec2i, z: f32) -> vec3f {
  let ns = surfaceNormal(snowZ, p, z, 1);
  let detail = textureLoad(snowDetail, p, 0);
  let world = toWorld(p, z);
  let n = grain(normalize(mix(ns, detail.xyz, 0.12)), world, 260.0, 0.6);
  let L = scene.lightDir.xyz;
  let V = normalize(scene.camPos.xyz - world);
  let r = scene.camRight.w;
  let shadow = shadowFactor(world + ns * r * 1.5 + L * r * 2.5);
  let ao = occlusion(world, ns);
  let rnd = detail.w;
  let base = vec3f(0.6, 0.63, 0.68) * (0.94 + 0.06 * rnd);
  // Light wraps past the terminator (scattering in the snow pack).
  let wrap = max(0.0, (dot(n, L) + 0.15) / 1.15);
  let H = normalize(L + V);
  let glint = select(0.0, 3.0 * pow(max(0.0, dot(detail.xyz, H)), 250.0), rnd > 0.975);
  // A faint cool tint where the snow is in shadow.
  let ambientC = ambient(n) * ao * vec3f(0.95, 1.0, 1.08);
  return base * (ambientC + SUN * wrap * shadow) + SUN * glint * shadow;
}

/** What is behind the jelly at a pixel: snow if there is any, else the opaque scene. */
fn behind(p: vec2i) -> vec3f {
  let zs = textureLoad(snowZ, p, 0).r;
  if (zs > 0.0) { return shadeSnow(p, zs); }
  return textureLoad(opaqueColor, p, 0).rgb;
}

fn shadeJelly(p: vec2i, z: f32) -> vec3f {
  let n = smoothNormal(jellyZ, p, z);
  let world = toWorld(p, z);
  let L = scene.lightDir.xyz;
  let V = normalize(scene.camPos.xyz - world);
  let r = scene.camRight.w;
  let thick = max(textureLoad(jellyThick, p, 0).r, 0.0);

  // Refraction: look up the background shifted along the screen-space normal,
  // more where the jelly is thicker. Keep the lookup if snow there is in front.
  let nv = vec2f(dot(n, scene.camRight.xyz), -dot(n, scene.camUp.xyz));
  let shift = -nv * min(thick, 0.12) * scene.surf.y * scene.viewport.y;
  let size = vec2i(textureDimensions(opaqueColor));
  var q = clamp(p + vec2i(round(shift)), vec2i(0), size - 1);
  let zq = textureLoad(snowZ, q, 0).r;
  if (zq > 0.0 && zq < z) { q = p; }
  let back = behind(q);

  // Beer-Lambert absorption: red passes, green and blue are absorbed.
  let T = exp(-vec3f(2.0, 24.0, 17.0) * thick);
  let shadow = shadowFactor(world + n * r * 1.5 + L * r * 2.5);
  let ao = occlusion(world, n);
  let body = vec3f(0.62, 0.035, 0.09);
  let wrap = max(0.0, (dot(n, L) + 0.6) / 1.6);
  // Light scattered inside the body, plus sunlight coming through it toward the eye.
  let through = pow(max(0.0, dot(V, -L)), 3.0) * 0.6;
  let scatter = body * (ambient(n) * 0.7 * ao + SUN * (wrap + through) * (0.3 + 0.7 * shadow)) * (1.0 - T);
  let inside = back * T + scatter;

  let R = reflect(-V, n);
  let fresnel = 0.03 + 0.67 * pow(1.0 - max(0.0, dot(n, V)), 5.0);
  let env = mix(GROUND * 1.3, SKY * 1.6, smoothstep(-0.25, 0.6, R.y)) * (0.4 + 0.6 * ao);
  let H = normalize(L + V);
  let spec = (pow(max(0.0, dot(n, H)), 160.0) * 3.0 + pow(max(0.0, dot(n, H)), 24.0) * 0.12) * shadow;
  // Thin rims (a few particles deep) fade out instead of showing single spheres.
  let coverage = smoothstep(0.15, 0.9, thick / (2.0 * r));
  return mix(behind(p), mix(inside, env, fresnel) + SUN * spec, coverage);
}

@fragment fn composite(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let p = vec2i(pos.xy);
  let zs = textureLoad(snowZ, p, 0).r;
  let zj = textureLoad(jellyZ, p, 0).r;
  var c: vec3f;
  // Debug views of the intermediate buffers: 1 normals, 2 jelly thickness, 3 depth contours.
  let debug = i32(scene.surf.z);
  if (debug > 0) {
    let jellyFront = zj > 0.0 && (zs <= 0.0 || zj < zs);
    let z = select(zs, zj, jellyFront);
    if (z <= 0.0) { return vec4f(display(textureLoad(opaqueColor, p, 0).rgb) * 0.35, 1.0); }
    if (debug == 1) {
      let n = select(surfaceNormal(snowZ, p, zs, 1), smoothNormal(jellyZ, p, zj), jellyFront);
      return vec4f(n * 0.5 + 0.5, 1.0);
    }
    if (debug == 2) { return vec4f(vec3f(select(0.0, textureLoad(jellyThick, p, 0).r * 6.0, jellyFront)), 1.0); }
    return vec4f(vec3f(0.25 + 0.75 * fract(z * 25.0)), 1.0);
  }
  if (zj > 0.0 && (zs <= 0.0 || zj < zs)) {
    c = shadeJelly(p, zj);
  } else {
    c = behind(p);
  }
  return vec4f(display(c), 1.0);
}
`;

interface Targets {
  width: number;
  height: number;
  textures: GPUTexture[];
  opaqueColor: GPUTextureView;
  opaqueDepth: GPUTextureView;
  particleDepth: GPUTextureView;
  snowZ: GPUTextureView;
  snowDetail: GPUTextureView;
  jellyZ: GPUTextureView;
  jellyDetail: GPUTextureView;
  jellyThick: GPUTextureView;
  tmpZ: GPUTextureView;
  tmpThick: GPUTextureView;
  occGroup: GPUBindGroup;
  blurGroups: Map<GPUTextureView, GPUBindGroup>;
  compositeGroup: GPUBindGroup;
}

export interface SurfacePasses {
  /** Records the opaque pass (via drawOpaque), the surface passes and the composite into target. */
  render(
    encoder: GPUCommandEncoder, target: GPUTextureView, width: number, height: number, count: number,
    clearColor: GPUColorDict, drawOpaque: (pass: GPURenderPassEncoder) => void,
  ): void;
}

export async function createSurfacePasses(
  device: GPUDevice,
  format: GPUTextureFormat,
  layouts: { scene: GPUBindGroupLayout; shadow: GPUBindGroupLayout },
  groups: { scene: GPUBindGroup; shadow: GPUBindGroup },
): Promise<SurfacePasses> {
  const module = device.createShaderModule({ label: 'surfaces', code: shader });
  const F = GPUShaderStage.FRAGMENT;
  const unfilterable = { sampleType: 'unfilterable-float' } as const;
  const occLayout = device.createBindGroupLayout({
    label: 'surface occluder', entries: [{ binding: 0, visibility: F, texture: { sampleType: 'depth' } }],
  });
  const blurLayout = device.createBindGroupLayout({
    label: 'surface blur', entries: [{ binding: 1, visibility: F, texture: unfilterable }],
  });
  const compositeLayout = device.createBindGroupLayout({
    label: 'surface composite',
    entries: [
      { binding: 0, visibility: F, texture: { sampleType: 'depth' } },
      ...[2, 3, 4, 5, 6].map((binding) => ({ binding, visibility: F, texture: unfilterable })),
    ],
  });
  const layout = (group2: GPUBindGroupLayout) =>
    device.createPipelineLayout({ bindGroupLayouts: [layouts.scene, layouts.shadow, group2] });

  const depthPipe = (snow: boolean) => device.createRenderPipelineAsync({
    label: `${snow ? 'snow' : 'jelly'} surface depth`, layout: layout(occLayout),
    vertex: { module, entryPoint: 'surfaceVertex', constants: { surfSnow: snow ? 1 : 0 } },
    fragment: { module, entryPoint: 'surfaceDepth', targets: [{ format: LIN_DEPTH }, { format: DETAIL }] },
    depthStencil: { format: OPAQUE_DEPTH, depthWriteEnabled: true, depthCompare: 'less' },
  });
  const add = { srcFactor: 'one', dstFactor: 'one', operation: 'add' } as const;
  const blurPipe = (fmt: GPUTextureFormat, axis: number, width: number, range: number) =>
    device.createRenderPipelineAsync({
      label: `blur ${fmt} ${axis}`, layout: layout(blurLayout),
      vertex: { module, entryPoint: 'fullscreen' },
      fragment: {
        module, entryPoint: 'blur', targets: [{ format: fmt }],
        constants: { blurAxis: axis, blurWidth: width, blurRange: range },
      },
    });
  // Snow: a light blur keeps some of the granular look; jelly: a wide one for a glassy surface.
  const SNOW_BLUR = [2.0, 6], JELLY_BLUR = [2.0, 10], THICK_BLUR = 4;
  const [snowDepth, jellyDepth, thickness, snowH, snowV, jellyH, jellyV, thickH, thickV, composite] = await Promise.all([
    depthPipe(true),
    depthPipe(false),
    device.createRenderPipelineAsync({
      label: 'jelly thickness', layout: layout(occLayout),
      vertex: { module, entryPoint: 'surfaceVertex', constants: { surfSnow: 0 } },
      fragment: { module, entryPoint: 'surfaceThickness', targets: [{ format: THICK, blend: { color: add, alpha: add } }] },
    }),
    blurPipe(LIN_DEPTH, 0, SNOW_BLUR[0], SNOW_BLUR[1]),
    blurPipe(LIN_DEPTH, 1, SNOW_BLUR[0], SNOW_BLUR[1]),
    blurPipe(LIN_DEPTH, 0, JELLY_BLUR[0], JELLY_BLUR[1]),
    blurPipe(LIN_DEPTH, 1, JELLY_BLUR[0], JELLY_BLUR[1]),
    blurPipe(THICK, 0, THICK_BLUR, 0),
    blurPipe(THICK, 1, THICK_BLUR, 0),
    device.createRenderPipelineAsync({
      label: 'surface composite', layout: layout(compositeLayout),
      vertex: { module, entryPoint: 'fullscreen' },
      fragment: { module, entryPoint: 'composite', targets: [{ format }] },
    }),
  ]);

  let t: Targets | undefined;
  function targets(width: number, height: number): Targets {
    if (t && t.width === width && t.height === height) return t;
    t?.textures.forEach((x) => x.destroy());
    const textures: GPUTexture[] = [];
    const make = (label: string, fmt: GPUTextureFormat) => {
      const tex = device.createTexture({
        label, size: [width, height], format: fmt,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      });
      textures.push(tex);
      return tex.createView();
    };
    const v = {
      opaqueColor: make('opaque color', HDR_FORMAT),
      opaqueDepth: make('opaque depth', OPAQUE_DEPTH),
      particleDepth: make('particle depth', OPAQUE_DEPTH),
      snowZ: make('snow depth', LIN_DEPTH),
      snowDetail: make('snow detail', DETAIL),
      jellyZ: make('jelly depth', LIN_DEPTH),
      jellyDetail: make('jelly detail', DETAIL),
      jellyThick: make('jelly thickness', THICK),
      tmpZ: make('blur temp', LIN_DEPTH),
      tmpThick: make('thickness temp', THICK),
    };
    const blurGroups = new Map<GPUTextureView, GPUBindGroup>();
    for (const src of [v.snowZ, v.jellyZ, v.tmpZ, v.jellyThick, v.tmpThick]) {
      blurGroups.set(src, device.createBindGroup({ layout: blurLayout, entries: [{ binding: 1, resource: src }] }));
    }
    t = {
      width, height, textures, ...v, blurGroups,
      occGroup: device.createBindGroup({ layout: occLayout, entries: [{ binding: 0, resource: v.opaqueDepth }] }),
      compositeGroup: device.createBindGroup({
        layout: compositeLayout,
        entries: [
          { binding: 0, resource: v.opaqueDepth },
          { binding: 2, resource: v.opaqueColor },
          { binding: 3, resource: v.snowZ },
          { binding: 4, resource: v.snowDetail },
          { binding: 5, resource: v.jellyZ },
          { binding: 6, resource: v.jellyThick },
        ],
      }),
    };
    return t;
  }

  const clear0 = { r: 0, g: 0, b: 0, a: 0 };
  function fullscreen(encoder: GPUCommandEncoder, pipe: GPURenderPipeline, group: GPUBindGroup, out: GPUTextureView) {
    const pass = encoder.beginRenderPass({
      label: pipe.label, colorAttachments: [{ view: out, loadOp: 'clear', clearValue: clear0, storeOp: 'store' }],
    });
    pass.setPipeline(pipe);
    pass.setBindGroup(0, groups.scene);
    pass.setBindGroup(1, groups.shadow);
    pass.setBindGroup(2, group);
    pass.draw(3);
    pass.end();
  }

  return {
    render(encoder, target, width, height, count, clearColor, drawOpaque) {
      const x = targets(width, height);
      const opaque = encoder.beginRenderPass({
        label: 'opaque',
        colorAttachments: [{ view: x.opaqueColor, clearValue: clearColor, loadOp: 'clear', storeOp: 'store' }],
        depthStencilAttachment: { view: x.opaqueDepth, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' },
      });
      drawOpaque(opaque);
      opaque.end();

      for (const [pipe, z, detail] of [[snowDepth, x.snowZ, x.snowDetail], [jellyDepth, x.jellyZ, x.jellyDetail]] as const) {
        const pass = encoder.beginRenderPass({
          label: pipe.label,
          colorAttachments: [
            { view: z, clearValue: clear0, loadOp: 'clear', storeOp: 'store' },
            { view: detail, clearValue: clear0, loadOp: 'clear', storeOp: 'store' },
          ],
          depthStencilAttachment: { view: x.particleDepth, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' },
        });
        if (count > 0) {
          pass.setPipeline(pipe);
          pass.setBindGroup(0, groups.scene);
          pass.setBindGroup(1, groups.shadow);
          pass.setBindGroup(2, x.occGroup);
          pass.draw(6, count);
        }
        pass.end();
      }
      const thick = encoder.beginRenderPass({
        label: 'jelly thickness',
        colorAttachments: [{ view: x.jellyThick, clearValue: clear0, loadOp: 'clear', storeOp: 'store' }],
      });
      if (count > 0) {
        thick.setPipeline(thickness);
        thick.setBindGroup(0, groups.scene);
        thick.setBindGroup(1, groups.shadow);
        thick.setBindGroup(2, x.occGroup);
        thick.draw(6, count);
      }
      thick.end();

      const g = (v: GPUTextureView) => x.blurGroups.get(v)!;
      fullscreen(encoder, snowH, g(x.snowZ), x.tmpZ);
      fullscreen(encoder, snowV, g(x.tmpZ), x.snowZ);
      for (let i = 0; i < 2; i++) {
        fullscreen(encoder, jellyH, g(x.jellyZ), x.tmpZ);
        fullscreen(encoder, jellyV, g(x.tmpZ), x.jellyZ);
      }
      fullscreen(encoder, thickH, g(x.jellyThick), x.tmpThick);
      fullscreen(encoder, thickV, g(x.tmpThick), x.jellyThick);
      fullscreen(encoder, composite, x.compositeGroup, target);
    },
  };
}
