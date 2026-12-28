'use strict';

// Premultiplied light sprites avoid per-frame blur and full-size pixel
// readbacks on mobile. Each has a soft fringe and a much tighter hot core.
const lampCache=new Map();
function lamp(x,y,rx,ry,color,power){
  if(power<.008)return;
  if(!lampCache.has(color)){
    let a=layer(144,144),ctx=a.getContext('2d');
    let g=ctx.createRadialGradient(72,72,0,72,72,72);
    for(let [stop,alpha] of [[0,'ff'],[.12,'bd'],[.28,'68'],[.54,'28'],[.8,'09'],[1,'00']])g.addColorStop(stop,color+alpha);
    ctx.fillStyle=g;ctx.fillRect(0,0,144,144);lampCache.set(color,a)
  }
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=min(1,power);
  c.imageSmoothingEnabled=true;
  c.drawImage(lampCache.get(color),x-rx,y-ry,2*rx,2*ry);
  c.restore()
}
function beamGlow(x,y,X,Y,w,k,a){
  if(a<.012)return;
  c.save();c.translate((x+X)*.5,(y+Y)*.5);c.rotate(atan2(Y-y,X-x));
  lamp(0,0,hypot(X-x,Y-y)*.86+w,w,k,a);c.restore()
}
const shaft=layer(90,150);
function bakeShaft(){
  let beam=shaft.getContext('2d');
  for(let y=0;y<150;y++){
    let f=y/150,w=2+f*41;
    for(let x=floor(45-w);x<45+w;x++){
      let d=abs(x-45)/w,bevel=clamp((1-d)*3.7,0,1);
      beam.globalAlpha=bevel*(1-f*.79)*(.45+.44*fb(x*.05,y*.12))*(.63+.37*(1-d));
      beam.fillStyle='#a1dfff';beam.fillRect(x,y,1,1)
    }
  }
}
bakeShaft();
// Ragged soot and spray are stamped from a small noise-masked sprite.
// Their opacity decays in flight, leaving the impact point readable.
function smokeSprite(rgb){
  let image=layer(48,48),ctx=image.getContext('2d'),tex=ctx.createImageData(48,48);
  for(let i=0;i<48*48;i++){
    let x=i%48,y=floor(i/48),v=fb(x*.18,y*.19);
    let mass=clamp(1-hypot(x-24,y-24)/22+(v-.5)*1.15,0,1);
    tex.data.set([...rgb,round(mass*(.42+.58*N(x,y))*255)],4*i)
  }
  ctx.putImageData(tex,0,0);return image
}
const dirtCloud=smokeSprite([36,32,29]),steamCloud=smokeSprite([182,169,145]);

// Fine emulsion changes at a lower rate than the physics. Keep it away
// from UI labels. A dark vignette contains the guns' light on the flats.
const gritSheet=layer(W+90,H+90), corners=layer();
function bakeExposure(){
  const g=gritSheet.getContext('2d'),pic=g.createImageData(W+90,H+90);
  const fluctuation=rng(72105);
  for(let i=0;i<pic.data.length;i+=4){
    const n=fluctuation(),v=n>.8?128:0;
    pic.data[i]=pic.data[i+1]=pic.data[i+2]=v;
    pic.data[i+3]=n>.8?(n-.8)*59:29*n
  }
  g.putImageData(pic,0,0);
  const shade=corners.getContext('2d'),fog=shade.createImageData(W,H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const f=((x-362)/375)**2+((y-227)/233)**2;
    fog.data[(y*W+x)*4+3]=floor(clamp(f*f*.27,.025,.72)*255)
  }
  shade.putImageData(fog,0,0)
}
bakeExposure();
function exposure(t){
  let frame=reduced?0:floor(t*19);
  c.save();
  c.globalAlpha=.91-lightning*.3;
  c.drawImage(corners,0,0);
  c.globalAlpha=reduced?.5:.87;
  c.drawImage(gritSheet,-(frame*37%90),-(frame*53%90));
  c.restore()
}
