import * as T from 'three';

// One repeat contains about 80 cm of worked steel. The channels describe
// different processes. A scribe cuts the surface, oil wets it and water
// leaves a trail of dissolved material down the side of a fitting.
export function wearMap(){
  let seed=6717;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const canvas=document.createElement('canvas');
  const size=512;
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d',{alpha:false})!;
  c.fillStyle='#000';c.fillRect(0,0,size,size);
  c.globalCompositeOperation='lighter';
  c.strokeStyle=c.fillStyle='#f00';
  for(let i=0;i<680;i++){
    const x=rnd()*size,y=rnd()*size;
    const angle=i%3?(rnd()-.5)*.29:rnd()*3.14;
    const w=3+Math.pow(rnd(),5)*147;
    c.globalAlpha=.12+rnd()*.51;
    c.lineWidth=.41+rnd()**4*1.58;
    c.beginPath();c.moveTo(x,y);
    c.lineTo(x+w*Math.cos(angle),y+w*Math.sin(angle));
    c.stroke();
  }
  // Partial witness rings from sockets, swarf and the bottoms of tins.
  for(let i=0;i<19;i++){
    const x=62+381*rnd(),y=62+381*rnd(),a=6.28*rnd(),r=9+43*rnd();
    for(let j=0;j<5;j++){
      c.globalAlpha=.072+rnd()*.29;c.lineWidth=.7+rnd()*1.4;
      c.beginPath();c.arc(x,y,r+j*.85,a+.74*rnd(),a+.84+rnd()*2.85);c.stroke();
    }
  }
  c.fillStyle='#0f0';
  for(let i=0;i<47;i++){
    const x=rnd()*size,y=rnd()*size;
    c.save();c.translate(x,y);c.rotate(rnd()*6.28);
    c.scale(1,.4+rnd()*.53);
    for(let j=0;j<20;j++){
      c.globalAlpha=.07+rnd()*.25;
      const d=3+rnd()*55,r=1+10*rnd()**4;
      c.beginPath();c.arc(d*Math.cos(j),d*Math.sin(j),r,0,6.29);c.fill();
    }
    if(i%4===0){
      c.globalAlpha=.39;c.strokeStyle='#0f0';c.lineWidth=3.6;
      c.beginPath();c.arc(0,0,37,.3,5.42);c.stroke();
    }
    c.restore();
  }
  c.fillStyle='#00f';
  for(let i=0;i<175;i++){
    const x=rnd()*size,y=rnd()*size;
    const h=5+rnd()**3*156;
    for(let j=0;j<6;j++){
      c.globalAlpha=.043+.13*rnd();
      c.fillRect(x+rnd()*7,y+h*.13*rnd(),.7+rnd()*4,-h*rnd());
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.name='Bay 06 / score, oil, run-off';
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  return map;
}
