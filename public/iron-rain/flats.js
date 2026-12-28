'use strict';
// A single tile of wet volcanic sand, sampled in world coordinates. A separate
// palette per scanline handles the distance haze and the flash of the sky.
const flats=(()=>{
  const pad=16,w=W+pad*2,h=H+pad;
  const surface=layer(w,h),ctx=surface.getContext('2d');
  const image=ctx.createImageData(w,h),pixels=new Uint32Array(image.data.buffer);
  const colors=new Uint8ClampedArray(256*4),lut=new Uint32Array(colors.buffer);
  const tile=new Uint8Array(1024*1024),random=rng(610277);
  // Interpolate a periodic noise field on each axis independently. The
  // elongated channels have the same banks from either end of the beach.
  const sample=new Float32Array(256*256);
  for(let i=0;i<sample.length;i++)sample[i]=random();
  function grain(i,j,maskX,maskY){
    const x=i|0,y=j|0,u=i-x,v=j-y;
    const a=x&maskX,b=x+1&maskX,d=(y&maskY)*256,e=(y+1&maskY)*256;
    return (sample[d+a]*(1-u)+sample[d+b]*u)*(1-v)+(sample[e+a]*(1-u)+sample[e+b]*u)*v
  }
  function strand(x,u,y){
    const shoal=.57*grain(x/32,u/64,15,7)+.26*grain(x/16,u/16,31,31)
      +.12*grain(x/4,u/8,127,63)+.05*random();
    const chop=grain(x/2,u/4,255,127);
    const wet=shoal>.54,shore=abs(shoal-.54)<.017;
    let value=wet?17+chop*18:4+chop*9;
    if(shore)value=wet?10+chop*12:3+chop*5;
    if(wet&&chop>.78)value+=9;
    if(!wet&&chop>.81)value+=9;
    const p=x*2+y;
    tile[p]=value;tile[p+1]=value*.92;tile[p+1024]=value*1.06;tile[p+1025]=value*.98
  }
  for(let u=0;u<512;u++)for(let x=0;x<512;x++)strand(x,u,u*2048);
  // Glints, ripples, and seams of sharp black gravel. Stamp both prevailing
  // wind directions so the water still reads at grazing incidence.
  for(let i=0;i<59000;i++){
    let x=random()*1024|0,u=random()*1024|0;
    const wet=(tile[x+1024*u]&63)>16;
    const len=1+(wet?14:5)*random()**2,light=random();
    const v=wet?(light>.96?62:light>.74?43:light>.52?33:17):(light>.91?25:light>.7?13:4);
    const stride=i%2?1:1024,offset=i%2?1024:1;
    const azimuth=wet?(i%2?64:128):0;
    for(let j=0;j<len;j++){
      const index=(x+u*1024+j*stride+(j>len*.6&&i%4<2?offset:0))&1048575;
      tile[index]=v+azimuth
    }
  }
  const gravel=layer(192,32);
  function scatter(){
    const prev=c;c=gravel.getContext('2d');
    for(let i=0;i<4;i++){
      let x=24+48*i;
      oval(x,23,23,4,'#01050abd');
      for(let j=0;j<8;j++){
        const a=random()*36-18,y=22+random()*4;
        rock(x+a,y,2+random()*4,1+random()*4,['#060911','#101722','#1b2535','#3a4960'])
      }
      rock(x,22,13+i,9+i*2,['#060a13','#0f1521','#202c41','#4a596c']);
      rock(x+7,24,9,7,['#060911','#0d131c','#1c2635','#425360']);
      for(let n=0;n<46;n++){
        let dx=random()*23-12,dy=random()*5-2.5;
        rect(x+dx,20+dy+sin(dx*4)*2,n%5?1:3,1,n%7?'#090e16':'#27334b')
      }
    }
    c=prev
  }
  scatter();
  const outcrops=[
    [43,301,1.65],[106,351,1.27],[155,457,1.77],[202,449,.64],[236,497,.94],[664,378,1.6],
    [720,315,1.85],[603,372,.85],[310,541,1.56],[495,587,1.7],[327,-322,.8],
    [255,-162,.49],[358,-319,.52],[589,-273,.57],[524,39,.39],[387,144,.34]
  ];
  for(let i=0;i<48;i++){
    const anchor=outcrops[i%11];
    outcrops.push([anchor[0]+random()*90-45,anchor[1]+random()*61-12,.11+random()*.74])
  }
  for(let i=0;i<233;i++){
    const x=160+random()*717,u=random()*933-447;
    if(tile[(x|0)+((u&1023)<<10)]<16)outcrops.push([x,u,.09+random()**3*.26])
  }
  // Cache the static broadside until a flash or camera movement occurs.
  const cache={};
  function draw(p,lightning){
    const {cs,sn,k,scale,tilt,cx,cy,px,py,horizon}=p;
    const top=max(0,floor(horizon));
    if(cache.cs!==cs||cache.sn!==sn||cache.k!==k||cache.scale!==scale||
        cache.tilt!==tilt||cache.cx!==cx||cache.cy!==cy||cache.px!==px||
        cache.py!==py||cache.horizon!==horizon||cache.lightning!==lightning){
      cache.cs=cs;cache.sn=sn;cache.k=k;cache.scale=scale;cache.tilt=tilt;
      cache.cx=cx;cache.cy=cy;cache.px=px;cache.py=py;cache.horizon=horizon;cache.lightning=lightning;
      const a=sn*sn,b=cs*cs;
      for(let y=top;y<h;y++){
        // At constant screen height every pixel has the same depth. Step
        // directly along the turned ground plane using fixed-point texels.
        const dy=cy-y,dd=dy/max(.00001,tilt*scale-dy*k),ds=(1+k*dd)/scale;
        const dx=(-pad-cx)*ds,stepX=round(sn*ds*65536),stepU=round(cs*ds*65536);
        let x=(px+dd*cs+dx*sn)*65536|0,u=(py-dd*sn+dx*cs)*65536|0;
        const fade=clamp((y-horizon)/20,0,1);
        const haze=max(0,1-(y-horizon)/67),dim=1-.52*(y-horizon)/(h-horizon);
        const ambient=14*haze*haze+lightning*(17+17*haze);
        // Each wave crest carries a direction bit. Its reflection grows
        // stronger when the viewer looks across it instead of along it.
        for(let i=0;i<192;i++){
          const light=i<64?i:25+((i&63)-25)*(i<128?a:b);
          const value=light*dim*(.99+lightning*1.5)+ambient,j=i*4;
          colors[j]=value*.68;colors[j+1]=value*.84;colors[j+2]=value*1.1+2;colors[j+3]=255*fade
        }
        let pos=y*w;
        for(let i=0;i<w;i++){
          pixels[pos++]=lut[tile[((x>>16)&1023)+(((u>>16)&1023)<<10)]];
          x+=stepX;u+=stepU
        }
      }
      ctx.putImageData(image,0,0,0,top,w,h-top);
      ctx.imageSmoothingEnabled=false;
      for(let i=0;i<outcrops.length;i++){
        const stone=outcrops[i],f=stone[0]-px,v=stone[1]-py,d=f*cs-v*sn;
        if(1+k*d<.08)continue;
        const s=scale/(1+k*d),x=pad+cx+(f*sn+v*cs)*s,y=cy-tilt*d*s;
        const r=stone[2]*s;
        if(x< -24*r||x>w+24*r||y<top+22||y>h+24*r)continue;
        ctx.drawImage(gravel,(i&3)*48,0,48,32,round(x-24*r),round(y-23*r),round(48*r),round(32*r))
      }
    }
    c.drawImage(surface,0,top,w,h-top,-pad,top,w,h-top)
  }
  return {draw}
})();
