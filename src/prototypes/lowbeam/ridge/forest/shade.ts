import * as T from 'three';
import {stands} from './stands.ts';
import {survey} from './prepare.ts';

// Shear the map along the mountain's spine. This buys a metre per sample
// with a single channel and keeps the unplanted sea outside the atlas.
const width=1280,height=4096,shear=.33,east=368,north=3712;
const mapX=(x:number,z:number)=>x-z*shear+east;
const mapY=(z:number)=>z+north;
export const forestShadeGLSL=/* glsl */`
uniform sampler2D forestMap;
float forestOcclusion(vec2 xz){
  vec2 uv=vec2(xz.x-xz.y*${shear}+${east}.,xz.y+${north}.)/vec2(${width}.,${height}.);
  return texture2D(forestMap,uv).r;
}
`;
function* bake():Generator<void,T.DataTexture>{
  const cover=new Uint8Array(width*height);
  const skyline=new Uint16Array(width*height);
  const trees=stands();
  for(let k=0;k<trees.length;k++){
    if(!(k%384))yield;
    const tree=trees[k];
    const {x,y,z,h,r,dx,dz}=tree;
    const cx=mapX(x,z),cz=mapY(z);
    const radius=1.38*r,limit=radius+Math.abs(dx)+Math.abs(dz)+1;
    for(let j=Math.max(1,Math.floor(cz-limit));j<Math.min(height-1,cz+limit);j++){
      const oz=j+.5-cz;
      for(let i=Math.max(1,Math.floor(cx-limit));i<Math.min(width-1,cx+limit);i++){
        const ox=i+.5-cx+oz*shear,index=j*width+i;
        const d=((ox-dx)**2+(oz-dz)**2)/(radius*radius);
        if(d>.99&&ox*ox+oz*oz>6)continue;
        // The small second lobe at the trunk stays put under a leaning tree.
        const root=Math.max(0,1-(ox*ox+oz*oz)*.18);
        const disk=Math.max(0,1-d);
        const amount=.76*root*root+.61*disk*disk;
        cover[index]=Math.min(255,cover[index]+(255-cover[index])*amount);
        skyline[index]=Math.max(skyline[index],8*(y+h*(1-.9*d)));
      }
    }
  }
  // Trace the low sun through the nearby crowns once, at two heights.
  // Separate exposure for the feet lets needles catch light over a cool,
  // shaded understory. Time of day, wetness and light colour stay dynamic.
  for(let k=0;k<trees.length;k++){
    if(!(k%1024))yield;
    const tree=trees[k];
    const {x,y,z,h,r}=tree;
    const cx=mapX(x,z),cz=mapY(z);
    let light=1,foot=1;
    for(let t=r*1.23+1;t<66;t+=3){
      const i=Math.floor(cx+1.036*t),j=Math.floor(cz-.11*t);
      if(i<0||i>=width||j<0||j>=height)continue;
      const block=skyline[j*width+i]/8-y-t*.075;
      if(block>h*.83)light*=.48;
      if(block>3.5)foot*=.64;
      if(light<.05&&foot<.04)break;
    }
    tree.light=light;tree.foot=foot;
  }
  const map=new T.DataTexture(cover,width,height,T.RedFormat);
  map.name='Nami · forest floor';
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
export const occlusion=survey(bake);
export const forestShade=occlusion.get;

export function shadeSampler(){
  const {data}=forestShade().image;
  return (x:number,z:number)=>{
    const i=Math.floor(mapX(x,z)),j=Math.floor(mapY(z));
    return data&&i>=0&&j>=0&&i<width&&j<height?data[i+j*width]/255:0;
  };
}
