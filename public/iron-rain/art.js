'use strict';
const W=720,H=405, TAU=Math.PI*2, PI=Math.PI;
const {round,floor,ceil,sin,cos,atan2,abs,max,min,pow,exp,sqrt,hypot}=Math;
const clamp=(n,a,b)=>min(b,max(a,n));
function rng(seed) {return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
let R=rng(6723);
const r=(a,b)=>a+R()*(b-a), ri=(a,b)=>floor(r(a,b+1)), pick=a=>a[floor(R()*a.length)];
function layer(w=W,h=H){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
const canvas=document.querySelector('#game'),screen=canvas.getContext('2d',{alpha:false});
let c=screen;
function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(round(x),round(y),round(w),round(h))}
function line(x,y,X,Y,k,w=1){
  let n=ceil(max(abs(X-x),abs(Y-y)))||1;c.fillStyle=k;
  for(let i=0;i<=n;i++) c.fillRect(round(x+(X-x)*i/n),round(y+(Y-y)*i/n),w,w)
}
function poly(k,...p){
  c.fillStyle=k;
  let top=H*2,bot=-H*2;
  for(let i=1;i<p.length;i+=2){top=min(p[i],top);bot=max(p[i],bot)}
  for(let y=ceil(top);y<bot;y++){
    let a=[];
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      if((p[i+1]>y)!=(p[j+1]>y))a.push(round(p[i]+(y-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1])))
    }
    a.sort((a,b)=>a-b);
    for(let i=0;i<a.length;i+=2)c.fillRect(a[i],y,a[i+1]-a[i],1)
  }
}
function oval(x,y,rx,ry,k){
  c.fillStyle=k;for(let i=-floor(ry);i<=ry;i++){let w=round(rx*sqrt(max(0,1-(i/ry)**2)));c.fillRect(round(x)-w,round(y)+i,w*2+1,1)}
}
function glow(x,y,size,k,alpha=1){
  let g=c.createRadialGradient(x,y,0,x,y,size);g.addColorStop(0,k);g.addColorStop(1,k+'00');
  c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2);c.restore()
}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));rect(0,y,W,h,g)}
function mix(a,b,t){t=clamp(t,0,1);return 'rgb('+a.map((v,i)=>round(v+(b[i]-v)*t)).join(',')+')'}
const noise=Array.from({length:65536},()=>R());
function N(x,y=0){
  let i=floor(x),j=floor(y),u=x-i,v=y-j;let a=(i+j*307)&65535;
  return (noise[a]*(1-u)+noise[a+1&65535]*u)*(1-v)+(noise[a+307&65535]*(1-u)+noise[a+308&65535]*u)*v
}
function fb(x,y){return N(x,y)*.51+N(2.21*x,2.21*y)*.27+N(5*x,5*y)*.14+.08*N(x*12,y*12)}
const bg=layer(),front=layer(),sunX=454,sunY=124;
function sky(){
  // Keep the backlight low and narrow, as if viewed through driving rain.
  grad(0,202,'#080f1f','#182a44','#465e77','#a3bbca','#b5ccdb');
  glow(sunX,sunY,244,'#94c8ec',.64);
  glow(sunX,sunY,128,'#deeff5',.81);
  oval(sunX,sunY,46,46,'#f5fff7');
  glow(sunX,sunY,71,'#fdfff1',.46);
  // Wind-sheared, backlit cloud banks with a pixel-stepped silver lining.
  for(let y=0;y<186;y++){
    let d=y/161;
    let colors=[mix([7,13,27],[44,60,83],d),mix([11,20,37],[61,81,105],d),
      mix([16,27,47],[83,110,131],d),mix([24,38,61],[126,154,172],d),
      mix([35,50,73],[176,203,209],d)];
    for(let x=0;x<W;x++){
      let e=abs(x-sunX)/315;
      let a=fb(x/103+y*.009,y/25)+.29*fb(x/55,y/6)+e*.25-d*.60;
      let t=a>.74?0:a>.59?1:a>.48?2:a>.415?3:a>.39?4:-1;
      if(t<0)continue;
      c.globalAlpha=clamp(1.45-d*.86,.3,1);
      rect(x,y,1,1,colors[t])
    }
  }
  c.globalAlpha=1;
  // Veils of rain slant the same way as the foreground droplets.
  for(let y=65;y<184;y++){
    for(let x=0;x<W;x+=2){
      let a=fb((x+y*.48)/47,y/106);
      if(a<.49)continue;
      c.globalAlpha=(a-.49)*min(1,(y-65)/55);
      rect(x,y,2,1,'#455a75')
    }
  }
  c.globalAlpha=1;
  for(let i=0;i<95;i++){
    let x=ri(153,660),y=ri(73,154);
    rect(x,y,ri(3,62),1,y<112?'#acdae63a':'#7798ac49')
  }
  glow(sunX,sunY,89,'#ecfcf6',.24)
}
function ridge(points,base,shade,light,seed,rough,baseY=202){
  let j=2;
  for(let x=0;x<W;x++){
    while(x>points[j])j+=2;
    let t=(x-points[j-2])/(points[j]-points[j-2]);
    let y=round(points[j-1]*(1-t)+points[j+1]*t+(fb(x/17,seed)-.5)*rough+N(x,seed)*3);
    rect(x,y,1,baseY-y,base);
    for(let v=y;v<baseY;v++){
      let a=fb((x+v*.31)/10,seed+v/66)+.2*N(x/4,v/4);
      if(a<.45)rect(x,v,1,1,shade);
      if(a>.69||v==y&&a>.54)rect(x,v,1,1,light);
    }
  }
}
function towerCity(x,y,n,k){
  for(let i=0;i<n;i++){
    let u=ri(-26,26),h=ri(1,8)*(1-abs(u)/33);
    rect(x+u,y-h,ri(2,7),h+2,k);
    if(i%3===0)rect(x+u+1,y-h-ri(2,4),1,h+4,k)
  }
}
function cliffs(){
  ridge([0,124,190,115,224,143,271,130,284,141,307,133,350,161,397,151,428,173,494,161,530,140,548,145,592,115,621,126,720,72],'#657e99','#5a7590','#7896aa',4,29);
  grad(127,67,'#b4cedc00','#c4d9ded6');
  ridge([0,76,140,121,187,159,220,153,249,138,260,136,262,154,301,161,321,154,345,176,475,183,504,171,532,165,561,147,573,146,588,125,602,128,616,103,627,100,631,119,651,98,720,127],'#3b506b','#31455f','#47627a',8,18);
  towerCity(351,175,16,'#435c73');towerCity(514,173,24,'#425970');
  grad(135,58,'#8fb3cc00','#a3c1d2d9');
  ridge([0,65,55,78,93,123,119,116,135,127,145,113,151,149,183,164,226,167,247,159,258,160,264,171,301,176,320,184,524,189,575,171,605,157,636,152,651,112,665,105,671,138,681,133,695,80,719,68,721,75],'#1a293f','#122035','#2b3e56',94,22);
  grad(143,51,'#7795b300','#859fb294');
  for(let x=0;x<W;x++){
    let y=round(179+fb(x/28,0)*12);rect(x,y,1,18,'#25344b')
  }
  for(let i=0;i<370;i++){
    let x=ri(0,720),y=ri(184,192);
    rect(x,y,ri(1,11),ri(1,4),pick(['#1a293e','#131e32','#2e4357','#4b5e72','#131c29']))
  }
}
function rock(x,y,w,h,p){
  let [a,b,d,e]=p;
  poly(a,x-w,y,x-w*.81,y-h*.58,x-w*.22,y-h,x+w*.57,y-h*.78,x+w,y-h*.25,x+w*.75,y+1,x-w*.65,y+1);
  poly(b,x-w,y,x-w*.81,y-h*.58,x-w*.22,y-h,x+w*.57,y-h*.78,x+w*.21,y-h*.52,x-w*.32,y-h*.46,x-w*.55,y);
  poly(d,x-w*.81,y-h*.58,x-w*.22,y-h,x+w*.57,y-h*.78,x-w*.05,y-h*.83,x-w*.51,y-h*.58);
  rect(x-w*.42,y-h+1,w*.37,1,e);
}
const stone=['#0c1321','#1a2636','#36465c','#758e9f'],darkStone=['#070c16','#101726','#243148','#4b5b6d'];
function ground(){
  // The silver tide leaves dark islands of volcanic silt. Longer reflected
  // ripples in the foreground keep the playing surface in perspective.
  grad(192,214,'#45556c','#354358','#303e52','#212d41','#0c1320');
  for(let y=192;y<H;y++){
    let d=(y-192)/175,dim=clamp(1.2-d,0,1);
    for(let x=0;x<W;x+=2){
      let f=fb(x/69,y/12)+.17*N(x/7,y);
      let a=abs(x-sunX+24*sin(y/12));
      let wet=f>.57;
      let g=clamp((1-a/260)*dim,0,1);
      let k=wet?mix([60,82,102],[170,198,211],g*.78+.15*N(x/31,y)-.20*d):mix([24,31,48],[66,87,105],g*.74);
      c.globalAlpha=wet?.87:.49;rect(x,y,2,1,k);
      if(wet&&R()<.12){
        c.globalAlpha=r(.13,.56);rect(x,y,ri(1,13)+d*5,1,a<72?'#e0faff':'#7da7bf')
      }
      if(!wet&&R()<.085){
        c.globalAlpha=r(.2,.5);rect(x,y,ri(2,9),1,pick(['#0a1121','#0e1726','#617589']))
      }
    }
  }
  c.globalAlpha=1;
  for(let i=0;i<540;i++){
    let x=ri(0,720),y=ri(193,363),w=r(1,4)*(y/260);
    if(i%4===0||y<202)rock(x,y,w,w*r(.34,1),stone);
  }
  for(let [x,y,w] of [[260,197,27],[370,204,13],[599,202,22],[546,274,13],[415,246,10],[329,309,15],[684,324,21],[153,323,16],[67,248,30],[0,227,29]]){
    for(let j=0;j<8;j++){let u=x+r(-w,w),v=y+r(-2,2),s=w*r(.12,.45);rock(u,v,s,s*r(.3,.82),stone)}
  }
  grad(317,80,'#0b121e00','#090f1b');
  c=front.getContext('2d');
  for(let i=0;i<4;i++){
    for(let x=-5;x<755;){
      let edge=pow(abs(x-360)/360,4);
      let y=361+i*16-edge*58+N(x/49,i)*17;
      let w=ri(6,26);rock(x,y,w,w*r(.38,1.3),i===0?darkStone:['#060a13','#0c1421','#1b2538','#364357']);x+=w*r(.51,1.3);
      rect(x-w,y+1,w*2,110,i?'#060a13':'#070c16');
    }
  }
  for(let i=0;i<120;i++){
    let x=ri(0,720),y=ri(345,388)-pow(abs(x-360)/360,4)*50;
    rock(x,y,r(1,6),r(1,4),darkStone);
    if(i%10===0){for(let j=0;j<8;j++)line(x,y,x-ri(2,10),y-ri(3,13),'#151e2a')}
  }
  c=screen
}
function landscape(){c=bg.getContext('2d');sky();cliffs();ground()}
const ink='#101223',iron='#28273e',mid='#464057',lit='#786077',edge='#bd8181',gold='#ffbc53',white='#fff3cc',fire='#ff6936',aqua='#70f2ed';
function cable(x,y,X,Y,dip,k=ink){
  for(let i=0;i<=X-x;i++){let t=i/(X-x);rect(x+i,y*(1-t)+Y*t+sin(t*PI)*dip,1,2,k)}
}
function metal(x,y,w,h,face=mid,trim=lit){
  rect(x-1,y-1,w+2,h+2,ink);rect(x,y,w,h,face);rect(x,y,w,1,trim);rect(x+w-1,y,1,h,trim);rect(x,y+h-2,w,2,iron)
}
function lights(x,y,n,d,k=gold){for(let j=0;j<n;j++)rect(x+j*d,y,2,1,k)}
function mast(x,y,h){
  rect(x-1,y-h+6,2,h-6,ink);rect(x,y-h,1,h,mid);rect(x-2,y-5,5,5,iron);
  rect(x-2,y-h+9,5,2,ink);rect(x,y-h-1,1,2,fire)
}
function flag(x,y,w,h,t,col='#c13830'){
  for(let i=0;i<w;i++){
    let d=i/w,p=sin(t*4.4-i*.22)*2.5*d+sin(t*2.8-i*.11)*3*d+5*d;
    let a=h*(1-.36*d)-(i>w*.77?(sin(i*31)*2+2):0);
    rect(x-i,y+p,1,a,col);
    rect(x-i,y+p,1,1,'#ff7143');
    if(cos(t*4.4-i*.22)<-.35)rect(x-i,y+p+1,1,a-1,'#501b363f')
  }
}
function ship(x,y,s,k,l,hot=true){
  c.save();c.translate(round(x),round(y));c.scale(s,s);
  poly(k,-52,1,-42,-6,-20,-8,-13,-12,26,-12,36,-8,51,-7,48,3,33,9,-23,9,-35,4,-49,4);
  poly(l,-51,1,-40,-4,19,-4,37,-8,51,-7,48,3,33,9,-23,9,-35,4,-49,4);
  rect(-25,8,20,4,l);rect(24,7,9,5,l);rect(-7,7,23,3,l);
  rect(7,-14,2,7,k);rect(-6,-16,1,6,k);
  if(hot){
    rect(-43,0,11,1,'#ffbf7c');lights(-13,3,5,4,'#ffa06b');
    for(let u of [-25,25]){rect(u,11,8,2,gold);glow(u+4,13,11,'#ff6c36',.7);poly('#ff713754',u,13,u+8,13,u+4,25,u,21)}
  }
  c.restore()
}
// Tile the mist and rain sheets, so heavy weather never costs thousands
// of canvas calls per frame, even as a wave reaches its peak.
const mist=layer(W,70);
function makeMist(){
  c=mist.getContext('2d');
  for(let x=0;x<W;x+=2){
    for(let y=0;y<70;y++){
      let u=(x+y*1.2)/91, v=y/13;
      let n=fb(u,v)*(1-x/W)+fb(u-W/91,v)*x/W;
      let haze=clamp((n-.39)*1.3,0,.36)*(1-abs(y-35)/35);
      if(haze>.01){
        c.globalAlpha=haze;
        rect(x,y,2,1,'#adcbd9')
      }
    }
  }
  c=screen
}
function drift(t,y,speed,alpha){
  let x=-(round(t*speed)%W);
  c.globalAlpha=alpha;
  c.drawImage(mist,x,y);c.drawImage(mist,x+W,y);
  c.globalAlpha=1
}
const rain=Array.from({length:170},()=>[r(0,720),r(195,355),r(.73,1.41)]);
function rainSheet(count,length,alpha){
  let sheet=layer();
  c=sheet.getContext('2d');
  for(let i=0;i<count;i++){
    let x=ri(0,W-1),y=ri(0,H-1),height=ri(ceil(length*.6),length);
    let slope=r(.37,.49),intensity=r(.4,1)*alpha;
    for(let j=0;j<height;j++){
      c.globalAlpha=intensity*(.28+.72*j/height);
      rect((W+x-round(j*slope))%W,(y+j)%H,1,1,'#d4f3ff')
    }
  }
  c=screen;return sheet
}
function rainPass(sheet,t,velocity){
  let y=round(t*velocity)%H,x=-(round(t*velocity*.44)%W);
  c.drawImage(sheet,x,y);c.drawImage(sheet,x+W,y);
  c.drawImage(sheet,x,y-H);c.drawImage(sheet,x+W,y-H)
}
function weather(t){
  c.globalAlpha=.26+lightning*.67;
  rainPass(fineRain,t,166);
  rainPass(nearRain,t,334);c.globalAlpha=1;
  // Small, independent coronas and ripples where drops hit the water.
  for(let [x,y,s] of rain){
    let f=(t*s*1.25+x)%1;
    if(f>.47)continue;
    let w=1+f*13;
    c.globalAlpha=(.58-f)*(.46+lightning*.54);
    rect(x-w,y,w*2,1,'#84b4ce');
    if(f<.22){
      let h=sin(f*14)*s*2;
      rect(x-2,y-h,1,1,'#e2f8ff');rect(x+1,y-h*.66,1,1,'#abbdd7')
    }
  }
  c.globalAlpha=1;
  // Gusts carry ash off the horizon fires through the close rain.
  for(let i=0;i<105;i++){
    const d=i%5, x=755-((i*333+t*(35+d*13))%789);
    const y=339-((i*157+t*(d+7))%176)+sin(i*22+t*.73)*23;
    const black=i%6!==0;
    c.globalAlpha=black?.78:.5;
    rect(x,y,1+d*.73,d===4?2:1,black?'#050405':'#f87a34')
  }
  c.globalAlpha=1;
  for(let i=0;i<48;i++){
    let x=730-(i*79+t*(17+i%8))%735,y=390-(i*33+t*(7+i%5))%225+6*sin(i+t*2);
    if(sin(t*3+i)>-.6){rect(x,y,1+i%2,1,i%3?fire:gold);glow(x,y,4,fire,.49)}
  }
}
landscape();makeMist();
const fineRain=rainSheet(1590,9,.32),nearRain=rainSheet(506,20,.51);
// Night exposure is applied to the terrain before lights and fire.
// Return to the undimmed painting directly underneath a lightning bolt.
function storm(t){
  if(wave>1||mode==='fight'){
    c.globalAlpha=.025*(wave-1)+(mode==='fight'?.06:0);
    rect(0,0,W,H,'#01020a');c.globalAlpha=1
  }
  if(lightning<=0)return;
  let intensity=lightning;
  c.save();
  c.globalAlpha=intensity*.51;
  c.drawImage(bg,0,0);
  c.globalAlpha=intensity;
  glow(bolt,86,265,'#9cbcff',.78);
  glow(bolt-20,148,133,'#c2e5ff',.76);
  // Forks stay fixed over the lifetime of a strike.
  let u=bolt,v=-1;
  let flicker=rng(bolt);
  for(let j=0;j<27;j++){
    let x=u+round((flicker()-.58)*21),y=v+7;
    beamGlow(u,v,x,y,13,'#6895ff',.21);
    line(u-2,v,x-2,y,'#7bafff4a',5);line(u,v,x,y,'#f3fdff',2);
    if(j%4===1){
      let p=x,q=y;
      for(let n=0;n<8;n++){
        let nx=p+round((flicker()-.5)*15+(j%3?4:-4));
        c.globalAlpha=intensity*(1-n/8);
        line(p,q,nx,q+6,'#e4faff');p=nx;q+=6
      }
      c.globalAlpha=intensity
    }
    u=x;v=y
  }
  lamp(u,189,199,24,'#b6eaff',.71);
  glow(u,186,102,'#ecffff',.76);
  reflection(u,189,95,156,'#b8e5ff',intensity);
  c.restore()
}
// Bright specular edges broken up by ripples and raindrops.
function reflection(x,y,width,depth,color,brightness){
  c.save();
  c.fillStyle=color;
  for(let j=0;j<depth;j++){
    let f=j/depth,n=N(j*.72,round(x)/32);
    if(n<.26)continue;
    let s=width*(.072+.26*n)*(1-f*.54);
    let dx=sin(j*123.66+x+time*1.9)*width*(.16+f*.43);
    c.globalAlpha=min(1,(1-f)*brightness*n);
    c.fillRect(round(x+dx-s/2),round(y+j),round(s),1)
  }
  c.restore()
}
function flyby(u,y,ally){
  if(u<0||u>1.5)return;
  let x=910-u*780;
  c.save();c.translate(round(x),round(y+sin(u*2)*18));
  if(!ally)c.scale(.56,.56);
  let k=ally?aqua:fire;
  for(let j of [-6,7]){
    rect(44,j-3,101,4,k+'22');rect(42,j-2,44,2,k+'66');rect(40,j-2,23,2,k);
    glow(50,j,17,k,.76)
  }
  poly(ink,-62,1,-42,-5,-18,-8,2,-10,34,-24,40,-24,32,-10,47,-9,43,8,29,9,34,14,10,13,-5,8,-46,6);
  poly(mid,-60,1,-35,-3,-12,-7,4,-9,35,-21,26,-8,44,-7,41,-2,-14,2);
  poly(iron,-16,1,5,-5,36,-3,25,4,32,11,8,9);
  rect(-43,-1,14,1,k);rect(-6,-5,22,2,ally?'#e78e39':'#c13a36');
  lights(5,2,5,4,k);c.restore()
}
function skirmish(t){
  let tick=t%9;
  if(tick>4.3&&tick<5.8)flyby(tick-4.3,73,false);
  // Far-side batteries fire over the horizon.
  for(let j=0;j<7;j++){
    let a=tick-.9-j*.086;
    if(a<0||a>.67)continue;
    let x=334+a*422,y=182-a*(112+j*4);
    line(x,y,x-24,y+6,'#ff704aa1');line(x,y,x-9,y+2,'#ffdb91');
    glow(x,y,5,fire,.34)
  }
}
