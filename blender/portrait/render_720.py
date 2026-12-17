"""Resume the approved portrait camera at 720 x 1280 without changing desktop."""
import hashlib
import json
import os
from pathlib import Path
import sys
import time

import bpy

HERE = Path(__file__).resolve().parent
SOURCE = HERE / 'gautam_portrait.blend'
OUT = HERE / 'mobile720'
spec = json.loads((OUT / 'source.json').read_text())
assert Path(bpy.data.filepath).resolve() == SOURCE.resolve()
assert hashlib.sha256(SOURCE.read_bytes()).hexdigest() == spec['scene']
assert hashlib.sha256((HERE / 'render.py').read_bytes()).hexdigest() == spec['camera']
scene = bpy.context.scene
assert scene.frame_end == 301 and scene.camera.name == '04 • Portrait walkthrough'
assert not scene.render.use_motion_blur
assert not [p for p in bpy.utils.blend_paths(absolute=True) if p and not Path(p).exists()]
sys.path.insert(0, str(HERE.parent / 'refinement'))
from configure_cycles import configure
configure()
r = scene.render
r.resolution_x, r.resolution_y, r.resolution_percentage = 720, 1280, 100
r.pixel_aspect_x = r.pixel_aspect_y = 1
r.use_persistent_data = True
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGB'
r.image_settings.color_depth = '8'
r.image_settings.compression = 20
c = scene.cycles
c.samples = 128
c.adaptive_min_samples = 12
c.adaptive_threshold = .024
c.max_bounces = 8
c.diffuse_bounces = 3
c.glossy_bounces = 4
c.sample_clamp_indirect = 9
c.tile_size = 2048
c.denoising_use_gpu = os.getenv('CPU_DENOISE') != '1'
# The saved working scene is separate from both the original desktop scene
# and the existing higher-resolution portrait source.
bpy.ops.wm.save_as_mainfile(filepath=str(HERE / 'gautam_portrait_720.blend'),
                           relative_remap=True, compress=True)
for frame in map(int, sys.argv[sys.argv.index('--') + 1:]):
    assert 1 <= frame <= 301
    if (HERE / 'PAUSE').exists():
        break
    dest = OUT / f'{frame:03}.png'
    if dest.exists():
        continue
    scene.frame_set(frame)
    r.filepath = str(OUT / 'writing.png')
    started = time.monotonic()
    if 'FINISHED' not in bpy.ops.render.render(write_still=True):
        raise RuntimeError(frame)
    Path(r.filepath).replace(dest)
    timing = dict(frame=frame, seconds=round(time.monotonic()-started, 3),
                  width=720, height=1280, samples=128, backend='OPTIX')
    with (OUT / 'timings.jsonl').open('a') as stream:
        stream.write(json.dumps(timing) + '\n')
    print('COMPLETE mobile720', frame, timing['seconds'], flush=True)
