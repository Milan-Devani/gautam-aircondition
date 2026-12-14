# Gautam Air Condition production tour

Open [gautam_showroom.blend](gautam_showroom.blend) with Blender 5.3. Keep this directory next to [refinement](../refinement) so the external assets load. Press Numpad 0 to see the camera. Drag the timeline from 1 to 301. Use **Save As** in a separate directory for edits. Saving over the active file during a batch changes the scene hash.

## What moves

The new camera follows one continuous path through a single 3D shop. The doors slide apart, the service panel opens, and the outlet and airflow animate. The camera keeps the main aisle in view before turning to reception. The ceiling and outdoor unit follow the split unit to avoid doubling back. The old tour stays available separately.

| Frame | View |
| ---: | --- |
| 1 | Street and glass façade |
| 37–40 | Entrance |
| 55 | Main aisle |
| 71 | Reception |
| 97 | Manufacturer display |
| 121 | Consultation area |
| 135 | Floor-standing unit |
| 157 | Split unit |
| 182 | Open unit |
| 216 | Airflow |
| 232 | Ducted unit |
| 247 | Cassette |
| 265 | Condenser |
| 301 | Lounge |

See the [render checkpoints](../../work/production/stops.jpg). The ten approved [design studies](../../work/showroom-approval/REVIEW.md) are available from **Explore showroom**. They are independent illustrations in the gallery. The scrolling canvas uses rendered frames. Architecture, daylight, arrangement, product details and materials differ between the studies and the 3D set. The product models and schematic inspection view are illustrative. They have no confirmed manufacturer CAD or service documentation.

## Production on this laptop

The batch uses Blender Cycles and OptiX at 1920 × 1080. Adaptive sampling uses a minimum of 12 and maximum of 128 samples with a 0.024 noise threshold. The scene uses AgX, no motion blur and a fixed noise seed. The renderer reuses the scene between frames. Failed batches retry with CPU denoising. PNG masters feed both WebP quality 92 sizes and an independently decodable H.264 frame for each desktop position.

From PowerShell in the project root, view status with

```powershell
Get-Content work/production/logs/progress.json -First 6
Get-Content work/production/logs/full.log -Tail 5
```

To request a clean pause after a frame, create an empty flag with `New-Item -ItemType File -Path blender/production/frames/PAUSE`. Wait for the monitor to report paused. To resume an interrupted batch, use

```powershell
if (Test-Path -LiteralPath 'blender/production/frames/PAUSE') {
    Remove-Item -LiteralPath 'blender/production/frames/PAUSE'
}
python -u blender/production/produce.py
python blender/production/audit_release.py
python blender/production/pack_frames.py
```

Use only one batch at a time. It requires Python with Pillow, FFmpeg with libx264, the local Blender executable, and nvidia-smi. Keep the machine awake and allow space for the PNGs. Existing images are checked and reused. A new scene revision needs a separate frames directory and corresponding website version names. The [build script](build.py) constructs the editable project from `blender/refinement/gautam_showroom_review.blend`. Rebuilding is unnecessary for playback or resuming.

- [Progress](../../work/production/logs/progress.json) counts validated PNG, WebP and AVC sets. Frames for review render first and can arrive out of numerical order.
- [Telemetry](../../work/production/logs/render.csv) lists Unix time in seconds, usable and available system memory in MiB, GPU memory in MiB, GPU activity in percent and temperature in °C. These are whole-device readings.
- [Logs](../../work/production/logs) contain per-frame OptiX evidence in `keyframes.log` and `sequence-*.log`. The completion summary goes to `timings.json`. Times exclude inter-frame cooling and packaging.
- The producer checks all 602 [original hashes](../../work/production/original/frames.json) before moving the new edition into `public/showroom/gallery-fcfcfc7dfa`. The previous files remain under `full-fd48e48297`. If any checks fail, inspect the last log before restarting.

## Local website

Open [the local site](http://127.0.0.1:3000/) or [watch the 301-frame MP4](../../work/production/Gautam-showroom-1080p.mp4). The movie is a viewing copy and has no role in scroll playback. See the [results and limitations](../../work/production/REPORT.md) for the tested build.

The optional `pack_frames.py` produces 300 individual 1080p CRF 19 streams and 50 groups of six in `public/showroom/gallery-fcfcfc7dfa-g6b`. Frame 1 uses the WebP poster. Gallery positions 2–301 use the same bytes for direct seeks and grouped reads. The primary WebP files retain quality 92. The original CRF 17 encodes remain available if the optional packet folder is absent at build time. The first 12 moving positions are fetched separately to avoid waiting for a whole group on initial input.

The Next build checks the manifest and all three representations of each frame. A build made before the manifest exists keeps the original sequence. The finished build adds **Original tour** and **New tour** in the gallery. Native scrolling stays active. Short wheel increments show intervening positions where available. A fast flick can skip intermediate positions on screen. They remain individually reachable. Capable desktop browsers decode 1080p AVC frames. The fallback uses WebP with a stable size during motion. Smaller screens can use 1280 × 720. Reduced motion shows a still with gallery access.

Build in a separate folder after production. Stop the staging server before rebuilding the same folder.

```powershell
$env:NEXT_BUILD_DIR='.next-final'
$env:LOW_MEMORY_BUILD='1'
$env:SHOWROOM_REVIEW='1'
$env:NODE_OPTIONS='--max-old-space-size=1536'
npm run build
if ($LASTEXITCODE -eq 0) { npm run start -- -H 127.0.0.1 -p 3421 }
```

If Next 14 reports a font file extension error and the previous `.next-gallery` build is available on this Windows drive, use the cached fonts for the build by setting `$env:NEXT_FONT_GOOGLE_MOCKED_RESPONSES=(Resolve-Path work/production/cached-fonts.cjs).Path` in that PowerShell window before running the build. This uses the previous 16 WOFF2 files unchanged. After a successful build, the running site does not require the old folder. To start the existing build after a restart, set the same directory and environment variables as above and run `npm run start -- -H 127.0.0.1 -p 3000` in a terminal with the port free.

In a second PowerShell window at the project root, run `./blender/production/check-site.ps1` with Microsoft Edge installed and `PLAYWRIGHT_CORE` pointing to a local playwright-core directory if the module is outside this project. Tests use browser-generated inputs. The [trace folder](../../work/scroll/logs) holds the raw timings. The report checks a ten-second forward and reverse pass, with a minimum of 570 visible frame changes, 58 callbacks per second, a 95th percentile tracking error of at most two positions and a maximum visible gap of 100 ms. These are local regression checks. Screen refresh, network conditions and physical device input can vary. The check script leaves the running site unchanged.

## Artwork and sources

The original transparent [PNG](marks/gautam.png) is placed on physical lightboxes. Its white mounting surface is part of the set. See the [asset manifest](asset_manifest.json) and [base inventory](../refinement/asset_manifest.json) for sources and usage notes. The brand marks remain the property of their respective owners.
