// Each picture is independently decodable. Keep compressed bytes for reversals,
// and only a small sliding window of GPU surfaces.
import { openDecoder } from "./independentFrames";
import { readGroup } from "./packetStream";
import { packetCache, packetFor, packetFrames, packetIds, packetPath } from "./tourPackets.mjs";

type Aim = {
  folder: string; count: number; at: number; dir: number; speed: number; width: number; lean: boolean;
  from: number; shown: number; touch: boolean; prefetch: boolean;
  opening?: ReadableStream<Uint8Array>[];
};
const channel = self as unknown as {
  postMessage(value: unknown, transfers?: Transferable[]): void;
  onmessage: (event: MessageEvent<Aim>) => void;
};
const frames = new Map<number, Uint8Array<ArrayBuffer>>();
const complete = new Set<number>();
const loading = new Set<number>();
const retries = new Set<number>();
const sent = new Set<number>();
const pending = new Set<number>();
let aim: Aim;
let wanted: number[] = [];
let requests: number[] = [];
let failed = false;
let storage = 0;
let stride = 1;
let started = false;
let slow = false;
let settle = 0;
let deliveryMs = 125;
let lastAim = 0;
let wheelUntil = 0;
let wheelStep = 1;
const predictions = new Set<number>();
let priorityFetch: AbortController | undefined;
let priorityId = 0;
const byteLimit = 72 * 1024 * 1024;
let capacity = 8;
let pressure = 0;
const group = (i: number) => packetFor[i];
const fail = (reason: string) => {
  if (!failed) channel.postMessage({ fallback: reason });
  failed = true;
};
let decoder: ReturnType<typeof openDecoder>;
let restarts = 0;
function recover() {
  if (failed) return;
  // A stalled GPU surface must not throw away the downloaded tour. All
  // pictures are keyframes, so we can resume at the current target.
  decoder?.close();
  if (++restarts > 2) return fail("decoder");
  capacity = 6;
  release(Array.from(sent));
  decoder = openDecoder(recover, 500, restarts === 2 ? "no-preference" : "prefer-hardware", aim.width);
  if (!decoder) return fail("unsupported");
  channel.postMessage({ restarts });
  // The old decoder rejects its jobs in microtasks. Let those finish before
  // refilling the new queue, including when an idle decoder raised an error.
  if (aim) queueMicrotask(plan);
}
const url = (id: number) => "/showroom/" + aim.folder + "/" + String(id).padStart(3, "0");
const packetUrl = (id: number) => id < 14 ? url(id) + ".bin"
  : "/showroom/" + aim.folder + "/" + packetPath + "/" + String(id).padStart(3, "0") + ".bin";

// Incognito and low-storage browsers can evict HTTP cache entries between
// visits. Cache only validated packets for this immutable tour revision.
let disk: Promise<Cache | undefined> | undefined;
let writes = 0;
const cachedGroups = new Set<number>();
function openPackets() {
  if (!disk) {
    try {
      disk = self.caches.open(packetCache(aim.folder)).then(async cache => {
        const keys = await cache.keys();
        for (const key of keys) {
          const match = /\/(\d+)\.bin$/.exec(key.url);
          if (match) cachedGroups.add(Number(match[1]));
        }
        return cache;
      }).catch(() => undefined);
    } catch { disk = Promise.resolve(undefined); }
  }
  return disk;
}

async function remember(cache: Cache, key: string, ids: number[]) {
  if (writes >= 3) return;
  writes++;
  try {
    const parts = ids.map(i => frames.get(i)!);
    const header = new DataView(new ArrayBuffer(24));
    parts.forEach((data, i) => header.setUint32(i * 4, data.byteLength, true));
    await cache.put(key, new Response(new Blob([header.buffer, ...parts])));
  } catch {
    // Storage permissions and quota must never interrupt playback.
    disk = Promise.resolve(undefined);
  } finally { writes--; }
}

function storeFrame(id: number, data: Uint8Array<ArrayBuffer>) {
  if (frames.has(id)) return;
  storage += data.byteLength;
  if (storage > byteLimit) return fail("memory");
  frames.set(id, data);
}

