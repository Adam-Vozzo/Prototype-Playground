import * as T from 'three'
import { random } from '../model.ts'
import {shipSpace} from './layout.ts'

/** Shared periodic field for the sky, steel, wave slopes and reflected lamps. */
export function weather(seconds:T.IUniform<number>){
  const rng=random(62583)
  const data=new Uint8Array(128*128*2)
  for(let i=0;i<data.length;i++)data[i]=rng()*256
  const map=new T.DataTexture(data,128,128,T.RGFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return {seconds,field:{value:map}}
}
export type Weather=ReturnType<typeof weather>

// The floor is hidden in the mirror pass. An indoor camera below grade
// would otherwise see city light leaking under the side walls. Intersect
// the ray with the shutter plane, with room for both eyes about y=0.
export const output=(ray:string)=>/* glsl */`
  if(cameraPosition.z<10.){
    vec3 sightline=${ray};
    vec2 gate=(cameraPosition.xy-vec2(5.49,0.))*sightline.z+(10.-cameraPosition.z)*sightline.xy;
    if(any(greaterThan(abs(gate),vec2(3.07,2.68)*sightline.z)))discard;
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

// The working quay sits under a low bank of cloud. Let light from the tank
// farm and the city wash the bottom of it, leaving gaps behind the cranes.
export function sky(uniforms:Weather){
  const mesh=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:/* glsl */`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:/* glsl */`
      varying vec3 ray;
      uniform sampler2D field;
      uniform float seconds;
      void main(){
        vec3 d=normalize(ray);
        float h=max(.0,d.y);
        vec2 uv=d.xz*(.021/(.13+h));
        vec2 wind=vec2(.00081,.00025)*seconds;
        vec2 a=texture2D(field,uv+wind).rg-.5;
        vec2 b=texture2D(field,uv*mat2(2.,1.1,-1.,2.)+wind*1.84).rg-.5;
        vec2 c=texture2D(field,uv*5.67+wind*4.72).rg-.5;
        float body=.53*a.r+.28*b.g+.15*c.r+.04*c.g;
        float breaks=smoothstep(-.26,.29,body);
        float city=pow(max(0.,dot(d,vec3(.318,.093,.943))),8.);
        float mill=pow(max(0.,dot(d,vec3(-.991,.1,.075))),9.);
        float spill=pow(max(0.,dot(d,vec3(.948,.039,.307))),7.);
        vec3 light=vec3(.043,.079,.144)+vec3(.111,.039,.006)*city
                    +vec3(.169,.047,.006)*mill+vec3(.032,.041,.053)*spill;
        float lid=1.-smoothstep(-.04,.56,h+.093*body);
        vec3 col=mix(vec3(.0042,.008,.017),light,lid*lid);
        col*=.62+.49*breaks+.11*b.r;
        col+=vec3(.006,.009,.015)*(.5+.5*a.g)*smoothstep(.07,.31,h);
        vec3 moon=normalize(vec3(.857,.425,.716));
        vec3 delta=d-moon;
        float r=dot(delta,delta);
        float silver=.0018/(r+.006)+.8*(1.-smoothstep(.00025,.00037,r));
        col+=vec3(.65,.81,1.)*silver*(.116+.57*breaks);
        gl_FragColor=vec4(col,1.);
    `+output('ray'),
  }))
  mesh.name='Light on cloud'
  mesh.frustumCulled=false
  mesh.renderOrder=200
  return mesh
}

// World space throughout. A second, oblique wave train breaks up the long
// ripples even when looking directly along the sea wall.
export const waves=/* glsl */`
  uniform sampler2D field;
  uniform float seconds;
  varying vec3 point;
  vec2 chop(vec2 p){
    vec2 wind=seconds*vec2(.0016,.0046);
    vec2 uv=p*mat2(.012,.009,-.001,.059);
    vec2 a=texture2D(field,uv+wind).rg;
    vec2 b=texture2D(field,p*mat2(.028,-.024,.003,.095)-wind*1.32).rg;
    vec2 c=texture2D(field,uv*3.11+wind*2.3+a*.0061).rg;
    vec2 swell=texture2D(field,p*mat2(.003,-.002,.001,.009)+wind*.41).rg;
    return a*.447+b*.247+c*.18+swell*.126-.5;
  }
`+shipSpace

