// Build-time recovery when Next 14 cannot parse the remote font response.
// Read only the fonts that the existing local production build already uses.
const fs = require("node:fs");
const path = require("node:path");
const dir = path.resolve(".next-gallery/static");
const groups = new Map();
for (const file of fs.readdirSync(path.join(dir,"css")).filter(f=>f.endsWith(".css"))) {
  const css=fs.readFileSync(path.join(dir,"css",file),"utf8");
  for(const [,rules] of css.matchAll(/@font-face\{([^}]+)\}/g)) {
    const family = /font-family:__(Syne|Onest|JetBrains_Mono)_[a-z0-9]+/.exec(rules)?.[1]?.replaceAll("_"," ");
    const font = /url\(\/_next\/static\/media\/([a-z0-9.-]+\.woff2)\)/.exec(rules)?.[1];
    if (!family || !font) continue;
    const absolute = path.resolve(dir,"media",font).replace(/^[a-z]:/i,"").replaceAll("\\","/");
    if (fs.readFileSync(absolute).toString("ascii",0,4)!=="wOF2")throw Error(font);
    const declaration = rules.replace(/font-family:[^;]+/,"font-family: '"+family+"'")
      .replace("src:url(/_next/static/media/"+font+")","src: url("+absolute+")");
    const subset = font.includes("-s.p.") ? "latin" : "extra";
    groups.set(family,(groups.get(family)||"")+"/* "+subset+" */\n@font-face {"+declaration+"}\n");
  }
}
if(groups.size!==3)throw Error("Incomplete local font cache");
module.exports = new Proxy({}, {get(_,key){
  if(typeof key!=="string" || !key.startsWith("https://fonts.googleapis.com/"))return;
  const family=new URL(key).searchParams.get("family").split(":")[0];
  return groups.get(family);
}});
