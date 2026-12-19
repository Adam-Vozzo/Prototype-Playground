// Draw the graphic UV islands in sheet pixel coordinates. The painted
// material follows the low resolution of the artist's original layout.
const fs = require('node:fs');
const path = require('node:path');
const { deflateSync, crc32 } = require('node:zlib');
const { max, min, sqrt, exp, abs, floor, hypot, sin, PI } = Math;
const S = 3;
const N = 180*S;
const bytes = Buffer.alloc(N*(N*3+1));
const rgb = c => Array.isArray(c) ? c : [c>>16&255,c>>8&255,c&255];
const unit = v=>min(1,max(0,v));
function mix(a,b,k) {
  a=rgb(a); b=rgb(b); k=unit(k);
  return a.map((v,i)=> v+(b[i]-v)*k);
}
function ramp(y,colors) {
  if(y<=colors[0][0]) return colors[0][1];
  for(let i=1;i<colors.length;i++){
    const [u,a]=colors[i-1], [v,b]=colors[i];
    if(y<=v) return mix(a,b,(y-u)/(v-u));
  }
  return colors.at(-1)[1];
}
function paint(x1,y1,x2,y2,fn) {
  for(let j=y1*S;j<y2*S;j++) for(let i=x1*S;i<x2*S;i++) {
    const c=rgb(fn((i+.5)/S,(j+.5)/S));
    let n=j*(3*N+1)+1+i*3;
    for(let k=0;k<3;k++) bytes[n+k]=Math.round(c[k]);
  }
}
function dot(x,y,cx,cy,rx,ry) { return exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2)); }
function stroke(x,y,width,points) {
  let d=Infinity;
  for(let i=1;i<points.length;i++){
    const [x1,y1]=points[i-1],[x2,y2]=points[i];
    const u=x2-x1,v=y2-y1,t=unit(((x-x1)*u+(y-y1)*v)/(u*u+v*v));
    d=min(d,hypot(x-x1-u*t,y-y1-v*t));
  }
  return unit((width-d)*S+.48);
}
paint(0,0,180,180,()=>0x72858e);
// Painted expression. The lashes and brows are stepped on a finer grid
// than the softly tinted cheeks. Distinct, offset catchlights in both eyes.
paint(0,0,48,59,(u,y)=>{
  let x=abs(u-24), c=ramp(y,[[4,0xe59486],[16,0xfbc2b3],[23,0xffe6d9],[45,0xffe1d9],[58,0xfbbbae]]);
  c=mix(c,0xef8a87,.62*dot(x,y,22,12,9,15)+.4*dot(x,y,18,35,8,5));
  c=mix(c,0xffebdd,.62*dot(x,y,2,34,10,14));
  c=mix(c,0xb28071,.55*dot(x,y,13,21.9,6,1.5));
  c=mix(c,0x949596,.69*stroke(x,y,.65,[[8,18.25],[11,17.75],[15,17.8],[19,19.1]]));
  c=mix(c,0xd2bcaf,.77*stroke(x,y,.33,[[8,17.75],[12,17.45],[16,17.78]]));
  const ex=x-12.8, ey=y-27.3;
  const upper=22.2+.063*(ex+.3)**2, lower=32.1-.074*(ex+.3)**2;
  if(y>=upper&&y<lower&&ex>-6.2&&ex<6.6) {
    c=ramp(y,[[22,0x976d83],[26,0xeedada],[30,0xfff4e7]]);
    const ix=u<24?ex+.1:ex+2.35,iy=ey+.55;
    const r=hypot(ix/4.02,iy/5.35);
    if(r<1.06){
      c=ramp(y,[[22,0x392b47],[24.8,0x665896],[26,0x9497db],[28,0x95c7e0],[30.4,0xc6df91],[32,0xa9c484]]);
      c=mix(c,0x564865,.67*unit((r-.77)*4.5));
      c=mix(c,0x49374a,unit((1.9-hypot(ix,iy*.86))*2.2));
      c=mix(c,0xf2ecc6,.76*dot(ix,iy,-.35,3.01,1.8,.65));
      c=mix(c,0xfff1f8,unit((1.32-hypot(ix+1.45*Math.sign(u-24),iy+1.1))*3));
      c=mix(c,0xfff5ee,unit((.80-hypot(ix-1.8*Math.sign(u-24),iy-.88))*3));
    }
  }
  c=mix(c,0xcf9791,.57*stroke(ex,ey,.39,[[-3.8,4.1],[-1.8,4.9],[1,4.9],[3.5,4.1]]));
  c=mix(c,0x462b2a,.88*stroke(ex,ey,.84,[[-6,-3.0],[-4.5,-4.6],[-1,-5.1],[3,-4.8],[5.7,-3.6],[6.6,-1.8]]));
  c=mix(c,0x251c1a,.92*stroke(ex,ey,.71,[[-4.8,-3.7],[-3,-4.4],[0,-4.5],[3,-4.3],[6.3,-2.8],[7.5,-3.9]]));
  c=mix(c,0x543a32,.7*stroke(ex,ey,.57,[[3.6,-4.3],[4.9,-5.7]]));
  c=mix(c,0xdcae96,.48*dot(x,y,.2,35.8,.8,.66));
  c=mix(c,0xc88d82,.37*stroke(x,y,.44,[[0,43.6],[2.5,43.3],[4.8,42.1]]));
  return c;
});
// Tapered sleeves. Snowflake tips sit on the upper ridge.
paint(111,0,180,52,(x,y)=>{
  const v=abs(y-26), u=x-136;
  let c=ramp(v,[[0,0x438fbd],[3,0x55abd4],[8,0x6dc1e5],[17,0x509ed0],[22,0x3b83b2],[24,0x286595]]);
  c=mix(c,0x255580,.66*dot(x,y,114,30,7,40)+.37*dot(x,y,163,30,2,40));
  const dx=abs((x-111+17)%17-8.5);
  const r=dx/6.8+v/8.6;
  if(x<164) {
    c=mix(c,0x0d3655,.85*unit((2.65-v)*1.5));
    c=mix(c,0xf39eb3,unit((10.75-v)*2)*unit((3.21-dx)*2));
    c=mix(c,0xe992a9,unit((1.17-r)*8));
    c=mix(c,0xf5c7cf,unit((.96-r)*9));
    c=mix(c,0xfff8f0,unit((.65-r)*5));
  }
  c=mix(c,0x84d1f1,.7*dot(x,v,170,12,6,20));
  c=mix(c,0xfff8fa,unit((2.8-abs(x-170.1))*2));
  c=mix(c,0xf4bfce,.89*unit((2.3-abs(x-170.1))*2)*unit(v*.058));
  if (x>161) c=mix(c,0x17334f,.21*dot(y,0,33,0,.29,1)+.2*dot(y,0,46,0,.28,1));
  return c;
});
// Mirrored coat. A stitched high collar, center knot and doubled cord.
paint(135,52,180,91,(x,y)=>{
  let t=x-137;
  let c=ramp(y,[[53,0x265e91],[58,0x519fd0],[61,0x6ab7e2],[64,0x3776a8],[65,0x255480],[69,0x4186b3],[75,0x71c5e8],[80,0x589dc5],[82,0x4385ac],[84,0x9de0fc],[89,0x2e69a0]]);
  c=mix(c,0x225284,.55*dot(x,y,154,72,7,16)+.5*dot(x,y,168,75,6,12));
  c=mix(c,0xfff8ec,unit((1.7-abs(y-84.8))*3));
  c=mix(c,0xffc7d9,.78*unit((1.15-abs(y-84.9))*3)*unit(.13*t));
  let stitch=unit((.42-abs(y-65.8))*3)*unit((1.3-abs(t%3-1.5))*3);
  c=mix(c,0x0c304f,.77*stitch);
  const bow=stroke(t,y,.73,[[0,65],[3.3,67.8],[5.1,69.5],[4.3,71],[2.8,71.8],[1.33,70.2],[0,65.7]]);
  const tie=stroke(t,y,.87,[[0,65],[1.8,72],[5.2,81],[6.97,89]]);
  c=mix(c,0x08253d,max(bow,tie,dot(t,y,0,65.2,1.78,1.15)));
  c=mix(c,0x254f66,.61*stroke(t,y,.35,[[0,66],[3.91,77],[7,89]]));
  return c;
});

