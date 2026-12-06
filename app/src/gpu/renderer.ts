/**
 * Particle renderer: shaded sphere impostors read straight from the shared
 * particle buffer (no copies), an orbit camera, the inner walls of the
 * simulation box, and a directional-light shadow map.
 *
 * Shading: when the solver's grid is bound, each particle also gets a smooth
 * surface normal from the gradient of the grid mass and an ambient-occlusion
 * term from the mass just outside the surface. Blending that normal into the
 * per-sphere normal shades a block by its faces instead of as loose beads.
 * Lighting is computed in linear space (sky/ground ambient, warm key light)
 * and tone-mapped.
 *
 * Started from Ian's static impostor renderer; this version adds the
 * perspective orbit camera, world-space impostors with correct depth, the
 * shadow pass, the domain walls and the collider sphere.
 */
import { MATERIAL, PARTICLE_WGSL } from '../common/particleFormat';
import { invert, lookAt, multiply, normalize, ortho, perspective, transformPoint, type Vec3 } from './mat4';

/** Clear color, already in display (gamma) space. */
export const SCENE_BACKGROUND = { r: 0.105, g: 0.125, b: 0.16, a: 1 };

const DEPTH_FORMAT: GPUTextureFormat = 'depth24plus';
const SHADOW_FORMAT: GPUTextureFormat = 'depth32float';
const SHADOW_SIZE = 2048;
const SCENE_BYTES = 288;
/** Direction toward the light, world space. */
const LIGHT_DIR: Vec3 = normalize([0.38, 1.0, 0.5]);
const DOMAIN_CENTER: Vec3 = [0.5, 0.45, 0.5];

