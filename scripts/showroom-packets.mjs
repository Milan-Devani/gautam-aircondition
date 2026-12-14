import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { packetFrames, packetIds, packetPath } from "../src/components/cinematic/tourPackets.mjs";

// Only run after Next has checked the SHA-256 of every AVC source. No encoder,
// transcoding or changes to the existing files. The fallback player can still
// read the sequential groups from the parent directory.
export function buildProgressivePackets(folder) {
  const destination = join(folder, packetPath);
  mkdirSync(destination, {recursive:true});
  const filename = id => String(id).padStart(3, "0");
  const seen = new Set([1]);
  for (const id of packetIds) {
    const poses = packetFrames(id);
    for (const i of poses) {
      if (seen.has(i) || i < 2 || i > 301) throw Error("Invalid showroom frame " + i);
      seen.add(i);
    }
    if (id < 14) continue;
    const pictures = poses.map(i => readFileSync(join(folder, filename(i) + ".h264")));
    const header = Buffer.alloc(24);
    pictures.forEach((p, i) => header.writeUInt32LE(p.length, i * 4));
    const output = join(destination, filename(id) + ".bin");
    const packet = Buffer.concat([header, ...pictures]);
    if (!existsSync(output) || !readFileSync(output).equals(packet)) writeFileSync(output, packet);
  }
  if (seen.size !== 301) throw Error("Incomplete showroom sequence");
}
