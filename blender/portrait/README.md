# Portrait tour

The mobile camera is a second animated camera in a copy of the Atelier scene. The original .blend, the existing 301-frame desktop tour and its packet order are unchanged. The new path uses a vertical 36 mm film gate and separate eye positions, view angles and focal lengths. The door, cover, airflow and lighting retain the scene's existing timeline.

## Production

For the December 17 release, see the [720p measurements and validation](RESULTS-720.md).

The current requested release is **720 × 1280**, 128 adaptive Cycles samples,
and WebP quality 92 for all 301 portrait frames. Run
`python blender/portrait/produce_720.py` to resume it. Completed 1080 × 1920
frames from the same camera are downsampled once. Missing frames are rendered
natively at 720 × 1280. The originals and desktop scene remain intact.

The separate working file is `gautam_portrait_720.blend`. PNGs, source hashes,
reuse records and per-frame timings are in `mobile720/`. Encoding writes
`public/showroom/portrait-mobile720.json` only after every frame has been
decoded and checked. Next validates its hashes and dimensions before selecting
this release. This delivery stays at 720p during both motion and rest.

`blender/portrait/check_720.ps1 -RenderProcessId <PID>` waits for the renderer,
checks all assets and desktop hashes, builds a separate production server at
port 3472, and exercises Chrome framing, all stops in both directions,
performance, failures, touch and desktop regressions. The results are in
`work/portrait/mobile720-*` and `work/phone/portrait720/`. It never deploys an
incomplete sequence or automatically treats a measured frame rate as a pass.
Review these results and rendered images before pushing to the production
branch.

### Previous higher-resolution workflow

Run `blender/portrait/production.ps1` from the repository root in PowerShell with Blender 5.3, Python with Pillow, Node, Google Chrome and Playwright Core available. Set `PLAYWRIGHT_CORE` to the installed module directory if it is not on the Node search path. The script renders only missing frames, starts a separate production build, then runs local browser checks. It neither commits nor publishes files.

The active project copy is `blender/portrait/gautam_portrait.blend`. The master directory holds 1080 × 1920 PNG files with up to 128 Cycles samples and denoising. The source record prevents mixing camera revisions. Keep the laptop plugged in and awake for this long job. To pause between frames, create a file named `PAUSE` under `blender/portrait`. Remove that file before resuming. Do not run two render jobs into the same folder. The logs are in `work/portrait`.

The earlier workflow supports WebP widths of 360, 540, 720, 900 and 1080 pixels, all 9:16. Production prefers the complete 720p index. If that index is absent, it checks for the complete five-size master and otherwise uses the original landscape tour. An incomplete indexed release fails the build. Publish the selected folder and index together.

## Local draft

`python blender/portrait/produce.py draft` builds a separate low-resolution, six-sample playback test. Run the Next build and server with `PORTRAIT_PREVIEW=1` only for local testing. The desktop player remains available. Run `node tests/showroom-portrait.cjs http://127.0.0.1:3463/ result views` to inspect the eight requested screen sizes. Other modes are `performance`, `baseline` and `frames`. The separate resilience test exercises interrupted requests, fallback decoding, tab visibility and repeated traversal. Draft figures do not certify master delivery or physical devices.

## Diagnostics

`work/portrait/production.log` records step completion. A failed step leaves the source and rendered frames in place. Check the named log before restarting. The legacy and current desktop releases keep separate caches. Orientation changes cancel the old mobile queue and select a new source at the same story position. Reduced motion uses the matching poster without the playback loop.