const shader = /* wgsl */ `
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

// ---------------- particles and collider (camera pass) ----------------
struct SphereVertex {
  @builtin(position) position: vec4f,
  @location(0) corner: vec2f,
  @location(1) @interpolate(flat) center: vec3f,
  @location(2) @interpolate(flat) radius: f32,
  @location(3) @interpolate(flat) kind: u32, // material id, or 99 for the collider
  @location(4) @interpolate(flat) smoothN: vec4f, // grid surface normal, w = how much to trust it
  @location(5) @interpolate(flat) misc: vec2f,    // ambient occlusion, per-particle random
};

fn billboard(center: vec3f, radius: f32, vi: u32, kind: u32) -> SphereVertex {
  let c = CORNERS[vi];
  // 1.15: perspective makes the silhouette a bit larger than the radius.
  let world = center + (scene.camRight.xyz * c.x + scene.camUp.xyz * c.y) * radius * 1.15;
  return SphereVertex(scene.viewProj * vec4f(world, 1.0), c * 1.15, center, radius, kind, vec4f(0.0), vec2f(1.0, 0.0));
}

fn hash(i: u32) -> f32 {
  var x = i * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return f32((x >> 22u) ^ x) / 4294967295.0;
}

@vertex fn particleVertex(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> SphereVertex {
  let p = particles[ii];
  var out = billboard(p.x, scene.camRight.w, vi, p.material);
  out.misc.y = hash(ii);
  if (scene.grid.w > 0.5) {
    // Surface normal = -grad(mass); only meaningful near the surface, where |grad| is large.
    let h = scene.grid.y;
    let grad = vec3f(
      gridMass(p.x + vec3f(h, 0.0, 0.0)) - gridMass(p.x - vec3f(h, 0.0, 0.0)),
      gridMass(p.x + vec3f(0.0, h, 0.0)) - gridMass(p.x - vec3f(0.0, h, 0.0)),
      gridMass(p.x + vec3f(0.0, 0.0, h)) - gridMass(p.x - vec3f(0.0, 0.0, h)));
    let len = length(grad);
    if (len > 1e-4) {
      let n = -grad / len;
      out.smoothN = vec4f(n, smoothstep(0.05, 0.35, len));
      // Occlusion: how much material sits just outside this surface point.
      let occ = 0.5 * gridMass(p.x + n * 2.0 * h) + 0.5 * gridMass(p.x + n * 4.0 * h);
      out.misc.x = 1.0 - 0.75 * clamp(occ * 1.6, 0.0, 1.0);
    }
  }
  return out;
}

@vertex fn colliderVertex(@builtin(vertex_index) vi: u32) -> SphereVertex {
  return billboard(scene.collider.xyz, scene.collider.w, vi, 99u);
}

struct SphereFragment {
  @location(0) color: vec4f,
  @builtin(frag_depth) depth: f32,
};

@fragment fn sphereFragment(in: SphereVertex) -> SphereFragment {
  let r2 = dot(in.corner, in.corner);
  if (r2 > 1.0) { discard; }
  let front = sqrt(1.0 - r2);
  let n = normalize(scene.camRight.xyz * in.corner.x + scene.camUp.xyz * in.corner.y + scene.camBack.xyz * front);
  let surface = in.center + n * in.radius;
  let clip = scene.viewProj * vec4f(surface, 1.0);

  let L = scene.lightDir.xyz;
  let shadow = shadowFactor(surface + n * in.radius * 0.6);
  let V = normalize(scene.camPos.xyz - surface);
  let ao = in.misc.x;
  var color: vec3f;
  if (in.kind == 99u) {
    // Collider: brushed metal.
    let H = normalize(L + V);
    let base = vec3f(0.3, 0.33, 0.37);
    color = base * (ambient(n) * ao + SUN * max(0.0, dot(n, L)) * shadow)
      + SUN * 0.6 * pow(max(0.0, dot(n, H)), 60.0) * shadow;
  } else if (in.kind == ${MATERIAL.SNOW}u) {
    // Snow: bright, matte, light wraps around the shading terminator (scattering);
    // a few grains glint.
    let ns = normalize(mix(n, in.smoothN.xyz, 0.6 * in.smoothN.w));
    let base = vec3f(0.74, 0.77, 0.83) * (0.92 + 0.08 * in.misc.y);
    let wrap = max(0.0, (dot(ns, L) + 0.35) / 1.35);
    let H = normalize(L + V);
    let glint = select(0.0, 2.5 * pow(max(0.0, dot(n, H)), 200.0), in.misc.y > 0.97);
    color = base * (ambient(ns) * ao + SUN * wrap * shadow) + SUN * glint * shadow;
  } else {
    // Jelly: glossy smooth surface, light scattered inside keeps the color
    // saturated in shadow, Fresnel reflection of the sky at grazing angles.
    let ns = normalize(mix(n, in.smoothN.xyz, 0.85 * in.smoothN.w));
    let base = vec3f(0.7, 0.045, 0.12);
    let wrap = max(0.0, (dot(ns, L) + 0.5) / 1.5);
    let H = normalize(L + V);
    let spec = pow(max(0.0, dot(ns, H)), 90.0) * 1.4;
    let fresnel = 0.04 + 0.96 * pow(1.0 - max(0.0, dot(ns, V)), 5.0);
    let inner = base * vec3f(0.35, 0.15, 0.2) * ao; // light scattered through the body
    color = base * (ambient(ns) * 0.5 * ao + SUN * wrap * (0.3 + 0.7 * shadow)) + inner
      + SKY * fresnel * 0.35 * ao + SUN * spec * shadow;
  }
  return SphereFragment(vec4f(display(color), 1.0), clip.z / clip.w);
}

// ---------------- shadow pass (light's view, depth only) ----------------
struct ShadowVertex {
  @builtin(position) position: vec4f,
  @location(0) corner: vec2f,
  @location(1) @interpolate(flat) center: vec3f,
  @location(2) @interpolate(flat) radius: f32,
};

fn lightBillboard(center: vec3f, radius: f32, vi: u32) -> ShadowVertex {
  let c = CORNERS[vi];
  let world = center + (scene.lightRight.xyz * c.x + scene.lightUp.xyz * c.y) * radius;
  return ShadowVertex(scene.lightViewProj * vec4f(world, 1.0), c, center, radius);
}

@vertex fn particleShadowVertex(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> ShadowVertex {
  return lightBillboard(particles[ii].x, scene.camRight.w, vi);
}

@vertex fn colliderShadowVertex(@builtin(vertex_index) vi: u32) -> ShadowVertex {
  return lightBillboard(scene.collider.xyz, scene.collider.w, vi);
}

@fragment fn shadowFragment(in: ShadowVertex) -> @builtin(frag_depth) f32 {
  let r2 = dot(in.corner, in.corner);
  if (r2 > 1.0) { discard; }
  let surface = in.center + (scene.lightRight.xyz * in.corner.x + scene.lightUp.xyz * in.corner.y
    + scene.lightDir.xyz * sqrt(1.0 - r2)) * in.radius;
  return (scene.lightViewProj * vec4f(surface, 1.0)).z;
}

// ---------------- domain walls ----------------
struct WallVertex {
  @builtin(position) position: vec4f,
  @location(0) world: vec3f,
  @location(1) @interpolate(flat) normal: vec3f, // points into the box
};

// Unit cube faces as two triangles each; the normal points inward.
fn cubeCorner(face: u32, vi: u32) -> vec3f {
  let q = CORNERS[vi] * 0.5 + 0.5;
  switch (face) {
    case 0u: { return vec3f(q.x, 0.0, q.y); }        // floor
    case 1u: { return vec3f(0.0, q.x, q.y); }        // x = 0
    case 2u: { return vec3f(1.0, q.x, q.y); }        // x = 1
    case 3u: { return vec3f(q.x, q.y, 0.0); }        // z = 0
    default: { return vec3f(q.x, q.y, 1.0); }       // z = 1
  }
}

fn cubeNormal(face: u32) -> vec3f {
  switch (face) {
    case 0u: { return vec3f(0.0, 1.0, 0.0); }
    case 1u: { return vec3f(1.0, 0.0, 0.0); }
    case 2u: { return vec3f(-1.0, 0.0, 0.0); }
    case 3u: { return vec3f(0.0, 0.0, 1.0); }
    default: { return vec3f(0.0, 0.0, -1.0); }
  }
}

@vertex fn wallVertex(@builtin(vertex_index) vi: u32, @builtin(instance_index) face: u32) -> WallVertex {
  let p = cubeCorner(face, vi);
  return WallVertex(scene.viewProj * vec4f(p, 1.0), p, cubeNormal(face));
}

@fragment fn wallFragment(in: WallVertex) -> @location(0) vec4f {
  // Only draw the walls whose inside faces the camera (the far walls).
  if (dot(in.normal, scene.camPos.xyz - in.world) < 0.0) { discard; }
  let isFloor = in.normal.y > 0.5;
  // Grid lines every 0.1 on the plane of the wall.
  let uv = select(select(in.world.xy, in.world.zy, abs(in.normal.x) > 0.5), in.world.xz, isFloor) * 10.0;
  let lineDistance = abs(fract(uv + 0.5) - 0.5) / fwidth(uv);
  let line = 1.0 - smoothstep(0.15, 1.1, min(lineDistance.x, lineDistance.y));
  let shadow = shadowFactor(in.world + in.normal * 0.002);
  let lambert = max(0.0, dot(in.normal, scene.lightDir.xyz));
  let baseColor = select(vec3f(0.04, 0.05, 0.07), vec3f(0.075, 0.08, 0.09), isFloor);
  // Contact shadow: darken the floor under material sitting on it.
  var ao = 1.0;
  if (scene.grid.w > 0.5 && isFloor) {
    ao = 1.0 - 0.6 * clamp(1.5 * gridMass(in.world + vec3f(0.0, 1.5 * scene.grid.y, 0.0)), 0.0, 1.0);
  }
  let lit = baseColor * (ambient(in.normal) * 1.2 * ao + SUN * 0.8 * lambert * shadow);
  return vec4f(display(lit + line * vec3f(0.03, 0.04, 0.06)), 1.0);
}
`;

