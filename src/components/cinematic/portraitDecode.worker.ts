import { FRAME_COUNT, PORTRAIT, portraitUrl } from "./tourFrames";
import { readGroup } from "./packetStream";

// Keep network, stream parsing, compressed cache and WebP decoding on one
// thread. Only ready pictures cross the boundary, by ownership transfer.
export type Demand = {
  order: number[]; width: number; lean: boolean; slots: number; moving: boolean;
  target: number; shown: number; direction: number; stride: number; speed: number;
};
type Request = Demand | { release: number } | { pause: true } | { opening: ReadableStream<Uint8Array> };
const port = self as unknown as {
  postMessage(value: unknown, transfers?: Transferable[]): void;
  onmessage: (event: MessageEvent<Request>) => void;
};
const cache = new Map<number, Blob>();
const fetching = new Map<number, AbortController>();
const decoding = new Set<number>();
const delivered = new Set<number>();
const groupStart = (index: number) => index - (index-2)%6;
// Resist retry loops on an unavailable speculative packet. A real seek
// can still try it and use the individual WebP fallback on failure.
const missed = new Set<number>();
let demand: Demand | undefined;
let opening: ReadableStream<Uint8Array> | undefined;
let used = 0;
let stopped = false;
let packetMs = 140;
// HTTP cache entries can be evicted before the first reversal on phones.
// Save only completed groups that the user reached, as compressed data on
// disk. No speculative whole-tour download or decoded frame retention.
const storage = (async () => {
  if (!PORTRAIT.startsWith("portrait-mobile720-")) return;
  try { return await self.caches.open("showroom-"+PORTRAIT); }
  catch { return undefined; }
})();
let writes = 0;
async function persist(disk: Cache, url: string, parts: Blob[]) {
  if (writes>=3 || parts.length!==6) return;
  writes++;
  try {
    const header=new DataView(new ArrayBuffer(24));
    parts.forEach((blob,i)=>header.setUint32(i*4,blob.size,true));
    await disk.put(url,new Response(new Blob([header.buffer,...parts])));
  } catch { /* Quota limits must not block a swipe. */ }
  finally { writes--; }
}
function fallback() {
  if (stopped) return;
  stopped = true;
  port.postMessage({fallback:true});
}
async function decode(index: number, blob: Blob) {
  decoding.add(index);
  const start = performance.now();
  try {
    const bitmap = await createImageBitmap(blob);
    if (!demand || stopped || bitmap.width*16 !== bitmap.height*9) {
      bitmap.close();
      if (demand) fallback();
      return;
    }
    delivered.add(index);
    port.postMessage({index,bitmap,ms:performance.now()-start},[bitmap]);
  } catch { fallback(); }
  finally {
    decoding.delete(index);
    pump();
  }
}
async function fetchGroup(first: number, width: number, cap: number, speculative = false) {
  const controller = new AbortController();
  fetching.set(first,controller);
  const start = performance.now();
  const timeout = setTimeout(()=>controller.abort(),12000);
  try {
    const url = portraitUrl(first,width).replace(".webp",".bin");
    const stream = first === 2 && width === 720 ? opening : undefined;
    if (stream) opening = undefined;
    const disk = await storage;
    const saved = !stream && disk ? await disk.match(url).catch(()=>undefined) : undefined;
    const response = stream ? new Response(stream) : saved || await fetch(url,{
      signal:controller.signal,cache:"force-cache",priority:speculative ? "low" : "auto"});
    const parts: Blob[] = [];
    await readGroup(response,(offset,bytes)=>{
      if (controller.signal.aborted || stopped) return;
      const index = first + offset;
      const blob = new Blob([bytes],{type:"image/webp"});
      if (disk && !saved) parts.push(blob);
      used -= cache.get(index)?.size || 0;
      cache.delete(index);
      cache.set(index,blob);
      used += blob.size;
      while (used>cap) {
        const key = cache.keys().next().value!;
        used -= cache.get(key)!.size;
        cache.delete(key);
      }
      if (demand && (demand.order.includes(index) ||
          (index-demand.shown)*(index-demand.target)<0)) pump();
    },undefined,controller.signal,"webp");
    if (disk && !saved && !controller.signal.aborted) void persist(disk,url,parts);
    packetMs = .75*packetMs + .25*Math.min(500,performance.now()-start);
  } catch {
    if (fetching.get(first)===controller) {
      if (speculative) missed.add(first);
      else fallback();
    }
  } finally {
    clearTimeout(timeout);
    if (fetching.get(first)===controller) fetching.delete(first);
    pump();
  }
}
function pump() {
  if (!demand || stopped) return;
  const {order,width,lean,slots,moving,target,shown,direction,stride,speed} = demand;
  const cap = (lean?4:9)*1024*1024;
  const threshold = moving ? lean ? 3 : 4 : 2;
  // With a network round trip the requested pose can move well beyond
  // a packet while it downloads. Use the closest received frame between
  // the current picture and the target, never a stale one behind both.
  if (target !== shown && !cache.has(target) && !delivered.has(target) &&
      !decoding.has(target) && decoding.size < slots) {
    let nearest = shown;
    cache.forEach((_,i)=>{
      if ((i-target)*(i-nearest)<0) nearest=i;
    });
    if (nearest!==shown && !delivered.has(nearest) && !decoding.has(nearest))
      void decode(nearest,cache.get(nearest)!);
  }
  for (const index of order) {
    if (delivered.has(index) || decoding.has(index)) continue;
    const blob = cache.get(index);
    if (blob) {
      if (decoding.size<slots) {
        cache.delete(index);
        cache.set(index,blob);
        void decode(index,blob);
      }
    } else if (fetching.size < threshold) {
      const first = groupStart(index);
      if (!fetching.has(first)) void fetchGroup(first,width,cap);
    }
  }
  // Fetch compressed data past the tiny decoded window only after
  // servicing visible requests. Never decode the speculative queue.
  if (fetching.size >= threshold || (!moving && target !== 1)) return;
  const horizon = moving ? Math.min(lean ? 24 : 42, Math.max(12,6*stride,Math.ceil(speed*packetMs/6)*6)) : 6;
  const current = groupStart(Math.max(2,target));
  for (let distance=6; distance<=horizon && fetching.size<threshold; distance+=6) {
    const first=current+direction*distance;
    if (first<2 || first>FRAME_COUNT || fetching.has(first) || missed.has(first)) continue;
    if (cache.has(first) || cache.has(first+5)) continue;
    void fetchGroup(first,width,cap,true);
  }
}
port.onmessage = ({data})=>{
  if ("opening" in data) { opening = data.opening; return; }
  if ("release" in data) {
    delivered.delete(data.release);
    // Evicted frames only become candidates on a new scroll update.
    if (demand) demand.order = demand.order.filter(index=>index!==data.release);
    return;
  }
  demand = "pause" in data ? undefined : data;
  fetching.forEach((controller,first)=>{
    // Let an outstanding group finish during a fling. Cancelling every
    // 24 poses can starve the player at common mobile round-trip times.
    // Completed responses also populate the HTTP cache for reversal.
    if (!demand || (!demand.moving && Math.abs(first-demand.target)>24 &&
        !demand.order.some(index=>index>=first && index<first+6))) {
      fetching.delete(first);
      controller.abort();
    }
  });
  pump();
};
