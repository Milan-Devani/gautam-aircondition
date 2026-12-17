import { FRAME_COUNT, PORTRAIT_WIDTHS, frameUrl, portraitUrl } from "./tourFrames";
import type { Demand } from "./portraitDecode.worker";

type Picture = ImageBitmap | HTMLImageElement;
type Ref<T> = { current: T };
type Entry = { picture: Picture; bytes: number };
type Network = { effectiveType?: string; saveData?: boolean };
type Job = { index: number; controller: AbortController; started: number; blob?: Blob; decoding?: boolean };
const close = (image?: Picture) => { if (image && "close" in image) image.close(); };

async function decodeImage(blob: Blob): Promise<Picture> {
  if (typeof createImageBitmap === "function") {
    try { return await createImageBitmap(blob); } catch { /* use native image loader */ }
  }
  const img = new Image();
  const url = URL.createObjectURL(blob);
  try {
    if (img.decode) {
      img.src = url;
      await img.decode();
    } else await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = reject;
      img.src = url;
    });
    return img;
  } finally { URL.revokeObjectURL(url); }
}

// Native scroll is the only position source. Responses request the same paint
// as scroll events. No interpolation across products, timers or autoplay.
export function mountMobile(canvas: HTMLCanvasElement, portrait: boolean,
  progress: Ref<number>, invalidate: Ref<(() => void) | null>) {
  const ctx = canvas.getContext("2d", {alpha:false});
  if (!ctx) return;
  const poster = canvas.parentElement?.querySelector<HTMLImageElement>("[data-showroom-still] img");
  const device = navigator as Navigator & {deviceMemory?:number; connection?: Network};
  const network = device.connection;
  const lean = (device.deviceMemory || 4) <= 3 || device.hardwareConcurrency <= 2;
  // The Network Information API can still report 4G after the connection
  // slows down. A real, uncached poster transfer is useful earlier.
  const opening = poster?.currentSrc && performance.getEntriesByName(poster.currentSrc, "resource")[0] as PerformanceResourceTiming | undefined;
  let limited = !!network?.saveData || /2g|3g/.test(network?.effectiveType || "") ||
    !!(opening && opening.transferSize && opening.duration>300 && opening.transferSize/opening.duration<650);
  const levels = portrait ? PORTRAIT_WIDTHS : [1280];
  const pixels = Math.max(canvas.clientWidth, canvas.clientHeight*9/16) * Math.min(devicePixelRatio || 1, 3);
  const cap = levels.findIndex(w => w >= pixels);
  const ceiling = network?.saveData ? 0 : cap < 0 ? levels.length-1 : cap;
  let tier = Math.min(ceiling, limited ? 0 : lean ? 1 : 2);
  const budget = (lean ? 18 : 42)*1024*1024;
  const ready = new Map<number, Entry>();
  const jobs = new Map<number, Job>();
  // A larger bitmap from the previous tier can outlive a quality change.
  // Don't keep decoding speculative frames evicted under memory pressure.
  const evicted = new Set<number>();
  let wanted: number[]=[];
  const failures = new Map<number, number>();
  const retryAt = new Map<number, number>();
  let disposed = false, raf = 0, settle = 0, retry = 0, watchdog = 0;
  let at = 1, shown = Number(canvas.dataset.frame || 0), direction = 1;
  let speed = 0, moveTime = 0, lastTick = 0, moving = false;
  let elapsed = 35, decodeTime = 6, interval = 16.7;
  let pressure = 0, stable = 0, lastShift = 0, decodes = 0, used = 0;
  let worker: Worker | undefined;
  const launch = window as Window & { __portraitOpening?: ReadableStream<Uint8Array> };
  const openingStream = launch.__portraitOpening;
  delete launch.__portraitOpening;
  function stopWorker() {
    clearTimeout(watchdog);
    worker?.terminate();
    worker = undefined;
    if (!disposed) pump();
  }
  if (portrait && !limited && typeof Worker !== "undefined" &&
      typeof createImageBitmap === "function" && typeof ReadableStream !== "undefined") {
    try {
      worker = new Worker(new URL("./portraitDecode.worker.ts", import.meta.url), {type:"module"});
      worker.onmessage = ({data}) => {
        if (data.constrained) {
          limited = true;
          tier = 0;
          stable = 0;
          lastShift = performance.now();
          wanted = plan();
        }
        if (data.fallback) { stopWorker(); return; }
        const {index,bitmap,ms} = data;
        if (!worker || document.hidden || ready.has(index) || disposed) {
          close(bitmap);
          worker?.postMessage({release:index});
          return;
        }
        remember(index,bitmap,ms);
      };
      worker.onmessageerror = worker.onerror = stopWorker;
    } catch { worker = undefined; }
  }
  if (openingStream) {
    if (worker && progress.current < 7 / FRAME_COUNT) {
      try { worker.postMessage({ opening: openingStream }, [openingStream]); }
      catch { void openingStream.cancel().catch(()=>{}); }
    } else void openingStream.cancel().catch(()=>{});
  }
  canvas.dataset.pipeline = portrait ? "portrait" : "landscape";
  function schedule() {
    if (!raf && !disposed && !document.hidden) raf = requestAnimationFrame(paint);
  }
  function adapt(time: number, missed: boolean) {
    if (lastTick && moving) {
      const delta = time - lastTick;
      if (delta > 3 && delta < 90) interval = .8*interval + .2*delta;
      const slow = decodeTime > 24 || (missed && elapsed > 95) || (delta > 26 && delta < 130);
      pressure = Math.max(0, pressure + (slow ? 2 : -1));
      stable = slow || missed || interval > 19 || decodeTime > 12 ? 0 : stable+1;
      if (pressure >= 8 && time-lastShift > 600) {
        tier = Math.max(0,tier-1);
        pressure = stable = 0;
        lastShift = time;
      } else if (tier < ceiling && stable >= 80 && time-lastShift > 2000) {
        tier++;
        stable = 0;
        lastShift = time;
      }
    }
    lastTick = moving ? time : 0;
  }
  function evict() {
    while (used > budget || ready.size > (lean ? 9 : 16)) {
      let victim = -1, worst = -Infinity;
      ready.forEach((_,index) => {
        if (index === at || index === shown) return;
        const d = (index-at)*direction;
        const cost = Math.abs(d) + (d < -3 ? 3 : 0) + (wanted.includes(index) ? 0 : 500);
        if (cost > worst) { worst = cost; victim = index; }
      });
      if (victim < 0) break;
      const image = ready.get(victim)!;
      used -= image.bytes;
      ready.delete(victim);
      if (wanted.includes(victim)) evicted.add(victim);
      worker?.postMessage({release:victim});
      close(image.picture);
    }
  }
  function strideForMotion() {
    return moving ? Math.min(12,Math.max(1,Math.round(speed*Math.max(11,interval)))) : 1;
  }
  function plan() {
    const order: number[] = [];
    const add = (i:number) => {
      if (i > 0 && i <= FRAME_COUNT && !order.includes(i)) order.push(i);
    };
    add(at);
    const stride = strideForMotion();
    const first = direction*stride*Math.ceil(direction*at/stride);
    const ahead = moving ? Math.min(45,Math.round(speed*elapsed/stride)*stride) : 0;
    const size = levels[tier];
    const maxImages = Math.max(2,Math.floor(budget/(size*size*(portrait ? 16/9 : 9/16)*4)));
    const count = Math.min(maxImages-1, moving ? lean ? 4 : 7 : limited ? 2 : 5);
    // Keep the next pose available even when a fast fling predicts a
    // distant landing. A reversal should have a near neighbour to paint.
    if (moving) add(at+direction*stride);
    if (moving && maxImages >= 5) add(at-direction);
    if (ahead > stride) add(first + direction*ahead);
    for (let n=0; n <= count && order.length <= count; n++) add(first + direction*stride*n);
    if (moving || at > 1) {
      add(at-direction);
      if (maxImages > 5) add(at-2*direction);
    }
    return order.slice(0,Math.max(2,Math.min(lean ? 7 : 14,maxImages-1)));
  }
  function failed(index:number) {
    const attempts=(failures.get(index)||0)+1;
    failures.set(index, attempts);
    if (attempts < 3) {
      retryAt.set(index, performance.now()+800*attempts);
    }
    if (attempts < 3 && at===index) {
      clearTimeout(retry);
      retry=window.setTimeout(schedule,800*attempts+25);
    }
  }
  function remember(i:number, image:Picture, ms:number) {
    decodeTime = .8*decodeTime + .2*ms;
    const bytes = image.width*image.height*4;
    failures.delete(i);
    retryAt.delete(i);
    ready.set(i,{picture:image,bytes});
    used += bytes;
    evict();
    if (!shown || i===at || (i-shown)*(i-at)<0) schedule();
  }
  async function decode(job: Job) {
    job.decoding = true;
    decodes++;
    const start = performance.now();
    const i = job.index;
    try {
      const image = await decodeImage(job.blob!);
      if (disposed || job.controller.signal.aborted) { close(image); return; }
      if (image.width * (portrait ? 16 : 9) !== image.height * (portrait ? 9 : 16)) {
        close(image);
        throw Error("Invalid camera aspect");
      }
      elapsed = .8*elapsed + .2*Math.min(600,performance.now()-job.started);
      remember(i,image,performance.now()-start);
    } catch { if (!job.controller.signal.aborted) failed(i); }
    finally {
      decodes--;
      jobs.delete(i);
      pump();
    }
  }
  async function load(i: number) {
    const job:Job = {index:i,controller:new AbortController(),started:performance.now()};
    jobs.set(i,job);
    const timeout = window.setTimeout(()=>job.controller.abort(),10000);
    try {
      const path = portrait ? portraitUrl(i,levels[tier]) : frameUrl(i,true);
      const result = await fetch(path,{signal:job.controller.signal,cache:"force-cache"});
      if (!result.ok) throw Error("Frame unavailable");
      job.blob=await result.blob();
      if (job.controller.signal.aborted && jobs.get(i)===job) jobs.delete(i);
    } catch {
      if (jobs.get(i)===job) {
        jobs.delete(i);
        if (!disposed && !document.hidden) failed(i);
      }
    } finally { clearTimeout(timeout); pump(); }
  }
  function pump() {
    if (disposed || document.hidden) return;
    if (worker && !(at===1 && poster?.complete && !poster.naturalWidth)) return;
    const order = worker ? [1] : wanted;
    const slots = lean || pressure >= 4 || decodeTime > 20 ? 1 : 2;
    // Slow links cannot service multiple full-size images per gesture.
    // Finish one useful request, then sample the latest position again.
    const maxJobs = limited ? 1 : lean || pressure >= 4 ? 4 : 6;
    // Prefer the latest target at the decode boundary, where a reversal
    // can make a just-delivered speculative picture irrelevant.
    const pending = Array.from(jobs.values()).filter(job=>job.blob && !job.decoding)
      .sort((a,b)=>Math.abs(a.index-at)-Math.abs(b.index-at));
    for (const job of pending) {
      if (decodes >= slots) break;
      void decode(job);
    }
    for (const i of order) {
      if (jobs.size >= maxJobs) break;
      if ((i===1 && poster && (!poster.complete || poster.naturalWidth)) || ready.has(i) || jobs.has(i)) continue;
      if ((failures.get(i)||0)>=3 || (i!==at && evicted.has(i))) continue;
      const wait = (retryAt.get(i)||0)-performance.now();
      if (wait>0) {
        if (i===at) { clearTimeout(retry); retry=window.setTimeout(schedule,wait+20); }
        continue;
      }
      void load(i);
    }
  }
  function dispatch() {
    wanted=plan();
    clearTimeout(watchdog);
    if (worker) {
      const demand: Demand = {
        order: wanted.filter(i=>i>1 && !ready.has(i) && (i===at || !evicted.has(i))),
        width: levels[tier], lean, moving, target: at, direction,
        stride: strideForMotion(),
        slots: lean || pressure>=4 || decodeTime>20 ? 1 : 2,
      };
      worker.postMessage(demand);
      // Some browsers suspend a worker without an error callback. A
      // stationary seek must not need a second swipe to complete.
      if (!moving && at!==shown && at>1) {
        watchdog=window.setTimeout(()=>{
          if (disposed || document.hidden || moving || shown===at || ready.has(at)) return;
          stopWorker();
        },1400);
      }
    }
    pump();
    schedule();
  }
  function paint(time:number) {
    raf = 0;
    if (disposed || document.hidden) return;
    let best = shown;
    if (at===1 && poster?.naturalWidth) best=1;
    else if (ready.has(at)) best=at;
    else ready.forEach((_,i) => {
      if ((i-at)*(i-shown) <= 0 && Math.abs(at-i) < Math.abs(at-best)) best=i;
    });
    adapt(time, best===shown && at!==shown);
    const image = best===1 && poster?.naturalWidth ? poster : ready.get(best)?.picture;
    if (best!==shown && image) {
      // A <picture> with width descriptors reports density-corrected CSS
      // pixels, including rounding on widths such as 320 and 393. The
      // validated rendition URL gives the actual source pixel dimensions.
      const rendition = image===poster && portrait
        ? Number(poster.currentSrc.match(/\/(\d+)\/001\.webp(?:\?|$)/)?.[1]) : 0;
      const w = rendition || ("naturalWidth" in image ? image.naturalWidth : image.width);
      const h = rendition ? rendition*16/9 : ("naturalHeight" in image ? image.naturalHeight : image.height);
      if (w*(portrait?16:9)!==h*(portrait?9:16)) return;
      // Resize only when the replacement can be drawn in this same paint.
      if (canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
      ctx!.drawImage(image,0,0,w,h);
      shown=best;
      canvas.dataset.frame=String(best);
      canvas.dataset.quality=String(w);
    }
    pump();
  }
  function stopJobs() {
    clearTimeout(watchdog);
    worker?.postMessage({pause:true});
    jobs.forEach((job,i) => {
      job.controller.abort();
      if (!job.decoding) jobs.delete(i);
    });
  }
  function change() {
    if (document.hidden || disposed) return;
    const next = 1 + Math.round(progress.current*(FRAME_COUNT-1));
    const now = performance.now();
    if (next !== at) {
      evicted.clear();
      const diff=next-at;
      const dt=now-moveTime;
      const reversed=direction!==Math.sign(diff);
      speed = dt>100 || reversed ? Math.abs(diff)/Math.max(10,Math.min(100,dt)) :
        speed*.55 + .45*Math.abs(diff)/Math.max(6,dt);
      direction=Math.sign(diff);
      at=next;
      moving=true;
      moveTime=now;
      if (reversed || Math.abs(diff)>16) {
        jobs.forEach((job,i) => {
          if (job.decoding || Math.abs(i-at)<5 || (i-at)*(i-shown)<=0) return;
          job.controller.abort();
          jobs.delete(i);
        });
      }
      clearTimeout(settle);
      settle=window.setTimeout(()=>{ moving=false; speed=0; dispatch(); },90);
    }
    dispatch();
  }
  function visibility() {
    if (document.hidden) {
      stopJobs();
      clearTimeout(settle);
      cancelAnimationFrame(raf);
      raf=0;
      moving=false;
    } else change();
  }
  function online() { failures.clear(); retryAt.clear(); change(); }
  invalidate.current=change;
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("online",online);
  poster?.addEventListener("load",schedule);
  poster?.addEventListener("error",schedule);
  change();
  return () => {
    disposed=true;
    invalidate.current=null;
    cancelAnimationFrame(raf);
    clearTimeout(settle);
    clearTimeout(retry);
    document.removeEventListener("visibilitychange",visibility);
    window.removeEventListener("online",online);
    poster?.removeEventListener("load",schedule);
    poster?.removeEventListener("error",schedule);
    stopJobs();
    stopWorker();
    ready.forEach(({picture})=>close(picture));
    ready.clear();
    evicted.clear();
  };
}
