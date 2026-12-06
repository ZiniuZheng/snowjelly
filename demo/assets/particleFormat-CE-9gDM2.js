(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e={JELLY:0,SNOW:1},t={x:0,mass:12,v:16,vol0:28,C:32,F:80,Jp:128,material:132},n={x:0,mass:3,v:4,vol0:7,C:8,F:20,Jp:32,material:33},r=`
struct Particle {
  x: vec3f,        // offset   0
  mass: f32,       // offset  12
  v: vec3f,        // offset  16
  vol0: f32,       // offset  28
  C: mat3x3f,      // offset  32 (APIC affine)
  F: mat3x3f,      // offset  80 (deformation gradient)
  Jp: f32,         // offset 128 (plastic volume ratio)
  material: u32,   // offset 132 (0 = jelly, 1 = snow)
  _pad0: u32,      // offset 136
  _pad1: u32,      // offset 140
};                 // size 144
`;function i(e){let t=new ArrayBuffer(e*144);return{count:e,buffer:t,f32:new Float32Array(t),u32:new Uint32Array(t)}}var a=[1,0,0,0,1,0,0,0,1];function o(e,t,r){let i=t*36,o=e.f32;o[i+n.x]=r.x[0],o[i+n.x+1]=r.x[1],o[i+n.x+2]=r.x[2],o[i+n.mass]=r.mass;let c=r.v??[0,0,0];o[i+n.v]=c[0],o[i+n.v+1]=c[1],o[i+n.v+2]=c[2],o[i+n.vol0]=r.vol0,s(o,i+n.C,r.C),s(o,i+n.F,r.F??a),o[i+n.Jp]=r.Jp??1,e.u32[i+n.material]=r.material,e.u32[i+34]=0,e.u32[i+35]=0}function s(e,t,n){for(let r=0;r<3;r++){for(let i=0;i<3;i++)e[t+4*r+i]=n?n[3*r+i]:0;e[t+4*r+3]=0}}function c(e,t){let n=t*36;return[e.f32[n],e.f32[n+1],e.f32[n+2]]}function l(t,n=1){let r=d(n),a=i(t),s=(1/64/2)**3;for(let n=0;n<t;n++){let t=[.2+.6*r(),.1+.5*r(),.2+.6*r()];o(a,n,{x:t,v:[r()-.5,r()-.5,r()-.5],mass:s,vol0:s,material:t[0]<.5?e.JELLY:e.SNOW})}return a}function u(e,t,n=`particles`){let r=e.createBuffer({label:n,size:Math.max(t.buffer.byteLength,144),usage:140,mappedAtCreation:!0});return new Uint8Array(r.getMappedRange()).set(new Uint8Array(t.buffer)),r.unmap(),r}function d(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}export{u as a,o as c,i,t as n,l as o,r,c as s,e as t};