export function basin(uniforms:Weather){
  const plane=new T.PlaneGeometry(310,156).rotateX(-Math.PI/2).translate(0,-1.17,96)
  const material=new T.ShaderMaterial({
    uniforms,vertexShader:/* glsl */`
      varying vec3 point;
      void main(){
        point=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:waves+/* glsl */`
      void main(){
        vec2 p=point.xz;
        vec3 eye=cameraPosition-point;
        float range=length(eye);
        vec3 v=eye/range;
        vec2 slope=chop(p);
        float facing=clamp(.95-.93*v.y+slope.x*.55+.21*slope.y,0.,1.);
        vec3 col=mix(vec3(.0029,.0064,.0115),vec3(.026,.051,.083),pow(facing,3.));
        col+=max(.0,.12+slope.x)*vec3(.007,.011,.014);
        col*=.64+.36*smoothstep(20.,21.2,p.y);
        float depth=abs(p.y-66.9)+max(.0,abs(p.x-17.)-68.);
        depth=min(depth,abs(p.x-57.)+max(.0,abs(p.y-41.)-19.5));
        depth=min(depth,abs(p.x+71.)+max(.0,abs(p.y-37.)-18.));
        col*=.72+.28*smoothstep(.0,8.,depth);
        // Reflect the broadside and deck house in the broken water. The
        // actual hull occludes the far end, the low tide leaves a dark foot.
        vec2 local=ship(p);
        vec2 sight=ship(cameraPosition.xz)-local;
        float t=(local.y-2.31)/max(.01,sight.y);
        float x=local.x-t*sight.x+slope.x*(.4+t*2.);
        float y=-1.17+t*(eye.y+range*(slope.y*.52+slope.x*.27));
        float roof=1.36+.76*step(-5.9,x)+1.26*step(abs(x+7.44),2.6)+1.36*step(abs(x+7.19),2.26);
        float cover=smoothstep(-.04,.08,t)*smoothstep(-12.28,-11.7,x)*(1.-smoothstep(12.,14.3,x));
        cover*=1.-smoothstep(roof-.24,roof+.38,y);
        col=mix(col,vec3(.0033,.007,.0095)+.007*facing,cover*.89);
        float foam=(1.-smoothstep(.0,.35,abs(local.y-2.31+slope.x*.34)))*step(-12.,local.x)*step(local.x,10.22);
        col+=foam*vec3(.03,.044,.051)*smoothstep(-.14,.29,slope.y);
        // Contact under the two mooring dolphins. A sliver of lighter water
        // breaks around each pair of piles, independent of the ship's heave.
        vec2 pile=local-(local.x>0.?vec2(17.39,1.85):vec2(-15.63,3.02));
        float foot=length(max(abs(pile+.32*slope)-vec2(.71,.46),0.));
        col*=.37+.63*smoothstep(.0,1.68,foot);
        col+=vec3(.026,.038,.044)*(1.-smoothstep(.02,.21,foot))*smoothstep(-.07,.31,slope.x);
        // Isolated raindrop rings near the coping. Fade them before their
        // width falls below a pixel.
        vec2 cell=p*mat2(2.47,-.96,.96,2.47);
        vec2 seed=textureLod(field,(floor(cell)+.5)/128.,0.).rg;
        float age=fract(seed.x+seconds*(.7+.68*seed.y));
        vec2 delta=fract(cell)-.5-.476*(seed-.5)+slope*.023;
        float dist=length(delta)-.294*age;
        float ring=1.-smoothstep(.0,.037,abs(dist));
        ring*=smoothstep(.03,.163,age)*(1.-smoothstep(.18,.771,age))*(1.-smoothstep(4.,10.,range));
        float light=.31+.57*seed.x+delta.y*2.61;
        col+=vec3(.021,.034,.052)*ring*light*(.48+.83*slope.y);
        gl_FragColor=vec4(col,1.);
    `+output('-eye'),
  })
  const mesh=new T.Mesh(plane,material)
  mesh.name='North Quay water'
  return mesh
}
