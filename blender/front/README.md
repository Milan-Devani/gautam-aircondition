# Centered showroom entrance

[Open the editable scene](./gautam_showroom_front.blend) in Blender 5.3.1 and press Numpad 0 to see the active camera. Keep the scene here because the material links use relative paths. Use Save As for your own edits. The earlier gallery scene and the original tour are still in their original folders.

[View the new opening](../../work/front/opening-1530x730.jpg) or [compare the approach frames](../../work/front/front-approach.jpg). The camera starts level at X = 0. The lens shift puts the canopy, mat, and honed marble inside the visible area of a wide browser window. The exterior uses the project's existing marble_01 diffuse, roughness and tangent-space normal maps on new beveled slabs. There are no new third-party downloads.

## What changed

- Frames 1–37 use the new camera. Frame 38 joins the approved interior move. The original camera is also in the editable file.
- The 37 new PNGs are in `blender/front/frames`. The other 264 masters remain in `blender/production/frames`. All previous PNGs and public editions remain intact.
- Cycles rendered at 1920 × 1080 using OptiX with 128 maximum samples, adaptive sampling and GPU denoising. A sleep interruption is recorded in the first log. Only complete frames count toward the recorded 2,141.428 seconds of rendering.
- The web release uses `front-909aa73dc4` for quality 92 WebP and `front-909aa73dc4-g6b` for independent AVC frames and six-frame packets. The latter let supported desktop browsers seek without decoding from the beginning. A direction reversal can use the same assets.
- The player uses the installed Motion library via `framer-motion/dom`. A discrete wheel step animates frame numbers. Continuous input, chapter selections and reduced motion keep the browser's own scrolling. The first image and canvas use the same crop. At frame 38 the usual vertical alignment is restored. On very wide displays the stage limits the picture to 2.4 times its height to retain the steps.

## Local checks

1. Run `npm run build` then `npm run start` from the project folder for a normal production build. Open http://localhost:3000/. For the optional internal review page set `SHOWROOM_REVIEW=1` before building.
2. [Review the frame verification](../../work/front/checks.json) and [framing results](../../work/front/framing.json). The viewport test command is `node tests/showroom-front.cjs http://127.0.0.1:3000/`. The Motion interruption test is `node tests/showroom-motion.cjs http://127.0.0.1:3000/`. Both require Playwright Core and a local browser. Set PLAYWRIGHT_CORE to its module path and BROWSER_CHANNEL to msedge if necessary.
3. To resume only missing approach frames from the exact saved scene, run `.\blender\front\render.ps1` in PowerShell. It skips existing numbered files and writes a new log. [First pass](../../work/front/logs/optix.log) and [resumed pass](../../work/front/logs/optix-2.log).
4. `build.py` is the Blender generator, based on `blender/production/gautam_showroom.blend`. `assemble.py` checks the 301 unique masters, earlier versions, paired image sizes and packet contents before publishing a new local edition. It refuses to replace an existing release. `review_movie.py` produces the local 30 fps MP4 directly from the masters. Both packaging scripts require Python, Pillow and FFmpeg.
5. A future Blender save can change the scene hash. Give new renders a fresh folder and update the release identifiers and hashes in the build configuration, tests and render script together. Never reuse an existing immutable web URL for a changed image.
