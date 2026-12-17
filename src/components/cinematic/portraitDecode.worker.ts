import { FRAME_COUNT, portraitUrl } from "./tourFrames";
import { readGroup } from "./packetStream";

// Keep network, stream parsing, compressed cache and WebP decoding on one
// thread. Only ready pictures cross the boundary, by ownership transfer.
export type Demand = {
  order: number[]; width: number; lean: boolean; slots: number; moving: boolean;
  target: number; direction: number; stride: number;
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
let firstByteAt = 0;
function fallback(constrained = false) {
  if (stopped) return;
  stopped = true;
  port.postMessage({fallback:true,constrained});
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
  if (!firstByteAt) firstByteAt = performance.now();
  const timeout = setTimeout(()=>controller.abort(),12000);
  try {
    const url = portraitUrl(first,width).replace(".webp",".bin");
    const stream = first === 2 && width === 720 ? opening : undefined;
    if (stream) opening = undefined;
    const response = stream ? new Response(stream) : await fetch(url,{
      signal:controller.signal,cache:"force-cache",priority:speculative ? "low" : "auto"});
    await readGroup(response,(offset,bytes)=>{
      if (controller.signal.aborted || stopped) return;
      firstByteAt = 0;
      const index = first + offset;
      const blob = new Blob([bytes],{type:"image/webp"});
      used -= cache.get(index)?.size || 0;
      cache.delete(index);
      cache.set(index,blob);
      used += blob.size;
      while (used>cap) {
        const key = cache.keys().next().value!;
        used -= cache.get(key)!.size;
        cache.delete(key);
      }
      if (demand?.order.includes(index)) pump();
    },undefined,controller.signal,"webp");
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
  const {order,width,lean,slots,moving,target,direction,stride} = demand;
  const cap = (lean?4:9)*1024*1024;
  for (const index of order) {
    if (delivered.has(index) || decoding.has(index)) continue;
    const blob = cache.get(index);
    if (blob) {
      if (decoding.size<slots) {
        cache.delete(index);
        cache.set(index,blob);
        void decode(index,blob);
      }
    } else if (fetching.size < (moving ? 3 : 2)) {
      const first = groupStart(index);
      if (!fetching.has(first)) void fetchGroup(first,width,cap);
    }
  }
  // Fetch compressed data past the tiny decoded window. Reserve a slot
  // for an immediate change in direction and never decode this queue.
  if (fetching.size >= 2 || (!moving && target !== 1)) return;
  const horizon = moving ? Math.min(lean ? 12 : 24, Math.max(12, 6*stride)) : 6;
  const current = groupStart(Math.max(2,target));
  for (let distance=6; distance<=horizon && fetching.size<2; distance+=6) {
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
  if (!demand) firstByteAt = 0;
  const target = demand?.target;
  fetching.forEach((controller,first)=>{
    if (!demand || (target && Math.abs(first-target)>24 &&
        !demand.order.some(index=>index>=first && index<first+6))) {
      // On a slow connection rapid scrubbing can cancel every packet
      // before even one image arrives. Let individual seeks finish instead.
      if (demand && firstByteAt && performance.now()-firstByteAt>300) {
        fallback(true);
        return;
      }
      fetching.delete(first);
      controller.abort();
    }
  });
  pump();
};
