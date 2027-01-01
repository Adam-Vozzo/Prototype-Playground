// Walk the light baker's scene in Node. This test has no DOM or GL.
import {strict as assert} from 'node:assert';
import {mkdir,writeFile} from 'node:fs/promises';
import {model} from '../../../src/prototypes/lowbeam/workshop/hall.ts';
import {Floor,Walker} from '../../../src/prototypes/lowbeam/on-foot/path.ts';
const out='lowbeam.local/'+(process.argv[2]||'walk-map');
await mkdir(out,{recursive:true});
const {faces}=model();
const started=performance.now(),path=new Floor(faces);
console.log(faces.length,'faces',Math.round(performance.now()-started),'ms');
const cells=4,width=37*cells,height=51*cells;
const grid=Array.from({length:height},(_,i)=>Array.from({length:width},(_,j)=>{
   const x=(j+.5)/cells-26,z=(i+.5)/cells-30,p={x,z};
   path.resolve(p,0);
   return Math.hypot(p.x-x,p.z-z)>.001?'#':' ';
}));
const cell=(x,z)=>[Math.floor((x+26)*cells),Math.floor((z+30)*cells)];
const q=[cell(3.15,4.22)],seen=(x,z)=>{const [j,i]=cell(x,z);return grid[i]?.[j]==='.';};
for(let at=0;at<q.length;at++){
  const [u,v]=q[at];
  for(const [x,y] of [[u+1,v],[u-1,v],[u,v+1],[u,v-1]]){
    if(grid[y]?.[x]!==' ')continue;grid[y][x]='.';q.push([x,y]);
  }
}
await writeFile(out+'/map.txt',grid.map(row=>row.join('')).join('\n'));
console.log('Accessible',q.length/cells**2,'square metres');
for(const [x,z] of [[0,4],[-3,0],[1.5,-8],[.1,8.3],[-6.75,-10],[5.5,13],[6,18.8],[-21,-28]])assert.ok(seen(x,z),'Disconnected at '+x+', '+z);
for(const [x,z] of [[0,.8],[10.5,1],[-6,-12],[4,20.3],[-16,-17]])assert.ok(!seen(x,z),'Unexpected access at '+x+', '+z);
const still={side:0,forward:1,turn:0,look:0,quick:true};
let rng=44161;
const random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
const t=performance.now();
for(let k=0;k<600;k++){
 const p=new Walker();
 p.yaw=random()*Math.PI*2;
 for(let i=0;i<220;i++){
   const old=[p.x,p.z];
   p.stepOn(path,k%3,{...still,turn:Math.sin(k*.26+i*.05)*.47},.1,1,1.78);
   assert.ok(Number.isFinite(p.x+p.z));
   assert.ok(p.z<19.48&&p.z>-29.6&&p.x<9.94&&p.x>-25,p.x+', '+p.z);
   if(p.z>10)assert.ok(p.x>.68);
   else if(p.z> -10)assert.ok(p.x>-10);
   else assert.ok(Math.abs(p.x+6.82-(p.z+10)*Math.tan(.674))<2.59);
   assert.ok(Math.abs(p.z)>1.78||Math.abs(p.x)>1.13);
   assert.ok(p.speed<4.7,JSON.stringify({k,i,old,p}));
 }
}
console.log('132000 ten-Hz movement steps',Math.round(performance.now()-t),'ms');
