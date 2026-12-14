// One WebP poster, two sequential entrance packets, then three 96-frame
// sections. Each pass halves the distance between available camera poses.
// Keep the mapping shared by the publisher, worker and tests.
export const passOffsets = [15, 7, 3, 11, 1, 9, 5, 13, 0, 8, 4, 12, 2, 10, 6, 14];
export const packetPath = "progressive-v1";
export const packetCache = folder => "showroom-" + folder + "-" + packetPath;
export const packetIds = Array.from({length: 50}, (_, i) => 2 + 6 * i);

export function packetFrames(id) {
  if (id < 14) return Array.from({length: 6}, (_, i) => id + i);
  const row = (id - 14) / 6;
  const start = 14 + (row % 3) * 96 + passOffsets[Math.floor(row / 3)];
  return Array.from({length: 6}, (_, i) => start + 16 * i);
}

export const packetFor = new Uint16Array(302);
for (const id of packetIds) {
  for (const pose of packetFrames(id)) packetFor[pose] = id;
}
