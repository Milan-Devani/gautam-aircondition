// Off-line publishing step. Keep the original PNGs and desktop edition intact.
// Run from the repo root with Node and ffmpeg after a new Blender edition.
import { createHash } from "node:crypto";
import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { packetIds } from "../src/components/cinematic/tourPackets.mjs";

const tour = "front-16a5cd8e79";
const folder = join("public", "showroom", tour + "-720-v1");
const originals = join("blender", "atelier", "frames");
const { frames, scene } = JSON.parse(readFileSync(join("public", "showroom", tour, "manifest.json")));
const hash = data => createHash("sha256").update(data).digest("hex");
const name = id => String(id).padStart(3, "0");
if (existsSync(folder)) throw Error("Choose a new immutable mobile edition");
if (frames.length !== 301) throw Error("Missing tour frames");
for (const [i, frame] of frames.entries()) {
  if (frame.frame !== i + 1 || hash(readFileSync(join(originals, name(i+1) + ".png"))) !== frame.png)
    throw Error("Wrong Cycles master " + (i + 1));
}
// The poster is already available as the 720p quality-92 WebP. Keep each
// following picture independently seekable, including when reversing.
const run = (args, input) => execFileSync("ffmpeg", ["-nostdin","-v","error","-xerror",...args],
  {input, maxBuffer:96*1024*1024, windowsHide:true});
const stream = run(["-threads","2","-start_number","2","-i",join(originals,"%03d.png"),
  "-frames:v","300","-vf","scale=1280:720:flags=lanczos,setsar=1","-c:v","libx264",
  "-threads","3","-preset","medium","-crf","19","-g","1","-bf","0","-profile:v","high",
  "-level","4.0","-pix_fmt","yuv420p","-x264-params","aud=1","-f","h264","pipe:1"]);
const aud = Buffer.from("000000010910", "hex");
const starts = [];
for (let pos = stream.indexOf(aud); pos >= 0; pos = stream.indexOf(aud, pos + aud.length)) starts.push(pos);
if (starts.length !== 300 || starts[0] !== 0) throw Error("Missing access units " + starts.length);
starts.push(stream.length);
const pictures = starts.slice(0, -1).map((pos, i) => stream.subarray(pos + aud.length, starts[i+1]));
if (pictures.some(data => data.toString("hex",0,8) !== "0000000167641028") ||
    new Set(pictures.map(hash)).size !== 300) throw Error("Invalid keyframe");
run(["-threads","2","-f","h264","-i","pipe:0","-f","null","-"],Buffer.concat(pictures));
mkdirSync(folder);
const groups = {};
for (const id of packetIds) {
  const parts = pictures.slice(id - 2, id + 4);
  const header = Buffer.alloc(24);
  parts.forEach((part,i) => header.writeUInt32LE(part.length,i * 4));
  const group = Buffer.concat([header, ...parts]);
  const key = name(id) + ".bin";
  writeFileSync(join(folder,key),group);
  groups[key] = hash(group);
}
writeFileSync(join(folder,"index.json"),JSON.stringify({
  scene, width:1280, height:720, crf:19, first:2, last:301, groups
}, null, 2)+"\n");
console.log("Verified mobile frames",pictures.length,"plus poster. Encoded bytes",stream.length);
