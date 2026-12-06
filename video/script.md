# Snowjelly video script (target 1:45)

Each person records only their own lines, on a phone in a quiet room
(m4a or wav is fine), at a relaxed pace. Leave about one second of silence
before and after. Times are where the line lands in the cut; the word counts
fit about 2.4 words per second, so read at a normal speed and it will fit.
If you run long, cut a clause rather than speed up.

| # | Time | Speaker | On screen |
|---|---|---|---|
| 1 | 0:00–0:16 | Ziniu | title card, then jelly and snow falling (camera slowly orbits) |
| 2 | 0:16–0:43 | Ruize | P2G → grid → G2P diagram, jelly block bouncing, snowball splatting on the wall (slow motion) |
| 3 | 0:43–1:01 | Ian | full 360° camera orbit around a snow field with jelly, shadows visible |
| 4 | 1:01–1:26 | Michael | sphere plowing a trench through snow, snowballs thrown from the camera, jelly dropped |
| 5 | 1:26–1:45 | Ziniu | performance numbers card, then end card with links |

## 1. Ziniu (16 s, 36 words)

Hi, we're team Snowjelly. We simulate snow and jelly in real time, right
in the browser. Everything you see is a 3D physics simulation running
on the GPU through WebGPU, with tens of thousands of particles.

## 2. Ruize (27 s, 61 words)

We use the Material Point Method, MLS-MPM. Each step, particles scatter
mass and momentum onto a grid, the grid applies forces and collisions, and
particles read their new velocities back. Jelly is soft and elastic, so it
wobbles back to its shape, which needs a three-by-three SVD on the GPU. Snow is
plastic: it packs under compression and crumbles under stretching.

## 3. Ian (18 s, 43 words)

For rendering, we rebuild a smooth surface in screen space: particle
depths are blurred into one surface, so snow looks packed and jelly looks
glassy, bending and absorbing light. A shadow map adds shadows, and you can
orbit the camera while it runs.

## 4. Michael (25 s, 49 words)

Everything is interactive. Shift-drag the sphere and it plows a trench
through the snow. Press S to throw a snowball from the camera, or J to drop
a block of jelly. Sliders change stiffness, hardening and friction while it
runs, and the time step adapts automatically to stay stable.

## 5. Ziniu (19 s, 40 words)

On a laptop GPU, the simulation keeps up with real time up to about
fifty-five thousand particles. That's fourteen times faster per particle
than our single-threaded 2D CPU version. Try the live demo in Chrome or
Edge. Thanks for watching!

## Building the video

- Simulation clips are rendered frame by frame from the dev server
  (`stepTo` + `savePNG`; the clip definitions are in `video/capture.js`),
  1920×1080 at 30 fps, then encoded to `video/clips/<name>.mp4` (not in git;
  `ffmpeg -framerate 30 -i screenshots/<name>_%04d.png -c:v libx264 -crf 16 -pix_fmt yuv420p video/clips/<name>.mp4`).
- Cards are HTML pages in `video/cards/`, rendered to PNG with headless Edge
  at 1920×1080.
- `python video/build.py` makes a silent preview with subtitles
  (`video/out/snowjelly-preview.mp4`).
- Put the recordings in `video/audio/1.m4a` … `5.m4a` (numbered by segment
  above; `.wav` or `.mp3` also work) and run `python video/build.py --final`.
  Leading silence is trimmed, each track starts 0.3 s into its segment, the
  mix is loudness-normalized, and subtitles are timed to the actual speech.
- `video/audio-guide/` holds a Windows text-to-speech reading of the script,
  only to check timing: `python video/build.py --final --audio audio-guide`.
