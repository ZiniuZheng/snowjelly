import{r as e,t}from"./particleFormat-CE-9gDM2.js";async function n(e){if(!(`gpu`in navigator)||!navigator.gpu)throw Error(`WebGPU is not available in this browser. Use a recent Chrome or Edge.`);let t=await navigator.gpu.requestAdapter({powerPreference:`high-performance`});if(!t)throw Error(`No WebGPU adapter found (GPU blocklisted or disabled?).`);let n=await t.requestDevice({requiredLimits:{maxStorageBufferBindingSize:t.limits.maxStorageBufferBindingSize,maxBufferSize:t.limits.maxBufferSize}});n.lost.then(e=>console.error(`WebGPU device lost (${e.reason}): ${e.message}`)),n.addEventListener(`uncapturederror`,e=>console.error(`WebGPU error:`,e.error.message));let r=e.getContext(`webgpu`);if(!r)throw Error(`Could not get a WebGPU canvas context.`);let i=navigator.gpu.getPreferredCanvasFormat();return r.configure({device:n,format:i,alphaMode:`opaque`}),{adapter:t,device:n,context:r,format:i}}function r(e,t=4096){let n=window.devicePixelRatio||1,r=Math.max(1,Math.min(t,Math.round(e.clientWidth*n))),i=Math.max(1,Math.min(t,Math.round(e.clientHeight*n)));return e.width===r&&e.height===i?!1:(e.width=r,e.height=i,!0)}function i(e){let t=e.info,n=[t?.vendor,t?.architecture,t?.device,t?.description].filter(Boolean);return n.length?n.join(` / `):`unknown adapter`}function a(e,t){let n=new Float32Array(16);for(let r=0;r<4;r++)for(let i=0;i<4;i++){let a=0;for(let n=0;n<4;n++)a+=e[n*4+i]*t[r*4+n];n[r*4+i]=a}return n}function o(e,t,n,r){let i=1/Math.tan(e/2),a=1/(n-r);return new Float32Array([i/t,0,0,0,0,i,0,0,0,0,r*a,-1,0,0,r*n*a,0])}function s(e,t,n,r,i,a){return new Float32Array([2/(t-e),0,0,0,0,2/(r-n),0,0,0,0,1/(i-a),0,(e+t)/(e-t),(r+n)/(n-r),i/(i-a),1])}function c(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function l(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function u(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function d(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function f(e,t,n=[0,1,0]){let r=d(c(e,t)),i=d(l(n,r)),a=l(r,i);return{view:new Float32Array([i[0],a[0],r[0],0,i[1],a[1],r[1],0,i[2],a[2],r[2],0,-u(i,e),-u(a,e),-u(r,e),1]),right:i,up:a,back:r}}function p(e){let t=new Float32Array(16),n=e;t[0]=n[5]*n[10]*n[15]-n[5]*n[11]*n[14]-n[9]*n[6]*n[15]+n[9]*n[7]*n[14]+n[13]*n[6]*n[11]-n[13]*n[7]*n[10],t[4]=-n[4]*n[10]*n[15]+n[4]*n[11]*n[14]+n[8]*n[6]*n[15]-n[8]*n[7]*n[14]-n[12]*n[6]*n[11]+n[12]*n[7]*n[10],t[8]=n[4]*n[9]*n[15]-n[4]*n[11]*n[13]-n[8]*n[5]*n[15]+n[8]*n[7]*n[13]+n[12]*n[5]*n[11]-n[12]*n[7]*n[9],t[12]=-n[4]*n[9]*n[14]+n[4]*n[10]*n[13]+n[8]*n[5]*n[14]-n[8]*n[6]*n[13]-n[12]*n[5]*n[10]+n[12]*n[6]*n[9],t[1]=-n[1]*n[10]*n[15]+n[1]*n[11]*n[14]+n[9]*n[2]*n[15]-n[9]*n[3]*n[14]-n[13]*n[2]*n[11]+n[13]*n[3]*n[10],t[5]=n[0]*n[10]*n[15]-n[0]*n[11]*n[14]-n[8]*n[2]*n[15]+n[8]*n[3]*n[14]+n[12]*n[2]*n[11]-n[12]*n[3]*n[10],t[9]=-n[0]*n[9]*n[15]+n[0]*n[11]*n[13]+n[8]*n[1]*n[15]-n[8]*n[3]*n[13]-n[12]*n[1]*n[11]+n[12]*n[3]*n[9],t[13]=n[0]*n[9]*n[14]-n[0]*n[10]*n[13]-n[8]*n[1]*n[14]+n[8]*n[2]*n[13]+n[12]*n[1]*n[10]-n[12]*n[2]*n[9],t[2]=n[1]*n[6]*n[15]-n[1]*n[7]*n[14]-n[5]*n[2]*n[15]+n[5]*n[3]*n[14]+n[13]*n[2]*n[7]-n[13]*n[3]*n[6],t[6]=-n[0]*n[6]*n[15]+n[0]*n[7]*n[14]+n[4]*n[2]*n[15]-n[4]*n[3]*n[14]-n[12]*n[2]*n[7]+n[12]*n[3]*n[6],t[10]=n[0]*n[5]*n[15]-n[0]*n[7]*n[13]-n[4]*n[1]*n[15]+n[4]*n[3]*n[13]+n[12]*n[1]*n[7]-n[12]*n[3]*n[5],t[14]=-n[0]*n[5]*n[14]+n[0]*n[6]*n[13]+n[4]*n[1]*n[14]-n[4]*n[2]*n[13]-n[12]*n[1]*n[6]+n[12]*n[2]*n[5],t[3]=-n[1]*n[6]*n[11]+n[1]*n[7]*n[10]+n[5]*n[2]*n[11]-n[5]*n[3]*n[10]-n[9]*n[2]*n[7]+n[9]*n[3]*n[6],t[7]=n[0]*n[6]*n[11]-n[0]*n[7]*n[10]-n[4]*n[2]*n[11]+n[4]*n[3]*n[10]+n[8]*n[2]*n[7]-n[8]*n[3]*n[6],t[11]=-n[0]*n[5]*n[11]+n[0]*n[7]*n[9]+n[4]*n[1]*n[11]-n[4]*n[3]*n[9]-n[8]*n[1]*n[7]+n[8]*n[3]*n[5],t[15]=n[0]*n[5]*n[10]-n[0]*n[6]*n[9]-n[4]*n[1]*n[10]+n[4]*n[2]*n[9]+n[8]*n[1]*n[6]-n[8]*n[2]*n[5];let r=n[0]*t[0]+n[1]*t[4]+n[2]*t[8]+n[3]*t[12],i=r===0?0:1/r;for(let e=0;e<16;e++)t[e]*=i;return t}function m(e,t){let n=[0,0,0,0];for(let r=0;r<4;r++)n[r]=e[r]*t[0]+e[4+r]*t[1]+e[8+r]*t[2]+e[12+r]*t[3];return n}var h=`
${e}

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
`;function g(e){let t=e=>Math.min(1,Math.max(0,e*(2.51*e+.03)/(e*(2.43*e+.59)+.14))),n=e**2.2,r=0,i=16;for(let e=0;e<60;e++){let e=(r+i)/2;t(e*.9)<n?r=e:i=e}return(r+i)/2}var _=`r32float`,v=`rgba16float`,y=`r16float`,b=`rgba16float`,x=`depth32float`,S=`
${h}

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
  if ((p.material == ${t.SNOW}u) != surfSnow) {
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
`;async function C(e,t,n,r){let i=e.createShaderModule({label:`surfaces`,code:S}),a=GPUShaderStage.FRAGMENT,o={sampleType:`unfilterable-float`},s=e.createBindGroupLayout({label:`surface occluder`,entries:[{binding:0,visibility:a,texture:{sampleType:`depth`}}]}),c=e.createBindGroupLayout({label:`surface blur`,entries:[{binding:1,visibility:a,texture:o}]}),l=e.createBindGroupLayout({label:`surface composite`,entries:[{binding:0,visibility:a,texture:{sampleType:`depth`}},...[2,3,4,5,6].map(e=>({binding:e,visibility:a,texture:o}))]}),u=t=>e.createPipelineLayout({bindGroupLayouts:[n.scene,n.shadow,t]}),d=t=>e.createRenderPipelineAsync({label:`${t?`snow`:`jelly`} surface depth`,layout:u(s),vertex:{module:i,entryPoint:`surfaceVertex`,constants:{surfSnow:+!!t}},fragment:{module:i,entryPoint:`surfaceDepth`,targets:[{format:_},{format:v}]},depthStencil:{format:x,depthWriteEnabled:!0,depthCompare:`less`}}),f={srcFactor:`one`,dstFactor:`one`,operation:`add`},p=(t,n,r,a)=>e.createRenderPipelineAsync({label:`blur ${t} ${n}`,layout:u(c),vertex:{module:i,entryPoint:`fullscreen`},fragment:{module:i,entryPoint:`blur`,targets:[{format:t}],constants:{blurAxis:n,blurWidth:r,blurRange:a}}}),m=[2,6],h=[2,10],[g,C,w,T,E,D,O,k,A,j]=await Promise.all([d(!0),d(!1),e.createRenderPipelineAsync({label:`jelly thickness`,layout:u(s),vertex:{module:i,entryPoint:`surfaceVertex`,constants:{surfSnow:0}},fragment:{module:i,entryPoint:`surfaceThickness`,targets:[{format:y,blend:{color:f,alpha:f}}]}}),p(_,0,m[0],m[1]),p(_,1,m[0],m[1]),p(_,0,h[0],h[1]),p(_,1,h[0],h[1]),p(y,0,4,0),p(y,1,4,0),e.createRenderPipelineAsync({label:`surface composite`,layout:u(l),vertex:{module:i,entryPoint:`fullscreen`},fragment:{module:i,entryPoint:`composite`,targets:[{format:t}]}})]),M;function N(t,n){if(M&&M.width===t&&M.height===n)return M;M?.textures.forEach(e=>e.destroy());let r=[],i=(i,a)=>{let o=e.createTexture({label:i,size:[t,n],format:a,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});return r.push(o),o.createView()},a={opaqueColor:i(`opaque color`,b),opaqueDepth:i(`opaque depth`,x),particleDepth:i(`particle depth`,x),snowZ:i(`snow depth`,_),snowDetail:i(`snow detail`,v),jellyZ:i(`jelly depth`,_),jellyDetail:i(`jelly detail`,v),jellyThick:i(`jelly thickness`,y),tmpZ:i(`blur temp`,_),tmpThick:i(`thickness temp`,y)},o=new Map;for(let t of[a.snowZ,a.jellyZ,a.tmpZ,a.jellyThick,a.tmpThick])o.set(t,e.createBindGroup({layout:c,entries:[{binding:1,resource:t}]}));return M={width:t,height:n,textures:r,...a,blurGroups:o,occGroup:e.createBindGroup({layout:s,entries:[{binding:0,resource:a.opaqueDepth}]}),compositeGroup:e.createBindGroup({layout:l,entries:[{binding:0,resource:a.opaqueDepth},{binding:2,resource:a.opaqueColor},{binding:3,resource:a.snowZ},{binding:4,resource:a.snowDetail},{binding:5,resource:a.jellyZ},{binding:6,resource:a.jellyThick}]})},M}let P={r:0,g:0,b:0,a:0};function F(e,t,n,i){let a=e.beginRenderPass({label:t.label,colorAttachments:[{view:i,loadOp:`clear`,clearValue:P,storeOp:`store`}]});a.setPipeline(t),a.setBindGroup(0,r.scene),a.setBindGroup(1,r.shadow),a.setBindGroup(2,n),a.draw(3),a.end()}return{render(e,t,n,i,a,o,s){let c=N(n,i),l=e.beginRenderPass({label:`opaque`,colorAttachments:[{view:c.opaqueColor,clearValue:o,loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:c.opaqueDepth,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});s(l),l.end();for(let[t,n,i]of[[g,c.snowZ,c.snowDetail],[C,c.jellyZ,c.jellyDetail]]){let o=e.beginRenderPass({label:t.label,colorAttachments:[{view:n,clearValue:P,loadOp:`clear`,storeOp:`store`},{view:i,clearValue:P,loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:c.particleDepth,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`discard`}});a>0&&(o.setPipeline(t),o.setBindGroup(0,r.scene),o.setBindGroup(1,r.shadow),o.setBindGroup(2,c.occGroup),o.draw(6,a)),o.end()}let u=e.beginRenderPass({label:`jelly thickness`,colorAttachments:[{view:c.jellyThick,clearValue:P,loadOp:`clear`,storeOp:`store`}]});a>0&&(u.setPipeline(w),u.setBindGroup(0,r.scene),u.setBindGroup(1,r.shadow),u.setBindGroup(2,c.occGroup),u.draw(6,a)),u.end();let d=e=>c.blurGroups.get(e);F(e,T,d(c.snowZ),c.tmpZ),F(e,E,d(c.tmpZ),c.snowZ);for(let t=0;t<2;t++)F(e,D,d(c.jellyZ),c.tmpZ),F(e,O,d(c.tmpZ),c.jellyZ);F(e,k,d(c.jellyThick),c.tmpThick),F(e,A,d(c.tmpThick),c.jellyThick),F(e,j,c.compositeGroup,t)}}}var w={r:.105,g:.125,b:.16,a:1},T=x,E=`depth32float`,D=2048,O=.05,k=20,A=d([.38,1,.5]),j=[.5,.45,.5],M=`
${h}

/** true: write linear radiance (the HDR target of the surface renderer), false: display color. */
override linearOut: bool = false;

fn outColor(c: vec3f) -> vec4f {
  return vec4f(select(display(c), c, linearOut), 1.0);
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
  } else if (in.kind == ${t.SNOW}u) {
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
  return SphereFragment(outColor(color), clip.z / clip.w);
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
  return outColor(lit + line * vec3f(0.03, 0.04, 0.06));
}
`;async function N(e,t,n,r={}){let i=e.createShaderModule({label:`renderer`,code:M}),c=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}}]}),l=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`depth`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:`comparison`}}]}),u=e.createPipelineLayout({bindGroupLayouts:[c,l]}),h=e.createPipelineLayout({bindGroupLayouts:[c]}),_={format:T,depthWriteEnabled:!0,depthCompare:`less`},v={format:E,depthWriteEnabled:!0,depthCompare:`less`},[y,x,S,N,P]=await Promise.all([e.createRenderPipelineAsync({label:`particles`,layout:u,vertex:{module:i,entryPoint:`particleVertex`},fragment:{module:i,entryPoint:`sphereFragment`,targets:[{format:t}]},depthStencil:_}),e.createRenderPipelineAsync({label:`collider`,layout:u,vertex:{module:i,entryPoint:`colliderVertex`},fragment:{module:i,entryPoint:`sphereFragment`,targets:[{format:t}]},depthStencil:_}),e.createRenderPipelineAsync({label:`walls`,layout:u,vertex:{module:i,entryPoint:`wallVertex`},fragment:{module:i,entryPoint:`wallFragment`,targets:[{format:t}]},depthStencil:_}),e.createRenderPipelineAsync({label:`particle shadows`,layout:h,vertex:{module:i,entryPoint:`particleShadowVertex`},fragment:{module:i,entryPoint:`shadowFragment`,targets:[]},depthStencil:v}),e.createRenderPipelineAsync({label:`collider shadow`,layout:h,vertex:{module:i,entryPoint:`colliderShadowVertex`},fragment:{module:i,entryPoint:`shadowFragment`,targets:[]},depthStencil:v})]),F=(t,n)=>e.createRenderPipelineAsync({label:t,layout:u,vertex:{module:i,entryPoint:n},fragment:{module:i,entryPoint:n===`wallVertex`?`wallFragment`:`sphereFragment`,targets:[{format:b}],constants:{linearOut:1}},depthStencil:_}),I=r.surfaces!==void 0,[L,R]=I?await Promise.all([F(`walls (linear)`,`wallVertex`),F(`collider (linear)`,`colliderVertex`)]):[void 0,void 0],z=e.createBuffer({label:`scene uniforms`,size:336,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),B=r.grid,V=B?.buffer??e.createBuffer({label:`no grid`,size:16,usage:GPUBufferUsage.STORAGE}),H=e.createBindGroup({layout:c,entries:[{binding:0,resource:{buffer:z}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:V}}]}),U=e.createTexture({label:`shadow map`,size:[D,D],format:E,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView(),W=e.createBindGroup({layout:l,entries:[{binding:0,resource:U},{binding:1,resource:e.createSampler({compare:`less`,magFilter:`linear`,minFilter:`linear`})}]}),G=I?await C(e,t,{scene:c,shadow:l},{scene:H,shadow:W}):void 0,ee={r:g(w.r),g:g(w.g),b:g(w.b),a:1},K=f([j[0]+A[0]*2,j[1]+A[1]*2,j[2]+A[2]*2],j),te=a(s(-.95,.95,-.95,.95,.8,3.4),K.view),q={target:[.5,.3,.5],yaw:.6,pitch:.42,distance:2,fovY:40*Math.PI/180,...r.camera},J,Y=new Float32Array(16),X=[0,0,0],Z=[0,0,-1],Q=new Float32Array(84),$={camera:q,radius:r.radius??.4/64,collider:{center:[.5,.3,.5],radius:.1,visible:!1},surfaces:r.surfaces??!1,surfaceDebug:0,render(t,n,r,i,s){let c=$.surfaces&&!!G;c||J&&J.width===r&&J.height===i||(J?.destroy(),J=e.createTexture({label:`scene depth`,size:[r,i],format:T,usage:GPUTextureUsage.RENDER_ATTACHMENT}));let l=Math.cos(q.pitch),u=Math.sin(q.pitch),d=[q.target[0]+q.distance*l*Math.sin(q.yaw),q.target[1]+q.distance*u,q.target[2]+q.distance*l*Math.cos(q.yaw)],p=f(d,q.target),m=o(q.fovY,r/i,O,k),h=a(m,p.view);if(Y=h,X=d,Z=[-p.back[0],-p.back[1],-p.back[2]],Q.set(h,0),Q.set(te,16),Q.set([...p.right,$.radius],32),Q.set([...p.up,0],36),Q.set([...p.back,1/D],40),Q.set([...d,1],44),Q.set([...A,0],48),Q.set([...K.right,0],52),Q.set([...K.up,0],56),Q.set([...$.collider.center,$.collider.radius],60),Q.set([+!!$.collider.visible,0,0,0],64),B){let e=1/B.resolution;Q.set([B.resolution,e,1/(B.rho*e**3),1],68)}Q.set([m[0],m[5],O,k],72),Q.set([r,i,1/r,1/i],76);let g=B?.5/B.resolution:$.radius*1.6;Q.set([g**3/(4/3*Math.PI*$.radius**3),.35,$.surfaceDebug,0],80),e.queue.writeBuffer(z,0,Q);let _=t.beginRenderPass({label:`shadow`,colorAttachments:[],depthStencilAttachment:{view:U,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(_.setBindGroup(0,H),s>0&&(_.setPipeline(N),_.draw(6,s)),$.collider.visible&&(_.setPipeline(P),_.draw(6)),_.end(),c){G.render(t,n,r,i,s,ee,e=>{e.setBindGroup(0,H),e.setBindGroup(1,W),e.setPipeline(L),e.draw(6,5),$.collider.visible&&(e.setPipeline(R),e.draw(6))});return}let v=t.beginRenderPass({label:`camera`,colorAttachments:[{view:n,clearValue:w,loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:J.createView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`discard`}});v.setBindGroup(0,H),v.setBindGroup(1,W),v.setPipeline(S),v.draw(6,5),s>0&&(v.setPipeline(y),v.draw(6,s)),$.collider.visible&&(v.setPipeline(x),v.draw(6)),v.end()},ray(e,t,n,r){let i=p(Y),a=e/n*2-1,o=1-t/r*2,s=m(i,[a,o,0,1]),c=m(i,[a,o,1,1]),l=[s[0]/s[3],s[1]/s[3],s[2]/s[3]],u=[c[0]/c[3],c[1]/c[3],c[2]/c[3]];return{origin:l,dir:d([u[0]-l[0],u[1]-l[1],u[2]-l[2]])}},eye(){return{position:X,forward:Z}}};return $}var P=`
struct SVD3 {
  U: mat3x3f,
  S: vec3f,
  V: mat3x3f,
};

const SVD3_IDENTITY: mat3x3f = mat3x3f(
  vec3f(1.0, 0.0, 0.0),
  vec3f(0.0, 1.0, 0.0),
  vec3f(0.0, 0.0, 1.0),
);

// WGSL leaves atan2(0, 0) undefined: a backend may return any value or NaN.
// It is hit on every already-diagonal block (e.g. F = I for particles at
// rest, where G = F = 0), so pin it to 0 like Math.atan2 does on the CPU.
fn svd3SafeAtan2(y: f32, x: f32) -> f32 {
  return select(atan2(y, x), 0.0, abs(x) + abs(y) < 1e-30);
}

// cos/sin of the left and right rotations diagonalizing a 2x2 block.
fn svd3Givens(a: f32, b: f32, c: f32, d: f32) -> vec4f {
  let E = 0.5 * (a + d);
  let F = 0.5 * (a - d);
  let G = 0.5 * (c + b);
  let H = 0.5 * (c - b);
  let a1 = svd3SafeAtan2(G, F);
  let a2 = svd3SafeAtan2(H, E);
  let th = 0.5 * (a1 + a2);
  let ph = 0.5 * (a1 - a2);
  return vec4f(cos(th), sin(th), cos(ph), sin(ph));
}

fn svd3RotateCols(m: ptr<function, mat3x3f>, p: u32, q: u32, c: f32, s: f32) {
  for (var r = 0u; r < 3u; r = r + 1u) {
    let mp = (*m)[p][r];
    let mq = (*m)[q][r];
    (*m)[p][r] = c * mp + s * mq;
    (*m)[q][r] = -s * mp + c * mq;
  }
}

fn svd3Jacobi(A: ptr<function, mat3x3f>, U: ptr<function, mat3x3f>, V: ptr<function, mat3x3f>, p: u32, q: u32) {
  let r = svd3Givens((*A)[p][p], (*A)[q][p], (*A)[p][q], (*A)[q][q]);
  let cu = r.x;
  let su = r.y;
  let cv = r.z;
  let sv = r.w;
  // A <- R^T A: rotate rows p and q.
  for (var k = 0u; k < 3u; k = k + 1u) {
    let ap = (*A)[k][p];
    let aq = (*A)[k][q];
    (*A)[k][p] = cu * ap + su * aq;
    (*A)[k][q] = -su * ap + cu * aq;
  }
  // A <- A C: rotate columns p and q.
  for (var k = 0u; k < 3u; k = k + 1u) {
    let ap = (*A)[p][k];
    let aq = (*A)[q][k];
    (*A)[p][k] = cv * ap + sv * aq;
    (*A)[q][k] = -sv * ap + cv * aq;
  }
  svd3RotateCols(U, p, q, cu, su);
  svd3RotateCols(V, p, q, cv, sv);
}

fn svd3SwapCols(m: ptr<function, mat3x3f>, i: u32, j: u32) {
  let t = (*m)[i];
  (*m)[i] = (*m)[j];
  (*m)[j] = t;
}

fn svd3NegCol(m: ptr<function, mat3x3f>, i: u32) {
  (*m)[i] = -(*m)[i];
}

// Sorts |S| descending and keeps at most one negative entry, on S.z.
fn svd3Canonicalize(U: ptr<function, mat3x3f>, V: ptr<function, mat3x3f>, S0: vec3f) -> vec3f {
  var S = S0;
  var parity = 1.0;
  if (abs(S.x) < abs(S.y)) {
    S = vec3f(S.y, S.x, S.z);
    svd3SwapCols(U, 0u, 1u);
    svd3SwapCols(V, 0u, 1u);
    parity = -parity;
  }
  if (abs(S.y) < abs(S.z)) {
    S = vec3f(S.x, S.z, S.y);
    svd3SwapCols(U, 1u, 2u);
    svd3SwapCols(V, 1u, 2u);
    parity = -parity;
  }
  if (abs(S.x) < abs(S.y)) {
    S = vec3f(S.y, S.x, S.z);
    svd3SwapCols(U, 0u, 1u);
    svd3SwapCols(V, 0u, 1u);
    parity = -parity;
  }
  // An odd permutation left det U = det V = -1. Flipping column 0 of both
  // restores det = +1 and leaves U diag(S) V^T unchanged.
  if (parity < 0.0) {
    svd3NegCol(U, 0u);
    svd3NegCol(V, 0u);
  }

  var negative = 0;
  if (S.x < 0.0) { negative = negative + 1; }
  if (S.y < 0.0) { negative = negative + 1; }
  if (S.z < 0.0) { negative = negative + 1; }
  if (negative == 2) {
    if (S.x < 0.0) { S.x = -S.x; svd3NegCol(U, 0u); }
    if (S.y < 0.0) { S.y = -S.y; svd3NegCol(U, 1u); }
    if (S.z < 0.0) { S.z = -S.z; svd3NegCol(U, 2u); }
  } else if (negative == 3) {
    S.x = -S.x;
    svd3NegCol(U, 0u);
    S.y = -S.y;
    svd3NegCol(U, 1u);
  } else if (negative == 1) {
    if (S.x < 0.0) {
      S.x = -S.x;
      svd3NegCol(U, 0u);
      S.z = -S.z;
      svd3NegCol(U, 2u);
    } else if (S.y < 0.0) {
      S.y = -S.y;
      svd3NegCol(U, 1u);
      S.z = -S.z;
      svd3NegCol(U, 2u);
    }
  }
  return S;
}

fn svd3(F: mat3x3f) -> SVD3 {
  var A = F;
  var U = SVD3_IDENTITY;
  var V = SVD3_IDENTITY;
  for (var sweep = 0u; sweep < 6u; sweep = sweep + 1u) {
    svd3Jacobi(&A, &U, &V, 0u, 1u);
    svd3Jacobi(&A, &U, &V, 0u, 2u);
    svd3Jacobi(&A, &U, &V, 1u, 2u);
  }
  let S = svd3Canonicalize(&U, &V, vec3f(A[0][0], A[1][1], A[2][2]));
  return SVD3(U, S, V);
}
`;export{r as a,n as i,N as n,i as r,P as t};