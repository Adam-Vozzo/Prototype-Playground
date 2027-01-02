import * as T from 'three';
import type { Kit } from '../stations/stock.ts';
import { roofLights } from '../surface/plan.ts';
import { middle } from './shutter.ts';
import { keyLight } from './personal.ts';

// Each piece sits against a 4.355 m datum. The light projects a little
// past the receiving surface, still behind the guard on each wall.
// X, height, projection from the wall, signed half-length (+ is tungsten).
export const wall=4.355;
export const fittings=[
  new T.Vector4(-17.5,2.33,.293,0),
  new T.Vector4(-12.5,2.327,.305,-1.45),
  new T.Vector4(-7.5,2.49,.289,1.395),
  new T.Vector4(7.5,2.102,.296,1.775),
  new T.Vector4(12.5,2.096,.304,1.613),
  new T.Vector4(17.5,2.33,.293,0),
  new T.Vector4(-2.5,2.402,.345,1.64),
  new T.Vector4(2.5,1.622,.337,1.461),
];
export const tubeRadius=.018;
const width=512,height=384,stride=width*4;
const reach=4.24;
const keyWidth=.688,keyBase=1.202,keyHeight=.537;

// Bake visibility once in the unbent frame for both decks. Each 4.24 m
// run gets four projections of its real parts. R stores relief viewed
// straight on. G looks down from the roof strip. B and A look along the
// two edges of the task tube. Slice first at constant X so perspective
// interpolation across the light's cross-section stays exact even on
// long shelf lips, where projecting just the three corners would shear.
export function* bake(f:Kit,first:number){
  const data=new Uint8Array(stride*height*2*4);
  const xyz=f.xyz,ix=f.indices;
  // There is no task tube on the first fire locker. Reuse its two
  // vacant channels for a finer projection of the keys and their lamp.
  const lamps=[...fittings,new T.Vector4(-2.5,keyLight.y,keyLight.depth,keyLight.span/2)];
  for(let slot=0;slot<lamps.length;slot++){
    const {x,y,z,w}=lamps[slot],street=slot>=6,keys=slot===fittings.length;
    const start=keys?0:width*(slot%4)+stride*height*(slot>>2);
    const side=street?-1:1;
    const roof=wall-Math.abs((street?roofLights.inner:roofLights.outer)-middle);
    const far=roofLights.height;
    const toPixel=(v:number)=>((v-x)/(keys?keyWidth:reach)+.5)*width-.5;

    function span(col:number,ch:number,v0:number,v1:number,a:number,b:number,high:number){
      if(v0===v1)return;
      const y0=v0*height-.5,y1=v1*height-.5;
      const lo=Math.max(0,Math.ceil(Math.min(y0,y1)));
      const hi=Math.min(height-1,Math.floor(Math.max(y0,y1)));
      const step=(b-a)/(y1-y0);
      let depth=a+(lo-y0)*step;
      let j=(start+col+lo*stride)*4+ch;
      for(let i=lo;i<=hi;i++,j+=stride*4,depth+=step){
        const value=ch===0||keys&&ch===2?depth/.4:1-1/(high*depth);
        if(value*255>data[j])data[j]=Math.min(255,value*255+.5);
      }
    }
    for(let k=first;k<ix.length;k+=3){
      let a=ix[k]*3,b=ix[k+1]*3,c=ix[k+2]*3;
      if(xyz[a+2]*side> -3.955||xyz[a+1]>3.2||xyz[a+2]*side< -wall-.06)continue;
      if(xyz[a]>xyz[b]){const tmp=b;b=a;a=tmp;}
      if(xyz[b]>xyz[c]){const tmp=c;c=b;b=tmp;}
      if(xyz[a]>xyz[b]){const tmp=b;b=a;a=tmp;}
      const u0=toPixel(xyz[a]),u2=toPixel(xyz[c]);
      if(u0===u2||u0>width-1||u2<0)continue;
      const u1=toPixel(xyz[b]);
      const ay=xyz[a+1],az=wall+side*xyz[a+2];
      const by=xyz[b+1],bz=wall+side*xyz[b+2];
      const cy=xyz[c+1],cz=wall+side*xyz[c+2];
      for(let u=Math.max(0,Math.ceil(u0));u<=Math.min(width-1,u2);u++){
        const t=(u-u0)/(u2-u0);
        const v=u<u1||u1===u2?(u-u0)/(u1-u0):(u2-u)/(u2-u1);
        const h0=ay+(cy-ay)*t,d0=az+(cz-az)*t;
        const h1=u<u1||u1===u2?ay+(by-ay)*v:cy+(by-cy)*v;
        const d1=u<u1||u1===u2?az+(bz-az)*v:cz+(bz-cz)*v;
        if(keys){
          span(u,2,(h0-keyBase)/keyHeight,(h1-keyBase)/keyHeight,d0,d1,0);
          if(Math.max(h0,h1)<y-.008){
            const i=1/(y-h0),j=1/(y-h1);
            span(u,3,(z-d0)*i*.72+.11,(z-d1)*j*.72+.11,i,j,y-keyBase);
          }
          continue;
        }
        span(u,0,h0/3.2,h1/3.2,d0,d1,0);
        if(Math.max(h0,h1)<far-.02){
          const i=1/(far-h0),j=1/(far-h1);
          span(u,1,(roof-d0)*i*.59,(roof-d1)*j*.59,i,j,far);
        }
        if(w===0||Math.max(h0,h1)>y-.027)continue;
        const i=1/(y-h0),j=1/(y-h1);
        for(let ch=2;ch<=3;ch++){
          const lamp=z+(ch===2?-tubeRadius:tubeRadius);
          span(u,ch,(lamp-d0)*i*.84+.125,(lamp-d1)*j*.84+.125,i,j,y);
        }
      }
    }
    yield;
  }
  const map=new T.DataTexture(data,stride,height*2);
  map.name='Bay 06 / task, roof and contact depth';
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export const localLight=/* glsl */`
uniform sampler2D relief;
uniform vec4 fittings[8];
const vec2 size=vec2(.25,.5);
const float width=${reach};
const float datum=${wall};
const float radius=${tubeRadius};
const float height=${roofLights.height};

float localDepth(vec2 origin,float u,float v){
  return texture2D(relief,origin+vec2(u,v)*size).r*.4;
}
vec2 keyShadow(vec3 lamp){
  float u=(p.x-lamp.x)/${keyWidth}+.5;
  vec2 at=size*vec2(u,(p.y-${keyBase})/${keyHeight});
  vec2 d=vec2(.00112,.0031);
  vec4 edge=vec4(texture2D(relief,at+d.xy).b,texture2D(relief,at-d.xy).b,
                 texture2D(relief,at+vec2(d.x,-d.y)).b,texture2D(relief,at+vec2(-d.x,d.y)).b);
  vec4 gap=edge*.4-(datum-p.z);
  float contact=exp2(-.173*dot(smoothstep(vec4(.001),vec4(.021),gap),vec4(1.)));
  float h=max(.008,lamp.y-p.y);
  float q=(p.z-lamp.z)*.72/h+.11;
  if(q<.003||q>.997)return vec2(contact,1.);
  at=size*vec2(u,q);
  vec2 w=vec2(.0005+.006*h,0.);
  float t=(p.y-${keyBase})/(lamp.y-${keyBase});
  vec3 z=vec3(texture2D(relief,at-w).a,texture2D(relief,at).a,texture2D(relief,at+w).a);
  vec2 pen=vec2(texture2D(relief,at-2.*w).a,texture2D(relief,at+2.*w).a);
  float visible=1.-dot(vec3(.19,.272,.19),smoothstep(vec3(.008),vec3(.04),z-t))
    -dot(vec2(.081),smoothstep(vec2(.008),vec2(.04),pen-t));
  return vec2(contact,visible);
}
// Visibility from both sides of the glass, softened along the tube.
// Use separate blocker tests for the direct and indirect contributions.
float glass(vec2 origin,float u,vec2 q,float z){
  vec2 test=vec2(texture2D(relief,origin+vec2(u,q.x)*size).b,
                 texture2D(relief,origin+vec2(u,q.y)*size).a);
  vec2 cut=smoothstep(vec2(.006),vec2(.022),test-z);
  cut*=step(vec2(.003),q)*step(q,vec2(.997));
  return 1.-.5*(cut.x+cut.y);
}
vec3 shade(vec2 origin,float u,float depth,float h,vec4 bulb,float roof){
  vec2 at=vec2(u,h/3.2);
  vec2 dx=vec2(.0026,.0036);
  // Relief off each shoulder and above/below the contact. Only a nearby
  // surface sticking further out than this point can close the hemisphere.
  vec4 occ=vec4(localDepth(origin,at.x-dx.x,at.y),localDepth(origin,at.x+dx.x,at.y),
    localDepth(origin,at.x,at.y-dx.y),localDepth(origin,at.x,at.y+dx.y))-depth;
  vec4 nearby=smoothstep(vec4(.002),vec4(.079),occ);
  float ao=exp2(-.409*dot(nearby,vec4(1.)));
  float v=(roof-depth)*.59/max(.01,height-h);
  float a=texture2D(relief,origin+vec2(u,clamp(v,.003,.997))*size).g;
  float canopy=1.-smoothstep(.009,.025,a-h/height)*step(v,.997);
  float strip=1.;
  if(h<bulb.y-.033&&abs(bulb.w)>0.){
    vec2 q=(bulb.z+vec2(-radius,radius)-depth)*.84/(bulb.y-h)+.125;
    float t=h/bulb.y;
    float penumbra=clamp(.0045*(bulb.y-h),.0015,.009);
    strip=.5*glass(origin,u,q,t)+.25*(glass(origin,u+penumbra,q,t)+glass(origin,u-penumbra,q,t));
  }
  return vec3(ao,canopy,strip);
}
`;
