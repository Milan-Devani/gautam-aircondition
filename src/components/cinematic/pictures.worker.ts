// Independent 1080p keyframes only. A transferred VideoFrame uses the browser's
// decoder surface. Keep at most nine outstanding so the decoder never waits for a
// whole chapter of surfaces to be released.
import { openDecoder } from "./independentFrames";

type Aim = { folder: string; count: number; at: number; dir: number; speed: number; from: number };
const channel = self as unknown as {
  postMessage(value: unknown, transfers?: Transferable[]): void;
  onmessage: (event: MessageEvent<Aim>) => void;
};
const blocks = new Map<number, Uint8Array<ArrayBuffer>[]>();
const loading = new Set<number>();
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
const boot = performance.now();
const byteLimit = 72 * 1024 * 1024;
let opening = 18;
const group = (i: number) => 2 + 6 * Math.floor((i - 2) / 6);
const fail = () => {
  if (!failed) channel.postMessage({ fallback: true });
  failed = true;
};
const decoder = openDecoder(fail);

async function fetchGroup(id: number) {
  loading.add(id);
  try {
    const time = performance.now();
    const res = await fetch("/showroom/" + aim.folder + "/" + String(id).padStart(3,"0") + ".bin", {
      cache: "force-cache",
    });
    if (!res.ok) throw Error("Missing group");
    const buffer = await res.arrayBuffer();
    // A failing or bandwidth-constrained transport uses the existing individual
    // full resolution path instead of waiting on a queue of large packets.
    if (performance.now() - time > 900) throw Error("Slow group");
    const header = new DataView(buffer, 0, 24);
    const data = [];
    let offset = 24;
    for (let k = 0; k < 6; k++) {
      const length = header.getUint32(4*k,true);
      if (!length || offset + length > buffer.byteLength) throw Error("Invalid group");
      data.push(new Uint8Array(buffer, offset, length));
      offset += length;
    }
    if (offset !== buffer.byteLength) throw Error("Incomplete group");
    blocks.set(id,data);
    storage += buffer.byteLength;
    slow = performance.now() - time > 320;
    // Only extend the idle runway after measuring real transfer speed. This
    // also works on a return visit when bytes come from the browser cache.
    if (!started && blocks.size === 3 && storage / (performance.now() - boot) > 24000) {
      opening = 84;
      plan();
    }
    while (storage > byteLimit && blocks.size > 1) {
      const key = blocks.keys().next().value!;
      storage -= blocks.get(key)![0].buffer.byteLength;
      blocks.delete(key);
    }
  } catch {
    fail();
  } finally {
    loading.delete(id);
    pump();
  }
}

function release(indices: number[]) {
  if (!indices.length) return;
  for (const id of indices) sent.delete(id);
  channel.postMessage({ release: indices });
}

async function prepare(i: number, bytes: Uint8Array<ArrayBuffer>) {
  pending.add(i);
  try {
    const picture = await decoder!.decode(bytes);
    const behind = (aim.at - i) * aim.dir;
    if (failed || (!wanted.includes(i) && (behind < -6 || behind > 16))) {
      picture.close();
    } else {
      sent.add(i);
      channel.postMessage({ id: i, picture }, [picture]);
    }
  } catch {
    fail();
  } finally {
    pending.delete(i);
    pump();
  }
}

function pump() {
  if (failed) return;
  const limit = aim.speed > .38 ? 2 : 3;
  for (const i of wanted) {
    if (pending.size >= limit) break;
    if (pending.has(i) || sent.has(i)) continue;
    const key = group(i);
    const data = blocks.get(key);
    if (!data) continue;
    if (sent.size + pending.size >= 9) {
      // Retain any recent picture until we actually have its replacement.
      const discard = Array.from(sent).find(id => !wanted.includes(id));
      if (discard === undefined) break;
      release([discard]);
    }
    blocks.delete(key);
    blocks.set(key, data);
    void prepare(i,data[i-key]);
  }
  for (const id of requests) {
    // Measure the first real packet. An OS-wide downlink estimate doesn't
    // represent either a cached visit or a server on the same network.
    if (loading.size >= (!blocks.size || slow ? 1 : stride > 1 ? 4 : 3)) break;
    if (!blocks.has(id) && !loading.has(id)) void fetchGroup(id);
  }
}

function plan() {
  const { at, speed, dir, count, from } = aim;
  const list: number[] = [];
  const add = (i: number) => {
    if (i > 1 && i <= count && !list.includes(i) && list.length < 9) list.push(i);
  };
  // Keep pending predictions useful between input events. Align them to
  // source indices rather than restarting the spacing at each new target.
  // Hysteresis keeps small fluctuations in trackpad speed from thrashing it.
  if (speed < .09 || from) stride = 1;
  else if (speed > .115 && (stride === 1 || speed > stride * .126 || speed < (stride - 1) * .083)) {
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
    for (let j = 0; j < 7; j++) add(first + dir * stride * j);
    for (let j = 1; j <= 2; j++) {
      const rear = first - dir * j * stride;
      if (sent.has(rear) || pending.has(rear)) add(rear);
    }
  } else {
    add(at);
    for (let j = 1; j <= 6; j++) add(at + dir * j);
    for (let j = 1; j <= 2; j++) add(at - dir * j);
    for (let j = 7; j <= 9; j++) add(at + dir * j);
    for (let j = 3; j <= 9; j++) add(at - dir * j);
  }
  wanted = list;
  const order = new Set(list.map(group));
  const ahead = !started ? opening : speed === 0 ? 12 : Math.min(84, Math.max(30, Math.ceil(speed * 400)));
  for (let j = 0; j <= ahead; j++) {
    const index = at + j * dir;
    if (index > 1 && index <= count) order.add(group(index));
  }
  requests = Array.from(order);
  pump();
}

channel.onmessage = e => {
  if (!decoder) return fail();
  aim = e.data;
  started ||= aim.at !== 1;
  clearTimeout(settle);
  plan();
  if (aim.speed || aim.from) {
    settle = self.setTimeout(() => {
      aim = { ...aim, speed: 0, from: 0 };
      plan();
    }, aim.from ? 112 : 32);
  }
};
