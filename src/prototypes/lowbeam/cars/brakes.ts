import { ShaderChunk, Vector2 } from 'three'
import type { MeshStandardMaterial } from 'three'
import type { XY } from './loft'

// A subpixel bevel can interpolate a tint outside its vertex range near
// the coverage edge, producing impossible reflectance in the glare pass.
// Request a covered position for the interpolation on both metal finishes.
const vertexColour=ShaderChunk.color_pars_vertex.replace('varying ','centroid varying ')
const fragmentColour=ShaderChunk.color_pars_fragment.replace('varying ','centroid varying ')
export function bevelTint(shader:{vertexShader:string;fragmentShader:string}) {
  shader.vertexShader=shader.vertexShader.replace('#include <color_pars_vertex>',vertexColour)
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_pars_fragment>',fragmentColour)
}

// The untextured brightwork has a spare UV channel. Only turned brake
// surfaces carry a negative V. U measures distance across the friction track.
export function rotorTrack(inner:number,outer:number) {
  return (_u:number,r:number):XY=>[(r-inner)/(outer-inner),-1]
}

// UVs outside the default [0,1] mark the diamond-turned face of the
// outer lip. Use radial distance so the cuts stay still at speed.
export function rimTrack(inner:number,outer:number) {
  return (_u:number,r:number):XY=>[(r-inner)/(outer-inner),2]
}

// Share each wheel's existing metal draw with the brake disc. The material
// instance is private to the wheels so body chrome pays no per-pixel cost.
export function brakes(metal:MeshStandardMaterial) {
  const material=metal.clone(),power=new Vector2()
  material.customProgramCacheKey=()=> 'lowbeam-brake-rotor-v2'
  material.onBeforeCompile=shader=>{
    bevelTint(shader)
    shader.uniforms.brakePower={value:power}
    shader.vertexShader=`
      uniform vec2 brakePower;
      varying vec2 vTrack;
    `+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      // wheelset keeps the two rear instances first.
      float axle=gl_InstanceID<2?brakePower.y:brakePower.x;
      vTrack=vec2(uv.x,uv.y<0.?axle:uv.y>1.?-2.:-1.);
    `)
    shader.fragmentShader='varying vec2 vTrack;\n'+shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      float x=vTrack.x;
      float spread=fwidth(x);
      float score=0.;
      if(vTrack.y>=0.) {
        // The hub oxidises first. Narrow concentric tool marks fade before
        // their projected width falls below one pixel.
        float clean=smoothstep(-.195,.064,x);
        score=.061*sin(36.24*x)*(1.-smoothstep(.027,.084,spread));
        score+=.075*cos(x*106.25)*(1.-smoothstep(.011,.029,spread));
        score+=.074*cos(x*254.92)*(1.-smoothstep(.005,.012,spread));
        diffuseColor.rgb*=mix(vec3(.68,.54,.45),vec3(1.+score),clean);
        roughnessFactor+=.047+.059*(1.-clean)+score*.22;
      } else if(vTrack.y< -1.5) {
        float inner=1.-smoothstep(.08,.43,x);
        float groove=1.-smoothstep(.012,.064+spread,abs(x-.424));
        groove*=1.-smoothstep(.14,.38,spread);
        float lathe=sin(x*52.21)*(1.-smoothstep(.035,.089,spread));
        diffuseColor.rgb*=1.-.36*inner-.49*groove+.089*lathe;
        roughnessFactor+=.09*inner+.12*groove-.047+.024*lathe;
        metalnessFactor+=.084;
      }
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      if(vTrack.y>0.) {
        // The inner bell and outer bevel stay cooler than the swept band.
        float ring=smoothstep(-.145,.244,x)*(1.-smoothstep(.746,1.046,x));
        float t=vTrack.y*(.78+.22*ring+.48*score);
        float t2=t*t;
        vec3 radiance=vec3(2.58,.268*t2*t,.021*t2*t2)*t2;
        totalEmissiveRadiance+=radiance*ring;
      }
    `)
  }
  function setHeat(front:number,rear:number) {
    power.set(heat(front),heat(rear))
  }
  return {material,setHeat}
}

function heat(t:number) {
  return Math.max(0,Math.min(1,(t-.4)/.6))
}
