// Combine browser traces without equating requestAnimationFrame rate with new pictures.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const tag = process.argv[2] || "release";
if (!/^[a-z0-9-]+$/.test(tag)) throw Error("Bad report name");
const folder = path.resolve(__dirname,"../work/scroll/logs");
const read = name => JSON.parse(fs.readFileSync(path.join(folder,name+".json"),"utf8"));
const mb = bytes => +(bytes / 1048576).toFixed(1);
const failures = [];
const profiles = read(tag).map(({cache,info,runs,stats,errors})=>{
  const normal = runs.find(r=>r.brief.type==="normal");
  const p=normal.brief;
  // The first sample is the starting image. There are at most 600 changes
  // over this ten-second traversal from 1 to 301 and back.
  const changes = normal.vals.filter((v,i,all)=>i && v[0]<=10000 && v[2]!==all[i-1][2]).length;
  const avg = a=>a.length?+(a.reduce((n,x)=>n+x,0)/a.length).toFixed(2):null;
  if(errors.length || info.canvas[0]!==1920 || runs.some(r=>r.brief.settled!==1))
    failures.push(cache+" drawing or seek");
  if(changes<570 || p.hz<58 || p.lag95>2 || p.worstPause>100)
    failures.push(cache+" pacing");
  return {cache,newPicturesPerSecond:changes/10,callbacksPerSecond:p.hz,estimatedMisses:p.missed,
    interval95:p.p95,lag95:p.lag95,maxGapMs:p.worstPause,drawMs:avg(stats.draw),decodeMs:avg(stats.decode),
    peakJsMiB:mb(p.maxHeap),peakDecodedRgbaEstimateMiB:mb(stats.peak),
    transferMiB:mb(stats.network.reduce((sum,r)=>sum+r[1],0)),allRuns:runs.map(r=>r.brief),errors};
});
assert.deepEqual(profiles.map(p=>p.cache),["cold","warm"]);
const wheel=read("wheel-"+tag);
if(wheel.errors.length || wheel.samples.length!==14 ||
   wheel.samples.some(sample=>sample.final!==sample.target || !sample.changes))failures.push("wheel");
const inputs=[];
for(const device of ["desktop","mobile","tablet","slow"]) {
  for(const cache of ["cold","warm"]) {
    if((device==="slow" || device==="tablet") && cache==="warm")continue;
    const {summary}=read([tag,device,cache].join("-"));
    if(summary.errors.length || summary.brief.some(s=>!s.settled))failures.push(device+" "+cache);
    inputs.push(summary);
  }
}
const sharp=read(tag+"-sharp");
assert.equal(sharp.length,3);
for(const p of sharp) assert(p.held.every(v=>v.samePixels));
const report={tag,failures,profiles,inputs,wheel:wheel.samples.map(({cache,name,firstMs,tailMs,maxGapMs,changes})=>
  ({cache,name,firstMs,tailMs,maxGapMs,changes})),sharpness:sharp.map(p=>[p.mode,p.held.length])};
fs.writeFileSync(path.join(folder,tag+"-summary.json"),JSON.stringify(report,null,2));
console.table(profiles.map(({cache,newPicturesPerSecond,callbacksPerSecond,lag95,maxGapMs,peakJsMiB})=>
  ({cache,newPicturesPerSecond,callbacksPerSecond,lag95,maxGapMs,peakJsMiB})));
if(failures.length) throw Error("Inspect browser measurements before switching. "+failures.join(", "));
