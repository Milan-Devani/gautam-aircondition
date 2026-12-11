import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, rmdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [master, mobileMaster = master] = process.argv.slice(2);
if (!master) {
  console.error("Usage: node scripts/prepare-showroom-video.mjs <20-second master> [reframed mobile master]");
  process.exit(1);
}

function run(command, args, capture = false) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} exited with status ${result.status}`);
  return result.stdout;
}

function verifyMaster(input) {
  const output = run("ffprobe", [
    "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,duration:format=duration",
    "-of", "json", input,
  ], true);
  const { streams, format } = JSON.parse(output);
  const video = streams[0];
  const duration = Number(video?.duration ?? format?.duration);
  if (!video || !Number.isFinite(duration) || Math.abs(duration - 20) > 1 / 30) {
    throw new Error(`${input} must contain an edited 20-second video track.`);
  }
}

verifyMaster(master);
if (mobileMaster !== master) verifyMaster(mobileMaster);

const mediaDir = fileURLToPath(new URL("../public/media/showroom/", import.meta.url));
mkdirSync(mediaDir, { recursive: true });

const formats = [
  { extension: "mp4", options: ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-sc_threshold", "0", "-movflags", "+faststart"] },
  { extension: "webm", options: ["-c:v", "libvpx-vp9", "-crf", "30", "-b:v", "0", "-deadline", "good", "-cpu-used", "3"] },
];
const sizes = [{ name: "desktop", width: 1920, input: master }, { name: "mobile", width: 960, input: mobileMaster }];
const posters = [
  { name: "walkthrough-poster.webp", source: "desktop", width: 1600 },
  { name: "walkthrough-poster-mobile.webp", source: "mobile", width: 800 },
];
const files = [
  ...posters.map(({ name }) => name),
  ...sizes.flatMap(({ name }) => formats.map(({ extension }) => `walkthrough-${name}.${extension}`)),
];

for (const file of files) {
  if (existsSync(join(mediaDir, file))) throw new Error(`Move the existing ${file} out of the delivery directory before encoding.`);
}

const stagingDir = mkdtempSync(join(mediaDir, ".encode-"));
try {
  for (const { name, width, input } of sizes) {
    for (const { extension, options } of formats) {
      run("ffmpeg", [
        "-hide_banner", "-loglevel", "error", "-nostdin", "-i", input, "-map", "0:v:0", "-an",
        "-vf", `fps=30,scale='min(${width},iw)':-2:flags=lanczos,setsar=1`, "-frames:v", "600",
        "-pix_fmt", "yuv420p", "-g", "6", ...options, join(stagingDir, `walkthrough-${name}.${extension}`),
      ]);
    }
  }
  for (const { name, source, width } of posters) {
    run("ffmpeg", [
      "-hide_banner", "-loglevel", "error", "-nostdin", "-i", join(stagingDir, `walkthrough-${source}.mp4`),
      "-frames:v", "1", "-vf", `scale='min(${width},iw)':-2:flags=lanczos`, "-c:v", "libwebp", "-quality", "84",
      join(stagingDir, name),
    ]);
  }
  for (const file of files) renameSync(join(stagingDir, file), join(mediaDir, file));
} finally {
  for (const file of files) rmSync(join(stagingDir, file), { force: true });
  rmdirSync(stagingDir);
}

console.log(`Prepared desktop and mobile showroom media in ${mediaDir}. Build the site to pick up these assets.`);
