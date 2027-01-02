import type { MeshStandardMaterial } from 'three'
import type { RidgeAir } from '../ridge/air'

// Low sun is particularly revealing under the bumper. The exhaust sleeve,
// fins and folded shield sit inside the shadow of the tail. Let the metal
// emerge from that shadow as the sun swings around the flank of the car.
export function passHardware(source:MeshStandardMaterial,air:RidgeAir,rubber:boolean) {
  const part=source.clone()
  const key=source.customProgramCacheKey()+' / Nami '+(rubber?'sidewall':'valance')
  part.name=rubber?'Nami / tyre':'Nami / sheltered trim'
  if(rubber)part.onBeforeRender=()=>{
    part.roughness=source.roughness
    part.bumpScale=source.bumpScale
    part.color.copy(source.color)
  }
  part.customProgramCacheKey=()=>key
  part.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer)
    if(rubber){
      // Keep embossed lettering, moving tread and the two compound rings
      // separate. The shoulders catch broad sky light grazing the rubber.
      shader.uniforms.passSky=air.u.rSky
      shader.fragmentShader='uniform vec3 passSky;\n'+shader.fragmentShader.replace(
        '#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        float grazing=1.-abs(dot(geometryNormal,geometryViewDir));
        float shoulder=smoothstep(.51,.882,vMapUv.y);
        float band=.31+.29*shoulder+.48*grazing*grazing;
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*passSky*band;
      `)
    }else{
      shader.uniforms.passSun=air.u.rSun
      shader.vertexShader='uniform vec3 passSun; varying float shield;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 incident=passSun*mat3(modelMatrix);
        float forward=smoothstep(.082,.53,-incident.z);
        float side=1.-smoothstep(.14,.64,sign(position.x)*incident.x);
        shield=forward*side*smoothstep(1.04,1.445,position.z)
               *(1.-smoothstep(.308,.385,position.y));
      `)
      shader.fragmentShader='varying float shield;\n'+shader.fragmentShader.replace(
        '#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        reflectedLight.directDiffuse*=1.-.924*shield;
        reflectedLight.directSpecular*=1.-.995*shield;
      `)
    }
  }
  return part
}
