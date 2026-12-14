// Each group consists of six little-endian lengths followed by six unchanged
// 1080p AVC access units. Release each complete unit to the player immediately.
// The response does not need Content-Length (CDNs can use Brotli or chunking).
export async function readGroup(
  response: Response,
  accept: (index: number, bytes: Uint8Array<ArrayBuffer>) => void,
  progress?: () => void,
  signal?: AbortSignal,
) {
  if (!response.ok || !response.body) throw Error("No tour packet");
  const stream = response.body.getReader();
  const cancel = () => { void stream.cancel().catch(() => {}); };
  signal?.addEventListener("abort", cancel, { once: true });
  const header = new Uint8Array(24);
  const sizes = new DataView(header.buffer);
  let index = -1;
  let part: Uint8Array<ArrayBuffer> = header;
  let used = 0;
  try {
    if (signal?.aborted) { cancel(); throw Error("Aborted packet"); }
    for (;;) {
      const { value, done } = await stream.read();
      if (done) break;
      if (value.byteLength) progress?.();
      let offset = 0;
      while (offset < value.byteLength) {
        if (index === 6) throw Error("Extra packet data");
        const n = Math.min(value.byteLength - offset, part.byteLength - used);
        part.set(value.subarray(offset, offset + n), used);
        offset += n;
        used += n;
        if (used !== part.byteLength) break;
        if (index >= 0) {
          if (part[0] || part[1] || part[2] || part[3] !== 1) throw Error("Missing AVC prefix");
          accept(index, part);
        }
        index++;
        used = 0;
        if (index < 6) {
          const size = sizes.getUint32(index * 4, true);
          if (!size || size > 1024 * 1024) throw Error("Invalid frame size");
          part = new Uint8Array(size);
        }
      }
    }
    if (index !== 6) throw Error("Incomplete packet");
  } finally {
    signal?.removeEventListener("abort", cancel);
    stream.releaseLock();
  }
}
