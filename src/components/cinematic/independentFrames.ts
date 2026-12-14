// Each Annex B file is one closed, independently seekable 1080p keyframe.
// No seek history, predictive frames, blob URLs or secondary animation loop.
export function openDecoder(fallback: () => void, runningTimeout = 600) {
  if (typeof VideoDecoder === "undefined" || typeof EncodedVideoChunk === "undefined") return null;
  let serial = 0;
  let warmed = false;
  let closed = false;
  const jobs = new Map<number, {
    resolve: (f: VideoFrame) => void; reject: () => void; timer: number;
  }>();
  function close() {
    if (closed) return;
    closed = true;
    jobs.forEach(({ timer, reject }) => { clearTimeout(timer); reject(); });
    jobs.clear();
    if (decoder && decoder.state !== "closed") decoder.close();
  }
  function fail() {
    if (closed) return;
    close();
    fallback();
  }
  let decoder: VideoDecoder | undefined;
  try {
    decoder = new VideoDecoder({
      output(frame) {
        const job = jobs.get(frame.timestamp);
        if (!job) { frame.close(); return; }
        if (frame.displayWidth !== 1920 || frame.displayHeight !== 1080) {
          frame.close();
          fail();
          return;
        }
        jobs.delete(frame.timestamp);
        clearTimeout(job.timer);
        warmed = true;
        job.resolve(frame);
      },
      error: fail,
    });
    decoder.configure({
      codec: "avc1.641028", codedWidth: 1920, codedHeight: 1080,
      optimizeForLatency: true, hardwareAcceleration: "prefer-hardware",
    });
  } catch {
    close();
    return null;
  }
  return {
    close,
    decode(data: ArrayBuffer | Uint8Array<ArrayBuffer>) {
      return new Promise<VideoFrame>((resolve, reject) => {
        if (closed) return reject();
        const id = ++serial;
        jobs.set(id, { resolve, reject, timer: self.setTimeout(fail, warmed ? runningTimeout : 600) });
        try {
          decoder.decode(new EncodedVideoChunk({ type: "key", timestamp: id, data }));
        } catch { fail(); }
      });
    },
  };
}
