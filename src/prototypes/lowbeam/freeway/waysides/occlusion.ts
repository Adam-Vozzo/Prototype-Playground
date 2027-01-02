import * as T from 'three';
import type { Yard } from './joinery.ts';

// The two roads share this local bake. R sees the ceiling strip from
// above and slightly in front, G looks inward from the open window.
// BA store the work surface below the light and its reflected colour.
// One texel is about 14 mm across. Keep idle scenery out of the bake.
const width=512,height=320;
export function blockers(f:Yard,ceiling:number,zOrigin=0,first=0,last=f.indices.length){
  const data=new Uint8Array(width*height*4);
  const xyz=f.xyz,ink=f.inks,ix=f.indices;
  const sx=width/7.5,sy=height/4.6;
  const proj=new Float32Array(xyz.length);
  for(let pass=0;pass<3;pass++){
    for(let i=0;i<xyz.length;i+=3){
      const x=xyz[i],y=xyz[i+1],z=xyz[i+2]-zOrigin;
      proj[i]=(pass===0?x-.155*(y-1):x)*sx+width*.5-.5;
      proj[i+1]=(pass===0?z-.39*(y-1):pass===1?y-1-.172*z:z)*sy+height*.5-.5;
      proj[i+2]=pass===1?(z+1.8)*70:y*105;
    }
    for(let i=first;i<last;i+=3){
      const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2];
      if(Math.min(xyz[a+1],xyz[b+1],xyz[c+1])>=ceiling||
         Math.max(xyz[a+1],xyz[b+1],xyz[c+1])<.008)continue;
      const u=proj[a],v=proj[a+1],w=proj[a+2];
      const x1=proj[b],y1=proj[b+1],x2=proj[c],y2=proj[c+1];
      const dx=x1-u,dy=y1-v,ex=x2-u,ey=y2-v;
      const det=dx*ey-ex*dy;
      if(Math.abs(det)<.04)continue;
      const left=Math.max(0,Math.ceil(Math.min(u,x1,x2)));
      const right=Math.min(width-1,Math.floor(Math.max(u,x1,x2)));
      const bottom=Math.max(0,Math.ceil(Math.min(v,y1,y2)));
      const top=Math.min(height-1,Math.floor(Math.max(v,y1,y2)));
      if(right<left||top<bottom)continue;
      const i0=ix[i]*4,kind=ink[i0+3];
      if(kind>=8&&kind<=12)continue;
      const colour=pass===2?(kind<0?146:
        (Math.round(7*ink[i0])<<5)|(Math.round(7*ink[i0+1])<<2)|Math.round(3*ink[i0+2])):0;
      const ds=ey/det,dt=-dy/det,dz=proj[b+2]-w,ez=proj[c+2]-w;
      for(let y=bottom;y<=top;y++){
        let s=((left-u)*ey-(y-v)*ex)/det,t=((y-v)*dx-(left-u)*dy)/det;
        let p=(y*width+left)*4+pass;
        for(let x=left;x<=right;x++,p+=4,s+=ds,t+=dt){
          if(s<0||t<0||s+t>1)continue;
          const depth=w+s*dz+t*ez;
          if(depth<=data[p])continue;
          data[p]=Math.min(255,depth);
          if(pass===2)data[p+1]=colour;
        }
      }
    }
  }
  const map=new T.DataTexture(data,width,height);
  map.name='Wayside / lamp, opening and bounce';
  map.needsUpdate=true;
  return map;
}

// Shared between the five service-area kitchens and Nami. The height map
// is stored in the same shop frame as the projection above.
export const workLight=/* glsl */`
uniform sampler2D shade;
vec2 address(vec2 p){return .5+p/vec2(7.5,4.6);}
float shadowAt(vec2 uv,float h){
  return smoothstep(.006,.032,textureLod(shade,uv,0.).r*(255./105.)-h);
}
float filteredShadow(vec2 uv,float height){
  const vec2 stepUV=vec2(1./512.,1./320.);
  // Quadratic B-spline in texel space. Blend visibility after the depth
  // test, so a bright edge cannot leak through a thin sill or tray.
  vec2 t=fract(uv/stepUV);
  vec2 a=.5*(1.-t)*(1.-t),c=.5*t*t;
  vec2 centre=uv+stepUV*(.5-t);
  vec3 wx=vec3(a.x,1.-a.x-c.x,c.x);
  vec3 wy=vec3(a.y,1.-a.y-c.y,c.y);
  float blocked=0.;
  for(int j=0;j<3;j++){
    vec2 q=centre+vec2(0.,(float(j)-1.)*stepUV.y);
    vec2 dx=vec2(stepUV.x,0.);
    blocked+=wy[j]*dot(wx,vec3(shadowAt(q-dx,height),shadowAt(q,height),shadowAt(q+dx,height)));
  }
  return blocked;
}
// The cabinet, shelves and objects on the counter cast into one another.
// Compare the receiver along both axes. Behind a lip the work light drops
// out, but light reflected by an exposed surface below can still reach it.
void windowLight(vec3 q,vec3 n,out float key,out float openSky,out vec3 bounce){
  vec2 task=address(q.xz-vec2(.155,.39)*(q.y-1.));
  float height=q.y+.012*(1.-abs(n.y));
  key=1.-filteredShadow(task,height);
  vec2 front=address(vec2(q.x,q.y-1.-.172*q.z));
  float sill=texture2D(shade,front).g*(255./70.)-1.8-q.z;
  vec2 floorUV=address(q.xz);
  vec2 below=texture2D(shade,floorUV).ba;
  float recess=below.x*(255./105.)-q.y;
  float raised=smoothstep(.014,.11,recess),lip=smoothstep(.018,.12,sill);
  openSky=(1.-.58*lip)*(1.-.38*raised);
  float v=floor(below.y*255.+.5);
  vec3 dye=vec3(floor(v/32.)/7.,mod(floor(v/4.),8.)/7.,mod(v,4.)/3.);
  float transfer=smoothstep(-.88,-.16,recess)*(1.-smoothstep(-.10,-.014,recess));
  bounce=dye*transfer*(.54-.46*n.y);
}
`;
