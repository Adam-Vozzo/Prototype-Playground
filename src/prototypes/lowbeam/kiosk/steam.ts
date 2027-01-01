import * as T from 'three'

const vertexShader=/* glsl */`
attribute vec4 plume;
uniform float seconds,progress,collected;
varying vec2 st;
varying vec3 info;

void main(){
  st=uv;
  float power=plume.w;
  float travel=smoothstep(.51,.92,progress);
  bool order=power<0.;
  float phase=plume.z;
  vec3 p=position;
  // The first few centimetres rise vertically. The plume bends outward
  // under the hood to clear the lip of the hatch.
  if(order){
    p.z-=.409*(1.-travel);
    p.z+=.159*smoothstep(.0,.61,st.y);
    power=-power*smoothstep(.46,.81,progress)*(1.-collected);
  }
  float t=seconds*(.68+fract(phase)*.31);
  float sway=.074*sin(phase+t*1.62+st.y*8.)+.068*sin(st.y*12.-t*2.67+phase);
  vec3 right=normalize(vec3(modelViewMatrix[0].x,0.,modelViewMatrix[2].x));
  p.y+=st.y*plume.y;
  p+=right*plume.x*(st.x-.5+sway*(.15+st.y));
  info=vec3(t,phase,power);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragmentShader=/* glsl */`
uniform sampler2D patina;
varying vec2 st;
varying vec3 info;
void main(){
  float t=info.x,phase=info.y;
  vec2 p=vec2(st.x*.178+phase,st.y*.27-t*.108+phase*.53);
  vec2 wind=texture2D(patina,p*.463).rg-.5;
  vec2 q=p+wind*.037;
  float fold=texture2D(patina,q).r;
  float detail=texture2D(patina,q*1.62+vec2(.027,-t*.038)).r;
  float u=st.x-.5+(.06+.182*st.y)*(fold-.47)+.093*wind.y;
  float thickness=.058+.23*st.y;
  float core=exp(-u*u/(thickness*thickness));
  float mask=smoothstep(0.,.113,st.y)*(1.-smoothstep(.17,1.,st.y));
  mask*=smoothstep(.015,.186,min(st.x,1.-st.x));
  float v=mix(fold,detail,.366);
  float body=.31+.69*smoothstep(.23,.68,v);
  float edge=1.-smoothstep(.01,.123,abs(abs(u)-thickness*.78));
  float alpha=mask*body*(.76*core+.24*edge)*info.z;
  gl_FragColor=vec4(vec3(.921,.703,.473),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function steam(uniforms:Record<string,T.IUniform>) {
  const positions:number[]=[],uv:number[]=[],data:number[]=[],indices:number[]=[]
  // A strip holds its bottom still in world space as the viewer walks
  // past. Put every strip, including the three over the tray, in one batch.
  function wisp(x:number,y:number,z:number,w:number,h:number,phase:number,power:number){
    for(let j=0;j<=12;j++){
      const i=positions.length/3
      for(let s=0;s<2;s++){
        positions.push(x,y,z)
        uv.push(s,j/12)
        data.push(w,h,phase,power)
      }
      if(j)indices.push(i-2,i-1,i+1,i-2,i+1,i)
    }
  }
  wisp(-2.343,1.268,1.335,.214,.449,.073,.239)
  wisp(-2.296,1.246,1.32,.192,.418,3.717,.139)
  wisp(-1.765,1.048,1.288,.39,.708,.512,.304)
  wisp(-1.651,1.047,1.281,.406,.816,1.16,.229)
  wisp(-1.723,1.174,1.201,.252,.776,4.854,.156)
  wisp(-.037,.971,1.482,.13,.277,1.921,-.351)
  wisp(.022,.977,1.496,.152,.249,4.139,-.281)
  wisp(.043,.969,1.434,.094,.237,2.518,-.203)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('plume',new T.Float32BufferAttribute(data,4))
  g.setIndex(indices)
  g.boundingSphere=new T.Sphere(new T.Vector3(-1.16,1.36,1.28),1.76)
  const m=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false})
  const vapour=new T.Mesh(g,m)
  vapour.name='Night Udon · steam'
  vapour.renderOrder=1
  return vapour
}
