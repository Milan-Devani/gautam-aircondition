"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { MOBILE_MEDIA, PORTRAIT, PORTRAIT_MEDIA } from "./tourFrames";
import { animate, cancelFrame, frame, motionValue } from "framer-motion/dom";
import styles from "./CinematicExperience.module.css";
import { FRAME_COUNT, frameUrl, LIVE_TOUR, MOBILE_PACKS, ORIGINAL_TOUR, PHONE_MEDIA, portraitFocus } from "./tourFrames";
import { packetCache } from "./tourPackets.mjs";
import { openDecoder } from "./independentFrames";

interface Props {
  progress: MutableRefObject<number>;
  invalidate: MutableRefObject<(() => void) | null>;
  active: boolean;
  take?: string;
}

type Frame = VideoFrame | ImageBitmap | HTMLImageElement;
type FrameBytes = ArrayBuffer | Uint8Array<ArrayBuffer>;
type Connection = EventTarget & { saveData?: boolean; effectiveType?: string; downlink?: number };
const MiB = 1024 * 1024;

async function decode(bytes: FrameBytes, webCodecs: boolean): Promise<Frame> {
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

export default function ShowroomSequence({ progress, invalidate, active, take }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [orientation, refresh] = useState(0);
  useEffect(() => {
    if (!PORTRAIT || take !== LIVE_TOUR) return;
    const modes = [matchMedia(MOBILE_MEDIA), matchMedia(PORTRAIT_MEDIA)];
    const rotate = () => refresh(i => i + 1);
    modes.forEach(query => query.addListener(rotate));
    return () => modes.forEach(query => query.removeListener(rotate));
  }, [take]);
  useEffect(() => {
    const surface = canvas.current;
    if (!surface || !active || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (PORTRAIT && take === LIVE_TOUR && matchMedia(MOBILE_MEDIA).matches) {
      let cancelled = false;
      let releasePlayer: (() => void) | undefined;
      const upright = matchMedia(PORTRAIT_MEDIA).matches;
      import("./mobilePlayer").then(({ mountMobile }) => {
        if (!cancelled) releasePlayer = mountMobile(surface, upright, progress, invalidate);
      }).catch(() => { if (!cancelled) surface.dataset.fallback = "poster"; });
      return () => { cancelled = true; releasePlayer?.(); };
    }
    const context = surface.getContext("2d", { alpha: false });
    if (!context) return;
    const poster = surface.parentElement?.querySelector<HTMLImageElement>("[data-showroom-still] img");
    const guide = surface.parentElement?.querySelector<HTMLElement>("[data-tour-guide]");
    const device = navigator as Navigator & { deviceMemory?: number; connection?: Connection };
    const connection = device.connection;
    const lean = (device.deviceMemory ?? 8) <= 2 || (device.hardwareConcurrency || 4) <= 2;
    const conserve = () => connection?.saveData || /2g/.test(connection?.effectiveType || "");
    let webCodecs = typeof ImageDecoder !== "undefined";
    let slowCopies = 0;
    // Select one native stream per visit. Motion, rest, poster and fallback
    // always use the same dimensions, including on a slow connection.
    const edition = take || LIVE_TOUR;
    const compact = !!MOBILE_PACKS && edition === LIVE_TOUR && matchMedia(PHONE_MEDIA).matches;
    const width = compact ? 1280 : 1920;
    let visibleFraction = 1;
    let focus = Number.NaN;
    let posterReady = false;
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
    let refreshMs = 1000 / 60;
    let lastPaint = 0;
    let touchSteps = 0;
    const wheelPosition = motionValue(1);
    let wheelFrom = 0;
    let settled = 0;
    let retryTimer = 0;
    let retries = 0;
    let bytes = 0;
    const files = new Map<number, FrameBytes>();
    const ready = new Map<number, Frame>();
    const requests = new Map<number, AbortController>();
    const decoding = new Set<number>();
    const failed = new Set<number>();
    const frontEntry = edition.startsWith("front-");
    const canRetainTour = frontEntry && (compact || ((device.deviceMemory ?? 4) >= 2 &&
      device.hardwareConcurrency >= 2));
    const touch = matchMedia("(pointer: coarse)").matches;
    // Draws are demand-driven and may be much farther apart than refreshes.
    // Measure a short burst at startup, without a permanent animation loop.
    let touchRefresh = 1000 / 60;
    let sampleId = 0;
    let lastSample = 0;
    let samples = 0;
    function measureRefresh(time: number) {
      const elapsed = time - lastSample;
      if (lastSample && elapsed > 4) touchRefresh = Math.min(touchRefresh, elapsed);
      lastSample = time;
      if (++samples < 6) sampleId = requestAnimationFrame(measureRefresh);
    }
    if (touch) sampleId = requestAnimationFrame(measureRefresh);
    const packets = compact ? MOBILE_PACKS : edition === ORIGINAL_TOUR ? "" : process.env.NEXT_PUBLIC_SHOWROOM_PACKS;
    const avcFolder = packets || (edition === ORIGINAL_TOUR ? "avc-fd48e48297-v1" : "avc-fcfcfc7dfa-v1");
    let batches = !!packets;
    let fastResponses = 0;
    const groupStart = (i: number) => i - ((i - 2) % 6);
    const grouped = new Set<number>();
    let avc: ReturnType<typeof openDecoder> = null;
    let reader: Worker | undefined;
    let readerFailed = false;
    let prefetch = !conserve() && connection?.effectiveType !== "3g";
    // Count complete, usable groups toward a startup buffer, not elapsed
    // time. Include the first decoded positions so the first detent is ready.
    let startup = compact ? 157 : 85;
    const intro = document.querySelector<HTMLElement>("script[data-tour-start] + [data-tour-intro]");
    const meter = intro?.querySelector<HTMLElement>('[role="progressbar"]');
    const percent = intro?.querySelector<HTMLElement>("[data-tour-percent]");
    let preparing = !!intro;
    let firstDecoded = false;
    function finishIntro() {
      if (!preparing) return;
      preparing = false;
      window.dispatchEvent(new Event("tour-ready"));
    }
    function showBuffer() {
      if (!preparing || !meter || !percent || !surface) return;
      if (!intro?.previousElementSibling?.hasAttribute("data-tour-start")) {
        preparing = false;
        return;
      }
      const buffered = Number(surface.dataset.buffered || 1);
      firstDecoded ||= ready.has(2) && ready.has(8);
      const progress = Math.floor(95 * Math.min(1, (buffered - 1) / (startup - 1))) + (firstDecoded && displayed === 1 ? 5 : 0);
      meter.style.setProperty("--portion", String(progress / 100));
      meter.setAttribute("aria-valuenow", String(progress));
      percent.textContent = progress + "%";
      if (progress === 100) finishIntro();
    }
    let bufferTimer = 0;
    function updateProgress() {
      if (!guide || !surface || !prefetch || !reader) return;
      const count = Number(surface.dataset.buffered);
      if (!count || count === FRAME_COUNT) {
        guide.style.removeProperty("--loaded");
        guide.removeAttribute("data-loading");
        return;
      }
      guide.dataset.loading = "true";
      guide.style.setProperty("--loaded", String(count / FRAME_COUNT));
    }
    let unsupported = false;

    function aimReader(first = false) {
      if (!reader) return;
      // Expand a genuinely slow connection's short buffer on sustained input.
      if (!prefetch && target > 24 && !conserve()) {
        prefetch = true;
        bufferTimer = window.setTimeout(updateProgress, 700);
      }
      const aim = { at: target, speed, dir: direction, from: wheelFrom, width, lean,
        folder: packets, count: FRAME_COUNT, touch, shown: displayed, prefetch };
      if (first && edition === LIVE_TOUR) {
        const page = window as Window & { __showroomOpening?: {folder: string; streams: ReadableStream<Uint8Array>[]} };
        const early = page.__showroomOpening;
        delete page.__showroomOpening;
        if (early) {
          const opening = early.streams;
          try {
            if (early.folder === packets) {
              reader.postMessage({ ...aim, opening }, opening);
              return;
            }
          } catch { /* Older browsers may not transfer a stream. */ }
          for (const stream of opening) void stream.cancel().catch(() => {});
        }
      }
      reader.postMessage(aim);
    }

    function disconnectReader() {
      if (disposed || !reader) return;
      readerFailed = true;
      reset();
      selectDecoder();
      schedule();
    }

    function startReader() {
      if (readerFailed || !packets || !canRetainTour || typeof Worker === "undefined" ||
          typeof VideoDecoder === "undefined") return false;
      try {
        const worker = new Worker(new URL("./pictures.worker.ts", import.meta.url), { type: "module" });
        const startedAt = performance.now();
        reader = worker;
        surface.dataset.pipeline = "worker";
        surface.dataset.buffered = "1";
        if (!touch && prefetch) bufferTimer = window.setTimeout(updateProgress, 700);
        const onError = () => { if (worker === reader) disconnectReader(); };
        worker.onerror = onError;
        worker.onmessageerror = onError;
        worker.onmessage = ({ data }) => {
          if (disposed || reader !== worker) return data.picture?.close();
          if (data.fallback) {
            surface.dataset.fallback = data.fallback;
            return disconnectReader();
          }
          if (data.restarts) {
            surface.dataset.decoderRestarts = String(data.restarts);
            return;
          }
          if (data.buffered) {
            surface.dataset.buffered = String(data.buffered);
            // Chrome's effectiveType can still say 3G on a fast link, even
            // on a cache hit. Use delivery of the three initial groups to
            // decide whether to keep warming before the first swipe.
            if (data.buffered === 19 && !prefetch) {
              if (!conserve() && performance.now() - startedAt < 1600) {
                prefetch = true;
                if (!touch) bufferTimer = window.setTimeout(updateProgress, 700);
                aimReader();
              } else startup = 19;
            }
            if (data.buffered === FRAME_COUNT && data.stored) {
              try { localStorage.setItem(packetCache(packets), String(Date.now())); } catch { /* optional storage */ }
            }
            showBuffer();
            if (guide?.dataset.loading) updateProgress();
            return;
          }
          if (data.release) {
            for (const i of data.release) {
              const existing = ready.get(i);
              if (existing) release(existing);
              ready.delete(i);
            }
            return;
          }
          ready.set(data.id, data.picture);
          if (preparing) showBuffer();
          if (!displayed || (data.id - target) * (data.id - displayed) <= 0) schedule();
        };
        aimReader(true);
        return true;
      } catch {
        reader?.terminate();
        reader = undefined;
        return false;
      }
    }

    function fallback() {
      unsupported = true;
      reset();
      // Keep the last complete picture while the same-size WebP arrives.
      schedule();
    }
    function selectDecoder() {
      surface.dataset.pipeline = "local";
      delete surface.dataset.buffered;
      const supported = !conserve() && !unsupported;
      if (supported && startReader()) return;
      finishIntro();
      // A real, uncached poster download is a better startup signal than
      // navigator.connection. Don't queue a megabyte of future positions
      // before the first wheel step on an already constrained connection.
      if (poster?.currentSrc) {
        const entry = performance.getEntriesByName(poster.currentSrc, "resource")[0] as PerformanceResourceTiming | undefined;
        if (entry && entry.transferSize > 0 && entry.duration > 200 && entry.transferSize / entry.duration < 2500) {
          fetchMs = Math.min(400, entry.duration);
          return;
        }
      }
      if (supported && (!lean || compact)) avc = openDecoder(fallback, 600, "prefer-hardware", width);
    }

    function schedule() {
      // Motion deduplicates the render step. A tween update and a decoder
      // callback can share the same paint without nesting animation frames.
      if (!disposed && !document.hidden) frame.render(draw);
    }

    function stopWheel() {
      if (wheelFrom) wheelPosition.stop();
      wheelFrom = 0;
      lastWheel = -Infinity;
    }

    function reverseBuffer(moving: boolean) {
      return avc || lean ? 2 : moving ? 3 : 6;
    }

    function trim() {
      // Budget in RGBA bytes even for YUV frames. Include in-flight decodes.
      // A hardware decoder owns a small pool of display surfaces. Release
      // the oldest before decoding another instead of stalling the whole pool.
      const slots = avc ? 9 : Math.floor((lean ? 56 : 128) * MiB / (width * width * 2.25));
      const keepBehind = reverseBuffer(performance.now() - previousTime < 90);
      while (ready.size + decoding.size > slots && ready.size) {
        let discard = 0;
        let worst = -1;
        ready.forEach((_, i) => {
          if (i === target) return;
          const offset = direction * (i - target);
          const enRoute = wheelFrom && (i - displayed) * (i - target) < 0;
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

    function remember(i: number, data: FrameBytes) {
      const old = files.get(i);
      if (old) bytes -= old.byteLength;
      files.delete(i);
      files.set(i, data);
      bytes += data.byteLength;
      // The 301 independent AVC frames total about 63 MiB. On capable desktops
      // retain only what the visitor has already requested, so a reversal
      // doesn't re-fetch the same packets after browser cache eviction.
      // The decoded frame pool is still capped at nine surfaces.
      const retainTour = avc && canRetainTour && !conserve();
      const budget = (lean ? 6 : retainTour ? 64 : 24) * MiB;
      while (bytes > budget && files.size > 1) {
        const oldest = files.keys().next().value!;
        bytes -= files.get(oldest)!.byteLength;
        files.delete(oldest);
      }
    }

    async function fetchFrame(i: number, generation: number, batch = false) {
      const controller = new AbortController();
      const start = performance.now();
      requests.set(i, controller);
      if (batch) grouped.add(i);
      try {
        const id = String(i).padStart(3, "0");
        const url = batch ? `/showroom/${avcFolder}/${id}.bin`
          : avc ? `/showroom/${avcFolder}/${id}.h264` : frameUrl(i, compact, take);
        const res = await fetch(url, {
          signal: controller.signal, cache: "force-cache", priority: i === target || (batch && i === groupStart(target)) ? "high" : "low",
        } as RequestInit);
        if (!res.ok) throw Error(String(res.status));
        const data = await res.arrayBuffer();
        if (controller.signal.aborted || disposed || generation !== epoch) return;
        const elapsed = performance.now() - start;
        fetchMs = .85 * fetchMs + .15 * Math.min(400, elapsed / (batch ? 6 : 1));
        if (batch) {
          // Each packet carries six unmodified, independently decodable AVC
          // frames. The first 24 bytes contain their little-endian lengths.
          const header = new DataView(data, 0, 24);
          let offset = 24;
          for (let k = 0; k < 6; k++) {
            const length = header.getUint32(4 * k, true);
            if (!length || offset + length > data.byteLength) throw Error("Frame length");
            // A view passes the exact segment through to WebCodecs without
            // allocating six additional full-image copies on the main thread.
            remember(i + k, new Uint8Array(data, offset, length));
            offset += length;
          }
          if (elapsed > 450) batches = false;
          return;
        }
        if (avc && data.byteLength > 100000 && elapsed < 75) fastResponses++;
        remember(i, data);
        // On a slow connection, the user's position can advance before even
        // the first response arrives. A frame on the route is still useful.
        if (i !== target && (i - displayed) * (i - target) < 0 &&
            decoding.size < 2 && !ready.has(i) && !decoding.has(i)) {
          void prepare(i, data, generation);
        }
      } catch {
        if (!controller.signal.aborted && !disposed && generation === epoch) {
          if (batch) batches = false;
          else if (avc && i === target) fallback();
          else failure(i);
        }
      } finally {
        if (generation === epoch && !disposed) {
          requests.delete(i);
          if (batch) grouped.delete(i);
          fill();
        }
      }
    }

    async function prepare(i: number, data: FrameBytes, generation: number) {
      decoding.add(i);
      trim();
      files.delete(i);
      files.set(i, data);
      const start = performance.now();
      try {
        const frame = avc ? await avc.decode(data) : await decode(data, webCodecs);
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
          // Decoding ahead of the camera is background work. Don't start a
          // Motion render cycle for a picture past the user's destination.
          if (!displayed || i === target || (i - displayed) * (i - target) < 0) schedule();
          fill();
        }
      }
    }

    function queue(i: number, prepareNow: boolean) {
      if (i < 1 || i > FRAME_COUNT || failed.has(i) || ready.has(i) || decoding.has(i) || requests.has(i)) return;
      if (i === 1 && poster && (!poster.complete || poster.naturalWidth)) return;
      const data = files.get(i);
      if (!data) {
        if (i > 1 && grouped.has(groupStart(i))) return;
        // Group transfers for sustained playback. A seek can still fetch
        // the exact frame, avoiding unrelated downloads during a big jump.
        if ((i >= 14 || direction < 0 && i > 1) && batches && avc && fastResponses >= 2 && !conserve() &&
            fetchMs < 100 && (speed < .2 || wheelFrom)) {
          const first = groupStart(i);
          if (!requests.has(first) && grouped.size < 3) void fetchFrame(first, epoch, true);
          return;
        }
        const limit = conserve() || fetchMs > 120 ? 2 : 6;
        if (requests.size < (i === target ? limit : limit - 1)) void fetchFrame(i, epoch);
        return;
      }
      const workers = avc ? 4 : lean ? 2 : webCodecs && navigator.hardwareConcurrency >= 6 ? 4 : 3;
      // Reserve one decode for a suddenly reversed gesture on busy machines.
      if (i !== target && decodeMs > 28 && decoding.size >= workers - 1) return;
      if (prepareNow && decoding.size < workers) void prepare(i, data, epoch);
    }

    function fill() {
      if (disposed || document.hidden) return;
      if (reader) {
        if (poster?.complete && !poster.naturalWidth) disconnectReader();
        return;
      }
      if (!measuredPoster && poster?.complete && poster.naturalWidth) {
        measuredPoster = true;
        const [entry] = performance.getEntriesByName(poster.currentSrc, "resource");
        if (entry && !files.size) {
          fetchMs = Math.min(400, entry.duration);
          // On bandwidth-limited links a 1080p WebP is substantially smaller
          // than a full intra frame. Decide once, before starting the tour.
          if (avc && target === 1 && fetchMs > 200) {
            fallback();
            return;
          }
        }
      }
      const age = performance.now() - previousTime;
      const slow = fetchMs > 120;
      // During continuous input on a constrained link let one useful download
      // finish. Avoid requesting and cancelling a new WebP on every scroll event.
      if (slow && age < 90 && requests.size && !files.has(target)) return;
      queue(target, true);
      if (conserve()) return;
      if (target === 1 && !previousTime) {
        // The first mouse detent covers roughly ten source frames.
        const first = slow ? [2, 8, 6, 4, 9] : [2, 3, 4, 6, 9, 11, 5, 7, 8, 10];
        for (const i of lean ? [2, 3] : first) queue(i, !avc || i <= 8);
        // On fast links warm the gap between the first notch and the first
        // six-frame packet. Keep these compressed and inside the same LRU.
        if (avc && batches && fastResponses >= 8 && fetchMs < 45 &&
            (connection?.downlink ?? 10) >= 5 && !requests.size) {
          for (const i of [12, 13, 14]) queue(i, false);
        }
        return;
      }
      const moving = age < 90;
      if (moving && slow) return;
      if (moving && !wheelFrom && speed > .36) {
        // A rapid scrub can cross 20+ positions per refresh. Drop speculative
        // work, keep the exact seek and one predicted frame on moderate jumps.
        if (speed < .7 && decoding.size < 2) {
          const ahead = Math.round(speed * Math.max(refreshMs, Math.min(decodeMs, 30)));
          queue(target + direction * ahead, true);
        }
        return;
      }
      if (wheelFrom) {
        // Reserve space for the next visual steps before looking beyond the
        // landing. Space them out if a second notch arrives mid-transition.
        const distance = target - wheelFrom;
        const steps = Math.min(lean ? 4 : avc ? 7 : decodeMs > 34 ? 6 : 10, Math.abs(distance));
        for (let i = 1; i < steps; i++) {
          const index = wheelFrom + Math.round(distance * i / steps);
          if ((index - displayed) * direction > 0) queue(index, true);
        }
        for (let i = 1; i <= (lean ? 1 : 4); i++) queue(target + direction * i, !avc || i <= 2);
        return;
      }
      const stride = moving ? Math.min(20, Math.max(1, Math.round(speed * refreshMs))) : 1;
      const slowNetwork = connection?.effectiveType === "3g" || (connection?.downlink ?? 10) < 3;
      const horizon = lean ? 3 : avc ? 6 : slowNetwork && fetchMs > 80 ? 5 : moving ? 10 : 7;
      const lead = moving ? Math.min(horizon, Math.round(speed * decodeMs)) : 0;
      // The desktop trace showed occasional 200 ms cold reads, even when
      // typical responses took under 10 ms. Buffer compressed files for a
      // quarter second at a steady pace without occupying more GPU surfaces.
      const cruise = moving && avc && !slowNetwork && stride === 1 && fetchMs < 65;
      const aheadMs = cruise ? Math.max(fetchMs, 250) : fetchMs;
      const lookahead = Math.min(slowNetwork ? 12 : 22, horizon + Math.ceil(speed * aheadMs));
      if (stride > 3) {
        // Very large flings cross whole chapters in milliseconds. Reserve
        // the bandwidth and decode slots for the latest actual positions.
        if (speed < .8) {
          queue(target + direction * stride, true);
          queue(target + direction * stride * 2, false);
        }
        return;
      }
      if (lead > 1 && lead % stride === 0) queue(target + direction * lead, true);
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

    function draw({ timestamp: now }: { timestamp: number }) {
      if (disposed || document.hidden) return;
      const interval = now - lastPaint;
      if (interval >= 5 && interval < 19) refreshMs = .75 * refreshMs + .25 * interval;
      lastPaint = now;
      // Only animate frame numbers. Never blend or scale down the pictures.
      let desired = wheelFrom ? Math.round(wheelPosition.get()) : target;
      if (touchSteps) {
        // Some touchscreens dispatch moves only every second or third refresh.
        // Show a real in-between frame only if the next step is already ready.
        // Never wait for it or add momentum after a reversal.
        const nextStep = displayed + (target - displayed) / (1 + touchSteps);
        touchSteps--;
        let remaining = Math.abs(target - nextStep);
        let furthest = displayed;
        ready.forEach((_, i) => {
          if ((i - displayed) * direction <= 0 || (target - i) * direction < 0) return;
          if ((i - furthest) * direction > 0) furthest = i;
          if (Math.abs(nextStep - i) < remaining) {
            remaining = Math.abs(nextStep - i);
            desired = i;
          }
        });
        if (desired === furthest) desired = target;
        if (desired === target) touchSteps = 0;
        if (desired !== target) schedule();
      }
      if (wheelFrom && desired === target) stopWheel();
      let best = displayed;
      let gap = displayed ? Math.abs(displayed - desired) : Infinity;
      ready.forEach((_, index) => {
        if (!displayed && index !== desired) return;
        if (displayed && (index - desired) * (index - displayed) > 0) return;
        const d = Math.abs(index - desired);
        if (d < gap) { gap = d; best = index; }
      });
      let image = ready.get(best);
      if (desired === 1 && posterReady && poster?.naturalWidth) {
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
          if (!reader && !avc && webCodecs && image !== poster && "displayWidth" in image) {
            slowCopies = performance.now() - before > 9 ? slowCopies + 1 : Math.max(0, slowCopies - 1);
            if (slowCopies >= 4) webCodecs = false;
          }
          // Use the picture actually on screen, including on a slow reverse
          // seek. The poster and canvas start with identical framing.
          if (frontEntry && (displayed < 38 || best < 38)) {
            const u = Math.min(1, Math.max(0, (best - 12) / 26));
            surface.style.setProperty("--entry-progress", String(u * u * (3 - 2 * u)));
          }
          frameSubject(best);
          surface.dataset.frame = String(best);
          const format = (reader || avc) && image !== poster ? "avc" : "webp";
          if (surface.dataset.quality !== String(width)) surface.dataset.quality = String(width);
          if (surface.dataset.format !== format) surface.dataset.format = format;
          displayed = best;
          if (preparing) showBuffer();
        } catch {
          if (image !== poster) {
            if (reader) return disconnectReader();
            if (avc) return fallback();
            webCodecs = false;
            release(image);
            ready.delete(best);
            failure(best);
          }
        }
      }
      fill();
    }

    function change() {
      if (document.hidden) return stopWheel();
      const next = 1 + Math.round(progress.current * (FRAME_COUNT - 1));
      const delta = next - target;
      if (delta) {
        if (retryTimer) { clearTimeout(retryTimer); retryTimer = 0; }
        const now = performance.now();
        const previouslyMoved = previousTime > 0;
        const dt = now - previousTime;
        const distance = Math.abs(delta);
        const travel = Math.abs(next - displayed);
        const coarse = now - lastWheel < 70 && distance >= 3 && distance <= 10 && dt >= 22;
        // Coalesced touch input can arrive 2–3 display refreshes apart.
        // Only bridge small gaps with ready pictures. Never queue input.
        touchSteps = touch && !coarse && displayed > 0 && travel >= 2 && travel <= 9 &&
          distance >= 2 && distance <= 7 && (next - displayed) * delta > 0 &&
          dt > 1.55 * touchRefresh && dt < 85 && direction === Math.sign(delta)
          ? Math.min(travel - 1, dt >= 2.7 * touchRefresh ? 2 : 1) : 0;
        // Start at the last frame actually shown, even on a reversal. Direct
        // seeks, touch and continuous trackpad input need no added momentum.
        stopWheel();
        if (coarse && displayed && travel >= 3 && travel <= 24 && (next - displayed) * delta > 0) {
          wheelFrom = displayed;
          wheelPosition.jump(displayed + Math.sign(delta));
          // Follow the actual spacing of consecutive detents. A fixed long
          // tween leaves the camera several notches behind on a quick roll.
          const duration = dt < 110 ? Math.max(.022, dt / 1000) :
            Math.min(.106, Math.max(.056, (travel - 1) / 60));
          animate(wheelPosition, next, {
            type: "tween", ease: "linear", duration,
          });
        }
        const rate = distance / Math.max(8, Math.min(100, dt));
        speed = dt > 100 || direction !== Math.sign(delta) ? rate : speed * .55 + rate * .45;
        direction = Math.sign(delta);
        previousTime = now;
        target = next;
        if (reader) {
          if (touch && !previouslyMoved && prefetch) bufferTimer = window.setTimeout(updateProgress, 700);
          aimReader();
          schedule();
          return;
        }
        // Rebuild both sides of the window when a fling ends. Do not repaint
        // or replace the held image as part of this idle work.
        clearTimeout(settled);
        // One frame of silence is common between wheel messages. Cancelling
        // the previous download after 16 ms could starve an entire gesture.
        const pause = Math.max(32, Math.min(52, dt * 1.5));
        settled = fetchMs > 120 ? window.setTimeout(finishSeek, pause) : window.setTimeout(fill, 115);
        // A speculative failure must not blacklist a later explicit stop.
        failed.delete(next);
        retries = 0;
        // A flick can request a new target every 8–16 ms. Let up to three
        // useful responses finish in parallel so that changing the target
        // does not repeatedly cancel the work closest to the new position.
        const jumping = !wheelFrom && distance > 10;
        const remaining = conserve() ? 1 : 3;
        let retained = 0;
        requests.forEach((controller, i) => {
          if (fetchMs > 120) return; // finishSeek prioritizes the final stop
          if (grouped.has(i) && (groupStart(target) === i || Math.abs(i - next) < 12)) return;
          const ahead = direction * (i - next);
          const onRoute = (i - displayed) * (i - target) < 0;
          if (jumping && i !== next) {
            if (onRoute && retained < remaining && !controller.signal.aborted) retained++;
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
      // A large fling already has native momentum. Expanding it into a
      // wheel notch consumes the decode slots needed by the latest position.
      const dy = Math.abs(event.deltaY);
      const coarse = event.deltaMode === WheelEvent.DOM_DELTA_LINE || (dy >= 40 && dy <= 150);
      lastWheel = coarse && !event.ctrlKey ? performance.now() : -Infinity;
    }

    function retry() {
      clearTimeout(retryTimer);
      retryTimer = 0;
      failed.clear();
      schedule();
    }

    function reset() {
      stopWheel();
      clearTimeout(bufferTimer);
      guide?.style.removeProperty("--loaded");
      guide?.removeAttribute("data-loading");
      touchSteps = 0;
      epoch++;
      reader?.terminate();
      reader = undefined;
      avc?.close();
      avc = null;
      requests.forEach(controller => controller.abort());
      requests.clear();
      grouped.clear();
      fastResponses = 0;
      decoding.clear();
      ready.forEach(release);
      ready.clear();
      files.clear();
      bytes = 0;
      failed.clear();
    }

    function frameSubject(index: number) {
      if (!frontEntry) return;
      const next = portraitFocus(index, visibleFraction);
      if (next === focus) return;
      focus = next;
      surface!.style.setProperty("--focus-x", next.toFixed(3) + "%");
    }

    const observer = new ResizeObserver(([{ contentRect: rect }]) => {
      visibleFraction = rect.width < rect.height ? (rect.width * 9) / (rect.height * 16) : 1;
      frameSubject(displayed);
    });
    observer.observe(surface);
    // Keep the HTML poster visible and let the browser decode it outside the
    // first scroll callback. The worker can prepare subsequent frames now.
    function posterDecoded() {
      if (disposed) return;
      posterReady = true;
      schedule();
    }
    if (poster) poster.decode().then(posterDecoded, posterDecoded);
    document.addEventListener("visibilitychange", change);
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("online", retry);
    poster?.addEventListener("load", schedule);
    poster?.addEventListener("error", schedule);
    wheelPosition.on("change", schedule);
    selectDecoder();
    invalidate.current = change;
    change();
    return () => {
      disposed = true;
      cancelAnimationFrame(sampleId);
      observer.disconnect();
      document.removeEventListener("visibilitychange", change);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("online", retry);
      poster?.removeEventListener("load", schedule);
      poster?.removeEventListener("error", schedule);
      clearTimeout(retryTimer);
      clearTimeout(settled);
      cancelFrame(draw);
      invalidate.current = null;
      reset();
      wheelPosition.destroy();
    };
  }, [active, invalidate, progress, take, orientation]);

  return <canvas key={orientation} ref={canvas} width={1920} height={1080} className={styles.sequence}
    role="img" aria-label="Gautam showroom tour from the entrance to the air conditioning displays and cooling demonstration" />;
}
