const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./checks-ddQZdoir.js","./particleFormat-CE-9gDM2.js"])))=>i.map(i=>d[i]);
import{c as e,i as t,r as n,t as r}from"./particleFormat-CE-9gDM2.js";import{t as i}from"./lil-gui.esm-7jLSJ8mk.js";/* empty css              */import{a,i as o,n as s,r as c,t as l}from"./svd3.wgsl-BekK9LCf.js";var u=`
${n}
${l}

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

const SNOW: u32 = ${r.SNOW}u;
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

@compute @workgroup_size(64)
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

@compute @workgroup_size(64)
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

@compute @workgroup_size(64)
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
`,d={gridRes:64,dt:2e-4,autoDt:!0,cfl:.8,gravity:9.8,rho:1,friction:.4,jellyE:30,jellyNu:.45,jellyViscosity:.05,snowE:600,snowNu:.2,hardening:10,maxHardening:4,thetaC:.035,thetaS:.0075};function f(e,t){return[e/(2*(1+t)),e*t/((1+t)*(1-2*t))]}var p=class e{device;params;N;dx;maxParticles;collider={active:!1,center:[.5,.3,.5],velocity:[0,0,0],radius:.1};count=0;time=0;particleBuffer;gridBuffer;gridVBuffer;paramsBuffer;paramsData=new ArrayBuffer(112);bindGroup;pipelines;constructor(e,t,n,r){this.device=e,this.params=t,this.N=t.gridRes,this.dx=1/this.N,this.maxParticles=n,this.pipelines=r;let i=this.N**3;this.particleBuffer=e.createBuffer({label:`particles`,size:n*144,usage:140}),this.gridBuffer=e.createBuffer({label:`grid (fixed-point atomics)`,size:i*16,usage:GPUBufferUsage.STORAGE}),this.gridVBuffer=e.createBuffer({label:`grid velocity + mass`,size:i*16,usage:GPUBufferUsage.STORAGE}),this.paramsBuffer=e.createBuffer({label:`sim params`,size:112,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroup=e.createBindGroup({label:`mpm3d`,layout:r.p2g.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.paramsBuffer}},{binding:1,resource:{buffer:this.particleBuffer}},{binding:2,resource:{buffer:this.gridBuffer}},{binding:3,resource:{buffer:this.gridVBuffer}}]})}static async create(t,n={},r=2e5){let i={...d,...n},a=t.createShaderModule({label:`mpm3d`,code:u}),o=await a.getCompilationInfo();for(let e of o.messages){let t=`mpm3d.wgsl ${e.type} at ${e.lineNum}:${e.linePos}: ${e.message}`;if(e.type===`error`)throw Error(t);console.warn(t)}let s=t.createBindGroupLayout({label:`mpm3d`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),c=t.createPipelineLayout({bindGroupLayouts:[s]}),l=e=>t.createComputePipelineAsync({label:e,layout:c,compute:{module:a,entryPoint:e}}),[f,p,m]=await Promise.all([l(`p2g`),l(`gridUpdate`),l(`g2p`)]);return new e(t,i,r,{p2g:f,grid:p,g2p:m})}clear(){this.count=0,this.time=0}addParticles(e){let t=Math.min(e.count,this.maxParticles-this.count);return t<=0?0:(this.device.queue.writeBuffer(this.particleBuffer,this.count*144,e.buffer,0,t*144),this.count+=t,t)}fixedScale(){return 1e7/(this.params.rho*this.dx**3)}stableDt(){let e=this.params,t=(t,n)=>{let[r,i]=f(t,n);return Math.sqrt((i+2*r)/e.rho)},n=Math.max(t(e.jellyE,e.jellyNu),t(e.snowE,e.snowNu)),r=e.jellyViscosity>0?e.rho*this.dx**2/(6*e.jellyViscosity):1/0;return Math.min(5e-4,e.cfl*this.dx/n,e.cfl*r)}writeParams(){let e=this.params;e.autoDt&&(e.dt=this.stableDt());let t=new Float32Array(this.paramsData),n=new Uint32Array(this.paramsData),[r,i]=f(e.jellyE,e.jellyNu),[a,o]=f(e.snowE,e.snowNu),s=this.collider;t[0]=e.dt,t[1]=e.gravity,t[2]=this.dx,t[3]=1/this.dx,n[4]=this.N,n[5]=this.count,t[6]=this.fixedScale(),t[7]=e.friction,t.set([r,i,e.jellyViscosity,0],8),t.set([a,o,e.hardening,e.maxHardening],12),t.set([e.thetaC,e.thetaS,0,0],16),t.set([...s.center,s.radius],20),t.set([...s.velocity,+!!s.active],24),this.device.queue.writeBuffer(this.paramsBuffer,0,this.paramsData)}encode(e,t){if(t<=0)return;let n=Math.ceil(this.count/64),r=Math.ceil(this.N**3/64),i=e.beginComputePass({label:`mpm3d substeps`});i.setBindGroup(0,this.bindGroup);for(let e=0;e<t;e++)n>0&&(i.setPipeline(this.pipelines.p2g),i.dispatchWorkgroups(n)),i.setPipeline(this.pipelines.grid),i.dispatchWorkgroups(r),n>0&&(i.setPipeline(this.pipelines.g2p),i.dispatchWorkgroups(n));i.end(),this.time+=t*this.params.dt}encodeKernel(e,t,n){let r=Math.ceil(t===`grid`?this.N**3/64:this.count/64),i=e.beginComputePass({label:`profile ${t}`});i.setBindGroup(0,this.bindGroup),i.setPipeline(this.pipelines[t]);for(let e=0;e<n;e++)i.dispatchWorkgroups(r);i.end()}async readParticles(){let e=Math.max(this.count,1)*144,n=this.device.createBuffer({size:e,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),r=this.device.createCommandEncoder();r.copyBufferToBuffer(this.particleBuffer,0,n,0,e),this.device.queue.submit([r.finish()]),await n.mapAsync(GPUMapMode.READ);let i=t(this.count);return new Uint8Array(i.buffer).set(new Uint8Array(n.getMappedRange(),0,this.count*144)),n.unmap(),n.destroy(),i}};function m(e,t,n,r=1){let i=(e,t,n)=>{let i=Math.imul(e,374761393)^Math.imul(t,668265263)^Math.imul(n,2147483647)^Math.imul(r,1274126177);return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296},a=Math.floor(e),o=Math.floor(t),s=Math.floor(n),c=e=>e*e*(3-2*e),l=c(e-a),u=c(t-o),d=c(n-s),f=(e,t,n)=>e+(t-e)*n,p=(e,t,n)=>i(a+e,o+t,s+n);return 2*f(f(f(p(0,0,0),p(1,0,0),l),f(p(0,1,0),p(1,1,0),l),u),f(f(p(0,0,1),p(1,0,1),l),f(p(0,1,1),p(1,1,1),l),u),d)-1}function h(e,t,n,r){let i=[0,1,2].map(i=>Math.abs(e[i]-t[i])-(n[i]-r));return Math.hypot(...i.map(e=>Math.max(e,0)))+Math.min(Math.max(i[0],i[1],i[2]),0)-r}var g=class{dx;rho;ppc;items=[];seed;constructor(e,t,n=7,r=2){this.dx=e,this.rho=t,this.ppc=r,this.seed=n>>>0}get count(){return this.items.length}rand(){this.seed=this.seed+1831565813>>>0;let e=this.seed;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}fill(e,t,n,r,i){let a=this.dx/this.ppc,o=.3*a,s=2.5*this.dx,c=1-2.5*this.dx;for(let l=e[2]+a/2;l<t[2];l+=a)for(let u=e[1]+a/2;u<t[1];u+=a)for(let d=e[0]+a/2;d<t[0];d+=a){if(!n(d,u,l))continue;let e=[d+(this.rand()-.5)*o,u+(this.rand()-.5)*o,l+(this.rand()-.5)*o];e.some(e=>e<s||e>c)||this.items.push({x:e,v:i,material:r})}return this}box(e,t,n,r=[0,0,0]){let i=[e[0]-t[0]/2,e[1]-t[1]/2,e[2]-t[2]/2],a=[e[0]+t[0]/2,e[1]+t[1]/2,e[2]+t[2]/2];return this.fill(i,a,()=>!0,n,r)}roundedBox(e,t,n,r,i=[0,0,0],a=0,o=14,s=1){let c=[t[0]/2,t[1]/2,t[2]/2],l=a,u=[e[0]-c[0]-l,e[1]-c[1]-l,e[2]-c[2]-l],d=[e[0]+c[0]+l,e[1]+c[1]+l,e[2]+c[2]+l];return this.fill(u,d,(t,r,i)=>h([t,r,i],e,c,n)+a*m(t*o,r*o,i*o,s)<=0,r,i)}lumpySphere(e,t,n,r,i,a=14,o=1){let s=t+i,c=[e[0]-s,e[1]-s,e[2]-s],l=[e[0]+s,e[1]+s,e[2]+s];return this.fill(c,l,(n,r,s)=>Math.hypot(n-e[0],r-e[1],s-e[2])-t+i*m(n*a,r*a,s*a,o)<=0,n,r)}snowLayer(e,t,n,i,a,o,s=1){let c=(r,c)=>{let l=Math.min(r-e,t-r,c-n,i-c),u=Math.min(1,Math.max(0,l/a));return(a+o*(.65*m(r*9,.5,c*9,s)+.35*m(r*23,1.5,c*23,s+1)))*Math.sqrt(u)};return this.fill([e,0,n],[t,a+o,i],(e,t,n)=>t<=c(e,n),r.SNOW,[0,0,0])}sphere(e,t,n,r=[0,0,0]){let i=[e[0]-t,e[1]-t,e[2]-t],a=[e[0]+t,e[1]+t,e[2]+t];return this.fill(i,a,(n,r,i)=>(n-e[0])**2+(r-e[1])**2+(i-e[2])**2<=t*t,n,r)}build(){let n=t(this.items.length),r=(this.dx/this.ppc)**3;return this.items.forEach((t,i)=>e(n,i,{x:t.x,v:t.v,mass:this.rho*r,vol0:r,material:t.material})),n}},_=r.JELLY,v=r.SNOW,y=[{name:`Jelly drop`,build:e=>{e.roundedBox([.5,.45,.5],[.3,.3,.3],.045,_,[0,-1,0])}},{name:`Snowball vs wall`,build:e=>{e.lumpySphere([.7,.45,.5],.13,v,[-8,1.2,0],.012)}},{name:`Jelly vs snow`,build:e=>{e.roundedBox([.27,.75,.5],[.2,.2,.2],.035,_),e.roundedBox([.73,.75,.5],[.2,.2,.2],.03,v)}},{name:`Snow field + sphere`,build:e=>{e.snowLayer(.12,.88,.12,.88,.075,.025,5)},collider:{center:[.93,.07,.5],radius:.055}}],b=`modulepreload`,x=function(e,t){return new URL(e,t).href},S={},C=function(e){return e.pathname.endsWith(`.css`)},w=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw e[t]=void 0,n});return e[t]=i,i},T=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);function o(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}function s(e){return import.meta.resolve?new URL(import.meta.resolve(e)):new URL(e,import.meta.url)}r=o(t.map(t=>{t=x(t,n);let r=s(t),i=C(r);return w(S,r.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}if((i?e.styles:e.all).has(r.href))return;let t=document.createElement(`link`);if(t.rel=i?`stylesheet`:b,i||(t.as=`script`),t.crossOrigin=``,t.href=r.href,a&&t.setAttribute(`nonce`,a),document.head.appendChild(t),i)return new Promise((e,n)=>{let i=a=>{t.removeEventListener(`load`,i),t.removeEventListener(`error`,i),a.type===`error`?n(Error(`Unable to preload CSS for ${r}`)):e(a)};t.addEventListener(`load`,i),t.addEventListener(`error`,i)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},E=document.querySelector(`#view`),D=document.querySelector(`#hud`),O=document.querySelector(`#status`),k=`drag: orbit · wheel: zoom · shift+drag: move sphere
keys: space pause · R reset · J drop jelly · S throw snowball`;async function A(){let{adapter:e,device:t,context:n,format:l}=await o(E),u=await p.create(t,{},4e5),d=await s(t,l,u.particleBuffer,{grid:{buffer:u.gridVBuffer,resolution:u.N,rho:u.params.rho},surfaces:!0}),f={scene:y[0].name,paused:!1,realTime:!0,maxSubsteps:48,substepsPerFrame:40,particlesPerCell:2,throwSpeed:8,reset:()=>_(),dropJelly:()=>h(e=>e.roundedBox([.3+.4*Math.random(),.8,.3+.4*Math.random()],[.14,.14,.14],.028,r.JELLY,[0,-2,0])),throwSnowball:()=>v()},m=100;function h(e){let t=new g(u.dx,u.params.rho,m++,f.particlesPerCell);e(t);let n=u.addParticles(t.build());return n<t.count&&(O.textContent=`particle budget full (${u.maxParticles.toLocaleString(`en-US`)})`),n}function _(){u.clear();let e=y.find(e=>e.name===f.scene)??y[0];h(t=>e.build(t)),u.collider.active=!!e.collider,e.collider&&(u.collider.center.splice(0,3,...e.collider.center),u.collider.radius=e.collider.radius),u.collider.velocity.fill(0)}function v(){let e=.07,{position:t,forward:n}=d.eye(),i=e+3*u.dx,a=.9299999999999999-3*u.dx,o=0;for(let e=0;e<3;e++){if(Math.abs(n[e])<1e-6)continue;let r=(i-t[e])/n[e],s=(a-t[e])/n[e];o=Math.max(o,Math.min(r,s))}let s=[0,1,2].map(e=>Math.min(a,Math.max(i,t[e]+n[e]*(o+.02)))),c=n.map(e=>e*f.throwSpeed);h(t=>t.lumpySphere(s,e,r.SNOW,c,.008,18,m))}let b=new i({title:`Snowjelly · 3D MLS-MPM`}),x=b.addFolder(`Scene`);x.add(f,`scene`,y.map(e=>e.name)).onChange(_),x.add(f,`particlesPerCell`,1,3,.5).name(`particles / cell (axis)`).onFinishChange(_),x.add(f,`reset`),x.add(f,`dropJelly`).name(`drop jelly`),x.add(f,`throwSnowball`).name(`throw snowball`),x.add(f,`throwSpeed`,1,15,.5).name(`throw speed`),x.add(d,`surfaces`).name(`smooth surfaces`);let S=b.addFolder(`Simulation`);S.add(f,`paused`).listen(),S.add(f,`realTime`).name(`real time`),S.add(f,`maxSubsteps`,8,200,1).name(`max substeps / frame`),S.add(f,`substepsPerFrame`,1,200,1).name(`substeps / frame (fixed)`),S.add(u.params,`autoDt`).name(`auto dt (CFL)`),S.add(u.params,`cfl`,.1,1.5,.05).name(`CFL number`),S.add(u.params,`gravity`,0,30,.1),S.add(u.params,`friction`,0,1,.01).name(`floor friction`);let C=b.addFolder(`Sphere collider`);C.add(u.collider,`active`).name(`enabled`).listen(),C.add(u.collider,`radius`,.04,.2,.005).listen(),C.add(u.collider.center,1,.05,.9,.01).name(`height`).listen();let w=b.addFolder(`Jelly`);w.add(u.params,`jellyE`,5,3e3,1).name(`Young's E`),w.add(u.params,`jellyNu`,0,.48,.01).name(`Poisson nu`),w.add(u.params,`jellyViscosity`,0,.06,.002).name(`damping (viscosity)`);let A=b.addFolder(`Snow`);A.add(u.params,`snowE`,100,3e3,10).name(`Young's E`),A.add(u.params,`hardening`,0,20,.5).name(`hardening xi`),A.add(u.params,`thetaC`,.005,.1,.001).name(`crit. compression`),A.add(u.params,`thetaS`,.001,.03,5e-4).name(`crit. stretch`),b.add({runChecks:async()=>{let e=f.paused;f.paused=!0,O.textContent=`running solver checks...`;let{runSolverChecks:t,formatReport:n}=await T(async()=>{let{runSolverChecks:e,formatReport:t}=await import(`./checks-ddQZdoir.js`);return{runSolverChecks:e,formatReport:t}},__vite__mapDeps([0,1]),import.meta.url),r=await t(u);O.textContent=n(r),console.log(r),_(),f.paused=e}},`runChecks`).name(`run solver checks`),b.add({run:async()=>{let r=f.paused;f.paused=!0,O.textContent=`running benchmark...`;let{runBenchmark:i,formatBenchmark:a,profileKernels:o,formatProfile:s}=await T(async()=>{let{runBenchmark:e,formatBenchmark:t,profileKernels:n,formatProfile:r}=await import(`./checks-ddQZdoir.js`);return{runBenchmark:e,formatBenchmark:t,profileKernels:n,formatProfile:r}},__vite__mapDeps([0,1]),import.meta.url),l=await i(u,()=>{let e=t.createCommandEncoder();d.render(e,n.getCurrentTexture().createView(),E.width,E.height,u.count),t.queue.submit([e.finish()])},void 0,f.substepsPerFrame),p=await o(u);O.textContent=`${a(l,f.substepsPerFrame)}
${s(p)}
canvas ${E.width}x${E.height} · ${c(e)}`,console.table(l),f.particlesPerCell=2,_(),f.paused=r}},`run`).name(`run benchmark`);let j=d.camera,M=null,N=null;function P(e){let t=d.ray(e.offsetX,e.offsetY,E.clientWidth,E.clientHeight);if(Math.abs(t.dir[1])<1e-4)return null;let n=(u.collider.center[1]-t.origin[1])/t.dir[1];if(n<=0)return null;let r=u.collider.radius+2*u.dx,i=e=>Math.min(1-r,Math.max(r,e));return[i(t.origin[0]+n*t.dir[0]),u.collider.center[1],i(t.origin[2]+n*t.dir[2])]}E.addEventListener(`pointerdown`,e=>{E.setPointerCapture(e.pointerId);let t=e.shiftKey||e.button===2;t&&(u.collider.active||(u.collider.active=!0,C.controllers.forEach(e=>e.updateDisplay())),N=P(e)),M={mode:t?`collider`:`orbit`,x:e.clientX,y:e.clientY}}),E.addEventListener(`pointermove`,e=>{M&&(M.mode===`orbit`?(j.yaw-=(e.clientX-M.x)*.006,j.pitch=Math.min(1.45,Math.max(-.2,j.pitch+(e.clientY-M.y)*.006))):N=P(e)??N,M.x=e.clientX,M.y=e.clientY)});let F=()=>{M=null,N=null};E.addEventListener(`pointerup`,F),E.addEventListener(`pointercancel`,F),E.addEventListener(`contextmenu`,e=>e.preventDefault()),E.addEventListener(`wheel`,e=>{e.preventDefault(),j.distance=Math.min(5,Math.max(.6,j.distance*Math.exp(e.deltaY*.001)))},{passive:!1}),window.addEventListener(`keydown`,e=>{if(e.target instanceof HTMLInputElement)return;let t=e.key.toLowerCase();t===` `?(f.paused=!f.paused,e.preventDefault()):t===`r`?_():t===`j`?f.dropJelly():t===`s`&&v()});function I(e=f.substepsPerFrame*u.params.dt){let t=u.collider;if(N&&!f.paused){let n=8*e,r=N.map((e,n)=>e-t.center[n]),i=Math.hypot(...r),a=i>n?n/i:1;for(let n=0;n<3;n++)t.velocity[n]=r[n]*a/e,t.center[n]+=r[n]*a}else t.velocity.fill(0);d.collider.visible=t.active,d.collider.radius=t.radius,d.collider.center=[...t.center]}let L=60,R=1,z=f.substepsPerFrame,B=performance.now();function V(e){let r=Math.min(e-B,50)/1e3;L=.95*L+.05*(1e3/Math.max(1,e-B)),B=e,a(E);let i=t.createCommandEncoder(),o=u.params.autoDt?u.stableDt():u.params.dt;z=f.realTime?Math.max(1,Math.min(f.maxSubsteps,Math.round(r/o))):f.substepsPerFrame,I(z*o),f.paused||(u.writeParams(),u.encode(i,z),r>0&&(R=.95*R+.05*(z*o/r))),d.render(i,n.getCurrentTexture().createView(),E.width,E.height,u.count),t.queue.submit([i.finish()]),H(),requestAnimationFrame(V)}function H(){D.innerHTML=`<b>Snowjelly · 3D MLS-MPM on WebGPU</b>\n${u.count.toLocaleString(`en-US`)} particles · ${u.N}³ grid · ${z} substeps/frame (dt ${u.params.dt.toExponential(1)} s)\n${L.toFixed(0)} fps · ${R.toFixed(2)}× real time · sim t = ${u.time.toFixed(2)} s${f.paused?` · paused`:``}\n${k}`}async function U(e){a(E),I();let r=t.createCommandEncoder();d.render(r,n.getCurrentTexture().createView(),E.width,E.height,u.count),t.queue.submit([r.finish()]);let i=await new Promise(e=>E.toBlob(e,`image/png`));if(!i)throw Error(`canvas capture failed`);let o=await fetch(`/__screenshot?name=${encodeURIComponent(e)}`,{method:`POST`,body:i});if(!o.ok)throw Error(`save failed: ${o.status}`)}async function W(e){for(f.paused=!0;u.time<e-1e-9;){u.writeParams();let n=t.createCommandEncoder();u.encode(n,Math.max(1,Math.min(200,Math.round((e-u.time)/u.params.dt)))),t.queue.submit([n.finish()])}return await t.queue.onSubmittedWorkDone(),u.time}_(),O.textContent=c(e),requestAnimationFrame(V),Object.assign(window,{sim:u,settings:f,device:t,renderer:d,loadScene:_,throwSnowball:v,stepTo:W,savePNG:U})}A().catch(e=>{O.innerHTML=`<span class="bad">${e instanceof Error?e.message:String(e)}</span>`,console.error(e)});export{y as n,g as t};