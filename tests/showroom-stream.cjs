// node --test tests/showroom-stream.cjs
// Exercise the actual browser stream parser on every published frame.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'src/components/cinematic/packetStream.ts'), 'utf8');
const exportsOfStream = {};
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
new Function('exports', compiled.outputText)(exportsOfStream);
const { readGroup } = exportsOfStream;
const folder = path.join(root, 'public/showroom/front-16a5cd8e79-g6b');
const file = (id, ext) => fs.readFileSync(path.join(folder, String(id).padStart(3,'0') + ext));

test('portrait packets preserve WebP order and reject a damaged file or wrong format', async () => {
  const image = fs.readFileSync(path.join(root,'public/showroom/front-16a5cd8e79/small/001.webp'));
  const header = Buffer.alloc(24);
  for (let i=0; i<6; i++) header.writeUInt32LE(image.length,4*i);
  const packet = Buffer.concat([header,...Array(6).fill(image)]);
  const indices = [];
  await readGroup(new Response(packet),(index,bytes)=>{
    assert(image.equals(bytes));
    indices.push(index);
  },undefined,undefined,'webp');
  assert.deepEqual(indices,[0,1,2,3,4,5]);
  await assert.rejects(readGroup(new Response(packet),()=>assert.fail('wrong packet type')));
  packet[28] ^= 1;
  await assert.rejects(readGroup(new Response(packet),()=>assert.fail('bad RIFF size'),undefined,undefined,'webp'));
});

test('720p delivery preserves the order of all 301 stops and every individual seek', async t => {
  const { packetIds, packetFrames, packetPath } = await import('../src/components/cinematic/tourPackets.mjs');
  const { buildMobilePackets } = await import('../scripts/showroom-packets.mjs');
  const mobile = path.join(root, 'public/showroom/front-16a5cd8e79-720-v1');
  const manifest = require('../public/showroom/front-16a5cd8e79/manifest.json');
  const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'tour-mobile-'));
  t.after(() => fs.rmSync(tmp,{recursive:true,force:true}));
  const name = i => String(i).padStart(3,'0');
  const seen = new Set();
  for (const i of packetIds) {
    const bin = name(i)+'.bin';
    fs.copyFileSync(path.join(mobile,bin),path.join(tmp,bin));
  }
  fs.copyFileSync(path.join(mobile,'index.json'),path.join(tmp,'index.json'));
  buildMobilePackets(tmp, manifest.scene);
  for (const frame of manifest.frames) {
    const webp = fs.readFileSync(path.join(root,'public/showroom/front-16a5cd8e79/small',name(frame.frame)+'.webp'));
    assert.equal(require('node:crypto').createHash('sha256').update(webp).digest('hex'),frame.small);
    assert.equal(webp.toString('ascii',12,16),'VP8 ');
    assert.deepEqual([webp.readUInt16LE(26),webp.readUInt16LE(28)],[1280,720]);
  }
  seen.add(1);
  for(const id of packetIds){
    const bin = fs.readFileSync(path.join(tmp,id<14?'':packetPath,name(id)+'.bin'));
    await readGroup(new Response(bin), (k,bytes)=>{
      const frame = packetFrames(id)[k];
      assert(fs.readFileSync(path.join(tmp,name(frame)+'.h264')).equals(bytes));
      assert(!seen.has(frame));
      seen.add(frame);
    });
  }
  assert.equal(seen.size,301);
});

test('progressive delivery preserves every original frame and its exact seek index', async t => {
  const { packetIds, packetFrames, packetFor, packetPath } = await import('../src/components/cinematic/tourPackets.mjs');
  const {buildProgressivePackets} = await import('../scripts/showroom-packets.mjs');
  const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'tour-test-'));
  t.after(() => fs.rmSync(tmp,{recursive:true,force:true}));
  for(let i=14;i<=301;i++) {
    const name=String(i).padStart(3,'0')+'.h264';
    fs.copyFileSync(path.join(folder,name),path.join(tmp,name));
  }
  buildProgressivePackets(tmp);
  const seen = [1];
  for (const id of packetIds) {
    const packet = id < 14 ? file(id,'.bin') :
      fs.readFileSync(path.join(tmp, packetPath, String(id).padStart(3,'0')+'.bin'));
    await readGroup(new Response(packet), (k, bytes) => {
      const pose=packetFrames(id)[k];
      assert.equal(packetFor[pose],id);
      assert(file(pose,'.h264').equals(bytes));
      seen.push(pose);
    });
    if (seen.length===31) {
      const initial=seen.slice().sort((a,b)=>a-b);
      assert.equal(initial.at(-1),301);
      assert(initial.slice(1).every((i,k)=>i-initial[k]<=16));
    }
  }
  assert.deepEqual(seen.sort((a,b)=>a-b),Array.from({length:301},(_,i)=>i+1));
});

test('each complete picture is available before the rest of the packet', async () => {
  const group = file(2,'.bin');
  let emitted = 0;
  let send;
  const pipe = new ReadableStream({start(controller) { send = controller; }});
  const end = 24 + group.readUInt32LE(0);
  const result = readGroup(new Response(pipe), i => assert.equal(i,emitted++));
  send.enqueue(group.subarray(0, end - 1));
  await new Promise(setImmediate);
  assert.equal(emitted, 0);
  send.enqueue(group.subarray(end - 1, end));
  await new Promise(setImmediate);
  assert.equal(emitted, 1);
  send.enqueue(group.subarray(end));
  send.close();
  await result;
  assert.equal(emitted, 6);
});

test('partial bytes count as progress and a stalled stream can be cancelled', async () => {
  const stop = new AbortController();
  let progress = 0, cancelled = false;
  const body = new ReadableStream({
    start(controller) { controller.enqueue(file(2,'.bin').subarray(0, 64)); },
    cancel() { cancelled = true; },
  });
  const pending = readGroup(new Response(body), () => assert.fail('partial frame'),
    () => progress++, stop.signal);
  await new Promise(setImmediate);
  assert.equal(progress, 1);
  stop.abort();
  await assert.rejects(pending);
  assert(cancelled);
});

test('all 300 motion frames match the original bytes despite split headers and payloads', async () => {
  let expected = 2;
  for (let id = 2; id <= 296; id += 6) {
    const group = file(id,'.bin');
    const stream = new ReadableStream({
      start(controller) {
        for (let offset = 0, n = 1; offset < group.length; n = Math.min(32003, n * 3)) {
          controller.enqueue(group.subarray(offset, offset + n));
          offset += n;
        }
        controller.close();
      },
    });
    await readGroup(new Response(stream), (i, data) => {
      assert.equal(id+i, expected);
      assert(file(expected++,'.h264').equals(data));
    });
  }
  assert.equal(expected, 302);
});

test('damaged, short, and oversized groups fail without trusting length fields', async () => {
  const group = file(2,'.bin');
  for (const body of [group.subarray(0,13), group.subarray(0,-1), Buffer.alloc(24,255),
                      Buffer.concat([group, Buffer.alloc(1)])]) {
    await assert.rejects(readGroup(new Response(body), () => {}));
  }
});
