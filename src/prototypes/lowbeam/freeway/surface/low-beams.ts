import * as T from 'three';
import { smooth } from '../../route.ts';
import type { FleetCar } from '../../fleet/index.ts';
import { shapes } from '../../fleet/dimensions.ts';

// A pair per car. The beam reaches the camera before its driver does, so
// rank by the patch of asphalt it illuminates, not the rear axle.
const slots=8;
export function lowBeams(){
  const bulbs=Array.from({length:slots},()=>new T.Vector4());
  const aim=Array.from({length:slots},()=>new T.Vector4());
  const range=new Float32Array(slots+1);
  const count={value:0};
  const eye=new T.Vector3(),forward=new T.Vector3();
  let limit=slots;
  function begin(camera:T.PerspectiveCamera,quality:number){
    eye.copy(camera.position);
    camera.getWorldDirection(forward);
    limit=quality?slots:4;
    count.value=0;
  }
  function setFleet(cars:readonly FleetCar[]){
    range.fill(Infinity);
    let n=0;
    for(const car of cars){
      if(car.visibility===0)continue;
      const e=car.matrix.elements,shape=shapes[car.kind];
      const x=e[12]+shape.front*e[8],y=e[13]+shape.front*e[9],z=e[14]+shape.front*e[10];
      const dx=x-13*e[8]-eye.x,dy=y-13*e[9]-eye.y,dz=z-13*e[10]-eye.z;
      // Retain lights for mirrors while biasing the main view.
      const away=Math.min(0,dx*forward.x+dy*forward.y+dz*forward.z);
      const d2=dx*dx+dy*dy+dz*dz+.44*away*away;
      if(d2>122**2||d2>=range[limit])continue;
      let i=Math.min(n,limit);
      while(i&&range[i-1]>d2){
        range[i]=range[i-1];
        if(i<limit){bulbs[i].copy(bulbs[i-1]);aim[i].copy(aim[i-1]);}
        i--;
      }
      range[i]=d2;
      if(i===limit)continue;
      // The sign encodes halogen / cool sealed beam. It stays fixed when
      // vehicles exchange priority on opposite sides of the camera.
      const warm=car.kind===2||car.kind>=4;
      bulbs[i].set(x,y,z,shape.w*(warm?-.75:.73));
      aim[i].set(-e[8],-e[9],-e[10],(car.visibility??1)*(warm?.91:1));
      n=Math.min(limit,n+1);
    }
    const edge=Math.min(122,Math.sqrt(range[limit]));
    for(let i=0;i<n;i++)aim[i].w*=smooth((edge-Math.sqrt(range[i]))/Math.min(28,Math.max(1,edge*.3)));
    count.value=n;
  }
  return {begin,setFleet,uniforms:{bulbs:{value:bulbs},aim:{value:aim},litCars:count}};
}

export const lowBeamShader=/* glsl */`
uniform vec4 bulbs[${slots}],aim[${slots}];
uniform int litCars;
// A light on the inside of a bend grazes the barrier. A light crossing
// overhead cannot reach through the bridge. h is relative to the pitched
// floor of the donor car, so the cutoff follows changes of grade.
vec3 passingLight(vec3 p,float film,float grit,float jitter,out vec3 glint){
  glint=vec3(0.);
  vec3 beamSum=vec3(0.);
  // litCars never exceeds the uniform array. A dynamic bound keeps mobile
  // and D3D shader compilers from expanding all eight pairs into the road.
  for(int i=0;i<litCars;i++){
    vec3 d=p-bulbs[i].xyz;
    vec3 f=aim[i].xyz;
    float z=dot(d,f);
    if(z<.04||z>42.)continue;
    vec2 r=vec2(-f.z,f.x);
    float x=dot(d.xz,r);
    float h=d.y-f.y*z;
    if(abs(x)>1.95+.23*z||h< -1.36||h>1.5)continue;
    float span=abs(bulbs[i].w);
    bool amber=bulbs[i].w<0.;
    vec3 tint=amber?vec3(1.,.81,.52):vec3(.785,.903,1.);
    float height=span>.72?.83:.62;
    float cutoff=1.-smoothstep(-.13,.26,h-height+.013*z+.11*step(0.,x));
    float feather=smoothstep(-1.36,-.23,h)*smoothstep(.04,2.16,z)*(1.-smoothstep(12.,42.,z));
    float radius=.66+z*.213;
    float u=abs(abs(x+.022*z)-span);
    float pair=1.-smoothstep(.12*radius,radius,u);
    float beam=aim[i].w*feather*cutoff;
    float centre=1.-smoothstep(.23,1.32,u/(.18+.064*z));
    beamSum+=tint*beam*(.74*pair+.48*centre)/(1.+.032*z+.00078*z*z);
    // Specular paths terminate at the mirrors of the two real lenses.
    // A fragmented return is visible only looking towards the oncoming car.
    if(film>.01 && z<28.){
      vec3 eye=cameraPosition-bulbs[i].xyz;
      float front=dot(eye,f);
      float t=clamp(z/max(1.,front),0.,1.);
      float ray=abs(x-dot(eye.xz,r)*t)-span*(1.-t);
      float ripple=strip(ray+jitter,.135+.008*z,.216+.009*z);
      float incident=abs(max(.02,eye.y-front*f.y)*t-(1.-t)*height);
      float image=1./(1.+6.7*incident*incident);
      glint+=tint*beam*film*grit*pair*ripple*(.082+.86*image)
             *smoothstep(1.,7.,front)*(1.-smoothstep(13.,28.,z));
    }
  }
  return beamSum;
}
`;