// Continuous upper + toe paint, with folded ribbon crosses and dark welt.
paint(42,98,83,155,(x,y)=>{
  let u=x-61,v=y<130?y-100+14:y-130;
  let c=ramp(abs(u),[[0,0x325665],[4,0x17334b],[8,0x112538],[13,0x285069],[22,0x162e44]]);
  c=mix(c,0x0a1c33,.32*dot(u,v,0,15,18,4));
  c=mix(c,0x346478,.88*dot(u,v,0,33,4,6));
  if(v<2||v>39.7) c=0x0c1a2a;
  if(v>41) c=0x254057;
  if(abs(u)<7&&v>2.4&&v<23){
    let a=abs(u);
    let ribbon=stroke(a,v,1.22,[[4.8,3.2],[0,8.1],[4.4,12.5],[0,15.5],[4.3,22.2],[0,21.7]]);
    c=mix(c,ramp(v,[[3,0xf9bbcd],[6,0xce8093],[10,0xfca9c0],[14,0xdf90a4],[17,0xfbbacc],[21,0xf99cb0]]),ribbon);
    c=mix(c,0xf8b4c5,.95*dot(u,v,0,8,5.2,4.95));
  }
  c=mix(c,0xef9eb5,unit((5.1-abs(u))*2)*unit((5-abs(v-8.7))*2)*unit(.35+.34*sin(v*1.36)));
  c=mix(c,0x4a7188,.48*dot(abs(u),0,8,0,.37,1));
  c=mix(c,0x254965,.64*unit((abs(u)-9)/5)*unit((v-4)/3));
  return c;
});
// Box pleats, shadowed at the waistband, piping along the edge.
paint(42,155,115,180,(x,y)=>{
  const t=abs(x-73);
  if(y<160.5) return ramp(y,[[155.8,0x172a34],[156.7,0x253c49],[159.5,0x213743],[160,0x0c1927]]);
  const u=t/(1+(y-156)*.008);
  const a=(u+2)%10.1;
  let c=ramp(a,[[0,0x152936],[.65,0x2d4b52],[6,0x385d61],[10.1,0x213647]]);
  c=mix(c,0x0a1b2e,.33*unit(1.15-(y-160)/16)+.3*unit((t-15)/7));
  return mix(c,0x0e2234,.59*dot(y,0,176.7,0,.36,1));
});
// Braces and catches.
paint(155,150,166,180,(x,y)=>{
  const dx=abs(x-161);
  let c=mix(0x2f4f54,0x122731,unit((dx-1)/2));
  c=mix(c,0x111f25,unit(3.3-hypot(dx,y-174.3)));
  return mix(c,0xffeddb,unit((1.35-hypot(dx,y-174.3))*3)*unit(1.36-min(dx,abs(y-174.3))));
});
// Hair highlights along the fringe and at the tips.
paint(138,92,175,127,(u,v)=>{
  let x=u-138,y=v-32;
  let c=ramp(y,[[60,0xf1e7dc],[67,0xe6dfd6],[70,0xcacac5],[73,0xd4d5d0],[76,0xc8ccc9],[89,0xb5bec2],[94,0xb0b9bd]]);
  c=mix(c,0xfffef2,1.85*dot(x,y,9.7,73.5,3.2,2.9)+1.49*dot(x,y,18,73.5,2.6,2.7)+1.4*dot(x,y,25,73.5,2.2,2.55));
  return mix(c,0x71898f,(.87*unit((4.9-x)*.43)+.28*unit((x-27)/6)+.13*dot(x,y,8,87,.76,9))*unit((y-71)/6));
});
paint(165,130,180,180,(u,v)=>{
  let x=(u-165)*2+118,y=(v-130)*1.6+100;
  const t=abs(x-133);
  let c=ramp(y,[[100,0xb3bdc1],[131,0xb0bec4],[154,0xa8b8bf],[180,0xa8b3b7]]);
  c=mix(c,0x80989f,.75*unit((t-5)/6)+.23*dot(x,y,129,135,.9,29));
  c=mix(c,0xfffff0,unit((6.1-abs(y-140))*1.7)*unit((11-t)/4)*unit((abs(x-130)-.28)*2));
  return c;
});
// Cool silver hair mantles and the center fall, with a little pink clasp.
paint(48,0,111,99,(x,y)=>{
  const t=x-73;
  let c=ramp(y,[[0,0x9cabb0],[15,0xa0aeb1],[48,0xacb9be],[65,0xb6bec1],[83,0xcbd1cf],[91,0xe4e2d9],[98,0xf0e7de]]);
  c=mix(c,0x617784,.67*unit((55-x)/8)+.48*unit((x-103)/9));
  c=mix(c,0xeff5f4,.52*dot(x,y,84,88,11,2));
  c=mix(c,0xf18baa,unit((4.4-hypot(x-97.91,(y-76)*1.72))*1.7));
  if(x<91&&y<63) {
    c=mix(c,0x637780,.48*stroke(x,y,.21,[[64,32],[87,57]])+.38*stroke(x,y,.21,[[64,32],[84.5,57]]));
  }
  return c;
});
paint(22,56,79,99,(x,y)=>{
  const t=(x-25)/55;
  let c=ramp(y,[[50,0x8a9ca3],[71,0x9faeb2],[98,0xb9c3c8]]);
  return mix(c,0x576f7c,.30*unit(t)*unit(t));
});
// Crystal earpieces. Front and back facets have opposite value ranges.
paint(0,59,22,80,(x,y)=>{
  let c=ramp(x,[[2,0x081f33],[4.8,0x093450],[6,0x6ec0e0],[10,0xa7b4bf],[11,0xf2c1c9],[17,0xfbd3d1],[21,0x9dabaf]]);
  return mix(c,0xe895a5,.6*dot(x,y,14,75,4,5));
});
paint(111,54,134,91,(x,y)=>ramp(x,[[113,0x284558],[120,0x0a2334],[126,0x174864],[131,0x63c1df]]));
// Legs and socks. The two faint marks below the knee follow the atlas seam.
paint(0,81,42,180,(x,y)=>{
  let c=ramp(y,[[91,0xdd897f],[100,0xe6968a],[112,0xf8c4ba],[128,0xffe4dd],[150,0xffe8e0],[166,0xf8cdc6],[167,0x7cccee],[171,0x65b8de],[179,0x24689e]]);
  c=mix(c,0xcd8c84,.26*dot(x,y,11+(y-139)*.25,139,.64,1.55)+.07*dot(x,y,15,139,.8,1.4));
  c=mix(c,0xfff4e9,.25*dot(x,y,20,120,13,27));
  return mix(c,0x365a7f,.34*unit((y-166)*3)*unit(abs(20-x)/21));
});
// Damask camisole and muted gloves.
paint(83,128,155,155,(x,y)=>{
  let t=(x-83)*.27, k=(y-130)*.36;
  let vine=.4*sin(k*3)+.5*sin(3*t+sin(k*3))*sin(t)+.35*sin(4*k)+.26*sin(2*t+2*k)+.18*sin(6*t+1.7*k);
  let c=mix(0x576b6d,0xb69d99,unit(.55+.48*vine));
  return mix(c,0x233f46,.24*unit((y-147)/9));
});
paint(83,96,101,128,(x,y)=>ramp(x,[[83,0x182b32],[93,0x345457],[100,0x1d373f]]));
function int(v){ const r=Buffer.alloc(4);r.writeUInt32BE(v);return r; }
function chunk(type,payload){
  const data=Buffer.concat([Buffer.from(type),payload]);
  return Buffer.concat([int(payload.length),data,int(crc32(data))]);
}
fs.writeFileSync(path.join(__dirname,'Frost.png'),Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([int(N),int(N),Buffer.from([8,2,0,0,0])])),
  chunk('IDAT',deflateSync(bytes)),chunk('IEND',Buffer.alloc(0))
]));
