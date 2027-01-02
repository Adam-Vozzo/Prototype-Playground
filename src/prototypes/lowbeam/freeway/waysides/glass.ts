import * as T from 'three';
import { cabinetOffset, cabinets } from './dispensers.ts';

// One thin front sheet in the door gasket. The prices and the push
// buttons stand proud of it. Keep the clear parts out of the depth bake.
export function panes(grain:T.Texture,office=false){
  const points:number[]=[],coords:number[]=[],indices:number[]=[];
  const windows=office?[[-3.24,-2.48,.946,2.083,.867],[-1.091,-.379,.946,2.083,.867]]:
    cabinets.map(x=>[x-.462,x+.29,.942,1.749,cabinetOffset+.328]);
  for(const [a,b,y,h,z] of windows){
    const i=points.length/3;
    points.push(a,y,z,b,y,z,b,h,z,a,h,z);
    coords.push(0,0,1,0,1,1,0,1);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const pane=new T.BufferGeometry();
  pane.setAttribute('position',new T.Float32BufferAttribute(points,3));
  pane.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  pane.setIndex(indices);
  const material=new T.ShaderMaterial({
    uniforms:{grain:{value:grain}},
    depthWrite:false,transparent:true,toneMapped:false,
    vertexShader:/* glsl */`
      varying vec3 p,sight;
      varying vec2 st;
      void main(){
        vec3 pos=(modelMatrix*vec4(position,1.)).xyz;
        sight=(vec4(cameraPosition-pos,0.)*modelMatrix).xyz;
        p=position;st=uv;
        gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
      }`,
    fragmentShader:/* glsl */`
      varying vec3 p,sight;
      varying vec2 st;
      uniform sampler2D grain;
      void main(){
        vec3 view=normalize(sight);
        bool office=${office?'true':'false'};
        float fresnel=.04+.84*pow(1.-max(0.,view.z),5.);
        vec2 edge=.5-abs(st-.5);
        float rim=1.-smoothstep(.0,.047,min(edge.x,edge.y));
        vec3 wipe=texture2D(grain,p.xy*vec2(1.4,.56)).rgb;
        float film=smoothstep(.4,.84,wipe.g)*(.25+.73*rim);
        vec3 r=reflect(-view,normalize(vec3(.019*(wipe.gb-.5),1.)));
        // Project the shelter's actual fluorescent strip into the glazing.
        vec2 hit=p.xy+r.xy*((office?.113:.941-p.z)/max(.085,r.z));
        float line=(1.-smoothstep(.009,.062+film*.047,abs(hit.y-2.267)))*(1.-smoothstep(2.06,2.15,abs(hit.x)));
        vec2 sky=p.xy+r.xy*(8.94/max(.06,r.z));
        float post=abs(fract(sky.x/6.+.5)-.5)*6.;
        float lane=(1.-smoothstep(.025,.32,abs(sky.y-3.31)))*(1.-smoothstep(.38,1.22,post));
        float light=lane*.71+line;
        vec3 tint=mix(vec3(.024,.052,.067),vec3(.19,.283,.361),.5+.5*r.y);
        tint+=vec3(1.,.786,.564)*(2.76*lane)+vec3(.936,.992,1.)*2.2*line;
        float opacity=fresnel+.022+.173*rim+.084*film+.117*light;
        if(office){
          vec2 wires=abs(fract(vec2(p.x+p.y,p.y-p.x)*17.)-.5);
          float mesh=1.-smoothstep(.01,.029,min(wires.x,wires.y));
          opacity+=.186+.193*mesh*(1.-smoothstep(2.,7.,length(sight)));
        }
        gl_FragColor=vec4(tint,min(.84,opacity)*(1.-smoothstep(24.,37.,length(sight))));
      }`,
  });
  return {
    mount(){
      const glass=new T.Mesh(pane,material);
      glass.name=office?'Ferry / wired glass':'Tern / cabinet glazing';
      return glass;
    },
    dispose(){pane.dispose();material.dispose();},
  };
}
