"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import styles from "./CinematicExperience.module.css";
import { FRAME_COUNT, frameUrl } from "./tourFrames";

interface Props {
  progress: MutableRefObject<number>;
  invalidate: MutableRefObject<(() => void) | null>;
  active: boolean;
}

type Frame = VideoFrame | ImageBitmap | HTMLImageElement;
type Connection = EventTarget & { saveData?: boolean; effectiveType?: string; downlink?: number };
const MiB = 1024 * 1024;

async function decode(bytes: ArrayBuffer, webCodecs: boolean): Promise<Frame> {
  if (webCodecs) {
    let decoder: ImageDecoder | undefined;
    try {
      decoder = new ImageDecoder({ data: bytes, type: "image/webp" });
      return (await decoder.decode()).image;
    } catch {
      // Some browsers expose WebCodecs without a WebP codec.
    } finally {
      decoder?.close();
    }
  }
  const blob = new Blob([bytes], { type: "image/webp" });
  if (typeof createImageBitmap === "function") {
    try { return await createImageBitmap(blob); } catch { /* HTML image fallback */ }
  }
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
    const poster = surface.parentElement?.querySelector<HTMLImageElement>("[data-showroom-still] img");
    const device = navigator as Navigator & { deviceMemory?: number; connection?: Connection };
    const connection = device.connection;
    const lean = (device.deviceMemory ?? 8) <= 2 || (device.hardwareConcurrency || 4) <= 2;
    const conserve = () => connection?.saveData || /2g/.test(connection?.effectiveType || "");
    let webCodecs = typeof ImageDecoder !== "undefined";
    let slowCopies = 0;
    // A network speed estimate may change mid-gesture. Adjust lookahead, never
    // replace a desktop image with a smaller one as a result of that estimate.
    const chooseWidth = () => {
      const fit = getComputedStyle(surface).objectFit === "contain" ? Math.min : Math.max;
      const pixels = fit(surface.clientWidth, surface.clientHeight * 16 / 9) * Math.min(devicePixelRatio, 2);
      if (connection?.saveData || pixels <= 1280) return 1280;
      return surface.clientWidth >= 1200 || !lean ? 1920 : 1280;
    };
    let width = chooseWidth();
    let epoch = 0;
    let disposed = false;
    let displayed = Number(surface.dataset.frame || 0);
    let target = 1;
    let direction = 1;
    let speed = 0;
    let previousTime = 0;
    let decodeMs = 24;
    let fetchMs = 10;
    let measuredPoster = false;
    let lastWheel = -Infinity;
    let wheelMove: { from: number; start: number; duration: number } | null = null;
    let animation = 0;
    let settled = 0;
    let retryTimer = 0;
    let retries = 0;
    let bytes = 0;
    const files = new Map<number, ArrayBuffer>();
    const ready = new Map<number, Frame>();
    const requests = new Map<number, AbortController>();
    const decoding = new Set<number>();
    const failed = new Set<number>();

    function schedule() {
      if (!disposed && !document.hidden && !animation) animation = requestAnimationFrame(draw);
    }

    function reverseBuffer(moving: boolean) {
      return moving || lean ? 2 : 6;
    }

    function trim() {
      // Budget in RGBA bytes even for YUV frames. Include in-flight decodes.
      const slots = Math.floor((lean ? 56 : width === 1920 ? 112 : 52) * MiB / (width * width * 2.25));
      const keepBehind = reverseBuffer(performance.now() - previousTime < 90);
      while (ready.size + decoding.size > slots && ready.size) {
        let discard = 0;
        let worst = -1;
        ready.forEach((_, i) => {
          if (i === target) return;
          const offset = direction * (i - target);
          const enRoute = wheelMove && (i - displayed) * (i - target) < 0;
          // Expire anything outside fill's reverse buffer first. Otherwise
          // each incoming frame can evict the one immediately in front of it.
          const score = enRoute ? Math.abs(i - displayed) / 30 :
            Math.abs(offset) + (offset < -keepBehind ? FRAME_COUNT : 0);
          if (score > worst) { discard = i; worst = score; }
        });
        if (!discard) break;
        release(ready.get(discard)!);
        ready.delete(discard);
      }
    }

    function failure(i: number) {
      failed.add(i);
      if (i === target && !retryTimer && retries < 2) {
        retryTimer = window.setTimeout(retry, 350 * ++retries);
      }
    }

    async function fetchFrame(i: number, generation: number) {
      const controller = new AbortController();
      const start = performance.now();
      requests.set(i, controller);
      try {
        const res = await fetch(frameUrl(i, width === 1280), {
          signal: controller.signal, cache: "force-cache", priority: i === target ? "high" : "low",
        } as RequestInit);
        if (!res.ok) throw Error(String(res.status));
        const data = await res.arrayBuffer();
        if (controller.signal.aborted || disposed || generation !== epoch) return;
        fetchMs = .85 * fetchMs + .15 * Math.min(400, performance.now() - start);
        files.set(i, data);
        bytes += data.byteLength;
        const budget = (lean ? 6 : width === 1920 ? 24 : 14) * MiB;
        while (bytes > budget && files.size > 1) {
          const oldest = files.keys().next().value!;
          bytes -= files.get(oldest)!.byteLength;
          files.delete(oldest);
        }
        // On a slow connection, the user's position can advance before even
        // the first response arrives. A frame on the route is still useful.
        if (i !== target && (i - displayed) * (i - target) < 0 &&
            decoding.size < 2 && !ready.has(i) && !decoding.has(i)) {
          void prepare(i, data, generation);
        }
      } catch {
        if (!controller.signal.aborted && !disposed && generation === epoch) failure(i);
      } finally {
        if (generation === epoch && !disposed) {
          requests.delete(i);
          fill();
        }
      }
    }

    async function prepare(i: number, data: ArrayBuffer, generation: number) {
      decoding.add(i);
      trim();
      files.delete(i);
      files.set(i, data);
      const start = performance.now();
      try {
        const frame = await decode(data, webCodecs);
        if (disposed || generation !== epoch) return release(frame);
        decodeMs = .82 * decodeMs + .18 * Math.min(120, performance.now() - start);
        ready.set(i, frame);
      } catch {
        if (!disposed && generation === epoch) {
          if (files.delete(i)) bytes -= data.byteLength;
          failure(i);
        }
      } finally {
        if (!disposed && generation === epoch) {
          decoding.delete(i);
          trim();
          schedule();
          fill();
        }
      }
    }

    function queue(i: number, prepareNow: boolean) {
      if (i < 1 || i > FRAME_COUNT || failed.has(i) || ready.has(i) || decoding.has(i) || requests.has(i)) return;
      if (i === 1 && poster && (!poster.complete || poster.naturalWidth)) return;
      const data = files.get(i);
      if (!data) {
        const limit = conserve() || fetchMs > 120 ? 2 : 6;
        if (requests.size < (i === target ? limit : limit - 1)) void fetchFrame(i, epoch);
        return;
      }
      const workers = lean ? 2 : webCodecs && navigator.hardwareConcurrency >= 6 ? 4 : 3;
      if (prepareNow && decoding.size < workers) void prepare(i, data, epoch);
    }

    function fill() {
      if (disposed || document.hidden) return;
      if (!measuredPoster && poster?.complete && poster.naturalWidth) {
        measuredPoster = true;
        const [entry] = performance.getEntriesByName(poster.currentSrc, "resource");
        if (entry && !files.size) fetchMs = Math.min(400, entry.duration);
      }
      const age = performance.now() - previousTime;
      const slow = fetchMs > 120;
      // During continuous input on a constrained link let one useful download
      // finish. Avoid requesting and cancelling a new WebP on every scroll event.
      if (slow && age < 36 && requests.size && !files.has(target)) return;
      queue(target, true);
      if (conserve()) return;
      if (target === 1 && !previousTime) {
        // The first mouse detent covers roughly ten source frames.
        const first = slow ? [2, 11, 6, 4, 9] : [2, 3, 4, 6, 9, 11, 5, 7, 8, 10];
        for (const i of lean ? [2, 3] : first) queue(i, true);
        return;
      }
      const moving = age < 90;
      if (moving && slow) return;
      if (wheelMove) {
        // Reserve space for the next visual steps before looking beyond the
        // landing. Space them out if a second notch arrives mid-transition.
        const { from } = wheelMove;
        const distance = target - from;
        const steps = Math.min(lean ? 4 : decodeMs > 34 ? 6 : 10, Math.abs(distance));
        for (let i = 1; i < steps; i++) {
          const frame = from + Math.round(distance * i / steps);
          if ((frame - displayed) * direction > 0) queue(frame, true);
        }
        for (let i = 1; i <= (lean ? 1 : 3); i++) queue(target + direction * i, true);
        return;
      }
      const stride = moving ? Math.min(20, Math.max(1, Math.round(speed * 16))) : 1;
      const slowNetwork = connection?.effectiveType === "3g" || (connection?.downlink ?? 10) < 3;
      const horizon = lean ? 3 : slowNetwork && fetchMs > 80 ? 5 : moving ? 10 : 7;
      const lead = moving ? Math.min(horizon, Math.round(speed * decodeMs)) : 0;
      const lookahead = Math.min(slowNetwork ? 12 : 20, horizon + Math.ceil(speed * fetchMs));
      if (stride > 3) {
        // Very large flings cross whole chapters in milliseconds. Reserve
        // the bandwidth and decode slots for the latest actual positions.
        if (speed < .8) queue(target + direction * stride, true);
        return;
      }
      if (lead > 1) queue(target + direction * lead, true);
      // Keep a short reverse buffer. Speculative transfers beyond the decoded
      // window remain compressed until a frame is likely to be drawn.
      for (let j = 1; j <= lookahead; j++) {
        const offset = j * stride;
        if (offset > lookahead) break;
        queue(target + direction * offset, offset <= horizon);
        if (j <= reverseBuffer(moving)) queue(target - direction * j, true);
      }
    }

    function finishSeek() {
      if (target !== 1 && fetchMs > 120 && !files.has(target)) {
        requests.forEach((controller, i) => { if (i !== target) controller.abort(); });
        queue(target, true);
      }
      settled = window.setTimeout(fill, 80);
    }

    function draw(now: number) {
      animation = 0;
      if (disposed || document.hidden) return;
      // Only interpolate coarse wheel *positions*. Every picture is a sharp
      // original render. Native scrolling and precise input stay synchronous.
      let desired = target;
      if (wheelMove) {
        const { from, start, duration } = wheelMove;
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        const advance = Math.max(1, Math.round(Math.abs(target - from) * t * (1.25 - .25 * t)));
        desired = from + Math.sign(target - from) * advance;
        if (desired === target) wheelMove = null;
      }
      let best = displayed;
      let gap = displayed ? Math.abs(displayed - desired) : Infinity;
      ready.forEach((_, index) => {
        if (displayed && (index - target) * (index - displayed) > 0) return;
        const d = Math.abs(index - desired);
        if (d < gap) { gap = d; best = index; }
      });
      let image = ready.get(best);
      if (desired === 1 && poster?.complete && poster.naturalWidth) {
        best = 1;
        image = poster;
      }
      if (image && (best !== displayed || surface.width !== width)) {
        if (surface.width !== width) {
          surface.width = width;
          surface.height = width * 9 / 16;
        }
        try {
          const before = performance.now();
          context.drawImage(image, 0, 0, surface.width, surface.height);
          // Software compositors can block for a full refresh converting
          // VideoFrame pixels. Switch the decoder, never the resolution.
          if (webCodecs && image !== poster && "displayWidth" in image) {
            slowCopies = performance.now() - before > 9 ? slowCopies + 1 : Math.max(0, slowCopies - 1);
            if (slowCopies >= 4) webCodecs = false;
          }
          surface.dataset.frame = String(best);
          surface.dataset.quality = String(width);
          displayed = best;
        } catch {
          if (image !== poster) {
            webCodecs = false;
            release(image);
            ready.delete(best);
            failure(best);
          }
        }
      }
      if (target === displayed) wheelMove = null;
      if (wheelMove) schedule();
      fill();
    }

    function change() {
      const next = 1 + Math.round(progress.current * (FRAME_COUNT - 1));
      const delta = next - target;
      if (delta) {
        const now = performance.now();
        const dt = now - previousTime;
        const distance = Math.abs(delta);
        const travel = Math.abs(next - displayed);
        const coarse = now - lastWheel < 70 && distance >= 3 && distance <= 20;
        wheelMove = coarse && displayed && travel >= 3 && travel <= 24 && (next - displayed) * delta > 0
          ? { from: displayed, start: now, duration: Math.min(118, 12 * travel) }
          : null;
        lastWheel = -Infinity;
        const rate = distance / Math.max(8, Math.min(100, dt));
        speed = dt > 100 || direction !== Math.sign(delta) ? rate : speed * .55 + rate * .45;
        direction = Math.sign(delta);
        previousTime = now;
        target = next;
        // Rebuild both sides of the window when a fling ends. Do not repaint
        // or replace the held image as part of this idle work.
        clearTimeout(settled);
        settled = fetchMs > 120 ? window.setTimeout(finishSeek, 38) : window.setTimeout(fill, 115);
        // A speculative failure must not blacklist a later explicit stop.
        failed.delete(next);
        retries = 0;
        let retained = false;
        requests.forEach((controller, i) => {
          const ahead = direction * (i - next);
          const onRoute = (i - displayed) * (i - target) < 0;
          if (fetchMs > 120 && i !== next) {
            // Let one useful response finish even during continuous input.
            if (onRoute && !retained && !controller.signal.aborted) retained = true;
            else controller.abort();
            return;
          }
          if (!onRoute && (ahead < -Math.max(12, distance * 2) || ahead > 24)) controller.abort();
        });
        // Start urgent work during the passive event, before the next paint.
        fill();
      }
      schedule();
    }

    function wheel(event: WheelEvent) {
      const coarse = event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || Math.abs(event.deltaY) >= 40;
      lastWheel = coarse && !event.ctrlKey ? performance.now() : -Infinity;
    }

    function retry() {
      clearTimeout(retryTimer);
      retryTimer = 0;
      failed.clear();
      schedule();
    }

    function reset() {
      wheelMove = null;
      epoch++;
      requests.forEach(controller => controller.abort());
      requests.clear();
      decoding.clear();
      ready.forEach(release);
      ready.clear();
      files.clear();
      bytes = 0;
      failed.clear();
    }

    function resize() {
      const next = chooseWidth();
      if (next === width) return;
      width = next;
      reset();
      // Retain the old canvas pixels until the new source is ready.
      displayed = 0;
      schedule();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    document.addEventListener("visibilitychange", change);
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("online", retry);
    poster?.addEventListener("load", schedule);
    poster?.addEventListener("error", schedule);
    invalidate.current = change;
    change();
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", change);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("online", retry);
      poster?.removeEventListener("load", schedule);
      poster?.removeEventListener("error", schedule);
      clearTimeout(retryTimer);
      clearTimeout(settled);
      cancelAnimationFrame(animation);
      invalidate.current = null;
      reset();
    };
  }, [active, invalidate, progress]);

  return <canvas ref={canvas} width={1920} height={1080} className={styles.sequence}
    role="img" aria-label="Gautam showroom tour from the entrance to the air conditioning displays and cooling demonstration" />;
}
