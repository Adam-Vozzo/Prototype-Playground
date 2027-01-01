// Run on the shared loopback Vite port. All samples and shaders are local.
import {chromium} from 'playwright';
import {mkdir,writeFile,stat,copyFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
import {execFileSync} from 'node:child_process';
const out='lowbeam.local/probes',source='src/prototypes/lowbeam/';
await mkdir(out,{recursive:true});
const root=process.env.LOWBEAM_URL||'http://127.0.0.1:5273/';
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
let lights;
try{
 const p=await browser.newPage({viewport:{width:128,height:128}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180));});
 await p.route('**/bake-road.html',route=>route.fulfill({contentType:'text/html',body:'<title>Road lighting</title><link rel="icon" href="data:,">'}));
 await p.goto(root+'bake-road.html');
 lights=await p.evaluate(async()=>{const module=await import('/src/prototypes/lowbeam/radiance.ts');return module.bake()});
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
for(const [key,result] of Object.entries(lights)){
 const {size,levels}=result;
 assert.equal(size,256);assert.equal(levels,6);
 for(const [field,h] of [['packed',4],['small',2]]){
   const data=Buffer.from(result[field],'base64');
   const file=out+'/'+key+'-'+field;
   assert.equal(data.length,size*size*6*h*3);
   await writeFile(file+'.rgb',data);
   execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','1','-f','rawvideo','-pix_fmt','rgb24','-s',size*6+'x'+size*h,'-i',file+'.rgb','-frames:v','1','-c:v','libwebp','-lossless','1','-compression_level','5','-threads','1',file+'.webp'],{windowsHide:true});
   const recovered=execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-threads','1','-i',file+'.webp','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],{windowsHide:true,maxBuffer:8000000});
   assert.ok(data.equals(recovered),'Readback mismatch');
   console.log(file,(await stat(file+'.webp')).size);
   if(process.argv.includes('--'+field))await copyFile(file+'.webp',source+key+'.webp');
 }
}