async function fetchGroup(id: number) {
  loading.add(id);
  const key = packetUrl(id);
  const ids = packetFrames(id);
  const controller = new AbortController();
  // A transfer can easily exceed a second. Only time out
  // on a sustained lack of progress, never discard other healthy packets.
  let lastData = performance.now();
  let timer = self.setTimeout(checkProgress, 12000);
  function checkProgress() {
    const remaining = 12000 - (performance.now() - lastData);
    if (remaining > 0) timer = self.setTimeout(checkProgress, remaining);
    else controller.abort();
  }
  try {
    const time = performance.now();
    const opening = id < 14 ? aim.opening?.[(id - 2) / 6] : undefined;
    const cache = await openPackets();
    const hit = cache && !retries.has(id) ? await cache.match(key).catch(() => undefined) : undefined;
    const res = opening ? new Response(opening) : hit || await fetch(key, {
      cache: "force-cache", signal: controller.signal,
      priority: id === group(aim.at) || id <= 8 ? "high" : "low",
    } as RequestInit);
    await readGroup(res, (offset, bytes) => {
      const pose = ids[offset];
      storeFrame(pose, bytes);
      if (wanted.includes(pose) || !frames.has(aim.at)) pump();
    }, () => { lastData = performance.now(); }, controller.signal);
    complete.add(id);
    if (!hit && cache && !failed) void remember(cache, key, ids);
    slow = performance.now() - time > 320;
    channel.postMessage({ buffered: complete.size * 6 + 1, stored: !!cache });
  } catch {
    controller.abort();
    if (retries.has(id)) return fail("packet-" + id);
    retries.add(id);
  } finally {
    clearTimeout(timer);
    loading.delete(id);
    pump();
  }
}

// When bandwidth falls behind, request individual HD pictures ahead of
// motion. Bound the extra requests and keep the other transfers running.
function predict() {
  // An uninterrupted cache read will beat a speculative network request.
  if (!aim.prefetch || predictions.size || !aim.speed || aim.from ||
      performance.now() < wheelUntil ||
      aim.speed > .6 || performance.now() - lastAim > 48 || frames.has(aim.at) ||
      Math.abs(aim.at - aim.shown) < 5 || failed) return;
  const lead = Math.min(44, Math.ceil(aim.speed * deliveryMs));
  const end = Math.max(2, Math.min(aim.count, aim.at + aim.dir * lead));
  if (!frames.has(end) && !loading.has(group(end))) void fetchSingle(end, true);
}

async function fetchSingle(id: number, speculative = false) {
  if (id <= 1 || id > aim.count || frames.has(id) || predictions.has(id) ||
      ((id <= 13 || cachedGroups.has(group(id))) && loading.has(group(id))) ||
      (priorityFetch && priorityId === id) || failed) return;
  const controller = new AbortController();
  const time = performance.now();
  if (speculative) predictions.add(id);
  else {
    priorityFetch?.abort();
    priorityFetch = controller;
    priorityId = id;
  }
  const timer = self.setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(url(id) + ".h264", {
      cache: "force-cache", priority: "high", signal: controller.signal,
    } as RequestInit);
    if (!response.ok) return;
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength < 4 || bytes.byteLength > 1024 * 1024 ||
        new DataView(bytes).getUint32(0) !== 1) return;
    deliveryMs = .65 * deliveryMs + .35 * Math.min(420, performance.now() - time);
    storeFrame(id, new Uint8Array(bytes));
    pump();
  } catch {
    // The group fetch remains authoritative and retries independently.
  } finally {
    predictions.delete(id);
    clearTimeout(timer);
    if (priorityFetch === controller) priorityFetch = undefined;
  }
}

// Prepare the first transition while the entrance is visible. The first
// hardware video-to-RGB conversion can otherwise interrupt a wheel gesture.
function openingPicture(frame: VideoFrame): VideoFrame | ImageBitmap {
  if (typeof OffscreenCanvas === "undefined") return frame;
  try {
    const atlas = new OffscreenCanvas(frame.displayWidth, frame.displayHeight);
    const context = atlas.getContext("2d", { alpha: false });
    if (!context) return frame;
    context.drawImage(frame, 0, 0);
    const bitmap = atlas.transferToImageBitmap();
    frame.close();
    return bitmap;
  } catch {
    return frame;
  }
}

function release(indices: number[]) {
  if (!indices.length) return;
  for (const id of indices) sent.delete(id);
  channel.postMessage({ release: indices });
}

