import{r as e,t}from"./particleFormat-CE-9gDM2.js";async function n(e){if(!(`gpu`in navigator)||!navigator.gpu)throw Error(`WebGPU is not available in this browser. Use a recent Chrome or Edge.`);let t=await navigator.gpu.requestAdapter({powerPreference:`high-performance`});if(!t)throw Error(`No WebGPU adapter found (GPU blocklisted or disabled?).`);let n=await t.requestDevice({requiredLimits:{maxStorageBufferBindingSize:t.limits.maxStorageBufferBindingSize,maxBufferSize:t.limits.maxBufferSize}});n.lost.then(e=>console.error(`WebGPU device lost (${e.reason}): ${e.message}`)),n.addEventListener(`uncapturederror`,e=>console.error(`WebGPU error:`,e.error.message));let r=e.getContext(`webgpu`);if(!r)throw Error(`Could not get a WebGPU canvas context.`);let i=navigator.gpu.getPreferredCanvasFormat();return r.configure({device:n,format:i,alphaMode:`opaque`}),{adapter:t,device:n,context:r,format:i}}function r(e,t=4096){let n=window.devicePixelRatio||1,r=Math.max(1,Math.min(t,Math.round(e.clientWidth*n))),i=Math.max(1,Math.min(t,Math.round(e.clientHeight*n)));return e.width===r&&e.height===i?!1:(e.width=r,e.height=i,!0)}function i(e){let t=e.info,n=[t?.vendor,t?.architecture,t?.device,t?.description].filter(Boolean);return n.length?n.join(` / `):`unknown adapter`}function a(e,t){let n=new Float32Array(16);for(let r=0;r<4;r++)for(let i=0;i<4;i++){let a=0;for(let n=0;n<4;n++)a+=e[n*4+i]*t[r*4+n];n[r*4+i]=a}return n}function o(e,t,n,r){let i=1/Math.tan(e/2),a=1/(n-r);return new Float32Array([i/t,0,0,0,0,i,0,0,0,0,r*a,-1,0,0,r*n*a,0])}function s(e,t,n,r,i,a){return new Float32Array([2/(t-e),0,0,0,0,2/(r-n),0,0,0,0,1/(i-a),0,(e+t)/(e-t),(r+n)/(n-r),i/(i-a),1])}function c(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function l(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function u(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function d(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function f(e,t,n=[0,1,0]){let r=d(c(e,t)),i=d(l(n,r)),a=l(r,i);return{view:new Float32Array([i[0],a[0],r[0],0,i[1],a[1],r[1],0,i[2],a[2],r[2],0,-u(i,e),-u(a,e),-u(r,e),1]),right:i,up:a,back:r}}function p(e){let t=new Float32Array(16),n=e;t[0]=n[5]*n[10]*n[15]-n[5]*n[11]*n[14]-n[9]*n[6]*n[15]+n[9]*n[7]*n[14]+n[13]*n[6]*n[11]-n[13]*n[7]*n[10],t[4]=-n[4]*n[10]*n[15]+n[4]*n[11]*n[14]+n[8]*n[6]*n[15]-n[8]*n[7]*n[14]-n[12]*n[6]*n[11]+n[12]*n[7]*n[10],t[8]=n[4]*n[9]*n[15]-n[4]*n[11]*n[13]-n[8]*n[5]*n[15]+n[8]*n[7]*n[13]+n[12]*n[5]*n[11]-n[12]*n[7]*n[9],t[12]=-n[4]*n[9]*n[14]+n[4]*n[10]*n[13]+n[8]*n[5]*n[14]-n[8]*n[6]*n[13]-n[12]*n[5]*n[10]+n[12]*n[6]*n[9],t[1]=-n[1]*n[10]*n[15]+n[1]*n[11]*n[14]+n[9]*n[2]*n[15]-n[9]*n[3]*n[14]-n[13]*n[2]*n[11]+n[13]*n[3]*n[10],t[5]=n[0]*n[10]*n[15]-n[0]*n[11]*n[14]-n[8]*n[2]*n[15]+n[8]*n[3]*n[14]+n[12]*n[2]*n[11]-n[12]*n[3]*n[10],t[9]=-n[0]*n[9]*n[15]+n[0]*n[11]*n[13]+n[8]*n[1]*n[15]-n[8]*n[3]*n[13]-n[12]*n[1]*n[11]+n[12]*n[3]*n[9],t[13]=n[0]*n[9]*n[14]-n[0]*n[10]*n[13]-n[8]*n[1]*n[14]+n[8]*n[2]*n[13]+n[12]*n[1]*n[10]-n[12]*n[2]*n[9],t[2]=n[1]*n[6]*n[15]-n[1]*n[7]*n[14]-n[5]*n[2]*n[15]+n[5]*n[3]*n[14]+n[13]*n[2]*n[7]-n[13]*n[3]*n[6],t[6]=-n[0]*n[6]*n[15]+n[0]*n[7]*n[14]+n[4]*n[2]*n[15]-n[4]*n[3]*n[14]-n[12]*n[2]*n[7]+n[12]*n[3]*n[6],t[10]=n[0]*n[5]*n[15]-n[0]*n[7]*n[13]-n[4]*n[1]*n[15]+n[4]*n[3]*n[13]+n[12]*n[1]*n[7]-n[12]*n[3]*n[5],t[14]=-n[0]*n[5]*n[14]+n[0]*n[6]*n[13]+n[4]*n[1]*n[14]-n[4]*n[2]*n[13]-n[12]*n[1]*n[6]+n[12]*n[2]*n[5],t[3]=-n[1]*n[6]*n[11]+n[1]*n[7]*n[10]+n[5]*n[2]*n[11]-n[5]*n[3]*n[10]-n[9]*n[2]*n[7]+n[9]*n[3]*n[6],t[7]=n[0]*n[6]*n[11]-n[0]*n[7]*n[10]-n[4]*n[2]*n[11]+n[4]*n[3]*n[10]+n[8]*n[2]*n[7]-n[8]*n[3]*n[6],t[11]=-n[0]*n[5]*n[11]+n[0]*n[7]*n[9]+n[4]*n[1]*n[11]-n[4]*n[3]*n[9]-n[8]*n[1]*n[7]+n[8]*n[3]*n[5],t[15]=n[0]*n[5]*n[10]-n[0]*n[6]*n[9]-n[4]*n[1]*n[10]+n[4]*n[2]*n[9]+n[8]*n[1]*n[6]-n[8]*n[2]*n[5];let r=n[0]*t[0]+n[1]*t[4]+n[2]*t[8]+n[3]*t[12],i=r===0?0:1/r;for(let e=0;e<16;e++)t[e]*=i;return t}function m(e,t){let n=[0,0,0,0];for(let r=0;r<4;r++)n[r]=e[r]*t[0]+e[4+r]*t[1]+e[8+r]*t[2]+e[12+r]*t[3];return n}var h={r:.043,g:.061,b:.087,a:1},g=`depth24plus`,_=`depth32float`,v=2048,y=272,b=d([.38,1,.5]),x=[.5,.45,.5],S=`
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
};
@group(0) @binding(0) var<uniform> scene: Scene;
@group(0) @binding(1) var<storage, read> particles: array<Particle>;
@group(1) @binding(0) var shadowMap: texture_depth_2d;
@group(1) @binding(1) var shadowSampler: sampler_comparison;

const CORNERS = array<vec2f, 6>(
  vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1),
  vec2f(-1, 1), vec2f(1, -1), vec2f(1, 1),
);
const BACKGROUND = vec3f(${h.r}, ${h.g}, ${h.b});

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
};

fn billboard(center: vec3f, radius: f32, vi: u32, kind: u32) -> SphereVertex {
  let c = CORNERS[vi];
  // 1.15: perspective makes the silhouette a bit larger than the radius.
  let world = center + (scene.camRight.xyz * c.x + scene.camUp.xyz * c.y) * radius * 1.15;
  return SphereVertex(scene.viewProj * vec4f(world, 1.0), c * 1.15, center, radius, kind);
}

@vertex fn particleVertex(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> SphereVertex {
  let p = particles[ii];
  return billboard(p.x, scene.camRight.w, vi, p.material);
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
  let diffuse = max(0.0, dot(n, L)) * shadow;
  let toEye = normalize(scene.camPos.xyz - surface);
  let highlight = max(0.0, dot(n, normalize(L + toEye)));
  var base: vec3f;
  var specular: f32;
  if (in.kind == ${t.SNOW}u) {
    base = vec3f(0.84, 0.9, 0.98);
    specular = 0.06 * pow(highlight, 8.0);
  } else if (in.kind == 99u) {
    base = vec3f(0.55, 0.6, 0.66);
    specular = 0.35 * pow(highlight, 40.0);
  } else {
    base = vec3f(0.94, 0.29, 0.43);
    specular = 0.3 * pow(highlight, 24.0);
  }
  let color = base * (0.28 + 0.72 * diffuse) + vec3f(specular * shadow);
  return SphereFragment(vec4f(color, 1.0), clip.z / clip.w);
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
  let baseColor = select(vec3f(0.075, 0.1, 0.14), vec3f(0.09, 0.12, 0.17), isFloor);
  let lit = baseColor * (0.55 + 0.6 * lambert * shadow);
  return vec4f(lit + line * vec3f(0.05, 0.075, 0.11), 1.0);
}
`;async function C(e,t,n,r={}){let i=e.createShaderModule({label:`renderer`,code:S}),c=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),l=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`depth`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:`comparison`}}]}),u=e.createPipelineLayout({bindGroupLayouts:[c,l]}),C=e.createPipelineLayout({bindGroupLayouts:[c]}),w={format:g,depthWriteEnabled:!0,depthCompare:`less`},T={format:_,depthWriteEnabled:!0,depthCompare:`less`},[E,D,O,k,A]=await Promise.all([e.createRenderPipelineAsync({label:`particles`,layout:u,vertex:{module:i,entryPoint:`particleVertex`},fragment:{module:i,entryPoint:`sphereFragment`,targets:[{format:t}]},depthStencil:w}),e.createRenderPipelineAsync({label:`collider`,layout:u,vertex:{module:i,entryPoint:`colliderVertex`},fragment:{module:i,entryPoint:`sphereFragment`,targets:[{format:t}]},depthStencil:w}),e.createRenderPipelineAsync({label:`walls`,layout:u,vertex:{module:i,entryPoint:`wallVertex`},fragment:{module:i,entryPoint:`wallFragment`,targets:[{format:t}]},depthStencil:w}),e.createRenderPipelineAsync({label:`particle shadows`,layout:C,vertex:{module:i,entryPoint:`particleShadowVertex`},fragment:{module:i,entryPoint:`shadowFragment`,targets:[]},depthStencil:T}),e.createRenderPipelineAsync({label:`collider shadow`,layout:C,vertex:{module:i,entryPoint:`colliderShadowVertex`},fragment:{module:i,entryPoint:`shadowFragment`,targets:[]},depthStencil:T})]),j=e.createBuffer({label:`scene uniforms`,size:y,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),M=e.createBindGroup({layout:c,entries:[{binding:0,resource:{buffer:j}},{binding:1,resource:{buffer:n}}]}),N=e.createTexture({label:`shadow map`,size:[v,v],format:_,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView(),P=e.createBindGroup({layout:l,entries:[{binding:0,resource:N},{binding:1,resource:e.createSampler({compare:`less`,magFilter:`linear`,minFilter:`linear`})}]}),F=f([x[0]+b[0]*2,x[1]+b[1]*2,x[2]+b[2]*2],x),I=a(s(-.95,.95,-.95,.95,.8,3.4),F.view),L={target:[.5,.3,.5],yaw:.6,pitch:.42,distance:2,fovY:40*Math.PI/180,...r.camera},R,z=new Float32Array(16),B=[0,0,0],V=[0,0,-1],H=new Float32Array(y/4),U={camera:L,radius:r.radius??.3/64,collider:{center:[.5,.3,.5],radius:.1,visible:!1},render(t,n,r,i,s){R&&R.width===r&&R.height===i||(R?.destroy(),R=e.createTexture({label:`scene depth`,size:[r,i],format:g,usage:GPUTextureUsage.RENDER_ATTACHMENT}));let c=Math.cos(L.pitch),l=Math.sin(L.pitch),u=[L.target[0]+L.distance*c*Math.sin(L.yaw),L.target[1]+L.distance*l,L.target[2]+L.distance*c*Math.cos(L.yaw)],d=f(u,L.target),p=a(o(L.fovY,r/i,.05,20),d.view);z=p,B=u,V=[-d.back[0],-d.back[1],-d.back[2]],H.set(p,0),H.set(I,16),H.set([...d.right,U.radius],32),H.set([...d.up,0],36),H.set([...d.back,1/v],40),H.set([...u,1],44),H.set([...b,0],48),H.set([...F.right,0],52),H.set([...F.up,0],56),H.set([...U.collider.center,U.collider.radius],60),H.set([+!!U.collider.visible,0,0,0],64),e.queue.writeBuffer(j,0,H);let m=t.beginRenderPass({label:`shadow`,colorAttachments:[],depthStencilAttachment:{view:N,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});m.setBindGroup(0,M),s>0&&(m.setPipeline(k),m.draw(6,s)),U.collider.visible&&(m.setPipeline(A),m.draw(6)),m.end();let _=t.beginRenderPass({label:`camera`,colorAttachments:[{view:n,clearValue:h,loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:R.createView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`discard`}});_.setBindGroup(0,M),_.setBindGroup(1,P),_.setPipeline(O),_.draw(6,5),s>0&&(_.setPipeline(E),_.draw(6,s)),U.collider.visible&&(_.setPipeline(D),_.draw(6)),_.end()},ray(e,t,n,r){let i=p(z),a=e/n*2-1,o=1-t/r*2,s=m(i,[a,o,0,1]),c=m(i,[a,o,1,1]),l=[s[0]/s[3],s[1]/s[3],s[2]/s[3]],u=[c[0]/c[3],c[1]/c[3],c[2]/c[3]];return{origin:l,dir:d([u[0]-l[0],u[1]-l[1],u[2]-l[2]])}},eye(){return{position:B,forward:V}}};return U}var w=`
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