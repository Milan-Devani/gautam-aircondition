"""Leave thermal headroom between successive laptop GPU renders."""
import subprocess
import time

import bpy


def cool_before_frame(scene, *_):
    # Operate between frames only. Never change the original camera,
    # pixel settings, device power policy or Windows timeout settings.
    while True:
        try:
            temperature = float(subprocess.check_output([
                'nvidia-smi', '--query-gpu=temperature.gpu', '--format=csv,noheader,nounits'
            ], timeout=8, text=True).splitlines()[0])
        except (OSError, subprocess.SubprocessError, IndexError, ValueError):
            time.sleep(18)
            return
        print('GPU temperature before frame', scene.frame_current, temperature, flush=True)
        if temperature <= 65:
            return
        time.sleep(4)


bpy.app.handlers.render_init.append(cool_before_frame)
