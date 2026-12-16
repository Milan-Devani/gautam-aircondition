import { portraitUrl } from "./tourFrames";
import { readGroup } from "./packetStream";

// Keep network, stream parsing, compressed cache and WebP decoding on one
// thread. Only ready pictures cross the boundary, by ownership transfer.
export type Demand = {
  order: number[]; width: number; lean: boolean; slots: number; moving: boolean;
};
type Request = Demand | { release: number } | { pause: true };
const port = self as unknown as {
  postMessage(value: unknown, transfers?: Transferable[]): void;
  onmessage: (event: MessageEvent<Request>) => void;
};
const cache = new Map<number, Blob>();
const fetching = new Map<number, AbortController>();
const decoding = new Set<number>();
const delivered = new Set<number>();
let demand: Demand | undefined;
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
async function fetchGroup(first: number, width: number, cap: number) {
  const controller = new AbortController();
  fetching.set(first,controller);
  if (!firstByteAt) firstByteAt = performance.now();
  const timeout = setTimeout(()=>controller.abort(),12000);
  try {
    const url = portraitUrl(first,width).replace(".webp",".bin");
    const response = await fetch(url,{signal:controller.signal,cache:"force-cache"});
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
    if (fetching.get(first)===controller) fallback();
  } finally {
    clearTimeout(timeout);
    if (fetching.get(first)===controller) fetching.delete(first);
    pump();
  }
}
function pump() {
  if (!demand || stopped) return;
  const {order,width,lean,slots,moving} = demand;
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
      const first = index - (index-2)%6;
      if (!fetching.has(first)) void fetchGroup(first,width,(lean?4:9)*1024*1024);
    }
  }
}
port.onmessage = ({data})=>{
  if ("release" in data) {
    delivered.delete(data.release);
    // Evicted frames only become candidates on a new scroll update.
    if (demand) demand.order = demand.order.filter(index=>index!==data.release);
    return;
  }
  demand = "pause" in data ? undefined : data;
  if (!demand) firstByteAt = 0;
  const target = demand?.order[0];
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
