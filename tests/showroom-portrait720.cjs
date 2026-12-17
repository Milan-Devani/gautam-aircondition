// Run against the complete release before publishing; never accept a draft.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const os=require('node:os');
const root=path.resolve(__dirname,'../public/showroom');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
test('the complete portrait release contains 301 ordered, full 720p frames',async()=>{
  const {portraitRelease}=await import('../scripts/portrait-release.mjs');
  const release=portraitRelease(root);
  assert(release?.folder.startsWith('portrait-mobile720-'));
  assert.deepEqual(release.levels,[720]);
  const manifest=JSON.parse(fs.readFileSync(path.join(root,release.folder,'manifest.json')));
  assert.equal(manifest.samples,128);
  assert.equal(manifest.quality,92);
  assert.equal(manifest.frames.length,301);
  const seen=new Set([1]);
  for(let i=2;i<=301;i+=6){
    const packet=fs.readFileSync(path.join(root,release.folder,'720',String(i).padStart(3,'0')+'.bin'));
    let offset=24;
    for(let k=0;k<6;k++){
      const end=offset+packet.readUInt32LE(k*4);
      const frame=manifest.frames[i+k-1];
      assert.equal(hash(packet.subarray(offset,end)),frame.tiers['720'][1]);
      seen.add(i+k);
      offset=end;
    }
    assert.equal(offset,packet.length);
  }
  assert.equal(seen.size,301);
});
test('the publisher refuses a missing final frame rather than replacing the old animation',async t=>{
  const {portraitRelease}=await import('../scripts/portrait-release.mjs');
  const index=JSON.parse(fs.readFileSync(path.join(root,'portrait-mobile720.json')));
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'gautam-portrait-check-'));
  t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
  fs.copyFileSync(path.join(root,'portrait-mobile720.json'),path.join(temp,'portrait-mobile720.json'));
  fs.cpSync(path.join(root,index.folder),path.join(temp,index.folder),{recursive:true});
  fs.unlinkSync(path.join(temp,index.folder,'720/301.webp'));
  assert.throws(()=>portraitRelease(temp));
});
test('desktop resolution, all 301 frames and their bytes remain unchanged',()=>{
  const manifestPath=path.join(root,'front-16a5cd8e79/manifest.json');
  const manifest=JSON.parse(fs.readFileSync(manifestPath));
  assert.equal(manifest.width,1920);
  assert.equal(manifest.height,1080);
  assert.equal(manifest.count,301);
  assert.equal(manifest.scene,'16a5cd8e7933757a25e8e2e8e9ed3e5a84ef50d713683e3095a9e260d9f9bfbe');
  for(let i=1;i<=301;i++){
    const row=manifest.frames[i-1];
    assert.equal(row.frame,i);
    const image=fs.readFileSync(path.join(path.dirname(manifestPath),'hd',String(i).padStart(3,'0')+'.webp'));
    assert.equal(hash(image),row.hd);
  }
});
