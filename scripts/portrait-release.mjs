import {readFileSync,existsSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {join} from "node:path";

const hash = bytes => createHash("sha256").update(bytes).digest("hex");

// A release is opt-in and atomic. The public site never selects a partial
// render or an engineering draft, even if an interrupted folder is present.
export function portraitRelease(root, preview = false) {
  const profile = preview ? "draft" : existsSync(join(root, "portrait-mobile720.json")) ? "mobile720" : "master";
  const index = join(root, "portrait-" + profile + ".json");
  if (!existsSync(index)) {
    if (preview) throw Error("Generate the complete portrait draft before benchmarking");
    return null;
  }
  const {folder, sha256} = JSON.parse(readFileSync(index, "utf8"));
  if (!new RegExp("^portrait-" + profile + "-[a-f0-9]{16}$").test(folder)) throw Error("Bad portrait release");
  const bytes = readFileSync(join(root, folder, "manifest.json"));
  if (hash(bytes) !== sha256) throw Error("Portrait manifest mismatch");
  const spec = JSON.parse(bytes);
  const levels = preview ? [360] : profile === "mobile720" ? [720] : [360,540,720,900,1080];
  if (spec.count !== 301 || spec.frames.length !== 301 || spec.folder !== folder ||
      spec.width !== levels.at(-1) || spec.height !== spec.width*16/9 || spec.quality !== 92 ||
      (!preview && spec.samples !== 128) || JSON.stringify(levels) !== JSON.stringify(spec.levels))
    throw Error("Invalid portrait master");
  spec.frames.forEach(({index, tiers}, i) => {
    if (index !== i+1) throw Error("Incorrect portrait order");
    for (const w of levels) {
      const file = readFileSync(join(root, folder, String(w), String(index).padStart(3, "0")+".webp"));
      if (file.length !== tiers[w][0] || hash(file) !== tiers[w][1] ||
          file.toString("ascii",12,16) !== "VP8 " || file.readUInt16LE(26) !== w ||
          file.readUInt16LE(28) !== w*16/9) throw Error("Corrupt portrait frame " + index);
    }
  });
  // Six original WebPs per HTTP response. Keep individual URLs for slow
  // links, the responsive poster and browsers without stream support.
  for (const width of levels) {
    const name = n => join(root,folder,String(width),String(n).padStart(3,"0"));
    for(let n=2;n<=301;n+=6){
      const header=Buffer.alloc(24);
      const images=Array.from({length:6},(_,k)=>{
        const data=readFileSync(name(n+k)+".webp");
        header.writeUInt32LE(data.length,4*k);
        return data;
      });
      const target=name(n)+".bin";
      const packet=Buffer.concat([header,...images]);
      if(!existsSync(target)||!readFileSync(target).equals(packet))writeFileSync(target,packet);
    }
  }
  return {folder, levels};
}
