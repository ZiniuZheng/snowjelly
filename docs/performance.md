# Performance

Measured with the **run benchmark** button on `sim3d.html`
(`runBenchmark` in `app/src/sim3d/checks.ts`). Scene: the "Jelly drop" block
(0.3 × 0.3 × 0.3 of the domain) sampled at different particle densities on
the same 64³ grid; 40 substeps per frame. Cost per substep does not
depend on dt. Times are wall-clock
throughput over thousands of queued substeps; render time includes the
2048² shadow pass and the camera pass at 1200 × 900, in the sphere mode
("smooth surfaces" off).

Machine: NVIDIA Ampere laptop GPU (D3D12 backend), Chrome, Windows 11, 2026-12-05.
Median of three runs; runs vary by about 10% (GPU clocks). Run it with the
tab in front: a background tab is throttled and reads several times slower.

| particles | particles / cell (per axis) | ms / substep | ms / render | fps at 40 substeps/frame |
|---:|---:|---:|---:|---:|
| 6,859   | 1   | 0.108 | 0.60 | 203 |
| 24,389  | 1.5 | 0.228 | 0.71 | 102 |
| 54,872  | 2   | 0.416 | 1.07 | 56 |
| 110,592 | 2.5 | 0.775 | 2.15 | 30 |
| 195,112 | 3   | 1.371 | 3.65 | 17 |

Render time roughly doubled when the renderer started reading the grid for
smooth normals and occlusion and the spheres grew to 0.4 dx (before:
0.36 / 0.49 / 0.57 / 1.05 / 1.75 ms).

Screen-space surfaces (the default in the demo) cost more per frame: at 53k
particles and 1200 × 900, 1.67 ms against 0.97 ms for spheres (three runs,
±0.05 ms). At 1920 × 1080 with 33–38k particles: 2.2 ms against 1.1 ms.

Proposal target: at least 20k particles at 30 fps. 24k particles run at
102 fps, 55k at 56 fps; the 30 fps budget is reached at about 110k.

Notes:
- Cost is nearly linear in particle count above ~20k particles.
- Per kernel (`profileKernels`, each kernel dispatched alone 1000 times at
  54,872 particles): P2G 0.29–0.41 ms (varies between runs), G2P 0.10 ms,
  grid update 0.06 ms; the full substep is 0.42 ms (the isolated times overlap, so they do not sum).
  P2G dominates. It computes the stress (with the SVD) and does 108 i32
  atomic adds per particle; we have not separated those two costs.
- The grid update over all 64³ nodes (it also clears the atomics) sets the
  floor at small counts.

## Real time

The time step is chosen automatically from the CFL condition:
dt = min(5e-4, 0.8 · dx / c, 0.8 · ρ dx² / (6η)), with c = sqrt((λ + 2μ) / ρ)
the fastest elastic wave speed over jelly and snow and η the jelly viscosity.
At the defaults snow is the stiffer material and dt = 4.84e-4 s. In "real time" mode each frame runs
clamp(round(elapsed / dt), 1, 48) substeps, with elapsed capped at 50 ms, and
the HUD shows the ratio of simulated to wall-clock time.

Real time needs about 2,070 substeps per second, which this GPU sustains up
to about 60k particles with spheres (59k runs at 0.98×) and about 55k with
smooth surfaces (54k at 0.99×, 59k at 0.95×; 1274 × 1076 canvas). All four
demo scenes (19k–53k particles) run at 1.00× real time with surfaces on,
97 fps for the 53k jelly drop and the 165 fps display cap for the rest. Stable: jelly E from 5
to 3000 (dt down to 1.17e-4), ν = 0.48, η from 0 to 0.06, four 15 m/s
snowballs with four jelly drops, and the collider dragged at 4 m/s.

Snow plasticity depends on dt, because the plastic projection runs once per
substep. The snowball reaches about the same peak compaction (minimum J_P
over 0–0.4 s: 0.21 at dt 2e-4 and 4.4e-4), but at larger dt it relaxes
sooner: minimum J_P at t = 0.25 s is 0.21 at 2e-4, 0.68 at 4.4e-4, 0.70 at
4.84e-4. θc = 0.035 was tuned at dt 2e-4 and kept.

## Jelly material

Defaults E = 30, ν = 0.45, η = 0.05 (ρ = 1), with Kelvin-Voigt damping
τ += J η (C + Cᵀ). Jelly drop (0.3 m block, 1 m/s down from y = 0.45):
squashes 25%, rebounds to 25% of the drop height, sags 7% at rest. In the
jelly-vs-snow scene (0.6 m drop from rest) the jelly squashes to 66% of its
height and rebounds 22% of the drop height; the snow rebounds 6%, reaches
minimum J_P 0.45 and ends 5% shorter. The first setting (E = 600, ν = 0.3,
no damping) rebounded 78% and looked like rubber.

Solver checks (**run solver checks** button): mass conserved exactly;
momentum drift 1.4e-4 relative over 1000 substeps (fixed dt = 2e-4) of a
mid-air jelly collision with gravity off (fixed-point atomics, see `fixedScale()` in
`mpm3d.ts`); all demo scenes stay finite and inside the domain for 3 s.

Other measurements (2026-12-05, same machine):
- Largest stable dt, first jelly (E = 600, ν = 0.3, undamped): 7e-4 stable,
  8e-4 blows up (dx / c = 5.5e-4, so 1.27 dx / c), hence CFL 0.8. Current
  defaults: jelly drop and jelly vs snow stable up to 1.1e-3 (largest
  tested), 2.3× the auto dt. Snowball scene: stable up to 1.5e-3
  (largest tested); the plastic clamp bounds the elastic stress.
- 2D CPU reference (single thread, float64, 96² grid, 5,929 particles):
  0.635 ms/substep = 107 ns per particle-substep. 3D GPU at 54,872
  particles: 7.6 ns per particle-substep (14×).
