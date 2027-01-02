import { districts, Yard } from '../freeway/waysides/joinery.ts';
import { setting } from './furniture-meals.ts';

// Project the actual settings onto the boards. Opposite banks swap sides
// and move one bay along, so the lamp keeps the same local offset. The
// three silhouettes share the otherwise unused centre of the return map.
// Coordinates cover 2 × 1 m of tabletop at 128 texels per metre.
export function tableShadows(texels:Uint8Array){
  for(let channel=0;channel<3;channel++){
    const kit=new Yard();
    kit.fine=true;
    setting(kit,districts[2],channel);
    const {xyz,indices}=kit;
    for(let i=0;i<xyz.length;i+=3){
      const h=xyz[i+1],scale=h/(2.46-h);
      xyz[i]=128*(1+xyz[i]+(xyz[i]+(channel===0?.2:-.2))*scale);
      xyz[i+2]=128*(1+xyz[i+2]+(xyz[i+2]-.01)*scale);
    }
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
      const x=xyz[a],y=xyz[a+2],u=xyz[b],v=xyz[b+2],s=xyz[c],t=xyz[c+2];
      const minX=Math.max(0,Math.ceil(Math.min(x,u,s)-.5)),maxX=Math.min(255,Math.max(x,u,s)-.5);
      const minY=Math.max(64,Math.ceil(Math.min(y,v,t)-.5)),maxY=Math.min(191,Math.max(y,v,t)-.5);
      const face=(u-x)*(t-y)-(s-x)*(v-y);
      if(!face)continue;
      for(let j=minY;j<=maxY;j++)for(let k=minX;k<=maxX;k++){
        const dx=k+.5-x,dy=j+.5-y;
        const h=(dx*(t-y)-dy*(s-x))/face,l=(dy*(u-x)-dx*(v-y))/face;
        if(h>=0&&l>=0&&h+l<=1)texels[4*(65536+j*256+k)+channel]=255;
      }
    }
  }
}
