export const FRAME_COUNT = 301;
export const ORIGINAL_TOUR = "full-fd48e48297";
export const LIVE_TOUR = process.env.NEXT_PUBLIC_SHOWROOM_TAKE || ORIGINAL_TOUR;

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
