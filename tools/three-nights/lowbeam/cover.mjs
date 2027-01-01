// Photograph the existing car with the game's focus and HDR pipeline. The
// console variant uses the same in-camera coordinates as a road export.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const out='lowbeam.local/'+(process.argv[2]||'covers');
const select=Number(process.argv[3])||0;
const frames=[
 // station, horizontal angle, elevation, distance, lens, centre x/y/z, sensor shift, light, roll
 [3997, 1.015, .158, 2.54,57,.73,.69,2.03,-.162,-.45,-3],
 [3997, .74, .26, 2.36,53,.57,.745,2.11,.05,-.625,-5],
 [3997, -1.16, .2, 3.23,50,-.77,.69,2.05,.16,-.6,-2],
 [1778, .615, .33, 2.12,61,.64,.735,2.11,-.09,-.35,2],
 [1778, 1.42, .08, 3.44,48,.86,.67,2.01,.25,-.25,5],
 [3983, 2.28, .252, 2.82,57,.66,.58,-1.965,-.22,-.29,-5],
 [2984, 2.64, .197, 2.82,51,.56,.55,-1.98,-.105,-.3,3],
 [2956, -1.07, .15, 3.16,53,-.76,.73,2.06,.146,-.3,2],
 [1369, 1.072, .525, 3.49,65,.68,.79,1.71,-.05,-.51,-6],
 [3997,-.79,.095,3.12,51,-.65,.66,2.056,.18,-.38,1],
 [5804, .68,.054,3.31,60,.57,.621,2.016,-.09,-.49,-1],
 [2992, -2.245,.126,3.77,49,-.82,.47,-1.49,.15,-.42,-2]
];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(pathToFileURL('lowbeam.local/studio/index.html').href);
 await page.waitForFunction(()=>!!window.__lowbeam);
 await page.evaluate(()=>{
   const g=window.__lowbeam;
   g.opt.quality=2;g.opt.wet=.82;
   g.launch('cruise');
   g.invoke('photo');
 });
 for(const [index,params] of frames.entries()){
   if(select&&select!==index+1)continue;
   const data=await page.evaluate(([s,yaw,pitch,range,focal,subjectX,subjectY,subjectZ,panX,ev,roll])=>{
     const g=window.__lowbeam,d=g.drive(),a=g.photo();
     g.jump(s,-1.2);d.clock=1.75;
     a.set('Tail',d);
     Object.assign(a,{yaw,pitch,range,focal,subjectX,subjectY,subjectZ,panX,ev,roll,grain:.49,aperture:1.8});
     g.world.render(d,0,false,false,undefined,false,a);
     const src=g.world.renderer.domElement;
     const c=document.createElement('canvas');c.width=1440;c.height=810;
     const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(src,0,0,c.width,c.height);
     return c.toDataURL('image/webp',.88).split(',')[1];
   },params);
   const img=Buffer.from(data,'base64');
   await writeFile(out+'/'+(index+1)+'.webp',img);
   if(select)await writeFile('src/prototypes/lowbeam/contact.webp',img);
   console.log(index+1,img.length);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
