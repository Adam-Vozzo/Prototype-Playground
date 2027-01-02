import { headLight } from '../road.ts';
import { nightGLSL } from '../freeway/view.ts';
import { finishes } from './finishes.ts';
import { pools } from './pools.ts';

const common=/* glsl */`
varying vec3 sight,p;
varying vec2 label,extent;
varying vec4 colour,stockNormal;
`;

export const vertexShader=common+/* glsl */`
attribute vec4 ink,rolled;
attribute vec3 plan;
void main(){
  p=plan;
  sight=position+(modelMatrix[3].xyz-cameraPosition);
  colour=ink;
  stockNormal=rolled;
  label=ink.w<.0?vec2(0.,1.)+uv*vec2(1./2048.,-1./1024.):
    uv.x>.0?(uv-32768.)*.001:vec2(0.);
  extent=abs(label);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

// The slab was bent onto the road at assembly. Two derivative frames
// take the view ray and moving headlights back to the fitting's plan,
// preserving camber and grade on both banks. No global normal is ever
// dotted with a plan-space direction. Fog and beam keep world metres.
export const fragmentShader=common+headLight+nightGLSL+/* glsl */`
uniform sampler2D grain,sheet;
uniform highp sampler2DArray surface;
uniform float wet,loft,reach;
vec3 unit(vec3 a){return a*inversesqrt(max(1.e-21,dot(a,a)));}
mat3 basis(vec3 dx,vec3 dy){
  vec3 n=unit(cross(dx,dy)),t=unit(dx);
  return mat3(t,cross(n,t),n);
}
`+finishes+pools+/* glsl */`
void main(){
  float kind=floor(colour.w+.5),dist=length(sight);
  vec3 rgb,world=cameraPosition+sight;
  if(kind<.0&&colour.r>=.6){
    rgb=texture2D(sheet,label).rgb*colour.rgb;
  }else if(kind>=7.5){
    rgb=colour.rgb*(kind-6.81);
  }else{
    vec3 dx=dFdx(p),dy=dFdy(p);
    mat3 local=basis(dx,dy);
    vec3 geom=local[2],n=geom;
    if(dot(stockNormal.xyz,stockNormal.xyz)>.25){
      vec3 rolled=unit(stockNormal.xyz);
      n=dot(rolled,n)<.0?-rolled:rolled;
    }
    float stair=step(.0,stockNormal.w);
    float cover=shelter(abs(p.x),stair);
    float close=1.-smoothstep(16.,35.,dist);
    float detail=1.-smoothstep(38.,65.,dist);
    mat3 fromWorld=local*transpose(basis(dFdx(sight),dFdy(sight)));
    vec3 v=fromWorld*(-unit(sight));
    Finish m=stock(kind,geom,n,dx,dy,cover,close,stair);
    // Low-gain prints are adhesive labels, cup sleeves and tickets. Only
    // the larger backlit lightboxes above were allowed to emit light.
    if(kind<.0){
      vec3 print=texture2D(sheet,label).rgb;
      m=Finish(n,print*(.47+colour.r),vec3(.037),abs(n.y)>.74?.78:.349,1.);
    }
    // Fold the visible variance of a narrow rolled surface into its
    // specular width before a pipe falls below a pixel.
    vec3 vx=dFdx(stockNormal.xyz),vy=dFdy(stockNormal.xyz);
    float variance=min(.109,.12*(dot(vx,vx)+dot(vy,vy)));
    float alpha=m.rough*m.rough;
    m.rough=sqrt(sqrt(alpha*alpha+variance));
    vec3 indirect;
    if(loft>.5)rgb=gallery(m,v,detail,indirect);
    else rgb=plaza(m,v,stair,cover,detail,indirect);
    rgb+=surroundings(m,v,cover,indirect,detail);
    if(detail>.0){
      vec3 incoming=beam(world);
      if(incoming.r>.001){
        vec3 l=fromWorld*unit(lampPos-world);
        rgb+=incoming*detail*(m.base*max(0.,dot(m.n,l))*.68+specular(m,v,l,.074));
        // White return tape on the row markers faces the headlamps.
        if(kind==6.&&p.z> -22.&&p.y>.4&&p.y<.57&&colour.g>.56){
          rgb+=incoming*detail*m.base*1.44*fifth(max(.0,dot(l,v)))*max(.0,dot(m.n,l));
        }
      }
      rgb*=mix(1.,m.ao*contact(abs(p.x),stair),detail);
    }
  }
  float fade=smoothstep(reach-137.,reach-25.,dist);
  gl_FragColor=vec4(mix(freewayFog(rgb,world),vec3(.008568,.014444,.024158),fade),1.);
}
`;
