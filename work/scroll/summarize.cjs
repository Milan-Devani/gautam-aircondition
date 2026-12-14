const fs = require("node:fs");
const root=__dirname+"/logs/";
const read = name => fs.existsSync(root+name+".json") && JSON.parse(fs.readFileSync(root+name+".json","utf8"));
const summary={};
for (const name of ["before","release","playback","final","final-standard","site","site-standard","site-pace"]){
 const profile=read(name);
 if(!profile)continue;
 const input={};
 for(const device of ["desktop","mobile","tablet","slow"])for(const cache of ["cold","warm"]){
   const data=read(name+"-"+device+"-"+cache);
   if(!data) continue;
   const {summary:r,stats:s,perf}=data;
   input[device+"-"+cache]={...r,eventTiming:s.events,widths:[...new Set(s.samples.map(v=>+v[4]))],cpu:Object.fromEntries(perf.metrics.filter(m=>["TaskDuration","ScriptDuration","ThreadTime","LayoutDuration"].includes(m.name)).map(m=>[m.name,m.value]))};
 }
 const lh=read("lh-"+name), a=lh?.audits;
 const light=a && Object.fromEntries(["first-contentful-paint","largest-contentful-paint","total-blocking-time","speed-index","cumulative-layout-shift"].map(k=>[k,a[k].numericValue]));
 if(light)for(const category of ["performance","accessibility"]) light[category]=lh.categories[category].score;
 summary[name]={light,input,profile:profile.map(r=>({cache:r.cache,initial:r.info,decodedMiB:r.stats.peak/1048576,longTasks:r.stats.long.length,transfer:r.stats.network.reduce((n,v)=>n+v[1],0),errors:r.errors,
  // profile.cjs includes the initial draw in its raw changes array.
  runs:r.runs.map(({brief:b})=>({type:b.type,callbackHz:b.hz,ms95:b.p95,displayedChanges:Math.max(0,b.changes-1),uniqueFrames:b.unique,missedRefreshes:b.missed,lagFrames95:b.lag95,worstPauseMs:b.worstPause,heap:b.maxHeap}))
 }))};
}
summary.sharpness=read("sharpness");
summary.wheel={};
for(const name of ["previous","final","final-standard","site","site-standard"]){
 const measurement=read("wheel-"+name);
 if(measurement)summary.wheel[name]={version:measurement.version,errors:measurement.errors,
   samples:measurement.samples.map(({events,draws,scroll,...sample})=>({...sample,
     widths:[...new Set(draws.map(d=>d[2]))],positions:draws.map(d=>d[1])}))};
}
summary.frameTrace=read("trace");
summary.interactions=read("interactions");
const verification=read("full-verification");
if(verification)summary.verification={errors:verification.errors,inspector:verification.inspector,
  pages:verification.pages.map(({mode,dims,measurements})=>({mode,dims,stops:measurements?.length}))};
fs.writeFileSync(root+"measurements.json",JSON.stringify(summary,null,2));
