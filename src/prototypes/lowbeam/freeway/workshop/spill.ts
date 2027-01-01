import * as T from 'three';
import type { Link } from '../layout/index.ts';
import { workshop } from '../visit.ts';
import { middle } from './shutter.ts';
import { corner } from './services.ts';

// The sill screens the asphalt directly under the window. Receive the
// remaining light only on the narrow apron, stopping at the through lane.
export function apron(link:Link,s:number){
  const points:number[]=[],uv:number[]=[],indices:number[]=[];
  const {f,u,r}=link.frame(s),origin=link.at(s,middle),p=new T.Vector3();
  for(const end of [-1,1])for(let i=0;i<=8;i++){
    const along=end*corner.along+i*.5-2;
    const j=points.length/3;
    for(const out of [0,1.286]){
      link.at(s+along,workshop.front+out,.012,p).sub(origin);
      points.push(p.dot(f),p.dot(u),p.dot(r));
      uv.push(Math.abs(along)-corner.along,out);
    }
    if(i)indices.push(j-2,j-1,j,j,j-1,j+1);
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(points,3));
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  mesh.setIndex(indices);
  return mesh;
}

export function windowLight(grain:T.Texture,wet:{value:number}){
  return new T.ShaderMaterial({
    uniforms:{grain:{value:grain},wet},blending:T.AdditiveBlending,
    depthWrite:false,transparent:true,toneMapped:false,
    vertexShader:/* glsl */`
      varying vec2 offset;
      varying float fade;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        offset=uv;
        fade=1.-smoothstep(46.,88.,length(v.xyz));
      }
    `,
    fragmentShader:/* glsl */`
      varying vec2 offset;
      varying float fade;
      uniform sampler2D grain;
      uniform float wet;
      void main(){
        vec3 fleck=texture2D(grain,offset*vec2(.66,.41)).rgb;
        float x=offset.x,y=offset.y;
        float sill=smoothstep(.075,.324,y)*(1.-smoothstep(.54,1.286,y));
        float strip=1.-smoothstep(.76,1.39+.23*y,abs(x));
        float mullion=min(abs(x-.354-.165*y),abs(x+.806+.212*y));
        float cut=.21+.79*smoothstep(.042,.145+.23*y,mullion);
        float grainLight=.48+.43*fleck.r+.36*fleck.g;
        float energy=grainLight*(.055+wet*.057*fleck.b)*fade;
        gl_FragColor=vec4(vec3(1.,.509,.186)*(energy*sill*strip*cut),1.);
      }
    `,
  });
}
