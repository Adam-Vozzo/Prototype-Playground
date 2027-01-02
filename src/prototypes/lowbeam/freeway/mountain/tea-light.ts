import * as T from 'three';
import type { Yard } from '../waysides/joinery.ts';
import { blockers } from '../waysides/occlusion.ts';

// The screen, shelf and counter lie within the same local frame. Move the
// bake inwards for the deep recess behind the kitchen. The first channel
// keeps the lamp's depth. The others gather the colour of the table below.
// Filter colour after unpacking, never filter the palette indices themselves.
export function teaLight(yard:Yard,first:number,last:number){
  const map=blockers(yard,2.353,-19.69-.712,first,last);
  const {width,height}=map.image;
  const data=map.image.data!;
  for(let j=0;j<height;j++){
    const z=(j+.5-height*.5)*4.6/height-.712;
    for(let i=0;i<width;i++){
      const p=4*(j*width+i),x=(i+.5-width*.5)*7.5/width;
      const h=data[p+2]/105,dye=data[p+3];
      // Only the worktops can reflect the strip into the lower part of
      // the room. A vessel above one occludes the surface underneath.
      const r=Math.max(0,Math.abs(x)-1.14);
      const fall=1/(1+.57*r*r+.762*(z+.23)**2);
      const light=(h<.86||h>1.14?0:h>1.013?.27:1)*fall;
      data[p+1]=Math.round(light*(dye>>5)*255/7);
      data[p+2]=Math.round(light*(dye>>2&7)*255/7);
      data[p+3]=Math.round(light*(dye&3)*255/3);
    }
  }
  map.name='Nami / canopy shadow and counter radiance';
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

export const teaGLSL=/* glsl */`
vec3 reflectedTable(vec3 q,vec3 n){
  // The footprint of the lower hemisphere grows with receiver height.
  // A wall turned away from the timber sees the floor or the stove instead.
  float h=q.y-.985;
  float span=.046+.714*max(0.,h);
  vec2 sampleAt=address(q.xz+n.xz*span*.884);
  float mip=clamp(log2(span*84.),1.8,6.5);
  vec3 deposit=textureLod(shade,sampleAt,mip).gba;
  return deposit*(.58-.5*n.y)*smoothstep(-.049,.024,h)*(1.-smoothstep(.418,1.55,h));
}
void windowFalloff(vec3 q,vec3 n,out float key,out float sky,out vec3 bounce){
  vec2 task=address(q.xz-vec2(.155,.39)*(q.y-1.));
  key=1.-filteredShadow(task,q.y+.012*(1.-abs(n.y)));
  bounce=reflectedTable(q,n);
  float recess=clamp((.792-q.z)*.32,.0,1.);
  sky=mix(1.,.45,recess)*(.69+.31*key);
}
`;
