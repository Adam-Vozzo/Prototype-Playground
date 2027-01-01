import { Vector4 } from 'three'
import type { MeshStandardMaterial } from 'three'
import { bevelTint } from './brakes'
import { tau } from './loft'
import { hubY } from './rival-gear'
import type { RivalBody } from './rival-form'

// Blade count, tangential width in metres and twist from hub to bead.
export const spokes={
  notch:{count:8,width:.022,twist:0},
  hatch:{count:5,width:.051,twist:.185},
  estate:{count:6,width:.043,twist:-.187},
  targa:{count:10,width:.016,twist:0},
  gt:{count:7,width:.039,twist:0},
} as const

// A racing Orca has one instanced wheel draw, including in the wet-road
// reflection. Its spare V channel separates the turned alloy (0..1), tyre
// (2..3) and steel (4..5). Only a spoke has negative V, its signed radius.
export function rivalShutter(wheel:MeshStandardMaterial) {
  const sweep={value:new Vector4()}
  wheel.transparent=true
  wheel.forceSinglePass=true
  wheel.customProgramCacheKey=()=> 'lowbeam-orca-wheels'
  wheel.onBeforeCompile=shader=>{
    bevelTint(shader)
    shader.uniforms.orcaSweep=sweep
    const header='uniform vec4 orcaSweep;\ncentroid varying vec3 vWheel;\n'
    shader.vertexShader=header+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      float span=gl_InstanceID<2?orcaSweep.y:orcaSweep.x;
      vWheel=vec3(uv,span);
      vec3 rolled=position;
      if(uv.y<0. && span>.001) {
        // Widen each original blade by its travel, stopping at its neighbours.
        // Retain the stamped twist of the hatch and estate as it opens out.
        float r=-uv.y;
        float duty=orcaSweep.w/r;
        float band=min(1.,duty+span);
        float a=(uv.x-.5)*(band-duty)*orcaSweep.z;
        vec2 dir=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.yz/r);
        rolled.yz=dir*r;
        vWheel.x=(uv.x-.5)*band*r;
        // A long exposure averages the bevel across the width of the spoke.
        float soften=smoothstep(0.,min(.44,duty),span);
        float curve=(r-.045)*(1.6*PI/.178);
        rolled.x=mix(position.x,.119-.013*cos(curve),soften);
        objectNormal=mix(objectNormal,vec3(-1.,.367*sin(curve)*dir),soften);
        vColor.rgb=mix(vColor.rgb,vec3(.646),soften);
      }
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed=rolled;
    `)
    shader.fragmentShader=header+shader.fragmentShader.replace('#include <color_fragment>',`
      // The driver's rim colour stops at the bead. Both the steel disc
      // and carbon-black rubber retain their own neutral vertex colours.
      if(vWheel.y>1.5)diffuseColor.rgb=vec3(1.);
      #include <color_fragment>
    `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      if(vWheel.y>3.5) {
        roughnessFactor=.39;
        metalnessFactor=.56;
      } else if(vWheel.y>1.5) {
        // Four longitudinal channels on the crown and two moulded rings
        // on the outer wall. Filter each to zero at subpixel widths.
        float x=vWheel.x*23.;
        float w=clamp(fwidth(x),.012,.5);
        float groove=1.-smoothstep(.067-w,.067+w,abs(fract(x)-.5));
        float tread=smoothstep(2.23,2.34,vWheel.y)*(1.-smoothstep(2.5,2.61,vWheel.y));
        groove*=tread*(1.-smoothstep(.18,.5,w));
        float h=clamp(fwidth(vWheel.y),.001,.035);
        float rib=1.-smoothstep(.003-h,.003+h,abs(abs(vWheel.y-2.747)-.046));
        rib*=1.-smoothstep(.01,.035,h);
        diffuseColor.rgb*=1.+.2*tread-.85*groove+.45*rib;
        roughnessFactor=.71-.073*tread+.17*groove-.116*rib;
        metalnessFactor=0.;
      } else if(vWheel.y<0. && vWheel.z>.001) {
        // Intersect the exposure window with this spoke and its nearest
        // neighbour, in fractions of one pitch. At one pitch only the
        // width of the metal at this radius determines the coverage.
        float r=-vWheel.y,span=vWheel.z;
        float duty=orcaSweep.w/r,x=abs(vWheel.x)/r;
        float edge=.5*(duty+span);
        float cover=clamp(edge-x,0.,min(duty,span))+max(0.,edge+x-1.);
        diffuseColor.a*=min(1.,cover/span);
        roughnessFactor+=.075*span;
      }
    `)
  }
  return {
    fit(style:RivalBody) {
      const {count,width}=spokes[style]
      const pitch=tau/count
      sweep.value.set(0,0,pitch,width/pitch)
    },
    set(exposure:number,rearRolling=1) {
      // Match the player car's 1/64 s shutter, independent of display dt.
      const travel=exposure/(64*hubY*sweep.value.z)
      sweep.value.x=Math.min(1,travel)
      sweep.value.y=Math.min(1,travel*rearRolling)
    },
  }
}
