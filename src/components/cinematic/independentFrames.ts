// Each Annex B file is one closed, independently seekable keyframe.
// No seek history, predictive frames, blob URLs or secondary animation loop.
export function openDecoder(fallback: () => void, runningTimeout = 600,
  hardwareAcceleration: HardwareAcceleration = "prefer-hardware", width = 1920) {
  const height = width * 9 / 16;
  if (typeof VideoDecoder === "undefined" || typeof EncodedVideoChunk === "undefined") return null;
  let serial = 0;
  let watchdog = 0;
  let closed = false;
  const jobs = new Map<number, {
    resolve: (f: VideoFrame) => void; reject: () => void;
  }>();
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(watchdog);
    jobs.forEach(({ reject }) => reject());
    jobs.clear();
    if (decoder && decoder.state !== "closed") decoder.close();
  }
  function fail() {
    if (closed) return;
    close();
    fallback();
  }
  // Monitor absence of output, not the age of the oldest queued job. Driver
  // initialization can delay the entire first batch on a busy laptop.
  function monitor() {
    clearTimeout(watchdog);
    if (jobs.size) watchdog = self.setTimeout(fail, warmed ? runningTimeout : 1800);
  }
  let warmed = false;
  let decoder: VideoDecoder | undefined;
  try {
    decoder = new VideoDecoder({
      output(frame) {
        const job = jobs.get(frame.timestamp);
        if (!job) { frame.close(); return; }
        if (frame.displayWidth !== width || frame.displayHeight !== height) {
          frame.close();
          fail();
          return;
        }
        jobs.delete(frame.timestamp);
        warmed = true;
        monitor();
        job.resolve(frame);
      },
      error: fail,
    });
    decoder.configure({
      codec: "avc1.641028", codedWidth: width, codedHeight: height,
      optimizeForLatency: true, hardwareAcceleration,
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
        jobs.set(id, { resolve, reject });
        if (jobs.size === 1) monitor();
        try {
          decoder.decode(new EncodedVideoChunk({ type: "key", timestamp: id, data }));
        } catch { fail(); }
      });
    },
  };
}
