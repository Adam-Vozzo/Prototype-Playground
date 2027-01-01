import { Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import type { Vector4 } from 'three'

// Premultiplied blending lets the same patch absorb light under the chassis
// and add a small pool behind each lamp. The venue owns the wet reflection.
export function contact(radio:Vector4) {
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,premultipliedAlpha:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:{radio:{value:radio}},
    vertexShader:/* glsl */`
      varying vec2 here;
      varying float distanceToEye;
      void main(){
        here=position.xz;
        vec4 p=modelViewMatrix*vec4(position,1.);
        distanceToEye=-p.z;
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:/* glsl */`
      varying vec2 here;
      varying float distanceToEye;
      uniform vec4 radio;
      float oval(vec2 q,vec2 radius){
        vec2 p=q/radius;
        return 1.-smoothstep(.0,1.,dot(p,p));
      }
      void main(){
        vec2 p=vec2(abs(here.x),here.y);
        vec2 q=abs(p)-vec2(.67,1.94);
        float body=length(max(q,0.))+min(max(q.x,q.y),0.);
        float shade=.79*(1.-smoothstep(-.14,.49,body));
        shade+=.115*(1.-smoothstep(.0,.77,body));
        vec2 tyre=abs(vec2(p.x-.773,abs(p.y)-1.28));
        shade=max(shade,.97*(1.-smoothstep(.015,.18,length(max(tyre-vec2(.071,.044),0.)))));
        float live=radio.w*(.44+.66*radio.x);
        vec3 c=vec3(1.,.178,.066)*(.048*live*oval(p-vec2(.312,2.49),vec2(1.024,1.51)));
        c+=vec3(.044,.88,1.)*(.022*radio.w*(.71+.49*radio.y)*oval(p-vec2(.0,3.11),vec2(1.26,1.17)));
        c+=vec3(.026,.0018,.0012)*oval(p-vec2(.774,2.218),vec2(.662,.933));
        c+=vec3(.016,.008,.0018)*oval(p-vec2(.628,-2.25),vec2(.523,.644));
        float fade=1.-smoothstep(26.,76.,distanceToEye);
        gl_FragColor=vec4(c,shade)*fade;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const geo=new PlaneGeometry(3.1,7.2).rotateX(-Math.PI/2).translate(0,.005,.7)
  const patch=new Mesh(geo,material)
  patch.name='Parking contact and sound rack spill'
  patch.renderOrder=-1
  return patch
}
