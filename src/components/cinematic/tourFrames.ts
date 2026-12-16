export const FRAME_COUNT = 301;
export const ORIGINAL_TOUR = "full-fd48e48297";
export const LIVE_TOUR = process.env.NEXT_PUBLIC_SHOWROOM_TAKE || ORIGINAL_TOUR;
export const MOBILE_PACKS = process.env.NEXT_PUBLIC_SHOWROOM_MOBILE;
export const PORTRAIT = process.env.NEXT_PUBLIC_PORTRAIT_FOLDER || "";
export const PORTRAIT_WIDTHS = (process.env.NEXT_PUBLIC_PORTRAIT_WIDTHS || "").split(",").map(Number).filter(Boolean);
export const PORTRAIT_MEDIA = "(orientation: portrait) and (max-width: 767px)";
export const MOBILE_MEDIA = "(max-width: 767px), (pointer: coarse) and (max-height: 767px)";
export function portraitUrl(frame: number, width: number) {
  return `/showroom/${PORTRAIT}/${width}/${String(frame).padStart(3, "0")}.webp`;
}
// Keep the same source on both sides of a phone rotation.
export const PHONE_MEDIA = "(pointer: coarse) and (max-width: 767px), (pointer: coarse) and (max-height: 767px)";

export function frameUrl(frame: number, compact = false, take = LIVE_TOUR) {
  const variant = compact ? "small" : "hd";
  return `/showroom/${take}/${variant}/${String(frame).padStart(3, "0")}.webp`;
}

export const galleryStops = [
  [1, "Glass storefront"], [37, "Entrance"], [55, "Main showroom"], [71, "Reception"],
  [97, "Split AC display"], [121, "Consultation area"], [135, "Floor-standing AC"],
  [157, "Split AC"], [182, "Inside the split AC"], [216, "Cooling airflow"],
  [232, "Ducted AC"], [247, "Ceiling cassette"], [265, "Outdoor condenser"], [301, "The lounge"],
] as const;

export function galleryChapter(frame: number) {
  let index = 0;
  while (index + 1 < galleryStops.length &&
    frame >= (galleryStops[index][0] + galleryStops[index + 1][0]) / 2) index++;
  return index;
}

// The optional orbit inspector has its own, older 0–1 mechanical timeline.
export function inspectorPosition(frame: number) {
  return Math.max(.62, Math.min(.975, (189 + (frame - 156) / .638) / (FRAME_COUNT - 1)));
}

// Horizontal subject centers in the full 1920px plate. Keep the entrance
// and reception centered, follow the display and coil, then the fan and desk.
const portraitKeys = [
  [122, .5], [130, .38], [136, .53], [143, .31], [155, .715], [167, .75],
  [179, .71], [188, .70], [196, .687], [213, .512], [220, .58], [227, .384],
  [232, .495], [236, .61], [240, .41], [248, .5], [255, .5], [264, .607],
  [267, .607], [274, .5], [281, .5], [286, .575], [301, .31],
] as const;

export function portraitFocus(frame: number, fraction: number) {
  if (frame <= portraitKeys[0][0] || fraction >= 1) return 50;
  for (let i = 1; i < portraitKeys.length; i++) {
    const [end, right] = portraitKeys[i];
    if (frame > end) continue;
    const [start, left] = portraitKeys[i - 1];
    const t = (frame - start) / (end - start);
    const x = left + (right - left) * t * t * (3 - 2 * t);
    // CSS percentages align matching points on the image and its container.
    return Math.max(0, Math.min(100, 100 * (x - fraction / 2) / (1 - fraction)));
  }
  return 50;
}
