import GUI from 'lil-gui';
import '../common/style.css';
import './style.css';
import { MATERIAL } from '../common/particleFormat';
import { describeAdapter, initWebGPU, resizeCanvasToDisplaySize } from '../gpu/device';
import type { Vec3 } from '../gpu/mat4';
import { createParticleRenderer } from '../gpu/renderer';
import { MPM3D } from './mpm3d';
import { ParticleBuilder, SCENES_3D } from './scenes3d';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const hud = document.querySelector<HTMLElement>('#hud')!;
const statusEl = document.querySelector<HTMLElement>('#status')!;

const HELP = 'drag: orbit · wheel: zoom · shift+drag: move sphere\n' +
  'keys: space pause · R reset · J drop jelly · S throw snowball';

async function main(): Promise<void> {
  const { adapter, device, context, format } = await initWebGPU(canvas);
  const sim = await MPM3D.create(device, {}, 400_000);
  const renderer = await createParticleRenderer(device, format, sim.particleBuffer, {
    grid: { buffer: sim.gridVBuffer, resolution: sim.N, rho: sim.params.rho },
    surfaces: true,
  });

  const settings = {
    scene: SCENES_3D[0].name,
    paused: false,
    /** Match simulated time to wall-clock time (up to maxSubsteps per frame). */
    realTime: true,
    maxSubsteps: 48,
    /** Fixed substeps per frame when realTime is off; also the benchmark setting. */
    substepsPerFrame: 40,
    particlesPerCell: 2,
    throwSpeed: 8,
    reset: () => loadScene(),
    dropJelly: () => spawn((b) => b.roundedBox([0.3 + 0.4 * Math.random(), 0.8, 0.3 + 0.4 * Math.random()],
      [0.14, 0.14, 0.14], 0.028, MATERIAL.JELLY, [0, -2, 0])),
    throwSnowball: () => throwSnowball(),
  };

  let spawnSeed = 100;
  function spawn(fill: (b: ParticleBuilder) => void): number {
    const b = new ParticleBuilder(sim.dx, sim.params.rho, spawnSeed++, settings.particlesPerCell);
    fill(b);
    const added = sim.addParticles(b.build());
    if (added < b.count) statusEl.textContent = `particle budget full (${sim.maxParticles.toLocaleString('en-US')})`;
    return added;
  }

  function loadScene(): void {
    sim.clear();
    const scene = SCENES_3D.find((s) => s.name === settings.scene) ?? SCENES_3D[0];
    spawn((b) => scene.build(b));
    sim.collider.active = !!scene.collider;
    if (scene.collider) {
      sim.collider.center.splice(0, 3, ...scene.collider.center);
      sim.collider.radius = scene.collider.radius;
    }
    sim.collider.velocity.fill(0);
  }

  /** Launches a snowball from the camera along the view direction. */
  function throwSnowball(): void {
    const r = 0.07;
    const { position, forward } = renderer.eye();
    const lo = r + 3 * sim.dx, hi = 1 - r - 3 * sim.dx;
    // Enter the box along the view ray, then go one radius further in.
    let tEnter = 0;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(forward[k]) < 1e-6) continue;
      const t0 = (lo - position[k]) / forward[k], t1 = (hi - position[k]) / forward[k];
      tEnter = Math.max(tEnter, Math.min(t0, t1));
    }
    const c = [0, 1, 2].map((k) =>
      Math.min(hi, Math.max(lo, position[k] + forward[k] * (tEnter + 0.02)))) as Vec3;
    const v = forward.map((f) => f * settings.throwSpeed) as Vec3;
    spawn((b) => b.lumpySphere(c, r, MATERIAL.SNOW, v, 0.008, 18, spawnSeed));
  }

  // ---------------- GUI ----------------
  const gui = new GUI({ title: 'Snowjelly · 3D MLS-MPM' });
  const fScene = gui.addFolder('Scene');
  fScene.add(settings, 'scene', SCENES_3D.map((s) => s.name)).onChange(loadScene);
  fScene.add(settings, 'particlesPerCell', 1, 3, 0.5).name('particles / cell (axis)').onFinishChange(loadScene);
  fScene.add(settings, 'reset');
  fScene.add(settings, 'dropJelly').name('drop jelly');
  fScene.add(settings, 'throwSnowball').name('throw snowball');
  fScene.add(settings, 'throwSpeed', 1, 15, 0.5).name('throw speed');
  fScene.add(renderer, 'surfaces').name('smooth surfaces');
  const fSim = gui.addFolder('Simulation');
  fSim.add(settings, 'paused').listen();
  fSim.add(settings, 'realTime').name('real time');
  fSim.add(settings, 'maxSubsteps', 8, 200, 1).name('max substeps / frame');
  fSim.add(settings, 'substepsPerFrame', 1, 200, 1).name('substeps / frame (fixed)');
  fSim.add(sim.params, 'autoDt').name('auto dt (CFL)');
  fSim.add(sim.params, 'cfl', 0.1, 1.5, 0.05).name('CFL number');
  fSim.add(sim.params, 'gravity', 0, 30, 0.1);
  fSim.add(sim.params, 'friction', 0, 1, 0.01).name('floor friction');
  const fCollider = gui.addFolder('Sphere collider');
  fCollider.add(sim.collider, 'active').name('enabled').listen();
  fCollider.add(sim.collider, 'radius', 0.04, 0.2, 0.005).listen();
  fCollider.add(sim.collider.center, 1, 0.05, 0.9, 0.01).name('height').listen();
  const fJelly = gui.addFolder('Jelly');
  fJelly.add(sim.params, 'jellyE', 5, 3000, 1).name("Young's E");
  fJelly.add(sim.params, 'jellyNu', 0, 0.48, 0.01).name('Poisson nu');
  fJelly.add(sim.params, 'jellyViscosity', 0, 0.06, 0.002).name('damping (viscosity)');
  const fSnow = gui.addFolder('Snow');
  fSnow.add(sim.params, 'snowE', 100, 3000, 10).name("Young's E");
  fSnow.add(sim.params, 'hardening', 0, 20, 0.5).name('hardening xi');
  fSnow.add(sim.params, 'thetaC', 0.005, 0.1, 0.001).name('crit. compression');
  fSnow.add(sim.params, 'thetaS', 0.001, 0.03, 0.0005).name('crit. stretch');
  const tools = {
    runChecks: async () => {
      const wasPaused = settings.paused;
      settings.paused = true;
      statusEl.textContent = 'running solver checks...';
      const { runSolverChecks, formatReport } = await import('./checks');
      const report = await runSolverChecks(sim);
      statusEl.textContent = formatReport(report);
      console.log(report);
      loadScene();
      settings.paused = wasPaused;
    },
  };
  gui.add(tools, 'runChecks').name('run solver checks');
  const bench = {
    run: async () => {
      const wasPaused = settings.paused;
      settings.paused = true;
      statusEl.textContent = 'running benchmark...';
      const { runBenchmark, formatBenchmark, profileKernels, formatProfile } = await import('./checks');
      const rows = await runBenchmark(sim, () => {
        const enc = device.createCommandEncoder();
        renderer.render(enc, context.getCurrentTexture().createView(), canvas.width, canvas.height, sim.count);
        device.queue.submit([enc.finish()]);
      }, undefined, settings.substepsPerFrame);
      const profile = await profileKernels(sim);
      statusEl.textContent = `${formatBenchmark(rows, settings.substepsPerFrame)}
${formatProfile(profile)}
` +
        `canvas ${canvas.width}x${canvas.height} · ${describeAdapter(adapter)}`;
      console.table(rows);
      settings.particlesPerCell = 2;
      loadScene();
      settings.paused = wasPaused;
    },
  };
  gui.add(bench, 'run').name('run benchmark');

  // ---------------- mouse and keys ----------------
  const cam = renderer.camera;
  let drag: { mode: 'orbit' | 'collider'; x: number; y: number } | null = null;
  /** Where the user is dragging the collider to; applied once per frame. */
  let colliderTarget: Vec3 | null = null;

  function pointOnColliderPlane(e: PointerEvent): Vec3 | null {
    const ray = renderer.ray(e.offsetX, e.offsetY, canvas.clientWidth, canvas.clientHeight);
    if (Math.abs(ray.dir[1]) < 1e-4) return null;
    const t = (sim.collider.center[1] - ray.origin[1]) / ray.dir[1];
    if (t <= 0) return null;
    const r = sim.collider.radius + 2 * sim.dx;
    const clamp = (v: number): number => Math.min(1 - r, Math.max(r, v));
    return [clamp(ray.origin[0] + t * ray.dir[0]), sim.collider.center[1], clamp(ray.origin[2] + t * ray.dir[2])];
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    const moveCollider = e.shiftKey || e.button === 2;
    if (moveCollider) {
      if (!sim.collider.active) {
        sim.collider.active = true;
        fCollider.controllers.forEach((c) => c.updateDisplay());
      }
      colliderTarget = pointOnColliderPlane(e);
    }
    drag = { mode: moveCollider ? 'collider' : 'orbit', x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (drag.mode === 'orbit') {
      cam.yaw -= (e.clientX - drag.x) * 0.006;
      cam.pitch = Math.min(1.45, Math.max(-0.2, cam.pitch + (e.clientY - drag.y) * 0.006));
    } else {
      colliderTarget = pointOnColliderPlane(e) ?? colliderTarget;
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  const endDrag = (): void => {
    drag = null;
    colliderTarget = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.distance = Math.min(5, Math.max(0.6, cam.distance * Math.exp(e.deltaY * 0.001)));
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return;
    const key = e.key.toLowerCase();
    if (key === ' ') { settings.paused = !settings.paused; e.preventDefault(); }
    else if (key === 'r') loadScene();
    else if (key === 'j') settings.dropJelly();
    else if (key === 's') throwSnowball();
  });

  /** Moves the collider toward the drag target and gives the solver its velocity. */
  function updateCollider(frameTime = settings.substepsPerFrame * sim.params.dt): void {
    const c = sim.collider;
    if (colliderTarget && !settings.paused) {
      // Limit the speed so the sphere pushes material instead of teleporting through it.
      const maxStep = 8 * frameTime;
      const d = colliderTarget.map((t, k) => t - c.center[k]);
      const len = Math.hypot(...d);
      const s = len > maxStep ? maxStep / len : 1;
      for (let k = 0; k < 3; k++) {
        c.velocity[k] = (d[k] * s) / frameTime;
        c.center[k] += d[k] * s;
      }
    } else {
      c.velocity.fill(0);
    }
    renderer.collider.visible = c.active;
    renderer.collider.radius = c.radius;
    renderer.collider.center = [...c.center] as Vec3;
  }

  // ---------------- loop ----------------
  let fps = 60;
  let simSpeed = 1;
  let substeps = settings.substepsPerFrame;
  let last = performance.now();
  function frame(now: number): void {
    const elapsed = Math.min(now - last, 50) / 1000; // cap: a stalled tab must not trigger a huge catch-up
    fps = 0.95 * fps + 0.05 * (1000 / Math.max(1, now - last));
    last = now;
    resizeCanvasToDisplaySize(canvas);
    const encoder = device.createCommandEncoder();
    const dt = sim.params.autoDt ? sim.stableDt() : sim.params.dt;
    substeps = settings.realTime
      ? Math.max(1, Math.min(settings.maxSubsteps, Math.round(elapsed / dt)))
      : settings.substepsPerFrame;
    updateCollider(substeps * dt);
    if (!settings.paused) {
      sim.writeParams();
      sim.encode(encoder, substeps);
      if (elapsed > 0) simSpeed = 0.95 * simSpeed + 0.05 * ((substeps * dt) / elapsed);
    }
    renderer.render(encoder, context.getCurrentTexture().createView(), canvas.width, canvas.height, sim.count);
    device.queue.submit([encoder.finish()]);
    updateHud();
    requestAnimationFrame(frame);
  }

  function updateHud(): void {
    hud.innerHTML = `<b>Snowjelly · 3D MLS-MPM on WebGPU</b>\n` +
      `${sim.count.toLocaleString('en-US')} particles · ${sim.N}³ grid · ` +
      `${substeps} substeps/frame (dt ${sim.params.dt.toExponential(1)} s)\n` +
      `${fps.toFixed(0)} fps · ${simSpeed.toFixed(2)}× real time · sim t = ${sim.time.toFixed(2)} s` +
      `${settings.paused ? ' · paused' : ''}\n${HELP}`;
  }

  /**
   * Dev only: renders the current state and saves the canvas (no HUD/GUI) to
   * screenshots/<name>.png through the dev server's /__screenshot endpoint.
   */
  async function savePNG(name: string): Promise<void> {
    resizeCanvasToDisplaySize(canvas);
    updateCollider();
    const encoder = device.createCommandEncoder();
    renderer.render(encoder, context.getCurrentTexture().createView(), canvas.width, canvas.height, sim.count);
    device.queue.submit([encoder.finish()]);
    // toBlob snapshots the canvas in this task, before the frame is presented.
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('canvas capture failed');
    const res = await fetch(`/__screenshot?name=${encodeURIComponent(name)}`, { method: 'POST', body: blob });
    if (!res.ok) throw new Error(`save failed: ${res.status}`);
  }

  /** Steps the solver to sim time t as fast as the GPU allows (pauses the loop). */
  async function stepTo(t: number): Promise<number> {
    settings.paused = true;
    while (sim.time < t - 1e-9) {
      sim.writeParams();
      const enc = device.createCommandEncoder();
      sim.encode(enc, Math.max(1, Math.min(200, Math.round((t - sim.time) / sim.params.dt))));
      device.queue.submit([enc.finish()]);
    }
    await device.queue.onSubmittedWorkDone();
    return sim.time;
  }

  loadScene();
  statusEl.textContent = describeAdapter(adapter);
  requestAnimationFrame(frame);
  Object.assign(window, { sim, settings, device, renderer, loadScene, throwSnowball, stepTo, savePNG });
}

main().catch((err: unknown) => {
  statusEl.innerHTML = `<span class="bad">${err instanceof Error ? err.message : String(err)}</span>`;
  console.error(err);
});
