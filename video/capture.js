// Frame capture helpers for the video. Paste into the console of
// http://localhost:5173/sim3d.html (dev server, so savePNG can write to
// screenshots/). Set the viewport to 1280x720 at DPR 1.5 for a 1920x1080 canvas.
// Frames land in screenshots/<clip>_0000.png ...
(() => {
  let seed = 1;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const V = {
    clip: '', frame: 0, t: 0,
    /** Starts a clip: loads a scene, resets the camera, seeds Math.random. */
    start(clip, scene, cam = {}) {
      seed = 1; Math.random = rand;
      settings.scene = scene; loadScene();
      Object.assign(renderer.camera, { target: [0.5, 0.3, 0.5], yaw: 0.6, pitch: 0.42, distance: 2.0 }, cam);
      V.clip = clip; V.frame = 0; V.t = sim.time;
    },
    /**
     * Advances sim time by dtSim in `sub` pieces, calling onSub(k) before each
     * (used to move the collider smoothly), then saves one frame.
     */
    async step(dtSim, onSub, sub = 4) {
      const t0 = V.t;
      for (let k = 1; k <= sub; k++) {
        if (onSub) onSub(k, dtSim / sub);
        await stepTo(t0 + (dtSim * k) / sub);
      }
      V.t = t0 + dtSim;
      // savePNG resets the collider velocity; scripted motion sets it again each piece.
      await savePNG(`${V.clip}_${String(V.frame++).padStart(4, '0')}`);
    },
    /** Moves the collider toward p at speed (m/s) over dt; sets its velocity for the solver. */
    moveCollider(p, speed, dt) {
      const c = sim.collider;
      const d = p.map((x, k) => x - c.center[k]);
      const len = Math.hypot(...d);
      const s = len > speed * dt ? (speed * dt) / len : 1;
      for (let k = 0; k < 3; k++) { c.velocity[k] = (d[k] * s) / dt; c.center[k] += d[k] * s; }
      return len <= speed * dt;
    },
  };

  const R = renderer.camera;
  const T = 2 * Math.PI;
  /** The five clips in the video, in order. Run each with: await V.run(name, 0, frames). */
  V.clips = {
    intro: { scene: 'Jelly vs snow', cam: { distance: 1.85, target: [0.5, 0.32, 0.5] }, frames: 390, dt: () => 1 / 30,
      on(i) { R.yaw = 0.6 + 0.6 * i / 390; if (i === 180) settings.dropJelly(); if (i === 270) throwSnowball(); } },
    jelly: { scene: 'Jelly drop', cam: { distance: 1.5, pitch: 0.35, target: [0.5, 0.25, 0.5] }, frames: 210, dt: () => 1 / 30,
      on(i) { if (i === 0) sim.params.jellyE = 300; R.yaw = 0.5 + 0.2 * i / 210;
        if (i === 20 || i === 70 || i === 120) settings.dropJelly(); if (i === 209) sim.params.jellyE = 600; } },
    // 10x slow motion for the first 6 s of video, then real time.
    snowball: { scene: 'Snowball vs wall', cam: { distance: 1.7, target: [0.5, 0.3, 0.5] }, frames: 270,
      dt: (i) => (i < 180 ? 1 / 300 : 1 / 30) },
    orbit: { scene: 'Snow field + sphere', cam: { distance: 1.9, pitch: 0.5, target: [0.5, 0.2, 0.5] }, frames: 540, dt: () => 1 / 30,
      on(i) { R.yaw = 0.6 + T * i / 540; if (i === 10 || i === 150) settings.dropJelly(); if (i === 270) throwSnowball(); } },
    interact: { scene: 'Snow field + sphere', cam: { distance: 1.75, pitch: 0.62, target: [0.5, 0.15, 0.5] }, frames: 780, dt: () => 1 / 30,
      path: [[0.15, 0.13, 0.5], [0.15, 0.13, 0.27], [0.85, 0.13, 0.27]], wp: 0,
      on(i) {
        if (i === 0) { this.wp = 0; sim.params.jellyE = 600; }
        if (i === 255 || i === 300 || i === 345) throwSnowball();
        if (i === 495) settings.dropJelly();
        if (i === 555) { sim.params.jellyE = 150; settings.dropJelly(); }
        if (i === 779) sim.params.jellyE = 600;
      },
      sub(i, k, d) {
        if (i < 210 && this.wp < this.path.length) { if (V.moveCollider(this.path[this.wp], 0.3, d)) this.wp++; }
        else if (i >= 630) {
          const th = T * ((i - 630) + k / 4) / 150;
          V.moveCollider([0.5 + 0.22 * Math.cos(th), 0.13, 0.5 + 0.22 * Math.sin(th)], 1.0, d);
        }
      } },
  };
  /** Renders frames [from, to) of a clip; split long clips across calls (the console tool times out). */
  V.run = async (name, from, to) => {
    const c = V.clips[name];
    to = Math.min(to, c.frames);
    if (from === 0) V.start(name, c.scene, c.cam);
    for (let i = from; i < to; i++) {
      c.on?.call(c, i);
      await V.step(c.dt(i), c.sub ? (k, d) => c.sub.call(c, i, k, d) : undefined);
    }
    return { frame: V.frame, of: c.frames, simT: sim.time };
  };
  window.V = V;
})();
