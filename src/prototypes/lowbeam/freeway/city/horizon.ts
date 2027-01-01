import * as T from 'three'
import { GLASS, OFFICE, output, random } from '../../harbour/surfaces.ts'
import type { Blocks } from './blocks.ts'
import { yard } from './shore.ts'

// A projection of the actual tall lots, well beyond the range at which
// individual balconies matter. These screen a few distant inland towns
// above the open sea. Parallax still follows each building's world position.
const inland=[
  [-7650,-1840,492,716,172],[-7420,620,350,565,97],[-6290,4180,580,400,110],
  [-3960,-4490,578,466,132],[-740,-6800,720,376,147],[3130,-6430,425,531,86],
  [6320,-4550,720,310,154],[9670,-775,590,760,103],[9030,3540,430,780,141],
  [6210,6330,487,514,91],[1060,7810,730,454,163],[-2430,6850,632,335,124],
]

export function distantLots(cells: ReturnType<Blocks['finish']>) {
  const data:number[]=[]
  for (const {boxes:b,counts} of cells.values()) {
    for (let i=0;i<counts[0];i+=12) {
      if (b[i+1]<yard || b[i+1]>yard+12 || b[i+5]<25 || b[i+7]<0 || b[i+7]>GLASS) continue
      data.push(b[i],b[i+2],b[i+4],b[i+6],b[i+5]+b[i+1]-yard,b[i+7],b[i+11],b[i+9])
    }
  }
  const rnd=random(3572)
  for (const [cx,cz,a,b,peak] of inland) {
    for (let i=-a;i<a;i+=57) for (let j=-b;j<b;j+=57) {
      const r=Math.hypot(i/a,j/b)
      if (r>1 || rnd()<.24) continue
      const h=22+peak*(1.04-r*.78)*Math.pow(rnd(),1.21)
      data.push(cx+i+12*rnd(),cz+j+12*rnd(),25+25*rnd(),27+19*rnd(),
        h,rnd()>.46?OFFICE:GLASS,.69+rnd(),.014+.01*rnd())
    }
  }
  return new Float32Array(data)
}

export function skyline(lots: Float32Array,atlas:T.Texture) {
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  const records=new T.InstancedInterleavedBuffer(lots,8)
  g.setAttribute('plot',new T.InterleavedBufferAttribute(records,4,0))
  g.setAttribute('crown',new T.InterleavedBufferAttribute(records,4,4))
  g.instanceCount=lots.length/8
  const material=new T.ShaderMaterial({
    uniforms:{frontage:{value:atlas},range:{value:1800}},
    vertexShader:/* glsl */`
      attribute vec4 plot,crown;
      varying vec4 room;
      varying vec3 local;
      varying float screen, mast;
      uniform float range;
      void main(){
        vec2 delta=plot.xy-cameraPosition.xz;
        float d=length(delta);
        if(d<856. || d>4410. || range<1024.){
          gl_Position=vec4(2.,0.,0.,1.);
          return;
        }
        vec2 side=vec2(-delta.y,delta.x)/d;
        float width=dot(abs(side),plot.zw);
        vec2 p=plot.xy+side*(position.x-.5)*width;
        float h=crown.x;
        mast=step(65.,h)*(.064+.034*fract(plot.x*.16));
        vec2 uv=position.xy*vec2(1.,1.+mast);
        vec4 eye=viewMatrix*vec4(p.x,${yard}+uv.y*h,p.y,1.);
        vec4 clip=projectionMatrix*eye;
        // Compress only the distant part of the depth range. A cockpit
        // mirror with a short far plane deliberately skips the skyline.
        if(-eye.z>932.) {
          float farZ=932.+(-eye.z-932.)*(range-954.)/(4510.-932.);
          clip.z=(-projectionMatrix[2].z+projectionMatrix[3].z/farZ)*clip.w;
        }
        gl_Position=clip;
        room=vec4(uv*vec2(width,h)/vec2(79.,170.)+fract(plot.xy*.14),crown.y,crown.z);
        local=vec3(uv,d);
        screen=crown.w;
      }`,
    fragmentShader:/* glsl */`
      uniform highp sampler2DArray frontage;
      varying vec4 room;
      varying vec3 local;
      varying float screen, mast;
      void main(){
        float d=local.z;
        vec3 light=texture(frontage,room.xyz,-.54).rgb;
        float pixel=fwidth(local.x);
        float stem=abs(local.x-.49);
        float crown=step(1.,local.y);
        float haze=1.-smoothstep(1030.,4200.,d);
        if(d<1130. || d>3680.){
          float dice=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(dice>smoothstep(858.,1020.,d)*(1.-smoothstep(3650.,4380.,d)))discard;
        }
        if(local.y>1. && stem>max(.048,pixel*.56)) discard;
        vec3 col=vec3(.008568,.014444,.024158);
        col*=1.-haze*(.08+.063*local.y);
        col+=light*(.059+.44*screen)*room.w*haze;
        float aviation=step(1.+mast-.43*pixel,local.y)*crown;
        col+=vec3(.228,.009,.0034)*aviation*haze;
        gl_FragColor=vec4(col,1.);
        ${output}
      }`,
  })
  const mesh=new T.Mesh(g,material)
  mesh.name='Distant city'
  mesh.frustumCulled=false
  mesh.renderOrder=98
  mesh.onBeforeRender=(_renderer,_scene,camera)=>{material.uniforms.range.value=(camera as T.PerspectiveCamera).far}
  return mesh
}