// On some drivers the decoder stops producing frames until the page returns
// surfaces. If a job misses two refreshes, keep the two closest pictures.
// The canvas already owns its last draw, so releasing a frame cannot blank it.
function relievePressure() {
  pressure = 0;
  if (!pending.size || sent.size < 3 || failed) return;
  capacity = 6;
  const nearest = Array.from(sent).sort((a, b) => Math.abs(a - aim.at) - Math.abs(b - aim.at));
  release(nearest.slice(2));
  wanted = wanted.slice(0, capacity);
}

async function prepare(i: number, bytes: Uint8Array<ArrayBuffer>) {
  const active = decoder;
  if (!active) return fail("unsupported");
  pending.add(i);
  if (!pressure && sent.size >= 3) pressure = self.setTimeout(relievePressure, 32);
  try {
    const picture = await active.decode(bytes);
    const behind = (aim.at - i) * aim.dir;
    if (failed || active !== decoder || (!wanted.includes(i) && (behind < -6 || behind > 16) &&
        (i - aim.at) * (i - aim.shown) >= 0)) {
      picture.close();
    } else {
      sent.add(i);
      const output = i === 2 && !started ? openingPicture(picture) : picture;
      channel.postMessage({ id: i, picture: output }, [output]);
    }
  } catch {
    if (active === decoder) recover();
  } finally {
    pending.delete(i);
    // A continuously busy decoder is healthy as long as it produces output.
    clearTimeout(pressure);
    pressure = pending.size ? self.setTimeout(relievePressure, 32) : 0;
    pump();
  }
}

function pump() {
  if (failed) return;
  const limit = aim.lean || aim.speed > .38 ? 2 : 3;
  // If the network is still catching up, keep presenting available frames
  // along the path instead of starving playback chasing a moving target.
  if (!frames.has(aim.at) && aim.shown && aim.at !== aim.shown) {
    const step = Math.sign(aim.at - aim.shown);
    for (let i = aim.at - step; i !== aim.shown; i -= step) {
      if (!frames.has(i)) continue;
      if (!wanted.includes(i)) wanted = [i, ...wanted.slice(0, capacity - 1)];
      break;
    }
  }
  for (const i of wanted) {
    if (pending.size >= limit) break;
    if (pending.has(i) || sent.has(i)) continue;
    const data = frames.get(i);
    if (!data) continue;
    if (sent.size + pending.size >= capacity) {
      // Retain any recent picture until we actually have its replacement.
      const discard = Array.from(sent).find(id => !wanted.includes(id));
      if (discard === undefined) break;
      release([discard]);
    }
    void prepare(i, data);
  }
  // Sharing the first few megabytes across too many requests delays the
  // first complete picture in every stream. Local packets need no such cap.
  const parallel = !aim.prefetch ? 2 : cachedGroups.size === packetIds.length ? 6
    : complete.size < 5 || performance.now() < wheelUntil ? 2 : 4;
  for (const id of requests) {
    if (loading.size >= parallel) break;
    if (!complete.has(id) && !loading.has(id)) void fetchGroup(id);
  }
}

