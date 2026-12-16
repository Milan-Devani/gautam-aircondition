# Portrait tour

The mobile camera is a second animated camera in a copy of the Atelier scene. The original .blend, the existing 301-frame desktop tour and its packet order are unchanged. The new path uses a vertical 36 mm film gate and separate eye positions, view angles and focal lengths. The door, cover, airflow and lighting retain the scene's existing timeline.

## Production

Run `blender/portrait/production.ps1` from the repository root in PowerShell with Blender 5.3, Python with Pillow, Node, Google Chrome and Playwright Core available. Set `PLAYWRIGHT_CORE` to the installed module directory if it is not on the Node search path. The script renders only missing frames, starts a separate production build, then runs local browser checks. It neither commits nor publishes files.

The active project copy is `blender/portrait/gautam_portrait.blend`. The master directory holds 1080 × 1920 PNG files with up to 128 Cycles samples and denoising. The source record prevents mixing camera revisions. Keep the laptop plugged in and awake for this long job. To pause between frames, create a file named `PAUSE` under `blender/portrait`. Remove that file before resuming. Do not run two render jobs into the same folder. The logs are in `work/portrait`.

The five WebP widths are 360, 540, 720, 900 and 1080 pixels, all 9:16. Every file is encoded from the master, with no edits to the original images. The publisher writes the release index last. At build time Next validates every hash, dimension and frame index and groups six adjacent WebPs for progressive transfer. When the master index is absent, the production site uses the existing mobile tour. Upload the complete folder and index together only after checking the master screenshots and logs.

## Local draft

`python blender/portrait/produce.py draft` builds a separate low-resolution, six-sample playback test. Run the Next build and server with `PORTRAIT_PREVIEW=1` only for local testing. The desktop player remains available. Run `node tests/showroom-portrait.cjs http://127.0.0.1:3463/ result views` to inspect the eight requested screen sizes. Other modes are `performance`, `baseline` and `frames`. The separate resilience test exercises interrupted requests, fallback decoding, tab visibility and repeated traversal. Draft figures do not certify master delivery or physical devices.

## Diagnostics

`work/portrait/production.log` records step completion. A failed step leaves the source and rendered frames in place. Check the named log before restarting. The legacy and current desktop releases keep separate caches. Orientation changes cancel the old mobile queue and select a new source at the same story position. Reduced motion uses the matching poster without the playback loop.
