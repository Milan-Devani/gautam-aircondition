export const FRAME_COUNT = 301;

export function frameUrl(frame: number, compact = false) {
  const variant = compact ? "small" : "hd";
  return `/showroom/full-fd48e48297/${variant}/${String(frame).padStart(3, "0")}.webp`;
}
