/**
 * What a person sees running down the Slipway flat out: jump, slide, turn, jump, through the lint. By the untouched camera, stick and buttons only.
 *   node tools/underloom/film.mjs tools/underloom/films/slipway.js out/slipway.jpg --room thrums.slipway
 * To film another room: change the start, the points and where each button is pressed.
 */
const V=T.Vector3,p=g.player,i=g.input;
const shots=[]; const say=[];
const snap=(name)=>{ g.draw(); const c=document.createElement('canvas'); c.width=480;c.height=270; const x=c.getContext('2d'); x.drawImage(g.renderer.domElement,0,0,480,270); x.fillStyle='#000a'; x.fillRect(0,0,name.length*7+8,15); x.fillStyle='#fff'; x.font='11px monospace'; x.fillText(name,4,11); shots.push(c); };
const d=await drive({stitches:'running',budget:60}); g.save.events['#snarl']=true; g.save.doors['th-4']=true;
await d.start('thrums.slipway','th-4'); g.run(.3);
const off=p.pos.clone().sub(d.at), P=(x,y,z)=>new V(x,y,z).add(off);
snap('in by th-4'); say.push(['in at',d.at.toArray().map(v=>+v.toFixed(1)).join()]);
let t=0; const course=(pts,acts,max)=>{ let n=0,last=-9; t=0; const done=new Set(),offs=[]; let best=0,slow=0;
  while(t<max&&n<pts.length){ const q=P(...pts[n]),dx=q.x-p.pos.x,dz=q.z-p.pos.z,l=Math.hypot(dx,dz); if(l<.9){n++;continue;}
    const yaw=g.rigging.yaw, fx=Math.sin(yaw),fz=Math.cos(yaw), rx=-Math.cos(yaw),rz=Math.sin(yaw);
    i.virtual.x=(dx*rx+dz*rz)/l; i.virtual.y=(dx*fx+dz*fz)/l;
    for(const [k,test,key,hold] of acts) if(!done.has(k)&&test(d.at)){ done.add(k); if(key==='dash'){i.press(key,false);g.run(1/60);} i.press(key); if(key!=='dash') offs.push([t+hold,key]); say.push([k,+t.toFixed(2),'v',+Math.hypot(p.vel.x,p.vel.z).toFixed(1),d.at.toArray().map(v=>+v.toFixed(1)).join()]); }
    for(const o of [...offs]) if(t>=o[0]){ i.press(o[1],false); offs.splice(offs.indexOf(o),1); }
    g.run(1/60); t+=1/60; const sp=Math.hypot(p.vel.x,p.vel.z); best=Math.max(best,sp); if(sp<2) slow+=1/60;
    if(t-last>(p.move==='slide'||p.crouch||(t>3&&t<4.6)?.1:.4)&&shots.length<42){ last=t; snap(t.toFixed(1)+' '+p.move+' v'+sp.toFixed(1)); } }
  i.virtual.x=i.virtual.y=0; for(const k of ['jump','dash','sprint','crouch']) i.press(k,false); say.push(['ended',+t.toFixed(2),'point',n,'of',pts.length,'at',d.at.toArray().map(v=>+v.toFixed(1)).join(),'best',+best.toFixed(1),'slow',+slow.toFixed(2)]); };
const put=(x,y,z,yaw)=>{ p.place(P(x,y+.1,z),yaw); g.run(.4); g.rigging.reset(g); g.run(.3); };
put(-27,32,-6.6,Math.PI/2); i.press('dash'); g.run(.1);
course([[-14,31,-6.6],[-6,29.6,-6.6],[8,28.3,-6.6],[10.6,28.3,-3],[10.6,28.3,4],[8.4,28.3,6.6],[3.6,28,6.6],[-3,27,6.6],[-9,26,6.6],[-17,26,7]],
 [['jump1',(q)=>q.x>-14.9&&q.x<-13&&q.z<0,'jump',.4],['dash1',(q)=>q.x>-12.6&&q.x<-9&&q.z<0,'dash',.1],['slide',(q)=>q.x>-5&&q.z<0,'crouch',.7],['jump2',(q)=>q.z>4&&q.x<4.7,'jump',.4],['dash2',(q)=>q.z>4&&q.x<2.6,'dash',.1],['dash3',(q)=>q.z>4&&q.x<-2,'dash',.1]],16);
const cols=7,c=document.createElement('canvas'); c.width=480*cols;c.height=270*Math.ceil(shots.length/cols); const x=c.getContext('2d'); shots.forEach((s,k)=>x.drawImage(s,(k%cols)*480,((k/cols)|0)*270));
return [JSON.stringify(say), c.toDataURL('image/jpeg',.85)];
