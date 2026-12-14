"""Run after loading the scene. Set GAUTAM_BACKEND=CUDA to override OPTIX."""
import os

import bpy


def configure(backend="OPTIX"):
    if backend not in {"OPTIX", "CUDA"}:
        raise ValueError("Choose OPTIX or CUDA")
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = backend
    devices = prefs.get_devices_for_type(backend)
    gpu = next((device for device in devices
                if device.type == backend and "RTX 3050" in device.name), None)
    if gpu is None:
        raise RuntimeError(f"RTX 3050 unavailable for {backend}")
    for device in devices:
        device.use = device.id == gpu.id

    scene = bpy.context.scene
    render = scene.render
    render.engine = "CYCLES"
    cycles = scene.cycles
    cycles.device = "GPU"
    cycles.samples = 256
    cycles.use_adaptive_sampling = True
    cycles.adaptive_min_samples = 16
    cycles.adaptive_threshold = 0.015
    cycles.use_denoising = True
    cycles.denoiser = "OPENIMAGEDENOISE"
    cycles.denoising_use_gpu = os.environ.get("GAUTAM_GPU_DENOISE") == "1"
    cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    cycles.denoising_prefilter = "ACCURATE"

    cycles.max_bounces = 12
    cycles.diffuse_bounces = 5
    cycles.glossy_bounces = 6
    cycles.transmission_bounces = 8
    cycles.transparent_max_bounces = 8
    cycles.use_light_tree = True
    cycles.sample_clamp_direct = 0
    cycles.sample_clamp_indirect = 0
    scene.view_settings.view_transform = "AgX"

    # Limit texture and tile memory without changing the camera aspect ratio.
    render.use_persistent_data = False
    render.use_simplify = True
    render.simplify_subdivision_render = 2
    cycles.texture_limit_render = "2048"
    cycles.use_auto_tile = True
    cycles.tile_size = 512
    print(f"Requested {backend} on {gpu.name}. Check Cycles 'Path tracing on' for actual device.")


if __name__ == "__main__":
    configure(os.environ.get("GAUTAM_BACKEND", "OPTIX").upper())

