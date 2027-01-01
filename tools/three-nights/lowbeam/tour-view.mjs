import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
const out='lowbeam.local/'+(process.argv[2]||'floor');
await mkdir(out,{recursive:true});
const poses=[
 ['enter',3.15,4.22,-.637,-.169],['front',-2.45,-4.5,2.6,-.144],['rim',2,-1.25,-1.56,-.26,.74],
 ['engine',1.37,-6.8,0,-.18],['ramp',-6.943,-7.62,-.575,-.053],['inbound',-14.05,-19,2.42,-.03],['crew',-2.84,7.5,3.12,-.08],
 ['body',-6,-2.53,-1.64,-.14],['rubber',-6.19,2.1,-1.86,-.12],
 ['cans',.37,7.23,3.25,-.185],['quay',5.88,7.054,3.171,-.02],
 ['ship',5.12,14.107,2.95,.042],['cargo',4.3,16.45,1.48,-.03],['shore',6.6,16.52,-1.688,-.104],
 ['room',5.1,13.3,-.078,.022],['highway',7.53,16.94,.062,.242],
 ['ceiling',-.16,-4.2,2.96,.46],['fan',6.1,-2.166,1.63,.056],['far',-22.05,-28.6,2.39,.075],
];
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
try{
 const errors=[],measure=[];
 const page=await browser.newPage({viewport:{width:1152,height:648}});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,450));});
 await page.goto(pathToFileURL('lowbeam.local/studio/index.html').href+'?preload');
 await page.waitForFunction(()=>window.__lowbeam&&!document.querySelector('.lb-inlet'),null,{timeout:45000});
 await page.evaluate(async()=>{const w=window.__lowbeam.world;await w.prepareBay();});
 for(const pose of poses){
   const {data,position,calls,triangles}=await page.evaluate(([_,x,z,yaw,pitch,eye=1.61])=>{
     const g=window.__lowbeam,w=g.world;
     const target={x,z,eye,yaw,pitch,roll:0,fov:59,odometer:0};
     w.floor.resolve(target,g.profile.car);
     w.explore(g.drive(),.033,target);
     const {calls,triangles}=w.renderer.info.render;
     return {data:w.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1],position:[target.x,target.z],calls,triangles};
   },pose);
   await writeFile(out+'/'+pose[0]+'.jpg',Buffer.from(data,'base64'));
   measure.push({name:pose[0],position,calls,triangles});
 }
 await writeFile(out+'/result.json',JSON.stringify({measure,errors},null,2));
 assert.deepEqual(errors,[]);
 console.log(poses.length,'sight lines',measure[0]);
}finally{await browser.close();}
