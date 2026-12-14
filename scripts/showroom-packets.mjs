import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { packetFrames, packetIds, packetPath } from "../src/components/cinematic/tourPackets.mjs";

// Publish single-frame seeks from the validated mobile packets. No ffmpeg
// runtime or duplicate set of binary files is required in source control.
export function buildMobilePackets(folder, scene) {
  const index = JSON.parse(readFileSync(join(folder, "index.json"), "utf8"));
  if (index.scene !== scene || index.first !== 2 || index.last !== 301 ||
      index.width !== 1280 || index.height !== 720 || index.crf !== 19) throw Error("Invalid mobile edition");
  for (const id of packetIds) {
    const name = String(id).padStart(3, "0") + ".bin";
    const data = readFileSync(join(folder, name));
    if (createHash("sha256").update(data).digest("hex") !== index.groups[name])
      throw Error("Invalid mobile packet " + name);
    let start = 24;
    for (let j = 0; j < 6; j++) {
      const end = start + data.readUInt32LE(j * 4);
      const frame = data.subarray(start, end);
      if (frame.toString("hex",0,8) !== "0000000167641028") throw Error("Invalid AVC frame " + (id+j));
      const file = join(folder, String(id + j).padStart(3, "0") + ".h264");
      if (!existsSync(file) || !readFileSync(file).equals(frame)) writeFileSync(file, frame);
      start = end;
    }
    if (start !== data.length) throw Error("Incomplete mobile packet " + name);
  }
  buildProgressivePackets(folder);
}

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
