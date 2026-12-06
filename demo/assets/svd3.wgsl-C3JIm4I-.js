import{r as e,t}from"./particleFormat-CE-9gDM2.js";async function n(e){if(!(`gpu`in navigator)||!navigator.gpu)throw Error(`WebGPU is not available in this browser. Use a recent Chrome or Edge.`);let t=await navigator.gpu.requestAdapter({powerPreference:`high-performance`});if(!t)throw Error(`No WebGPU adapter found (GPU blocklisted or disabled?).`);let n=await t.requestDevice({requiredLimits:{maxStorageBufferBindingSize:t.limits.maxStorageBufferBindingSize,maxBufferSize:t.limits.maxBufferSize}});n.lost.then(e=>console.error(`WebGPU device lost (${e.reason}): ${e.message}`)),n.addEventListener(`uncapturederror`,e=>console.error(`WebGPU error:`,e.error.message));let r=e.getContext(`webgpu`);if(!r)throw Error(`Could not get a WebGPU canvas context.`);let i=navigator.gpu.getPreferredCanvasFormat();return r.configure({device:n,format:i,alphaMode:`opaque`}),{adapter:t,device:n,context:r,format:i}}function r(e,t=4096){let n=window.devicePixelRatio||1,r=Math.max(1,Math.min(t,Math.round(e.clientWidth*n))),i=Math.max(1,Math.min(t,Math.round(e.clientHeight*n)));return e.width===r&&e.height===i?!1:(e.width=r,e.height=i,!0)}function i(e){let t=e.info,n=[t?.vendor,t?.architecture,t?.device,t?.description].filter(Boolean);return n.length?n.join(` / `):`unknown adapter`}function a(e,t){let n=new Float32Array(16);for(let r=0;r<4;r++)for(let i=0;i<4;i++){let a=0;for(let n=0;n<4;n++)a+=e[n*4+i]*t[r*4+n];n[r*4+i]=a}return n}function o(e,t,n,r){let i=1/Math.tan(e/2),a=1/(n-r);return new Float32Array([i/t,0,0,0,0,i,0,0,0,0,r*a,-1,0,0,r*n*a,0])}function s(e,t,n,r,i,a){return new Float32Array([2/(t-e),0,0,0,0,2/(r-n),0,0,0,0,1/(i-a),0,(e+t)/(e-t),(r+n)/(n-r),i/(i-a),1])}function c(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function l(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function u(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function d(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function f(e,t,n=[0,1,0]){let r=d(c(e,t)),i=d(l(n,r)),a=l(r,i);return{view:new Float32Array([i[0],a[0],r[0],0,i[1],a[1],r[1],0,i[2],a[2],r[2],0,-u(i,e),-u(a,e),-u(r,e),1]),right:i,up:a,back:r}}function p(e){let t=new Float32Array(16),n=e;t[0]=n[5]*n[10]*n[15]-n[5]*n[11]*n[14]-n[9]*n[6]*n[15]+n[9]*n[7]*n[14]+n[13]*n[6]*n[11]-n[13]*n[7]*n[10],t[4]=-n[4]*n[10]*n[15]+n[4]*n[11]*n[14]+n[8]*n[6]*n[15]-n[8]*n[7]*n[14]-n[12]*n[6]*n[11]+n[12]*n[7]*n[10],t[8]=n[4]*n[9]*n[15]-n[4]*n[11]*n[13]-n[8]*n[5]*n[15]+n[8]*n[7]*n[13]+n[12]*n[5]*n[11]-n[12]*n[7]*n[9],t[12]=-n[4]*n[9]*n[14]+n[4]*n[10]*n[13]+n[8]*n[5]*n[14]-n[8]*n[6]*n[13]-n[12]*n[5]*n[10]+n[12]*n[6]*n[9],t[1]=-n[1]*n[10]*n[15]+n[1]*n[11]*n[14]+n[9]*n[2]*n[15]-n[9]*n[3]*n[14]-n[13]*n[2]*n[11]+n[13]*n[3]*n[10],t[5]=n[0]*n[10]*n[15]-n[0]*n[11]*n[14]-n[8]*n[2]*n[15]+n[8]*n[3]*n[14]+n[12]*n[2]*n[11]-n[12]*n[3]*n[10],t[9]=-n[0]*n[9]*n[15]+n[0]*n[11]*n[13]+n[8]*n[1]*n[15]-n[8]*n[3]*n[13]-n[12]*n[1]*n[11]+n[12]*n[3]*n[9],t[13]=n[0]*n[9]*n[14]-n[0]*n[10]*n[13]-n[8]*n[1]*n[14]+n[8]*n[2]*n[13]+n[12]*n[1]*n[10]-n[12]*n[2]*n[9],t[2]=n[1]*n[6]*n[15]-n[1]*n[7]*n[14]-n[5]*n[2]*n[15]+n[5]*n[3]*n[14]+n[13]*n[2]*n[7]-n[13]*n[3]*n[6],t[6]=-n[0]*n[6]*n[15]+n[0]*n[7]*n[14]+n[4]*n[2]*n[15]-n[4]*n[3]*n[14]-n[12]*n[2]*n[7]+n[12]*n[3]*n[6],t[10]=n[0]*n[5]*n[15]-n[0]*n[7]*n[13]-n[4]*n[1]*n[15]+n[4]*n[3]*n[13]+n[12]*n[1]*n[7]-n[12]*n[3]*n[5],t[14]=-n[0]*n[5]*n[14]+n[0]*n[6]*n[13]+n[4]*n[1]*n[14]-n[4]*n[2]*n[13]-n[12]*n[1]*n[6]+n[12]*n[2]*n[5],t[3]=-n[1]*n[6]*n[11]+n[1]*n[7]*n[10]+n[5]*n[2]*n[11]-n[5]*n[3]*n[10]-n[9]*n[2]*n[7]+n[9]*n[3]*n[6],t[7]=n[0]*n[6]*n[11]-n[0]*n[7]*n[10]-n[4]*n[2]*n[11]+n[4]*n[3]*n[10]+n[8]*n[2]*n[7]-n[8]*n[3]*n[6],t[11]=-n[0]*n[5]*n[11]+n[0]*n[7]*n[9]+n[4]*n[1]*n[11]-n[4]*n[3]*n[9]-n[8]*n[1]*n[7]+n[8]*n[3]*n[5],t[15]=n[0]*n[5]*n[10]-n[0]*n[6]*n[9]-n[4]*n[1]*n[10]+n[4]*n[2]*n[9]+n[8]*n[1]*n[6]-n[8]*n[2]*n[5];let r=n[0]*t[0]+n[1]*t[4]+n[2]*t[8]+n[3]*t[12],i=r===0?0:1/r;for(let e=0;e<16;e++)t[e]*=i;return t}function m(e,t){let n=[0,0,0,0];for(let r=0;r<4;r++)n[r]=e[r]*t[0]+e[4+r]*t[1]+e[8+r]*t[2]+e[12+r]*t[3];return n}var h={r:.105,g:.125,b:.16,a:1},g=`depth24plus`,_=`depth32float`,v=2048,y=288,b=d([.38,1,.5]),x=[.5,.45,.5],S=`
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
`;async function C(e,t,n,r={}){let i=e.createShaderModule({label:`renderer`,code:S}),c=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}}]}),l=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`depth`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:`comparison`}}]}),u=e.createPipelineLayout({bindGroupLayouts:[c,l]}),C=e.createPipelineLayout({bindGroupLayouts:[c]}),w={format:g,depthWriteEnabled:!0,depthCompare:`less`},T={format:_,depthWriteEnabled:!0,depthCompare:`less`},[E,D,O,k,A]=await Promise.all([e.createRenderPipelineAsync({label:`particles`,layout:u,vertex:{module:i,entryPoint:`particleVertex`},fragment:{module:i,entryPoint:`sphereFragment`,targets:[{format:t}]},depthStencil:w}),e.createRenderPipelineAsync({label:`collider`,layout:u,vertex:{module:i,entryPoint:`colliderVertex`},fragment:{module:i,entryPoint:`sphereFragment`,targets:[{format:t}]},depthStencil:w}),e.createRenderPipelineAsync({label:`walls`,layout:u,vertex:{module:i,entryPoint:`wallVertex`},fragment:{module:i,entryPoint:`wallFragment`,targets:[{format:t}]},depthStencil:w}),e.createRenderPipelineAsync({label:`particle shadows`,layout:C,vertex:{module:i,entryPoint:`particleShadowVertex`},fragment:{module:i,entryPoint:`shadowFragment`,targets:[]},depthStencil:T}),e.createRenderPipelineAsync({label:`collider shadow`,layout:C,vertex:{module:i,entryPoint:`colliderShadowVertex`},fragment:{module:i,entryPoint:`shadowFragment`,targets:[]},depthStencil:T})]),j=e.createBuffer({label:`scene uniforms`,size:y,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),M=r.grid,N=M?.buffer??e.createBuffer({label:`no grid`,size:16,usage:GPUBufferUsage.STORAGE}),P=e.createBindGroup({layout:c,entries:[{binding:0,resource:{buffer:j}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:N}}]}),F=e.createTexture({label:`shadow map`,size:[v,v],format:_,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView(),I=e.createBindGroup({layout:l,entries:[{binding:0,resource:F},{binding:1,resource:e.createSampler({compare:`less`,magFilter:`linear`,minFilter:`linear`})}]}),L=f([x[0]+b[0]*2,x[1]+b[1]*2,x[2]+b[2]*2],x),R=a(s(-.95,.95,-.95,.95,.8,3.4),L.view),z={target:[.5,.3,.5],yaw:.6,pitch:.42,distance:2,fovY:40*Math.PI/180,...r.camera},B,V=new Float32Array(16),H=[0,0,0],U=[0,0,-1],W=new Float32Array(y/4),G={camera:z,radius:r.radius??.4/64,collider:{center:[.5,.3,.5],radius:.1,visible:!1},render(t,n,r,i,s){B&&B.width===r&&B.height===i||(B?.destroy(),B=e.createTexture({label:`scene depth`,size:[r,i],format:g,usage:GPUTextureUsage.RENDER_ATTACHMENT}));let c=Math.cos(z.pitch),l=Math.sin(z.pitch),u=[z.target[0]+z.distance*c*Math.sin(z.yaw),z.target[1]+z.distance*l,z.target[2]+z.distance*c*Math.cos(z.yaw)],d=f(u,z.target),p=a(o(z.fovY,r/i,.05,20),d.view);if(V=p,H=u,U=[-d.back[0],-d.back[1],-d.back[2]],W.set(p,0),W.set(R,16),W.set([...d.right,G.radius],32),W.set([...d.up,0],36),W.set([...d.back,1/v],40),W.set([...u,1],44),W.set([...b,0],48),W.set([...L.right,0],52),W.set([...L.up,0],56),W.set([...G.collider.center,G.collider.radius],60),W.set([+!!G.collider.visible,0,0,0],64),M){let e=1/M.resolution;W.set([M.resolution,e,1/(M.rho*e**3),1],68)}e.queue.writeBuffer(j,0,W);let m=t.beginRenderPass({label:`shadow`,colorAttachments:[],depthStencilAttachment:{view:F,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});m.setBindGroup(0,P),s>0&&(m.setPipeline(k),m.draw(6,s)),G.collider.visible&&(m.setPipeline(A),m.draw(6)),m.end();let _=t.beginRenderPass({label:`camera`,colorAttachments:[{view:n,clearValue:h,loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:B.createView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`discard`}});_.setBindGroup(0,P),_.setBindGroup(1,I),_.setPipeline(O),_.draw(6,5),s>0&&(_.setPipeline(E),_.draw(6,s)),G.collider.visible&&(_.setPipeline(D),_.draw(6)),_.end()},ray(e,t,n,r){let i=p(V),a=e/n*2-1,o=1-t/r*2,s=m(i,[a,o,0,1]),c=m(i,[a,o,1,1]),l=[s[0]/s[3],s[1]/s[3],s[2]/s[3]],u=[c[0]/c[3],c[1]/c[3],c[2]/c[3]];return{origin:l,dir:d([u[0]-l[0],u[1]-l[1],u[2]-l[2]])}},eye(){return{position:H,forward:U}}};return G}var w=`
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
`;export{r as a,n as i,C as n,i as r,w as t};