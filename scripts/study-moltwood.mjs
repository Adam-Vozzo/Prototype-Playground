// Pose and terrain inspection. Controlled layouts stay in the local diagnostics folder.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';

const dir='moltwood.local/studies';
await mkdir(dir,{recursive:true});
const errors=[];
const browser=await chromium.launch({args:['--mute-audio']});
try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;});
  await p.goto(pathToFileURL('moltwood.local/capture.html').href+'?seed=71');
  await p.evaluate(()=>document.fonts.ready);
  const report=await p.evaluate(()=>{
    const {view:c,game:g}=window.moltwood, h=g.hero;
    const photos={};
    const set=(x,y)=>{
      h.x=x;h.y=y;
      c.camera.x=x;c.camera.y=y;
      c.advance(1/60);
    };
    const snap=(key,t=4.5)=>{
      c.time=t;c.frame();
      photos[key]=c.scene.toDataURL('image/png').split(',')[1];
    };
    const fox=g.beasts.find(b=>b.kind==='fox');
    const {land}=g, {terrain,zones}=land;
    const water=[];
    for(let y=160;y<1140;y+=4){
      for(let x=264;x<536;x+=4){
        const k=(x+y*420)/4;
        if (terrain[k]<-33&&zones[k]===1)water.push({x,y,d:terrain[k],score:Math.abs(y-620)*.2+terrain[k]});
      }
    }
    water.sort((a,b)=>a.score-b.score);
    const river=water[0]??land.sites[1];
    set(river.x,river.y);
    h.vx=121;h.face=1;h.swimming=true;h.aim={x:1,y:0};
    h.stride=2.6;
    g.bees=[{x:h.x+24,y:h.y-56,face:-1,carrying:true,meal:{kind:'moon'}},{x:h.x-55,y:h.y-20,face:1}];
    snap('brook');
    h.vx=0;h.vy=126;h.aim={x:0,y:1};h.stride=5.4;
    snap('turn');
    h.vy=0;h.swimming=false;g.bees=[];
    let dry;
    for(let y=172;y<350;y+=4)for(let x=428;x<1116;x+=4){
      const k=(x+y*420)/4;
      if(terrain[k]>8&&terrain[k]<14&&zones[k]===3)dry={x,y};
    }
    set((dry??land.sites[3]).x,(dry??land.sites[3]).y);
    snap('moonfen');
    set(river.x,river.y);
    g.winter=true;g.beasts=[];g.fruits=[];
    c.restart(g);snap('weir');
    const stag={...fox,id:++g.serial,kind:'stag',boss:true,mode:'warn',attack:'rush',
      x:h.x+94,y:h.y+22,target:{x:h.x-58,y:h.y-13},r:25,hp:346,max:346,face:-1,
      swimming:false,timer:.62,windup:.82,dx:-.975,dy:-.223};
    g.beasts=[stag];g.boss=stag;
    snap('warning');
    stag.timer=.09;snap('brace');
    stag.mode='rush';stag.timer=.2;snap('flight');
    return {photos,river,dry};
  });
  for(const [name,img] of Object.entries(report.photos))await writeFile(dir+'/'+name+'.png',Buffer.from(img,'base64'));
  console.log(report.river,report.dry,Object.keys(report.photos),errors);
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
