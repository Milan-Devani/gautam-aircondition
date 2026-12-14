# Showroom lighting and product study

Open **gautam_showroom_review.blend** in Blender. Keep the assets folder beside it. Switch to camera view with Numpad 0 and use the timeline from frame 1 through 301. The collection of review renders in [this contact sheet](../../work/scroll/logs/final-views.jpg) is faster to inspect on an 8 GB laptop.

The approved source is a copy of gautam_showroom.blend from the project's local backup. Its SHA-256 begins with fd48e482975e. The site continues to use the approved WebP sequence. The review file is a separate iteration with the same tour camera. The original and its backup are preserved.

## What changed

- Reduced the width of the split units to bring them closer to the proportions in the [Daikin technical catalogue, page 21](https://www.daikin.eu/content/dam/global-assets/internet-denv/catalogues_brochures/commercial/Technical_cooling_solutions.pdf#page=21). The cutaway is an enlarged teaching model. It does not represent a specific model number.
- Added filter grip ridges, fastener recesses, outlet guide bearings, cassette mesh and corner joints. Grouped the service hinge, coil return bends, wire harness and airflow with the unit so they stay aligned.
- Adjusted the surface response of the fascia, polymer housings, aluminium, fabric, marble, walnut and glazing. Changed the light balance at the window, counter, service panel, product wall and canopy. Removed a rectangular bounce-light reflection from the glass.
- Reused existing custom geometry and project branding. [The source manifest](asset_manifest.json) lists the original Poly Haven HDRI, texture sources, checksums and CC0 licensing. No new third-party mesh, manufacturer CAD file or paid asset was used.

## Review files

Look first in review/masters/clipFinal for the corrected views of the exterior (1), doorway (46), room (60), panel (197), coil (226) and moving air (277). Additional study images in review/masters/clipStudio include the reception counter, outdoor units, display wall, cassette (94), ducted unit (111), split unit (128), tower (147) and closing shot (301). The sheets show representative views only. The repeated display cabinets, fine lettering and simplified housing contours still need work before committing the full sequence to this design.

The Cycles logs and memory samples are in review/logs. In each CSV, the columns are elapsed seconds, GPU memory in use (MiB, whole device), physical RAM (MiB) and available RAM (MiB). These are sampled totals. The six corrected views used 1280 × 720, OptiX, a maximum of 48 adaptive samples, a 0.022 noise threshold and GPU denoising. Render times in order of execution were 11.15, 12.00, 8.59, 9.44, 8.56 and 9.02 seconds for frames 1, 46, 226, 60, 197 and 277. The two runs took about 276 and 69 seconds including startup. GPU use peaked near 1.27 GiB. During the first pass Windows ran critically short of free physical RAM. Avoid concurrent builds and renders.

## Reproduce a preview

Use PowerShell from the project root with Blender 5.3, Python, Pillow and nvidia-smi installed. The first command rebuilds the review file from the approved source and will overwrite edits made to the review file, so save manual edits with a different name first. Skip this command if only rendering.

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' -b --factory-startup --disable-autoexec blender/refinement/gautam_showroom.blend --python-exit-code 1 -P blender/refinement/refine.py
python blender/refinement/review/render.py clipCheck 1280 48 .022 gpu 1 46 60 197 226 277
```

Use a fresh take name for a new iteration. The script skips images that already have the requested dimensions. The cpu option switches denoising to the CPU. The scene still uses the verified Cycles rendering configuration.
