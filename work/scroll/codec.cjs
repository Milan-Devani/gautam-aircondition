const {chromium}=require(process.env.PLAYWRIGHT_CORE);
(async()=>{const browser=await chromium.launch({channel:process.argv[2],headless:true});
 try{
 const page=await browser.newPage();
 await page.goto("http://127.0.0.1:3000/images/brand/gautam-official.png");
 console.log(await page.evaluate(async()=>{
 let gl=document.createElement("canvas").getContext("webgl2");
 const gpu=gl&&gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL);
 const result={gpu, video:{}};
 for(const codec of ["avc1.640028","vp09.00.41.08"]){
 try{result.video[codec]=await VideoDecoder.isConfigSupported({codec,codedWidth:1920,codedHeight:1080,hardwareAcceleration:"prefer-hardware"})}catch{}
 }
 const list=await Promise.all(Array.from({length:16},(_,i)=>fetch("/showroom/full-fd48e48297/hd/"+String(i+2).padStart(3,"0")+".webp").then(r=>r.arrayBuffer())));
 const c=document.createElement("canvas");c.width=1920;c.height=1080;
 const ctx=c.getContext("2d",{alpha:false});
 for(const method of ["bitmap","imgDecoder"]){
 for(const count of [1,2,3,4]){
 const a=performance.now();let durations=[];
 await Promise.all(Array.from({length:count},async(_,j)=>{
 for(let i=j;i<32;i+=count){
 const start=performance.now();let frame,decoder;
 if(method==="bitmap")frame=await createImageBitmap(new Blob([list[i%16]],{type:"image/webp"}));
 else {decoder=new ImageDecoder({data:list[i%16],type:"image/webp"});frame=(await decoder.decode()).image}
 ctx.drawImage(frame,0,0);frame.close();decoder?.close();
 durations.push(performance.now()-start);
 }
 }))
 result[method+count]=[Math.round(32000/(performance.now()-a)),Math.round(durations.sort((a,b)=>a-b)[27])];
 }}
 return result;
 }))
 }finally{await browser.close()}
})()
