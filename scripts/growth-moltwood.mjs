// Compare every rank I and II in the same pose. Check the outermost row and column of
// moving sprites for clipping. This diagnostic sheet is independent of the art library.
import { chromium } from 'playwright';
import { build } from 'vite';
import { allParts } from '../src/prototypes/moltwood/traits.ts';
import { writeFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
const bundle=await build({
  configFile:false,publicDir:false,logLevel:'warn',
  build:{write:false,target:'es2022',lib:{entry:'scripts/atlas-moltwood.mjs',formats:['iife'],name:'animals'}},
});
const data=(Array.isArray(bundle)?bundle[0]:bundle).output.find(f=>f.type==='chunk');
const browser=await chromium.launch({args:['--mute-audio']});
try{
  const p=await browser.newPage();
  await p.addScriptTag({content:data.code});
  const report=await p.evaluate(allParts=>{
    const {portrait,rye,creature,beeSprite,cometwing,food,kitSprite,lampSprite,wickSprite,crest,waveSprite,sparkSprite}=window.animals;
    const blankBuild=()=>Object.fromEntries(allParts.map(k=>[k,0]));
    const sheet=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
    const paint=(ctx,im,x,y,_,offset)=>ctx.drawImage(im,x-im.width/2,y-im.height+offset);
    const rows=Math.ceil(allParts.length/6)*52;
    const canvas=sheet(744,rows+245),c=canvas.getContext('2d');
    c.fillStyle='#76495e';c.fillRect(0,0,canvas.width,canvas.height);
    const data=art=>art.getContext('2d').getImageData(0,0,art.width,art.height).data;
    const clips={},diff={};
    const check=(key,art)=>{
      const w=art.width,h=art.height,p=data(art);
      for(let i=3;i<p.length;i+=4){
        const x=(i>>2)%w,y=(i>>2)/w|0;
        if(p[i]&&(!x||x===w-1||!y||y===h-1)) {
          clips[key]??={count:0,x,y};
          clips[key].count++;break;
        }
      }
    };
    const full=blankBuild();
    for(const [i,name] of allParts.entries()){
      full[name]=2;
      if(i>=12)check('badge'+name,window.animals.badge(name));
      let prior;
      const x=i%6*124,y=(i/6|0)*52;
      for(const k of [1,2]){
        const parts={...blankBuild(),[name]:k};
        const icon=portrait({...parts,[name]:k-1},name,1);
        c.fillStyle=k===1?'#feefb6':'#94d6b2';
        c.fillRect(x+(k-1)*61,y,61,50);
        c.drawImage(icon,x+(k-1)*61,y+1);
        const pixels=data(icon);
        if(prior){
          let n=0;
          for(let j=0;j<pixels.length;j+=4)if(pixels[j]!==prior[j]||pixels[j+1]!==prior[j+1]||pixels[j+2]!==prior[j+2]||pixels[j+3]!==prior[j+3])n++;
          diff[name]=n;
        }
        prior=pixels;
        for(let pose=0;pose<8;pose++)for(const bearing of ['across','south','uphill','north','downhill']){
          check(name+k,rye(parts,pose,true,pose%2===1,false,false,bearing,pose%4===0));
        }
      }
    }
    const builds=[{horn:2,tail:2,tongue:2,sail:2,hood:2},{fin:2,glow:2,whisker:2,moth:2,crown:2},
      {shell:2,thorn:2,sail:2,crown:2,hood:2},{thread:2,snout:2,heel:2,scale:2},full];
    for(const [j,part] of builds.entries()){
      const y=rows+j*49;
      c.fillStyle=j===3?'#519fa8':j%2?'#79b36e':'#96cb79';c.fillRect(0,y,744,48);
      for(let i=0;i<12;i++){
        const bearing=['across','uphill','north','downhill','south','across'][i%6];
        const art=rye({...blankBuild(),...part},i%8,true,i>5,false,false,bearing);
        check('stack'+j,art);paint(c,art,31+i*62,y+40,1,6);
      }
    }
    const out=sheet(canvas.width*2,canvas.height*2),o=out.getContext('2d');
    o.imageSmoothingEnabled=false;
    o.drawImage(canvas,0,0,out.width,out.height);
    const poses=sheet(8*92,6*71),ctx=poses.getContext('2d');
    const sequences={fox:[1,2,3,4,5,6,7,8],newt:[0,1,2,3,4,5,6,7],spitter:[0,1,2,3,8,0,0,0],hare:[1,2,3,4,5,6,7,8],owl:[0,1,2,3,0,0,0,0],toad:[0,1,2,3,4,5,4,2]};
    let row=0;
    for (const [kind,frames] of Object.entries(sequences)){
      for(const [i,f] of frames.entries()){
        const x=i*92,y=row*71;
        ctx.fillStyle=row%2?'#70b499':'#b2d975';ctx.fillRect(x,y,90,70);
        const frame=creature(kind,kind==='hare'?i:f&&kind!=='newt'?0:i,f>0&&f!==8&&kind!=='hare',false,f);
        check(kind+f,frame);
        paint(ctx,frame,x+45,y+63,1,6);
      }
      row++;
    }
    const native=sheet(poses.width*2,poses.height*2),a=native.getContext('2d');
    a.imageSmoothingEnabled=false;
    a.drawImage(poses,0,0,native.width,native.height);
    const winter=sheet(660,497),w=winter.getContext('2d');
    w.fillStyle='#95bbd4';w.fillRect(0,0,winter.width,winter.height);
    for(let i=0;i<12;i++){
      const x=(i%4)*165,y=Math.floor(i/4)*125;
      const frame=creature('stag',0,i>0&&i<11,i===11,i===11?0:i);
      check('stag'+i,frame);
      paint(w,frame,x+77,y+116,1,6);
      w.fillStyle='#e7fafd';w.fillRect(x+1,y+117,163,6);
    }
    w.fillStyle='#4a936b';w.fillRect(0,375,660,122);
    for(let i=0;i<8;i++) {
      const phase=i%4;
      const bee=beeSprite(phase,i>=4);
      check('bee'+i,bee);
      if(i>=4)paint(w,food(['moon','plum','sun','pear'][phase]),425+phase*62,479,1,4);
      paint(w,bee,430+phase*62,i<4?414:464,1,7);
    }
    for(let i=0;i<12;i++) {
      const wing=cometwing(i%6,i<6?0:1);
      check('comet'+i,wing);
      paint(w,wing,33+i%6*67,i<6?416:476,1,17);
    }
    for(let i=0;i<4;i++)for(const awake of [true,false]) {
      for(let j=0;j<3;j++)check('kit'+i+j+awake,kitSprite(j,awake,i));
      check('lamp'+i+awake,lampSprite(awake,awake,i%2));
      check('wick'+i+awake,wickSprite(awake,i%2));
      check('raised'+i+awake,lampSprite(true,awake,i%2,awake?24:14));
    }
    const swifts=sheet(54*8,48*3),sc=swifts.getContext('2d');
    sc.fillStyle='#497e77';sc.fillRect(0,0,swifts.width,swifts.height);
    for(let i=0;i<8;i++){
      for(let pose=0;pose<3;pose++){
        const kite=window.animals.kiteSprite(i,pose===0,pose<2);
        check('visitor'+i+'-'+pose,kite);
        sc.drawImage(kite,i*54,pose*48);
      }
      check('kite'+i,waveSprite(i));
      check('cinder'+i,sparkSprite(i%6));
    }
    const wild=sheet(546,244),wc=wild.getContext('2d');
    wc.fillStyle='#281e37';wc.fillRect(0,0,wild.width,wild.height);
    for(const [row,key] of ['Hunter','Skipper','Keeper','Gatherer'].entries()) {
      const mark=crest(key);check('crest'+key,mark);
      wc.drawImage(mark,2,9+row*60);
      for(let pose=0;pose<8;pose++){
        const parts=blankBuild();
        parts[['horn','sail','shell','whisker'][row]]=2;
        const sprite=rye(parts,pose,true,pose%2===1,false,false,'across',false,key);
        check('wild'+key+pose,sprite);
        wc.drawImage(sprite,44+pose*62,2+row*60);
      }
    }
    const trees=sheet(92*5,94*7),tc=trees.getContext('2d');
    tc.fillStyle='#392949';tc.fillRect(0,0,trees.width,trees.height);
    const examples=[[0,0,false],[0,1,false],[1,4,false],[2,0,false],[2,2,false],[2,3,false],[2,4,true]];
    for(const winter of [false,true])for(const zone of [0,1,2])for(let kind=0;kind<5;kind++){
      const index=examples.findIndex(([z,v,w])=>z===zone && v===kind && w===winter);
      for(let lean=-2;lean<=2;lean++){
        const art=window.animals.canopy('tree',zone,kind,winter,lean);
        check('tree'+zone+kind+lean+winter,art);
        if(index>=0)tc.drawImage(art,(lean+2)*92,index*94);
      }
    }
    const shore=sheet(92*5,94*5),coast=shore.getContext('2d');
    coast.fillStyle='#daa980';coast.fillRect(0,0,shore.width,shore.height);
    for(const biome of [0,1,2,3])for(let variant=0;variant<5;variant++){
      for(const type of ['tree','log','shrub','reeds','stone','lily']){
        for(let lean=type==='tree'?-2:0;lean<=(type==='tree'?2:0);lean++){
          const art=window.animals.shoreProp({x:0,y:0,biome,variant,type},lean);
          check('strand'+type+biome+variant+lean,art);
          if(type==='tree'&&lean===0)coast.drawImage(art,variant*92,biome*94);
        }
      }
    }
    for(const zone of [1,2,3])for(let k=-2;k<=2;k++){
      const site=window.animals.seamark(zone,k);
      check('headland'+zone+k,site);
      if(k===0)coast.drawImage(site,zone*123-66,94*4);
    }
    check('pearl',window.animals.pearlPortrait());
    for(let i=0;i<8;i++)check('glintsaw'+i,creature('saw',i,false,false));
    const detail=sheet(winter.width*2,winter.height*2),d=detail.getContext('2d');
    d.imageSmoothingEnabled=false;d.drawImage(winter,0,0,detail.width,detail.height);
    const png=image=>image.toDataURL('image/png').split(',')[1];
    return {clips,diff,image:png(out),motion:png(native),winter:png(detail),wild:png(wild),trees:png(trees),swifts:png(swifts),shore:png(shore)};
  },allParts);
  await writeFile('moltwood.local/growth.png',Buffer.from(report.image,'base64'));
  await writeFile('moltwood.local/motion.png',Buffer.from(report.motion,'base64'));
  await writeFile('moltwood.local/winter.png',Buffer.from(report.winter,'base64'));
  await writeFile('moltwood.local/wild.png',Buffer.from(report.wild,'base64'));
  await writeFile('moltwood.local/trees.png',Buffer.from(report.trees,'base64'));
  await writeFile('moltwood.local/swifts.png',Buffer.from(report.swifts,'base64'));
  await writeFile('moltwood.local/strand.png',Buffer.from(report.shore,'base64'));
  console.log('Changed pixels',report.diff,'Clipped',report.clips);
  for(const n of Object.values(report.diff))assert(n>=40);
  assert.deepEqual(report.clips,{});
}finally{await browser.close();}