function plan() {
  const { at, speed, dir, count, from } = aim;
  const list: number[] = [];
  const add = (i: number) => {
    if (i > 1 && i <= count && !list.includes(i) && list.length < capacity) list.push(i);
  };
  // Keep pending predictions useful between input events. Align them to
  // source indices rather than restarting the spacing at each new target.
  // Hysteresis keeps small fluctuations in trackpad speed from thrashing it.
  // Keep neighbouring poses available between batched touch events. Revert
  // to wider spacing if the decoder has already run out of surfaces.
  const touchHeadroom = aim.touch && capacity === 8 && !slow;
  if (speed < (touchHeadroom ? .125 : .09) || from) stride = 1;
  else if (speed > (touchHeadroom ? .155 : .115) &&
           (stride === 1 || speed > stride * .126 || speed < (stride - 1) * .083)) {
    stride = Math.min(12, Math.max(2, Math.round(speed * 10)));
  }
  if (!started && at === 1) {
    // Retain the first transition and wheel landing even in the six-surface
    // pool. The rest of the positions remain independently seekable.
    add(2);
    add(8);
    for (let i = 3; i <= capacity + 1; i++) add(i);
  } else if (from) {
    add(at);
    const distance = Math.abs(at - from);
    const steps = Math.min(7, distance);
    for (let j = 1; j < steps; j++) add(from + dir * Math.round(distance*j/steps));
    for (let j = 1; j <= 3; j++) add(at + dir * j);
  } else if (stride > 1) {
    const first = 1 + dir * stride * Math.ceil(dir * (at - 1) / stride);
    if (at === count || at === 1 || speed > .8) add(at);
    for (let j = 0; j < capacity - 2; j++) add(first + dir * stride * j);
    for (let j = 1; j <= 2; j++) {
      const rear = first - dir * j * stride;
      if (sent.has(rear) || pending.has(rear)) add(rear);
    }
  } else {
    add(at);
    for (let j = 1; j <= capacity - 3; j++) add(at + dir * j);
    for (let j = 1; j <= 2; j++) add(at - dir * j);
    for (let j = capacity - 2; j <= capacity; j++) add(at + dir * j);
    for (let j = 3; j <= capacity; j++) add(at - dir * j);
  }
  wanted = list;
  if (complete.size === packetIds.length) {
    requests = [];
    pump();
    return;
  }
  // Decode the next available real positions before we cross them. During
  // first load these can be spaced further apart than the warm seek window.
  if (!frames.has(at) && speed && !from) {
    const nearby: number[] = [];
    for (let distance = 1; distance <= 32 && nearby.length < 3; distance++) {
      const i = at + dir * distance;
      if (frames.has(i)) nearby.push(i);
    }
    for (const i of list) if (!nearby.includes(i)) nearby.push(i);
    wanted = nearby.slice(0, capacity);
  }
  const order = new Set<number>();
  if (aim.opening || at <= 13) {
    order.add(2);
    order.add(8);
  }
  // Touch visitors need the same cross-tour coverage before their first swipe.
  const eager = aim.prefetch;
  if (!eager) {
    if (at === 1 && !started) order.add(14);
    else for (const i of list) order.add(group(i));
  } else {
    // During a sweep cover the entire trip, including a possible reversal,
    // before spending bandwidth on six consecutive poses just passed.
    if (at > 1 && (!speed || from || speed < .025)) order.add(group(at));
    // Closely spaced detents need local poses before the far end of a sweep.
    if (performance.now() < wheelUntil) {
      const next = at + dir * wheelStep;
      for (let i = 0; i < 16; i++) {
        const pose = next + i * dir;
        if (pose > 1 && pose <= count) order.add(group(pose));
      }
    }
    for (const id of packetIds) order.add(id);
  }
  requests = Array.from(order);
  pump();
}

channel.onmessage = e => {
  if (!aim) {
    if (e.data.lean) capacity = 6;
    decoder = openDecoder(recover, e.data.lean ? 450 : 220, "prefer-hardware", e.data.width);
  }
  if (!decoder) return fail("unsupported");
  aim = e.data;
  lastAim = performance.now();
  started ||= aim.at !== 1;
  clearTimeout(settle);
  if (aim.from) {
    wheelStep = Math.abs(aim.at - aim.from);
    wheelUntil = lastAim + 550;
  } else if (aim.speed > .12 || Math.abs(aim.at - aim.shown) > 24) wheelUntil = 0;
  if (priorityId !== aim.at) priorityFetch?.abort();
  plan();
  delete aim.opening;
  if (aim.from && cachedGroups.size !== packetIds.length) {
    // A detent has a known landing. Fetch it during the tween, without
    // waiting for wheel silence or the other five poses in its packet.
    void fetchSingle(aim.at);
    if (aim.at <= 13 && aim.dir > 0 && frames.has(aim.at)) {
      // Wheel distances are rounded to an integer camera position. At the
      // boundary of the entrance buffer either neighbour can be next.
      const next = aim.at + wheelStep;
      for (const id of [next - 1, next]) {
        if (id <= 13 || frames.has(id)) continue;
        const packet = group(id);
        if (cachedGroups.has(packet)) {
          if (!loading.has(packet) && !complete.has(packet)) void fetchGroup(packet);
        } else if (predictions.size < 2) void fetchSingle(id, true);
      }
    }
  } else predict();
  if (aim.speed || aim.from) {
    settle = self.setTimeout(() => {
      aim = { ...aim, speed: 0, from: 0 };
      plan();
      void fetchSingle(aim.at);
    }, 48);
  }
};
