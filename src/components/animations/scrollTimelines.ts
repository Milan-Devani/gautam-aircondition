export const SHOWROOM = {
  entrance: 0.15,
  gallery: 0.30,
  closeUp: 0.50,
  mechanics: 0.65,
  airflow: 0.85,
} as const;

export const CINEMATIC_SCENES = [
  { id: "exterior", label: "Exterior", progress: 0 },
  { id: "showroom", label: "Showroom", progress: 0.32 },
  { id: "split-zoom", label: "Split AC", progress: 0.653 },
  { id: "wing-open", label: "Wings", progress: 0.75 },
  { id: "airflow", label: "Cool Air", progress: 0.91 },
] as const;

export const GALLERY_PRODUCTS = [
  { title: "Cassette AC", description: "Ceiling-mounted systems leave the walls clear. Four-way units distribute air in several directions.", progress: 0.30 },
  { title: "Ducted AC", description: "A concealed indoor unit supplies air through ducts and vents placed around the space.", progress: 0.36 },
  { title: "Split AC", description: "A wall-mounted indoor unit pairs with an outdoor unit. The Gautam catalogue covers 1.0 to 3.0 TR.", progress: 0.417 },
  { title: "Tower AC", description: "The indoor unit stands on the floor and delivers air through vents at the top of the cabinet.", progress: 0.48 },
] as const;

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function range01(p: number, start: number, end: number): number {
  if (end <= start) return p >= end ? 1 : 0;
  return clamp01((p - start) / (end - start));
}

export function smoothstep01(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

export function easeBetween(p: number, start: number, end: number) {
  return smoothstep01(range01(p, start, end));
}

export function lerp(from: number, to: number, amount: number) {
  return from + (to - from) * amount;
}

export function getSceneIndex(p: number) {
  if (p < SHOWROOM.entrance) return 0;
  if (p < SHOWROOM.closeUp) return 1;
  if (p < 0.665) return 2;
  if (p < SHOWROOM.airflow) return 3;
  return 4;
}

export function getGalleryIndex(progress: number) {
  const next = GALLERY_PRODUCTS.findIndex((product, index) => {
    const previous = GALLERY_PRODUCTS[index - 1];
    return previous && progress < (previous.progress + product.progress) / 2;
  });
  return next >= 0 ? next - 1 : GALLERY_PRODUCTS.length - 1;
}
