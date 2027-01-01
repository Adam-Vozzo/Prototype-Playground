import * as T from 'three'
import { GLASS, OFFICE, output, random } from '../../harbour/surfaces.ts'
import type { Blocks } from './blocks.ts'
import { seaLevel } from '../view.ts'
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
    let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity,peak=0
    for (let i=0;i<counts[0];i+=12) {
      if (b[i+1]<yard || b[i+1]>yard+12 || b[i+5]<25 || b[i+7]<0 || b[i+7]>GLASS) continue
      const x=b[i],z=b[i+2],w=b[i+4],d=b[i+6],h=b[i+5]+b[i+1]-yard
      data.push(x,z,w,d,h,b[i+7],b[i+11],b[i+9])
      west=Math.min(west,x-w*.5)
      east=Math.max(east,x+w*.5)
      north=Math.min(north,z-d*.5)
      south=Math.max(south,z+d*.5)
      peak=Math.max(peak,h)
    }
    // Carry a short length of waterfront under the occupied part of
    // each cell. Adjacent lengths overlap as the real quay fades away.
    if (peak) data.push((west+east)*.5,(north+south)*.5,east-west+108,south-north+108,
      9+Math.min(peak*.073,9),-2,0,0)
  }
  const rnd=random(3572)
  for (const [cx,cz,a,b,peak] of inland) {
    // The town stands on a low rise. Overlap smaller spits along its
    // perimeter so the near waterline follows the camera around the bay.
    // Keep the original random sequence for the skyline and its windows.
    data.push(cx,cz,2*a+114,2*b+114,12+.14*peak,-1,0,0)
    const count=Math.ceil(2*Math.PI*Math.max(a,b)/253)
    for (let i=0;i<count;i++) {
      const angle=2*Math.PI*i/count,c=Math.cos(angle),s=Math.sin(angle)
      const extent=Math.hypot(a*s,b*c)*2*Math.PI/count
      const h=8+.064*peak+3.71*Math.cos(i*2.41)
      data.push(cx+.96*a*c,cz+.96*b*s,1.43*extent+72,1.43*extent+72,h,-1,0,0)
    }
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
    // Draw over the completed sky and sea, before the additive lamps.
    // Continuous opacity keeps the handover out of the pixel grid.
    transparent:true,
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
        vec2 bearing=delta/d, side=vec2(-bearing.y,bearing.x);
        bool land=crown.y<0.;
        bool cape=crown.y==-1.;
        float width=cape?length(side*plot.zw):dot(abs(side),plot.zw);
        vec2 p=plot.xy+side*(position.x-.5)*width;
        if(land){
          // Place the foot on the near edge of the site. From above,
          // even a few metres of visible water under a tower breaks the
          // silhouette. Let the bank recede to its crest.
          float depth=cape?length(bearing*plot.zw):dot(abs(bearing),plot.zw);
          p-=bearing*min(.51*depth,d-850.)*(1.-.44*position.y);
        }
        float h=crown.x;
        mast=step(65.,h)*(.064+.034*fract(plot.x*.16));
        // Project down to the same tide line as the physical quays. The
        // room grid still starts at yard height, including at low angles.
        float base=land?${seaLevel}.:${yard};
        float foot=(${seaLevel}.-base)/h;
        vec2 uv=vec2(position.x,mix(foot,1.+mast,position.y));
        vec4 eye=viewMatrix*vec4(p.x,base+uv.y*h,p.y,1.);
        vec4 clip=projectionMatrix*eye;
        // Compress only the distant part of the depth range. A cockpit
        // mirror with a short far plane deliberately skips the skyline.
        if(-eye.z>932.) {
          float farZ=932.+(-eye.z-932.)*(range-954.)/(4510.-932.);
          clip.z=(-projectionMatrix[2].z+projectionMatrix[3].z/farZ)*clip.w;
        }
        gl_Position=clip;
        room=vec4(uv*vec2(width,h)/vec2(79.,170.)+fract(plot.xy*.14),crown.y,crown.z);
        if(land) room.xy=p;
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
        float opacity=smoothstep(858.,1150.,d)*(1.-smoothstep(3240.,4410.,d));
        if(opacity<.004) discard;
        float haze=1.-smoothstep(1070.,4340.,d);
        vec3 mist=vec3(.008568,.014444,.024158);
        vec3 col;
        if(room.z<0.){
          // A low, irregular crest on the same world bearings as the
          // buildings. No windows or mast light below the parapets.
          float x=2.*local.x-1.;
          float u=dot(room.xy,vec2(.016,.021));
          float crest=.69+.13*sin(u)+.09*cos(u*2.71)+.034*sin(u*7.3);
          if(room.z< -1.5) crest=.65+.14*sin(2.67*floor(2.8*u));
          crest*=sqrt(max(0.,1.-x*x));
          if(local.y>crest) discard;
          col=mist*mix(.56,.83,smoothstep(0.,.65,local.y));
          col+=vec3(.0016,.0011,.00065)*smoothstep(.54,.96,sin(u*1.71));
        }else{
          vec3 light=texture(frontage,room.xyz,-.54).rgb;
          float pixel=fwidth(local.x);
          float stem=abs(local.x-.49);
          float crown=step(1.,local.y);
          if(local.y>1. && stem>max(.048,pixel*.56)) discard;
          float footing=smoothstep(0.,.13,local.y);
          col=mist*(.74+.18*footing-.08*local.y);
          col+=light*(.049+.42*screen)*room.w*haze*footing;
          float aviation=step(1.+mast-.43*pixel,local.y)*crown;
          col+=vec3(.182,.009,.0034)*aviation*haze;
        }
        gl_FragColor=vec4(mix(mist,col,.43+.57*haze),opacity);
        ${output}
      }`,
  })
  const mesh=new T.Mesh(g,material)
  mesh.name='Distant city'
  mesh.frustumCulled=false
  mesh.renderOrder=-1
  mesh.onBeforeRender=(_renderer,_scene,camera)=>{material.uniforms.range.value=(camera as T.PerspectiveCamera).far}
  return mesh
}
