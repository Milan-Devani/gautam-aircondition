# Gautam showroom • Atelier edition

Open `gautam_showroom_atelier.blend` in Blender 5.3.1. Press Numpad 0 to enter the camera view and use the timeline to inspect frames 1 through 301. The scene keeps the centered camera, original movement, animated service panel, glass entrance and cooling demonstrations. Keep the neighboring Blender folders in place so shared textures remain available.

## What changed

The eight collections named **Atelier 01** to **Atelier 08** contain the new modeled elements. The build also adjusts existing materials, lighting and upholstery in the copy. Opening the previous `../front/gautam_showroom_front.blend` restores the complete earlier appearance.

- The exterior and reception signage use the original transparent Gautam PNG. The script traces the alpha channel to make three-dimensional letter returns and illuminated edges. The store gets framed glazing, canopy fittings, masonry piers, stone paving and trees that reflect in the glass.
- The reception desk has a slanted timber inlay, a warm light reveal and subtle directional marble. The seats have smooth edges and woven shading. The display walls include literature and remote-control cradles.
- Product details include copper returns, service panel markings, casing seams, cassette hardware and cabinet fasteners. The models are illustrative, without manufacturer CAD certification.

All new details use Blender geometry, procedural materials or existing project assets. Source and licensing records for inherited assets are in the [production manifest](../production/asset_manifest.json) and [refinement manifest](../refinement/asset_manifest.json). No additional downloads are required with a complete project checkout.

## Rebuild only if needed

The editable file already exists. Rebuilding replaces the Atelier file, so save a separate copy of any hand edits first. From the project root in PowerShell, run

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
& $blender -b --factory-startup --disable-autoexec 'blender/front/gautam_showroom_front.blend' --python-exit-code 1 -P 'blender/atelier/build.py'
```

The builder verifies the input scene, animation range, motion blur setting and linked paths before saving. The optional `inspect_scene.py` records the opening-frame transforms and shader inputs in `inspection.json` for dimensional checks.

## Check representative shots

Use a fresh output directory for each review because the production renderer skips existing PNGs. These example settings are for spot checks only. The command leaves website assets untouched.

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
$output = 'work/atelier/review-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
& $blender -b --factory-startup --disable-autoexec 'blender/atelier/gautam_showroom_atelier.blend' --python-exit-code 1 -P 'blender/production/render.py' -- $output 1280 24 1 71 97 157 182 247 265 301
```

For a full-resolution still, replace `1280 24` with `1920 128`. The renderer sets height to 1080 and uses adaptive sampling up to 128 samples. Publishing the website sequence requires a separate rendering and packaging step.

## Resume this specific edition

The complete release has already been rendered. If a render was interrupted, the one-command recovery option in PowerShell is `& .\blender\resume_atelier.ps1` from the project root. It checks the saved frames against Cycles logs, resumes missing positions, then packages the site files and a separate MP4. It builds a test site in `.next-atelier` without switching the running site. Stop any preview using that folder before a rebuild. [Local progress](../../work/atelier/production.html) updates during the job.

### Individual steps

Run these commands from the project root, one at a time. The first command checks the saved Blender file's hash before it resumes. Changed scenes need a fresh output folder and a new edition identifier so their frames never get mixed with this release.

```powershell
python -u blender/render_atelier.py
python -u blender/package_atelier.py
```

The first script uses the local Blender executable and logs Cycles activity in `work/atelier/cycles-*.log`. To pause between frames, create an empty `blender/atelier/frames/PAUSE` file. Remove that file and rerun the first command to resume. Completed PNGs remain in `blender/atelier/frames`.

The second command requires Pillow and FFmpeg. Run it once when all 301 frames have finished. It checks the GPU logs, original front edition and PNGs before making the WebP files and independent full-size video frames. It prepares the files in `staging` and moves them to the website only after validation. It refuses to overwrite an already published edition.

The website reads `public/showroom/front-16a5cd8e79` and `public/showroom/front-16a5cd8e79-g6b` on the next build. The desktop player can use a WebCodecs worker. Other browsers use the individual frames. Compact assets serve small screens and data saver mode. They are never swapped in to hide a slow desktop download. The scroll position selects one of the 301 original camera positions. A fast gesture can cross several positions in a single display refresh.

## View and test

With the local production server running, open [the site](http://127.0.0.1:3000/) and use the wheel, trackpad, keyboard or phone controls. If the local server is stopped and the production build is still present, run `npm run start -- -H 127.0.0.1`. The [MP4 preview](../../work/atelier/Gautam-showroom-1080p.mp4) shows all 301 frames at a fixed 30 fps. It is independent of the scroll player.

The browser verification scripts use Edge and Playwright Core. Set `PLAYWRIGHT_CORE` to the local module directory if it is outside this project. For example, run `node tests/showroom-velocity.cjs repeat http://127.0.0.1:3000/`. The raw measurements are saved in `work/scroll/logs/velocity-repeat.json`. The full suite in `blender/production/check-site.ps1` expects a separate preview server on port 3421 with the review page enabled.
