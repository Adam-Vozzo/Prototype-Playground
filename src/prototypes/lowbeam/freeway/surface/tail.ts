import { lowBeams } from './low-beams.ts';
import * as T from 'three';
import type { FleetCar } from '../../fleet/index.ts';
import { shapes } from '../../fleet/dimensions.ts';
import { smooth } from '../../route.ts';

// The visible fleet already carries its exact road transform, including
// the grade and chase-camera fade. These offsets match the rear clusters
// on the liftback, sedan, cab, estate, courier and cargo box respectively.
const rear=shapes.map(shape=>shape.kind===5?3.644:shape.rear-.05);
const span=[.62,.55,.58,.73,.81,.793];
const capacity=6;

export function tailLights() {
  const positions=Array.from({length:capacity},()=>new T.Vector4());
  const directions=Array.from({length:capacity},()=>new T.Vector4());
  const fronts=lowBeams();
  const distances=new Float32Array(capacity);
  const count={value:0};
  const eye=new T.Vector3();
  let limit=capacity;

  function begin(camera:T.PerspectiveCamera,quality:number) {
    count.value=0;
    limit=quality===0?3:capacity;
    eye.copy(camera.position);
    fronts.begin(camera,quality);
  }

  function setFleet(fleet:readonly FleetCar[]) {
    fronts.setFleet(fleet);
    let n=0;
    for (const car of fleet) {
      const e=car.matrix.elements,rearZ=rear[car.kind];
      const x=e[12]+rearZ*e[8],y=e[13]+rearZ*e[9],z=e[14]+rearZ*e[10];
      const d2=(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2;
      if (d2>=90**2 || (n===limit && d2>=distances[n-1])) continue;
      let i=Math.min(n,limit-1);
      while (i && distances[i-1]>d2) {
        distances[i]=distances[i-1];
        positions[i].copy(positions[i-1]);
        directions[i].copy(directions[i-1]);
        i--;
      }
      const power=(car.visibility??1)*(.057+car.brake*.338)*smooth((90-Math.sqrt(d2))/28);
      positions[i].set(x,y,z,span[car.kind]);
      directions[i].set(e[8],e[9],e[10],power);
      distances[i]=d2;
      n=Math.min(n+1,limit);
    }
    count.value=n;
  }
  return {begin,setFleet,uniforms:{...fronts.uniforms,tails:{value:positions},back:{value:directions},tailCount:count}};
}

export const tailShader=/* glsl */`
uniform vec4 tails[${capacity}],back[${capacity}];
uniform int tailCount;
float spill(vec3 p,float water,float fleck,float chip){
  float sum=0.;
  for(int i=0;i<tailCount;i++){
    vec3 offset=p-tails[i].xyz;
    // The two roads of a stacked crossing can have identical xz.
    if(abs(offset.y)>1.1 || dot(offset,offset)>81.) continue;
    float z=dot(offset,back[i].xyz);
    if(z<-.65) continue;
    vec2 right=vec2(back[i].z,-back[i].x);
    float x=dot(right,offset.xz);
    float rim=abs(x)-tails[i].w;
    float foot=1./(1.+6.2*rim*rim+.93*(z-.33)*(z-.33));
    vec3 eye=cameraPosition-tails[i].xyz;
    float rear=dot(eye,back[i].xyz);
    float t=clamp(z/max(1.,rear),0.,.51);
    float u=abs(x-dot(right,eye.xz)*t)-tails[i].w*(1.-t);
    float column=strip(u+chip,.154,.268)*smoothstep(.15,3.,rear);
    column*=fleck*(1.-smoothstep(1.3,8.4,z))*water;
    sum+=back[i].w*(.52*foot+column)*smoothstep(-.65,.16,z)*(1.-smoothstep(7.,9.,length(offset)));
  }
  return sum;
}
`;
