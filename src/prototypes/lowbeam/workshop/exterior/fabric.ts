import * as T from 'three'
import {cross,random,sub,unit,type Finish} from '../model.ts'
import {fixed,freighter,motionShader,type Layout} from './layout.ts'
import {output,type Weather} from './weather.ts'

export type Surfaces={ink:T.Texture,substrate:T.Texture}
export const bulb=(tint:number,power:number):Finish=>[tint,1,power]
export const ribs=(tint:number):Finish=>[tint,2]
export const cast=(tint:number):Finish=>[tint,3]
export const rolled=(tint:number):Finish=>[tint,4]
export const glass=(tint:number):Finish=>[tint,5]

// Keep one copy of the changing inputs per lamp, streak or raindrop.
export function cards(data:Float32Array,stride:number){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  const buffer=new T.InstancedInterleavedBuffer(data,stride)
  g.instanceCount=buffer.count
  return {g,buffer}
}

// One tile of office bays. Work groups share a light switch. The mipmap
// retains the energy of narrow mullions and shades as the blocks recede.
export function windows(){
  const image=new Uint8Array(256*256*4)
  const rng=random(1648)
  for(let y=0;y<32;y++){
    const storey=rng()
    let bank=0
    for(let x=0;x<32;x++){
      if(x%4===0)bank=rng()
      const occupied=storey>.19&&(bank>.81?rng()<.83:rng()>.9)
      const power=(occupied?.45+rng()*.55:.042+rng()*.094)*(storey>.85?1:.74)
      const warm=rng()<.46
      const blind=1+(rng()*3|0)
      for(let v=0;v<8;v++)for(let u=0;u<8;u++){
        const i=((8*y+v)*256+8*x+u)*4
        const frame=u===0||v<2||v===7
        const light=power*(frame?.025:v>6-blind?.41:u===4?.56:1)
        image[i]=(warm?244:143)*light
        image[i+1]=(warm?168:193)*light
        image[i+2]=(warm?92:232)*light
        image[i+3]=frame?112:211
      }
    }
  }
  const map=new T.DataTexture(image,256,256)
  map.generateMipmaps=true
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

function merge(layout:Layout){
  let vertices=0,indices=0
  for(const {frame} of layout.pieces)for(const f of frame.model.faces){
    const triangle=f.a===f.d
    vertices+=triangle?3:4
    indices+=(triangle?3:6)*(f.shape==='edge'?1:2)
  }
  const coords=new Float32Array(vertices*5)
  const paint=new Uint8Array(vertices*8)
  const index=vertices>65535?new Uint32Array(indices):new Uint16Array(indices)
  const rgb=new T.Color()
  let v=0,t=0
  for(const {frame,motion} of layout.pieces)for(const {a,b,c,d,finish,shape} of frame.model.faces){
    const n=unit(cross(sub(b,a),sub(c,a)))
    // Only open sheets need a reverse winding. Drawing the inside of a
    // narrow beam can otherwise tie with its front at long range. Reject
    // sides facing away from the entire eye volume, including the reflected
    // eye, the long ramp and clearance for ship motion.
    let front=true,back=shape!=='edge'
    if(motion===fixed||motion===freighter){
      const centre=-(a[0]+7.65)*n[0]-a[1]*n[1]-(a[2]+5.05)*n[2]
      const reach=17.95*Math.abs(n[0])+2.31*Math.abs(n[1])+25.15*Math.abs(n[2])
      front=centre>=-reach
      back=back&&centre<=reach
      if(!front&&!back)continue
    }
    const [tint,kind,gain=1]=typeof finish==='number'?[finish,0]:finish
    const dir=kind===1||kind>=20?1:.82+n[1]*.31+n[0]*.16+n[2]*.11
    rgb.setHex(tint).multiplyScalar(dir*gain)
    const r=Math.min(255,Math.round(127.5*Math.sqrt(rgb.r)))
    const g=Math.min(255,Math.round(127.5*Math.sqrt(rgb.g)))
    const h=Math.min(255,Math.round(127.5*Math.sqrt(rgb.b)))
    const axis=Math.abs(n[1])>.65?1:Math.abs(n[0])>.65?2:0
    const first=v
    for(const p of a===d?[a,b,c]:[a,b,c,d]){
      const off=5*v,k=8*v
      coords[off]=p[0]
      coords[off+1]=p[1]
      coords[off+2]=p[2]
      coords[off+3]=motion[0]
      coords[off+4]=motion[1]
      paint[k]=r
      paint[k+1]=g
      paint[k+2]=h
      paint[k+3]=kind
      paint[k+4]=axis
      paint[k+5]=p===b||p===c?1:0
      paint[k+6]=p===a||p===b?1:0
      v++
    }
    if(front){
      index[t++]=first
      index[t++]=first+1
      index[t++]=first+2
      if(a!==d){
        index[t++]=first
        index[t++]=first+2
        index[t++]=first+3
      }
    }
    if(back){
      index[t++]=first
      index[t++]=first+2
      index[t++]=first+1
      if(a!==d){
        index[t++]=first
        index[t++]=first+3
        index[t++]=first+2
      }
    }
  }
  const geometry=new T.BufferGeometry()
  const floats=new T.InterleavedBuffer(coords.slice(0,v*5),5)
  const bytes=new T.InterleavedBuffer(paint.slice(0,v*8),8)
  geometry.setAttribute('position',new T.InterleavedBufferAttribute(floats,3,0))
  geometry.setAttribute('motion',new T.InterleavedBufferAttribute(floats,2,3))
  geometry.setAttribute('tint',new T.InterleavedBufferAttribute(bytes,3,0,true))
  geometry.setAttribute('style',new T.InterleavedBufferAttribute(bytes,2,3))
  geometry.setAttribute('uv',new T.InterleavedBufferAttribute(bytes,2,5))
  geometry.setIndex(new T.BufferAttribute(index.slice(0,t),1))
  return geometry
}

const vertexShader=motionShader+/* glsl */`
  attribute vec3 tint;
  attribute vec2 style;
  varying vec3 world,dye;
  varying vec2 st,coord;
  varying float kind;
  void main(){
    vec3 p=place(position);
    world=p;
    dye=4.*tint*tint;
    st=style.y==1.?position.xz:style.y==2.?position.zy:position.xy;
    kind=style.x;
    coord=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`

const fragmentShader=/* glsl */`
  uniform sampler2D ink,substrate,rooms;
  varying vec3 world,dye;
  varying vec2 st,coord;
  varying float kind;
  float band(float x,float width){
    float px=max(.0001,fwidth(x)*.5);
    return 1.-smoothstep(width-px,width+px,abs(x));
  }
  float pool(vec3 offset){
    return 1./(1.+dot(offset,offset));
  }
  void main(){
    vec3 eye=cameraPosition-world;
    float d=length(eye);
    vec3 c=dye;
    float k=floor(kind+.5);
    vec2 deriv=max(fwidth(st),vec2(.0001));
    vec3 wear=texture2D(substrate,st*.476).rgb-.5;
    if(k==5.){
      vec4 windowLight=texture2D(rooms,st/vec2(27.,36.)+floor(world.zz*.22)*.067);
      c=c*windowLight.a+windowLight.rgb*vec3(.29,.26,.23);
    }else if(k!=1.){
      vec3 stain=texture2D(substrate,st*vec2(.38,.052)).rgb-.5;
      if(k>=20.){
        float cell=k-20.;
        float count=cell<8.?2.:4.;
        vec2 at=vec2(mod(cell,count),floor(cell/count)+(cell<8.?0.:6.));
        vec4 printed=texture2D(ink,(at+coord*.986+.007)/vec2(count,count*3.5));
        if(printed.a<.47)discard;
        c*=printed.rgb;
      }else if(k==2.||k==4.){
        float v=k==2.?st.x*5.1:st.y*12.7;
        float ridge=fract(v);
        float contrast=k==2.?.91:.51;
        float spacing=k==2.?deriv.x*5.1:deriv.y*12.7;
        c*=1.+contrast*(smoothstep(.061,.37,ridge)-.744-.36*band(ridge-.06,.06))
            *(1.-smoothstep(.16,.84,spacing));
      }else if(k==3.){
        vec2 seams=abs(fract(st/vec2(2.25,1.09)+.5)-.5)*vec2(2.25,1.09);
        vec2 holes=(fract(st/vec2(1.125,.545))-.5)*vec2(1.125,.545);
        c*=1.-.58*band(min(seams.x,seams.y),.006)-.67*band(length(holes),.018);
      }
      c*=max(.19,1.+wear.r*.74+wear.g*.46+stain.b*.73);
      c*=1.-vec3(.27,.43,.51)*smoothstep(.12,.43,stain.r+wear.g*.19);
      if(world.z<19.8&&abs(world.x)<28.){
        // The near tungsten pole and the cool hoods above the loading bays.
        c*=.56+vec3(2.59,1.12,.37)*pool((world-vec3(6.91,4.36,12.84))*vec3(.62,.81,.29))
            +vec3(.43,1.37,1.97)*pool((world-vec3(-2.86,3.53,13.))*vec3(.49,.81,.9));
        float hood=mod(world.x-5.49+4.,8.)-4.;
        vec3 key=mod(world.x-5.49+4.,16.)<8.?vec3(1.92,2.22,2.46):vec3(3.64,1.77,.65);
        c*=1.+key*pool(vec3(hood*.8,(world.y-4.39)*.93,world.z-10.67));
        c*=.29+.71*smoothstep(-.08,1.06,world.y+stain.g*.23);
      }
    }
    float haze=1.-exp(-.0041*d-.000022*d*d);
    vec3 fog=vec3(.017,.028,.048)+vec3(.016,.011,.008)*max(0.,-eye.x/d);
    gl_FragColor=vec4(mix(c,fog,haze),1.);
`+output('-eye')

export function structures(layout:Layout,weather:Weather,rooms:T.Texture,maps?:Surfaces){
  const uniforms={...weather,rooms:{value:rooms},ink:{value:maps?.ink??null},substrate:{value:maps?.substrate??weather.field.value}}
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms})
  const mesh=new T.Mesh(merge(layout),material)
  mesh.name='Outbuildings, freighter fittings and expressway'
  return mesh
}
