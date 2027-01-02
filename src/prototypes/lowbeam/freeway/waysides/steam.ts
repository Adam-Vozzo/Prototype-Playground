import * as T from 'three';
import { meals, soupLevel } from './noodles.ts';

// Each ribbon turns around its own vertical axis, anchored in the broth.
// The stockpot and the two smaller curls per bowl share a single draw.
export type Plume=[x:number,y:number,z:number,width:number,height:number,strength:number];
export function steam(grain:T.Texture,spouts?:Plume[]){
  const clock={value:0};
  const xyz:number[]=[],uv:number[]=[],plumes:number[]=[],indices:number[]=[];
  function plume(x:number,y:number,z:number,w:number,h:number,strength:number){
    const start=xyz.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      xyz.push(x,y,z);uv.push(u,v);
      plumes.push(w,h,strength,start*.31);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  if(spouts)for(const p of spouts)plume(...p);
  else{
    plume(1.522,1.25,-.957,.696,.808,.292);
    plume(1.488,1.25,-.89,.404,.734,.179);
    for(const [x,z] of meals){
      plume(x-.017,soupLevel,z,.297,.403,.177);
      plume(x+.038,soupLevel,z-.036,.179,.312,.128);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('plume',new T.Float32BufferAttribute(plumes,4));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  geometry.boundingSphere!.radius+=1;
  const material=new T.ShaderMaterial({
    uniforms:{grain:{value:grain},clock},side:T.DoubleSide,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,forceSinglePass:true,toneMapped:false,
    vertexShader:/* glsl */`
      attribute vec4 plume;
      varying vec4 st;
      void main(){
        vec3 eye=(modelViewMatrix*vec4(position,1.)).xyz;
        vec3 right=normalize(vec3(modelViewMatrix[0].x,0.,modelViewMatrix[2].x));
        vec3 point=position+right*(uv.x-.5)*plume.x+vec3(0.,plume.y*uv.y,0.);
        st=vec4(uv,plume.z*(1.-smoothstep(21.,39.,length(eye))),plume.w);
        gl_Position=projectionMatrix*(modelViewMatrix*vec4(point,1.));
      }`,
    fragmentShader:/* glsl */`
      varying vec4 st;
      uniform float clock;
      uniform sampler2D grain;
      void main(){
        float v=st.y,u=st.x-.5,time=1.22*clock+st.w;
        float eddy=.126*sin(6.*v-time*1.43)+.066*cos(v*12.-time*2.11);
        vec2 q=vec2(.27*u+.195*st.w,.46*v-.118*time);
        float cloud=texture2D(grain,q).g*.73+texture2D(grain,2.31*q).g*.27;
        float fade=smoothstep(.001,.16,v)*(1.-smoothstep(.43,1.,v))*(1.-smoothstep(.38,.5,abs(u)));
        float width=.106+.137*v;
        float a=(u-eddy*v+(cloud-.5)*.47)/width;
        gl_FragColor=vec4(1.,.867,.713,st.z*fade*exp(-a*a)*smoothstep(.209,.763,cloud));
      }`,
  });
  return {
    clock,
    mount(){
      const mesh=new T.Mesh(geometry,material);
      mesh.name=spouts?'Steam':'Broth steam';
      return mesh;
    },
    dispose(){geometry.dispose();material.dispose();},
  };
}
