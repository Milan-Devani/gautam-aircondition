"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import styles from "./CinematicExperience.module.css";
import { FRAME_COUNT, frameUrl } from "./tourFrames";

interface Props {
  progress: MutableRefObject<number>;
  invalidate: MutableRefObject<(() => void) | null>;
  active: boolean;
}

type Frame = ImageBitmap | HTMLImageElement;
const MiB = 1024 * 1024;

async function decode(blob: Blob): Promise<Frame> {
  if (typeof createImageBitmap === "function") return createImageBitmap(blob);
  const image = new Image();
  image.src = URL.createObjectURL(blob);
  try {
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(image.src);
  }
}

function release(frame: Frame) {
  if ("close" in frame) frame.close();
}

export default function ShowroomSequence({ progress, invalidate, active }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const surface = canvas.current;
    if (!surface || !active || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const context = surface.getContext("2d", { alpha: false });
    if (!context) return;

    // Pick one stream per visit. CSS handles cover/cropping without reallocating on scroll.
    const device = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    const limited = device.connection?.saveData || /2g/.test(device.connection?.effectiveType || "") ||
      (device.deviceMemory ?? 8) <= 2;
    const size = getComputedStyle(surface).objectFit === "contain" ? Math.min : Math.max;
    const compact = limited || size(surface.clientWidth, surface.clientHeight * 16/9) *
      Math.min(devicePixelRatio, 2) <= 1280;
    const width = compact ? 1280 : 1920;
    const height = width * 9/16;
    const slots = Math.floor((compact ? 44 : 120) * MiB / (width * height * 4));
    const fileBudget = (limited ? 12 : compact ? 26 : 48) * MiB;
    const ahead = limited ? 5 : compact ? 12 : 18;
    const files = new Map<number, Blob>();
    const requests = new Map<number, AbortController>();
    const ready = new Map<number, Frame>();
    const decoding = new Set<number>();
    const failed = new Set<number>();
    let bytes = 0;
    let target = 1;
    let direction = 1;
    let displayed = Number(surface.dataset.frame || 0);
    let animation = 0;
    let disposed = false;
    let lastMove = 0;
    let speed = 0;
    let latency = 24;
    // The SSR poster also covers the first decode and reduced-motion fallback.
    const poster = surface.parentElement?.querySelector<HTMLImageElement>("[data-showroom-still] img");

    function schedule() {
      if (!animation && !disposed) animation = requestAnimationFrame(update);
    }

    async function fetchFrame(index: number) {
      const controller = new AbortController();
      requests.set(index, controller);
      try {
        const res = await fetch(frameUrl(index, compact), { signal: controller.signal, cache: "force-cache" });
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        if (controller.signal.aborted) return;
        files.set(index, blob);
        bytes += blob.size;
        while (bytes > fileBudget && files.size > 1) {
          const oldest = files.keys().next().value!;
          bytes -= files.get(oldest)!.size;
          files.delete(oldest);
        }
      } catch {
        if (!controller.signal.aborted) failed.add(index);
      } finally {
        requests.delete(index);
        fill();
      }
    }

    async function prepare(index: number, blob: Blob) {
      decoding.add(index);
      const start = performance.now();
      try {
        const image = await decode(blob);
        latency = .75 * latency + .25 * Math.min(100, performance.now() - start);
        if (disposed) release(image);
        else ready.set(index, image);
      } catch {
        failed.add(index);
        if (files.delete(index)) bytes -= blob.size;
      } finally {
        decoding.delete(index);
        schedule();
        fill();
      }
    }

    function queue(index: number, shouldDecode: boolean) {
      if (index < 1 || index > FRAME_COUNT || failed.has(index) || ready.has(index) ||
          decoding.has(index) || requests.has(index)) return;
      if (index === 1 && poster && (!poster.complete || poster.naturalWidth)) return;
      const blob = files.get(index);
      if (!blob) {
        if (requests.size < (limited ? 2 : 5)) void fetchFrame(index);
        return;
      }
      if (!shouldDecode || decoding.size >= 2) return;
      // LRU with a protected target. In-flight bitmaps count toward the budget too.
      if (ready.size + decoding.size >= slots) {
        const oldest = Array.from(ready.keys()).find(i => Math.abs(i - target) > 4);
        if (oldest === undefined) return;
        release(ready.get(oldest)!);
        ready.delete(oldest);
      }
      files.delete(index);
      files.set(index, blob);
      void prepare(index, blob);
    }

    function fill() {
      if (disposed) return;
      const moving = performance.now() - lastMove < 70;
      const lead = moving ? Math.min(ahead - 1, Math.round(speed * latency)) : 0;
      // Predict only decoding. Never advance the displayed image ahead of scroll.
      queue(target, true);
      if (lead > 1) queue(target + direction * lead, true);
      const limit = target === 1 ? 4 : ahead;
      for (let i = 1; i <= limit; i++) {
        queue(target + direction * i, i <= 4 && lead < 3);
        if (i <= 3) queue(target - direction * i, !moving && i <= 2);
      }
    }

    function update(now: number) {
      animation = 0;
      const frame = 1 + Math.round(progress.current * (FRAME_COUNT - 1));
      const step = frame - target;
      if (step) {
        direction = Math.sign(step);
        speed = Math.abs(step) / Math.max(12, now - lastMove);
        lastMove = now;
        target = frame;
        failed.forEach(i => { if (Math.abs(i - target) > ahead) failed.delete(i); });
        requests.forEach((controller, i) => {
          if (Math.abs(i - target) > ahead) controller.abort();
        });
      }
      let best = displayed;
      let distance = displayed ? Math.abs(displayed - target) : Infinity;
      ready.forEach((_, i) => {
        const delta = Math.abs(i - target);
        if (delta < distance && (!displayed || (i - target) * (displayed - target) >= 0 || failed.has(target))) {
          best = i;
          distance = delta;
        }
      });
      let image = ready.get(best);
      if (target === 1 && poster) {
        if (!poster.complete) {
          fill();
          return;
        }
        if (poster.naturalWidth) {
          best = 1;
          image = poster;
        }
      }
      if (best !== displayed && image) {
        if (surface.width !== width) {
          surface.width = width;
          surface.height = height;
        }
        context.drawImage(image, 0, 0, width, height);
        surface.dataset.frame = String(best);
        displayed = best;
        if (image !== poster) {
          ready.delete(best);
          ready.set(best, image);
        }
      }
      fill();
    }

    function retry() {
      failed.clear();
      schedule();
    }
    window.addEventListener("online", retry);
    poster?.addEventListener("load", schedule);
    poster?.addEventListener("error", schedule);
    invalidate.current = schedule;
    schedule();
    return () => {
      disposed = true;
      window.removeEventListener("online", retry);
      poster?.removeEventListener("load", schedule);
      poster?.removeEventListener("error", schedule);
      cancelAnimationFrame(animation);
      invalidate.current = null;
      requests.forEach(controller => controller.abort());
      ready.forEach(release);
      files.clear();
    };
  }, [active, invalidate, progress]);

  return <canvas ref={canvas} width={1920} height={1080} className={styles.sequence}
    role="img" aria-label="Gautam showroom tour from the entrance to the air conditioning displays and cooling demonstration" />;
}
