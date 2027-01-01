import {clamp,randomStream,smooth} from '../../route.ts';

// All three maps repeat in both directions, including the derivatives at
// their edges. They contain linear scalar data. No image decode or network.
const size=512,mask=size-1;
const byte=(x:number)=>Math.round(clamp(x)*255);
const wrap=(i:number,j:number)=>(i&mask)+(j&mask)*size;
const cut=(u:number,w:number)=>1-smooth(Math.abs(u-Math.round(u))/w);
function reliefMap(height:Float32Array,colour:Uint8Array,gain:number){
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=4*(j*size+i);
    colour[k]=byte(.5+gain*(height[wrap(i-1,j)]-height[wrap(i+1,j)]));
    colour[k+1]=byte(.5+gain*(height[wrap(i,j-1)]-height[wrap(i,j+1)]));
  }
}

export function* grain(){
  const rand=randomStream(90583),pixels=size*size;
  const stone=new Uint8Array(pixels*4),earth=new Uint8Array(pixels*4);
  const cover=new Uint8Array(pixels*4),table=new Float32Array(pixels);
  const lava=new Float32Array(pixels),loam=new Float32Array(pixels);
  for(let i=0;i<pixels;i++)table[i]=rand()-.5;
  function value(x:number,y:number,n:number,offset:number){
    const i=Math.floor(x),j=Math.floor(y),m=n-1;
    const u=smooth(x-i),v=smooth(y-j);
    const a=(i&m)+offset,b=(i+1&m)+offset,c=(j&m)*size,d=(j+1&m)*size;
    return (1-v)*(table[a+c]*(1-u)+table[b+c]*u)+v*(table[a+d]*(1-u)+table[b+d]*u);
  }
  let label=0;
  function joint(x:number,y:number,sx:number,sy:number){
    let a=3,b=3;
    const column=Math.floor(x),row=Math.floor(y);
    for(let j=row-1;j<=row+1;j++)for(let i=column-1;i<=column+1;i++){
      // The dipping series can wrap past -sy in the first row.
      const seed=((i+2*sx)%sx)+((j+2*sy)%sy)*size;
      const dx=x-i-.5-table[seed]*.87,dy=y-j-.5-table[seed+91]*.92;
      const d=dx*dx+dy*dy;
      if(d<a){b=a;a=d;label=table[seed+172];}
      else if(d<b)b=d;
    }
    return Math.sqrt(b)-Math.sqrt(a);
  }
  for(let j=0;j<size;j++){
    for(let i=0;i<size;i++){
      const u=i/size,v=j/size,k=i+j*size,t=k*4;
      const a=value(u*4,v*4,4,4),b=value(u*8,v*8,8,16),c=value(u*16,v*16,16,38);
      const d=value(u*32,v*32,32,64),e=value(u*64,v*64,64,113);
      const f=value(u*128,v*128,128,193),g=value(u*256,v*256,256,0);
      const fine=rand()-.5,crust=.39*e+.29*f+.24*g+.29*fine;
      cover[t]=byte(.5+.67*a+.54*b+.35*c+.24*d+.18*e+.09*f);
      cover[t+1]=byte(.5+.46*c+.41*d+.36*e+.26*f+.15*g);
      cover[t+2]=byte(.8-Math.abs(b+d*.54+e*.26)-.42*Math.abs(c+f*.42));
      cover[t+3]=byte(.48+crust+.29*d+.28*g);
      const s=u+.044*b+.018*d+.0074*e+.0031*g;
      const h=v+.042*a+.014*c+.0091*e+.0037*f;
      // Interrupt the column joints. Long tension cracks and fine diagonal
      // fractures cut across them at a different pitch in each direction.
      const joint0=joint(9*s,5*h,9,5),block=label;
      const joint1=joint(12*(s+h),14*(h-s),12,14);
      const seam=(1-smooth(joint0*6.7+.23*c))*smooth(.48+1.15*b+.82*d+.61*block);
      const vein=(1-smooth(joint1*8.3))*smooth(.54+1.22*a+.82*c);
      const split=cut(5*s-2*h+.36*c+.14*f,.078)*smooth(.47+.83*a+1.12*e);
      const shard=cut(3*s+11*h+.66*d+.21*g,.084)*smooth(.53-.92*b+.57*f);
      const crack=Math.max(seam,split,.83*shard);
      const scab=.42*block+.33*label+.38*d+.46*c+.45*crust;
      const chip=Math.max(0,.18-joint0)*(.52+.81*seam);
      lava[k]=scab*.26+crust*.57-.34*crack-.19*vein-.38*chip;
      stone[t+2]=byte(.538+.37*scab+.54*crust-.36*crack-.18*vein-.4*chip);
      stone[t+3]=byte(.46+.61*a+.49*b+.23*block+.39*crust-.26*vein+.24*crack);
      const moss=Math.max(0,.28-1.1*Math.abs(e+f*.47+g*.19));
      loam[k]=crust*.31+moss*.39+g*.05;
      earth[t+2]=byte(.45+crust*.9+.17*d+.25*e+.31*moss);
      earth[t+3]=byte(.45+.45*c+.36*d+.25*e+.21*f+.42*fine);
    }
    if(!(j%16))yield;
  }
  // Broken tufts lying in the turf and occasional pale needles on the soil.
  // Stamp relief first, then derive a continuous, filtered normal field.
  for(let i=0;i<32000;i++){
    const x=rand()*size,y=rand()*size;
    const angle=rand()*2.54+.31+table[wrap(Math.floor(x/37),Math.floor(y/37))]*2.1;
    const dx=Math.cos(angle),dy=Math.sin(angle),len=3+rand()**2*14;
    const light=(rand()-.33)*.31,veer=(rand()-.5)*.036;
    let last=-1;
    for(let j=0;j<len;j++){
      const k=wrap(Math.round(x+j*dx+veer*j*j),Math.round(y+j*dy));
      if(k===last)continue;
      last=k;
      const t=j/len;
      loam[k]+=.036*(1-t);
      earth[k*4+2]=Math.min(255,Math.max(0,earth[k*4+2]+light*(1-t*.6)*255));
      earth[k*4+3]=Math.min(255,earth[k*4+3]+24*(1-t));
    }
    if(!(i%4096))yield;
  }
  reliefMap(lava,stone,1.22);
  yield;
  reliefMap(loam,earth,2.05);
  return {size,stone,earth,cover};
}
