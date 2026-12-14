// Each picture is independently decodable. Keep compressed bytes for reversals,
// and only a small sliding window of GPU surfaces.
import { openDecoder } from "./independentFrames";
import { readGroup } from "./packetStream";

type Aim = {
  folder: string; count: number; at: number; dir: number; speed: number;
  from: number; shown: number; touch: boolean; prefetch: boolean;
  opening?: ReadableStream<Uint8Array>;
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
const predictions = new Set<number>();
let priorityFetch: AbortController | undefined;
const byteLimit = 72 * 1024 * 1024;
let capacity = 8;
let pressure = 0;
const group = (i: number) => 2 + 6 * Math.floor((i - 2) / 6);
const fail = (reason: string) => {
  if (!failed) channel.postMessage({ fallback: reason });
  failed = true;
};
let decoder = openDecoder(recover, 220);
let restarts = 0;
function recover() {
  if (failed) return;
  // A stalled GPU surface must not throw away the downloaded tour. All
  // pictures are keyframes, so we can resume at the current target.
  decoder?.close();
  if (++restarts > 2) return fail("decoder");
  capacity = 6;
  release(Array.from(sent));
  decoder = openDecoder(recover, 500, restarts === 2 ? "no-preference" : "prefer-hardware");
  if (!decoder) return fail("unsupported");
  channel.postMessage({ restarts });
  // The old decoder rejects its jobs in microtasks. Let those finish before
  // refilling the new queue, including when an idle decoder raised an error.
  if (aim) queueMicrotask(plan);
}
const url = (id: number) => "/showroom/" + aim.folder + "/" + String(id).padStart(3, "0");

function storeFrame(id: number, data: Uint8Array<ArrayBuffer>) {
  if (frames.has(id)) return;
  storage += data.byteLength;
  if (storage > byteLimit) return fail("memory");
  frames.set(id, data);
}

async function fetchGroup(id: number) {
  loading.add(id);
  const controller = new AbortController();
  // A transfer can easily exceed a second. Only time out
  // on a sustained lack of progress, never discard other healthy packets.
  const timeout = () => self.setTimeout(() => controller.abort(), 12000);
  let timer = timeout();
  try {
    const time = performance.now();
    const opening = id === 2 ? aim.opening : undefined;
    if (opening) delete aim.opening;
    const res = opening ? new Response(opening) : await fetch(url(id) + ".bin", {
      cache: "force-cache", signal: controller.signal,
      priority: id === group(aim.at) || id === 2 ? "high" : "low",
    } as RequestInit);
    await readGroup(res, (offset, bytes) => {
      clearTimeout(timer);
      timer = timeout();
      storeFrame(id + offset, bytes);
      if (wanted.includes(id + offset) || !frames.has(aim.at)) pump();
    });
    complete.add(id);
    slow = performance.now() - time > 320;
    channel.postMessage({ buffered: complete.size * 6 + 1 });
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
  if (!aim.prefetch || predictions.size >= 2 || !aim.speed || aim.from ||
      aim.speed > .6 || performance.now() - lastAim > 48 || frames.has(aim.at) ||
      Math.abs(aim.at - aim.shown) < 5 || failed) return;
  const lead = Math.min(44, Math.ceil(aim.speed * deliveryMs));
  const end = Math.max(2, Math.min(aim.count, aim.at + aim.dir * lead));
  for (const index of Array.from(predictions)) {
    if (Math.abs(index - end) < Math.max(3, lead / 3)) return;
  }
  if (!frames.has(end) && !loading.has(group(end))) void fetchSingle(end, true);
}

async function fetchSingle(id: number, speculative = false) {
  if (id <= 1 || frames.has(id) || predictions.has(id) || failed) return;
  const controller = new AbortController();
  const time = performance.now();
  if (speculative) predictions.add(id);
  else {
    priorityFetch?.abort();
    priorityFetch = controller;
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
  const limit = aim.speed > .38 ? 2 : 3;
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
  for (const id of requests) {
    if (loading.size >= (aim.prefetch ? 4 : 2)) break;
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
  if (from) {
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
  const order = new Set<number>();
  if (aim.opening) order.add(2);
  for (const i of list) order.add(group(i));
  // Fetch the opening first. Continue in the direction of travel, then
  // backfill the remaining HD groups for future direction changes.
  const eager = aim.prefetch && (!aim.touch || started);
  const horizon = eager ? count : started ? 24 : 12;
  for (const sign of [dir, -dir]) {
    for (let j = 0; j <= horizon; j += 6) {
      const index = group(Math.max(2, at)) + j * sign;
      if (index > 1 && index <= count) order.add(index);
    }
  }
  requests = Array.from(order);
  pump();
}

channel.onmessage = e => {
  if (!decoder) return fail("unsupported");
  aim = e.data;
  lastAim = performance.now();
  started ||= aim.at !== 1;
  clearTimeout(settle);
  priorityFetch?.abort();
  plan();
  predict();
  if (aim.speed || aim.from) {
    settle = self.setTimeout(() => {
      aim = { ...aim, speed: 0, from: 0 };
      plan();
      void fetchSingle(aim.at);
    }, aim.from ? 112 : 48);
  }
};