export interface OrbitCamera {
  target: Vec3;
  yaw: number;
  pitch: number;
  distance: number;
  fovY: number;
}

export interface ParticleRenderer {
  readonly camera: OrbitCamera;
  /** World-space particle radius. */
  radius: number;
  collider: { center: Vec3; radius: number; visible: boolean };
  /** Records the shadow pass and the camera pass. */
  render(encoder: GPUCommandEncoder, target: GPUTextureView, width: number, height: number, count: number): void;
  /** World-space ray through a pixel (CSS pixels of the canvas). */
  ray(px: number, py: number, width: number, height: number): { origin: Vec3; dir: Vec3 };
  /** Camera position and forward direction for the last frame. */
  eye(): { position: Vec3; forward: Vec3 };
}

export async function createParticleRenderer(
  device: GPUDevice,
  format: GPUTextureFormat,
  particleBuffer: GPUBuffer,
  options: {
    radius?: number;
    camera?: Partial<OrbitCamera>;
    /** The solver's grid (gridV: vec4f per node, w = mass), for smooth normals and occlusion. */
    grid?: { buffer: GPUBuffer; resolution: number; rho: number };
  } = {},
): Promise<ParticleRenderer> {
  const module = device.createShaderModule({ label: 'renderer', code: shader });
  const sceneLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } },
    ],
  });
  const shadowLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'depth' } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'comparison' } },
    ],
  });
  const mainLayout = device.createPipelineLayout({ bindGroupLayouts: [sceneLayout, shadowLayout] });
  const lightLayout = device.createPipelineLayout({ bindGroupLayouts: [sceneLayout] });
  const depth = { format: DEPTH_FORMAT, depthWriteEnabled: true, depthCompare: 'less' } as const;
  const shadowDepth = { format: SHADOW_FORMAT, depthWriteEnabled: true, depthCompare: 'less' } as const;

  const [particlePipe, colliderPipe, wallPipe, particleShadowPipe, colliderShadowPipe] = await Promise.all([
    device.createRenderPipelineAsync({
      label: 'particles', layout: mainLayout,
      vertex: { module, entryPoint: 'particleVertex' },
      fragment: { module, entryPoint: 'sphereFragment', targets: [{ format }] },
      depthStencil: depth,
    }),
    device.createRenderPipelineAsync({
      label: 'collider', layout: mainLayout,
      vertex: { module, entryPoint: 'colliderVertex' },
      fragment: { module, entryPoint: 'sphereFragment', targets: [{ format }] },
      depthStencil: depth,
    }),
    device.createRenderPipelineAsync({
      label: 'walls', layout: mainLayout,
      vertex: { module, entryPoint: 'wallVertex' },
      fragment: { module, entryPoint: 'wallFragment', targets: [{ format }] },
      depthStencil: depth,
    }),
    device.createRenderPipelineAsync({
      label: 'particle shadows', layout: lightLayout,
      vertex: { module, entryPoint: 'particleShadowVertex' },
      fragment: { module, entryPoint: 'shadowFragment', targets: [] },
      depthStencil: shadowDepth,
    }),
    device.createRenderPipelineAsync({
      label: 'collider shadow', layout: lightLayout,
      vertex: { module, entryPoint: 'colliderShadowVertex' },
      fragment: { module, entryPoint: 'shadowFragment', targets: [] },
      depthStencil: shadowDepth,
    }),
  ]);

  const sceneBuffer = device.createBuffer({
    label: 'scene uniforms', size: SCENE_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const grid = options.grid;
  const gridBuffer = grid?.buffer ?? device.createBuffer({ label: 'no grid', size: 16, usage: GPUBufferUsage.STORAGE });
  const sceneGroup = device.createBindGroup({
    layout: sceneLayout,
    entries: [
      { binding: 0, resource: { buffer: sceneBuffer } },
      { binding: 1, resource: { buffer: particleBuffer } },
      { binding: 2, resource: { buffer: gridBuffer } },
    ],
  });
  const shadowTexture = device.createTexture({
    label: 'shadow map', size: [SHADOW_SIZE, SHADOW_SIZE], format: SHADOW_FORMAT,
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
  });
  const shadowView = shadowTexture.createView();
  const shadowGroup = device.createBindGroup({
    layout: shadowLayout,
    entries: [
      { binding: 0, resource: shadowView },
      { binding: 1, resource: device.createSampler({ compare: 'less', magFilter: 'linear', minFilter: 'linear' }) },
    ],
  });

  // Light: orthographic, covering the whole unit box.
  const lightEye: Vec3 = [
    DOMAIN_CENTER[0] + LIGHT_DIR[0] * 2, DOMAIN_CENTER[1] + LIGHT_DIR[1] * 2, DOMAIN_CENTER[2] + LIGHT_DIR[2] * 2,
  ];
  const light = lookAt(lightEye, DOMAIN_CENTER);
  const lightViewProj = multiply(ortho(-0.95, 0.95, -0.95, 0.95, 0.8, 3.4), light.view);

  const camera: OrbitCamera = {
    target: [0.5, 0.3, 0.5], yaw: 0.6, pitch: 0.42, distance: 2.0, fovY: (40 * Math.PI) / 180,
    ...options.camera,
  };
  let depthTexture: GPUTexture | undefined;
  let lastViewProj = new Float32Array(16);
  let lastEye: Vec3 = [0, 0, 0];
  let lastForward: Vec3 = [0, 0, -1];
  const data = new Float32Array(SCENE_BYTES / 4);

  const renderer: ParticleRenderer = {
    camera,
    // 0.4 dx: neighbours (spacing dx / 2) overlap, so a block reads as a surface.
    radius: options.radius ?? 0.4 / 64,
    collider: { center: [0.5, 0.3, 0.5], radius: 0.1, visible: false },

    render(encoder, target, width, height, count) {
      if (!depthTexture || depthTexture.width !== width || depthTexture.height !== height) {
        depthTexture?.destroy();
        depthTexture = device.createTexture({
          label: 'scene depth', size: [width, height], format: DEPTH_FORMAT, usage: GPUTextureUsage.RENDER_ATTACHMENT,
        });
      }
      const cp = Math.cos(camera.pitch), sp = Math.sin(camera.pitch);
      const eye: Vec3 = [
        camera.target[0] + camera.distance * cp * Math.sin(camera.yaw),
        camera.target[1] + camera.distance * sp,
        camera.target[2] + camera.distance * cp * Math.cos(camera.yaw),
      ];
      const view = lookAt(eye, camera.target);
      const viewProj = multiply(perspective(camera.fovY, width / height, 0.05, 20), view.view);
      lastViewProj = viewProj;
      lastEye = eye;
      lastForward = [-view.back[0], -view.back[1], -view.back[2]];

      data.set(viewProj, 0);
      data.set(lightViewProj, 16);
      data.set([...view.right, renderer.radius], 32);
      data.set([...view.up, 0], 36);
      data.set([...view.back, 1 / SHADOW_SIZE], 40);
      data.set([...eye, 1], 44);
      data.set([...LIGHT_DIR, 0], 48);
      data.set([...light.right, 0], 52);
      data.set([...light.up, 0], 56);
      data.set([...renderer.collider.center, renderer.collider.radius], 60);
      data.set([renderer.collider.visible ? 1 : 0, 0, 0, 0], 64);
      if (grid) {
        const dx = 1 / grid.resolution;
        data.set([grid.resolution, dx, 1 / (grid.rho * dx ** 3), 1], 68);
      }
      device.queue.writeBuffer(sceneBuffer, 0, data);

      const shadowPass = encoder.beginRenderPass({
        label: 'shadow',
        colorAttachments: [],
        depthStencilAttachment: { view: shadowView, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' },
      });
      shadowPass.setBindGroup(0, sceneGroup);
      if (count > 0) {
        shadowPass.setPipeline(particleShadowPipe);
        shadowPass.draw(6, count);
      }
      if (renderer.collider.visible) {
        shadowPass.setPipeline(colliderShadowPipe);
        shadowPass.draw(6);
      }
      shadowPass.end();

      const pass = encoder.beginRenderPass({
        label: 'camera',
        colorAttachments: [{ view: target, clearValue: SCENE_BACKGROUND, loadOp: 'clear', storeOp: 'store' }],
        depthStencilAttachment: {
          view: depthTexture.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard',
        },
      });
      pass.setBindGroup(0, sceneGroup);
      pass.setBindGroup(1, shadowGroup);
      pass.setPipeline(wallPipe);
      pass.draw(6, 5);
      if (count > 0) {
        pass.setPipeline(particlePipe);
        pass.draw(6, count);
      }
      if (renderer.collider.visible) {
        pass.setPipeline(colliderPipe);
        pass.draw(6);
      }
      pass.end();
    },

    ray(px, py, width, height) {
      const inv = invert(lastViewProj);
      const ndcX = (px / width) * 2 - 1, ndcY = 1 - (py / height) * 2;
      const a = transformPoint(inv, [ndcX, ndcY, 0, 1]);
      const b = transformPoint(inv, [ndcX, ndcY, 1, 1]);
      const p0: Vec3 = [a[0] / a[3], a[1] / a[3], a[2] / a[3]];
      const p1: Vec3 = [b[0] / b[3], b[1] / b[3], b[2] / b[3]];
      return { origin: p0, dir: normalize([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]) };
    },

    eye() {
      return { position: lastEye, forward: lastForward };
    },
  };
  return renderer;
}
