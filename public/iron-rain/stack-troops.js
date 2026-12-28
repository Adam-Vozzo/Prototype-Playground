'use strict';
// Build horizontal slices for each stride. One atlas covers the full turn
// from head-on to profile, plus the yaw of troops changing lanes.
// The painter's order within each stack is bottom to top, rear to front.
const stackedRanks=(()=>{
  const colors=[
    [0,0,0],[3,5,10],[9,14,24],[19,27,39],[34,46,62],[55,72,88],
    [89,111,134],[145,172,192],[89,27,24],[181,48,29],[247,71,36],
    [255,151,83],[255,221,159]
  ];
  const palettes=[0,.45,1,-1].map(f=>colors.map(([r,g,b],i)=>{
    if(f<0)return i<3?[47,28,33]:i>7?[255,232,169]:[243,199,146];
    const s=f*(i>=8?.18:i===1?.035:i<4?.19:.24+.17*(i-4));
    return [r+147*s,g+161*s,b+174*s]
  }));
  function stack(n,h){
    const slices=new Uint8Array(n*n*h);
    // Width across the formation, depth towards the viewer, height up.
    function box(x,d,z,w,l,t,ink,cut=0){
      x=round(x-(w-1)/2)+n/2;d=round(d-(l-1)/2)+n/2;
      for(let k=z;k<z+t;k++)for(let j=0;j<l;j++){
        const m=max(0,cut-min(j,l-1-j)),p=(k*n+d+j)*n+x;
        slices.fill(ink,p+m,p+w-m)
      }
    }
    return {n,h,slices,box}
  }
  function infantryFrame(kind,frame){
    const a=stack(20,21),box=a.box,heavy=kind===2,scout=kind===1,
      stride=frame*PI/4,up=frame%4===1?1:0,b=6+up+(heavy?1:scout?-1:0);
    for(let s of [-1,1]){
      let step=round(3*sin(stride)*s),lift=max(0,round(2*cos(stride)*s));
      // Boots, shins, knees, shoulder caps and swinging arms.
      box(s*2,step+.5,lift,2,4,2,1);
      box(s*2,step,lift+1,2,2,3,s>0?3:2);
      box(s*2,step+1,lift+1,2,2,1,3);
      box(s*2,round(step*.55),3+round(lift*.5),2,3,3,step>0?4:2);
      box(s*2,round(step*.55)+1,4+round(lift*.5),2,1,1,s>0?5:3);
      box(s*2,0,b-2,2,3,3,2);
      let shoulder=s*(heavy?4:3);
      box(shoulder,-round(step*.5),b+1,2,3,4,2);
      box(shoulder,1-round(step*.5),b+1,2,3,1,4);
      box(shoulder,0,b+3,heavy?4:2,4,2,heavy?4:3);
      box(shoulder,0,b+5,heavy?3:2,3,1,s<0?6:5);
      if(scout)box(shoulder,2,b+4,2,1,1,9)
    }
    box(0,-2,b,5,3,6,2);
    box(0,-4,b+1,4,2,4,1);
    box(0,-4,b+5,4,2,1,4);
    box(0,0,b-1,5,4,6,2);
    box(0,0,b+2,5,5,4,4,1);
    box(0,2,b+2,3,1,3,3);
    box(0,2,b+4,1,1,1,7);
    // Rifle carried at the waist, muzzle offset from the helmet.
    box(-.5,3,b+1,6,2,2,1);
    box(-1,3,b+2,5,1,1,5);
    box(-2,4,b+1,heavy?3:2,heavy?7:5,2,2);
    box(-2,4,b+3,heavy?3:1,heavy?7:5,1,heavy?8:4);
    box(-2,7,b+2,heavy?3:1,4,1,heavy?5:4);
    box(-2,8,b+3,1,2,1,heavy?10:6);
    if(heavy){
      box(-2,7,b+2,2,1,1,10);
      box(4,0,b+5,4,6,3,2,1);
      box(4,0,b+8,4,6,1,6,1);
      box(4,3,b+6,2,1,1,11)
    }
    const head=b+5+(heavy?1:0);
    box(0,1,head,3,3,4,1);
    box(0,1,head+1,5,4,2,2,1);
    box(0,1,head+3,5,4,1,5,1);
    box(0,1,head+4,3,3,1,6,1);
    box(-1,1,head+4,1,2,1,7);
    box(0,3,head+2,3,2,1,scout?11:10);
    box(0,2,head+2,5,1,1,scout?10:9);
    box(0,3,head+1,3,2,1,scout?9:8);
    return a
  }

  function walkerFrame(frame){
    const a=stack(80,68),box=a.box,angle=frame*PI/4;
    const h=29+round(sin(2*angle));
    // Four independent reverse-jointed pistons. Diagonally opposed legs
    // move together, from planted claws through knee lift and extension.
    for(let side of [-1,1])for(let end of [-1,1]){
      let s=side*end,step=round(6*sin(angle)*s),lift=max(0,round(5*cos(angle)*s));
      const foot=side*(end>0?21:15),d=end*12+step,knee=side*(end>0?27:21);
      box(foot,d,lift,11,15,3,1,3);
      box(foot,d,lift+3,10,13,1,4,3);
      for(let j=-1;j<=1;j++)box(foot+3*j,d+6,lift+1,2,5,2,3,1);
      let bend=15+lift;
      for(let z=lift+4;z<h+5;z++){
        let t=z<bend?(z-lift-4)/11:1-(z-bend)/(h+5-bend);
        let x=round(knee*t+(1-t)*(z<bend?foot:side*14));
        let depth=round((z<bend?d:end*9)*(1-t)+t*(d+3));
        const width=z<bend?6:8;
        box(x,depth,z,width,width,1,2,1);
        box(x+side*2,depth,z,2,width-3,1,z<bend?4:3);
        box(x-side*2,depth+width/2,z,2,1,1,z<bend?5:3);
        if(abs(z-bend)<4){
          box(x,depth,z,9,10,1,z===bend+3?6:3,2);
          if(z===bend+1)box(x,depth+5,z,5,2,1,9)
        }
      }
    }
    box(0,0,h-2,33,23,10,1,4);
    box(0,0,h,39,26,3,3,3);
    // A flared armored prow, single luminous sensor slit, paired outriggers.
    for(let z=0;z<21;z++){
      let lip=min(z,4,20-z);
      box(0,-1,h+z,35+2*lip,25+lip*2,1,z<4?2:z===20?5:3,5);
      if(z>3&&z<18){
        box(0,15,h+z,24,2,1,z>7&&z<13?1:4);
        box(9,16,h+z,3,2,1,8)
      }
    }
    for(let s of [-1,1]){
      box(s*22,0,h+4,9,23,12,2,2);
      box(s*22,0,h+16,9,23,1,5,2);
      box(s*22,15,h+7,5,12,5,1,1);
      box(s*22,15,h+12,5,12,1,4,1);
      box(s*22,21,h+9,3,1,1,9);
      box(s*26,0,h+6,2,17,7,1);
      for(let j=-1;j<=1;j++)box(s*26,j*5,h+6,2,3,6,3);
      box(s*26,5,h+10,2,10,2,9);
      box(s*26,7,h+11,2,6,1,10);
      box(s*26,-7,h+8,2,4,2,4);
      box(s*25,15,h+8,1,8,2,8);
      for(let j=-2;j<=2;j++)box(s*22,3*j,h+17,6,1,1,2);
      box(s*14,12,h+4,4,4,13,2);
      box(s*14,12,h+17,4,4,1,6)
    }
    box(0,16,h+10,23,2,2,9);
    box(-3,17,h+11,17,1,1,10);
    box(-7,17,h+11,6,1,1,12);
    box(0,10,h+18,26,6,1,6,2);
    box(0,0,h+21,19,16,4,2,2);
    box(0,0,h+25,19,16,1,5,2);
    box(-2,7,h+23,11,2,1,8);
    for(let x of [10,13]){
      let len=x===10?11:6;
      box(x,-7,h+20,1,1,len,4);
      box(x,-7,h+20+len,1,1,1,10)
    }
    return a
  }

  // Rotate each sheet around the same pivot. Sampling from the destination
  // keeps the compressed plan view solid even when the column turns.
  function project(model,heading,w,height,foot){
    const {slices,n,h}=model,co=cos(heading),si=sin(heading),u=n/2;
    const squash=.224+.116*co*co;
    const result=new Uint8Array(w*height);
    const extent=ceil((abs(co)+abs(si))*u);
    for(let d=-extent;d<=extent;d++)for(let x=-w/2;x<w/2;x++){
      const ix=round(x*co+d*si)+u,iy=round(d*co-x*si)+u;
      if(ix<0||ix>=n||iy<0||iy>=n)continue;
      let k=iy*n+ix,dst=(foot+round(d*squash))*w+w/2+x;
      for(let z=0;z<h;z++,dst-=w,k+=n*n){
        const id=slices[k];
        if(id)result[dst]=id
      }
    }
    return result
  }
  // Infantry share frequent poses. The single walker is large and only a
  // few of its headings are visible, so bake its poses one at a time.
  const turnStep=PI/12,zero=2,headings=11;
  function atlas(kind,step,heading){
    const big=kind===3,w=big?94:22,h=big?88:26,foot=big?73:22;
    const frames=big?1:8,angles=big?1:headings;
    const sheet=layer(frames*w,angles*4*h),ctx=sheet.getContext('2d');
    const image=ctx.createImageData(sheet.width,sheet.height),rgba=image.data;
    for(let frame=0;frame<frames;frame++){
      const model=big?walkerFrame(step):infantryFrame(kind,frame);
      for(let j=0;j<angles;j++){
        const pixels=project(model,((big?heading:j)-zero)*turnStep,w,h,foot);
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const id=pixels[y*w+x];if(!id)continue;
          let dst=((j*h+y)*sheet.width+frame*w+x)*4;
          for(let l=0;l<4;l++,dst+=angles*h*sheet.width*4){
            const color=palettes[l][id];
            rgba[dst]=color[0];rgba[dst+1]=color[1];rgba[dst+2]=color[2];rgba[dst+3]=255
          }
        }
      }
    }
    ctx.putImageData(image,0,0);
    return {sheet,w,h,foot}
  }
  const cache=[];
  // Build the small battalion sheets in spare time before a view switch.
  // Draw still works synchronously on browsers without idle callbacks.
  if(typeof requestIdleCallback==='function'){
    for(let i=0;i<3;i++)requestIdleCallback(()=>{if(!cache[i])cache[i]=atlas(i)})
  }
  function draw(e,x,y,scale,yaw,light){
    const kind=e.kind,big=kind===3;
    const frame=floor(e.step*4/PI)&7,heading=clamp(round(yaw/turnStep)+zero,0,headings-1);
    const key=big?3+heading*8+frame:kind;
    const {sheet,w,h,foot}=cache[key]||(cache[key]=atlas(kind,frame,heading));
    const state=e.hurt>0?3:light>.64?2:light>.19?1:0;
    const sw=round(w*scale),sh=round(h*scale);
    x=round(x);y=round(y);
    if(e.banner&&!big){
      let u=x+round(4*scale),v=y-round((kind===2?27:23)*scale);
      let old=c.fillStyle;
      rect(u,v,max(1,scale),y-v,'#171625');
      rect(u,v,max(1,scale),1,'#d4ad74');
      for(let j=1;j<10;j++){
        const top=v+sin(frame*PI/4-j*.6)*scale;
        rect(u+j*scale,top,ceil(scale),scale*(5-j*.22),j<3?'#c43b24':'#812312');
        if(j===4||j===6)rect(u+j*scale,top+scale,scale,scale*2,'#eba15f')
      }
      c.fillStyle=old
    }
    c.drawImage(sheet,big?0:frame*w,(big?state:state*headings+heading)*h,w,h,x-round(sw/2),y-round(sh*foot/h),sw,sh)
  }
  return {draw}
})();
