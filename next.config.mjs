import { existsSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { portraitRelease } from "./scripts/portrait-release.mjs";
import { buildMobilePackets, buildProgressivePackets } from "./scripts/showroom-packets.mjs";

// The publisher installs the packet folder first and the manifest last.
// Never select a partially rendered edition.
const gallery = "gallery-fcfcfc7dfa";
const atelierScene = "16a5cd8e7933757a25e8e2e8e9ed3e5a84ef50d713683e3095a9e260d9f9bfbe";
const atelier = "front-" + atelierScene.slice(0, 10);
const portrait = portraitRelease(fileURLToPath(new URL("./public/showroom/", import.meta.url)),
  process.env.PORTRAIT_PREVIEW === "1" && !process.env.VERCEL);
const previous = "front-909aa73dc4";
const front = existsSync(new URL(`./public/showroom/${atelier}/manifest.json`, import.meta.url)) ? atelier : previous;
const useFront = existsSync(new URL(`./public/showroom/${front}/manifest.json`, import.meta.url));
const take = useFront ? front : gallery;
const expectedScene = take === atelier ? atelierScene : useFront
  ? "909aa73dc4cc21c63a00d997e5343b767383ca655de0a313987791c0d1f19e41"
  : "fcfcfc7dfa0e2c3155d0a8c9f0edcf09a50922411ebf67bb6fc0a4d11873d772";
const dir = fileURLToPath(new URL(`./public/showroom/${take}/`, import.meta.url));
const packets = take + "-g6b";
const mobile = take === atelier ? take + "-720-v1" : "";
const mobileDir = fileURLToPath(new URL(`./public/showroom/${mobile}/`, import.meta.url));
const packetDir = fileURLToPath(new URL(`./public/showroom/${packets}/`, import.meta.url));
const avcDir = useFront ? packetDir : fileURLToPath(new URL("./public/showroom/avc-fcfcfc7dfa-v1/", import.meta.url));
const packed = existsSync(packetDir + "index.json");
const complete = existsSync(dir + "manifest.json");
if (complete) {
  const { frames, count, quality, samples, scene, width, height } = JSON.parse(readFileSync(dir + "manifest.json", "utf8"));
  if (take === atelier && (width !== 1920 || height !== 1080)) throw Error("Unexpected showroom size");
  if (scene !== expectedScene || count !== 301 || frames.length !== count || quality !== 92 || samples !== 128) throw Error("Invalid showroom manifest");
  if (useFront && !packed) throw Error("Missing front entry packs");
  if (packed) {
    const index = JSON.parse(readFileSync(packetDir + "index.json", "utf8"));
    if (index.scene !== scene || index.crf !== 19) throw Error("Stale showroom packs");
    for (let i = 2; i <= count; i += 6) {
      const name = String(i).padStart(3, "0") + ".bin";
      const packet = readFileSync(packetDir + name);
      if (createHash("sha256").update(packet).digest("hex") !== index.groups[name]) throw Error("Invalid packet " + name);
      let offset = 24;
      for (let k = 0; k < 6; k++) {
        const end = offset + packet.readUInt32LE(k * 4);
        const file = readFileSync(packetDir + String(i + k).padStart(3, "0") + ".h264");
        if (!file.equals(packet.subarray(offset, end))) throw Error("Mismatched seek frame " + (i + k));
        offset = end;
      }
      if (offset !== packet.length) throw Error("Incomplete packet " + name);
    }
  }
  for (const [i, frame] of frames.entries()) {
    if (frame.frame !== i + 1) throw Error("Invalid showroom order");
    const name = String(i + 1).padStart(3, "0");
    for (const size of ["hd", "small", "avc"]) {
      const file = size === "avc" ? avcDir + name + ".h264" : dir + size + "/" + name + ".webp";
      if (statSync(file).size !== frame[size + "Bytes"] ||
          createHash("sha256").update(readFileSync(file)).digest("hex") !== frame[size]) {
        throw Error("Invalid showroom frame " + file);
      }
    }
  }
}

const pagesExport = process.env.PAGES_EXPORT === "1";
/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(pagesExport ? { output: "export" } : {}),
  distDir: process.env.NEXT_BUILD_DIR || ".next",
  ...(process.env.LOW_MEMORY_BUILD === "1" ? { experimental: { cpus: 1 } } : {}),
  reactStrictMode: true,
  poweredByHeader: false,
  env: { NEXT_PUBLIC_STATIC_SITE: pagesExport ? "1" : "0",
    NEXT_PUBLIC_SHOWROOM_TAKE: complete ? take : "full-fd48e48297",
    NEXT_PUBLIC_PORTRAIT_FOLDER: portrait?.folder || "",
    NEXT_PUBLIC_PORTRAIT_WIDTHS: portrait?.levels.join(",") || "",
    NEXT_PUBLIC_SHOWROOM_MOBILE: mobile,
    NEXT_PUBLIC_SHOWROOM_PACKS: complete && packed ? packets : "" },
  async headers() {
    return ["full-fd48e48297", gallery, gallery + "-g6b", previous, previous + "-g6b",
      ...(take === atelier ? [front, packets, mobile] : []),
      ...(portrait ? [portrait.folder] : []),
      "collection-85f3aa82", "avc-fd48e48297-v1", "avc-fcfcfc7dfa-v1"].map(folder => ({
      source: `/showroom/${folder}/:path*`,
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    }));
  },
  images: {
    unoptimized: pagesExport,
    formats: ["image/avif", "image/webp"],
  },
};

export default function configure(phase) {
  if (complete && useFront && (phase === "phase-production-build" || phase === "phase-development-server")) {
    buildProgressivePackets(packetDir);
    if (mobile) buildMobilePackets(mobileDir, expectedScene);
  }
  if (pagesExport) {
    const { headers, ...config } = nextConfig;
    return config;
  }
  return nextConfig;
}
