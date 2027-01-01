import * as T from 'three'
import { model } from './hall.ts'
import { ATLAS_WIDTH, BRUSHED, type Face, type V } from './model.ts'
import { Floor } from '../on-foot/path.ts'
import { createExterior } from './exterior/index.ts'
import { fanSpeed } from './air.ts'
import { scatter } from './scatter.ts'
import { contactMap } from './contact.ts'
import { batch, vertexShader, roomShader, slabShader } from './finish.ts'
import { decodeProbe, environment } from './environment.ts'

import irradianceURL from './irradiance.webp?url'
import substrateURL from './substrate.webp?url'
import apronURL from './apron.webp?url'
import inkURL from './ink.webp?url'
import prefilterURL from './prefilter.webp?url'

interface Sources {
  images:HTMLImageElement[]
  light:ReturnType<typeof decodeProbe>
}
let sources:Sources|undefined
let pending:Promise<void>|undefined

/** Decode once on demand. Keeping just the CPU-side data allows every scene
 * to own and dispose its GPU resources, including across renderer changes. */
export async function prepareWorkshop():Promise<void> {
  if(!pending){
    pending=Promise.all([prefilterURL,irradianceURL,substrateURL,apronURL,inkURL].map(async url=>{
      const image=new Image()
      image.src=url
      await image.decode()
      return image
    })).then(([probe,...images])=>{
      sources={images,light:decodeProbe(probe)}
    }).catch(error=>{
      pending=undefined
      throw error
    })
  }
  await pending
}

function texture(image:HTMLImageElement) {
  const map=new T.Texture(image)
  map.flipY=false
  map.needsUpdate=true
  return map
}

// World metres to the actual counter and backboard charts. The two
// stations have different orientations, chart pitches and shelf heights.
function workCharts(faces:Face[],height:number,west:boolean) {
  const u=(p:V)=>west?-p[2]:p[0]
  const depth=(p:V)=>west?p[0]:p[2]
  const y=(p:V)=>p[1]
  function chart(kind:number,v:(p:V)=>number,sign:number) {
    const f=faces.find(({a,b,d,finish})=>typeof finish!=='number'&&finish[1]===kind&&
      (a[0]<-8.8)===west&&u(b)-u(a)>4&&(v(d)-v(a))*sign>.5)!
    const sx=(f.w-1)/(u(f.b)-u(f.a))/ATLAS_WIDTH,sy=(f.h-1)/(v(f.d)-v(f.a))/height
    return new T.Vector4(sx,sy,(f.x+.5)/ATLAS_WIDTH-u(f.a)*sx,(f.y+.5)/height-v(f.a)*sy)
  }
  return [chart(BRUSHED,depth,-1),chart(10,y,1)]
}

/** Mount in the dedicated bay scene. The caller owns its vehicle and camera. */
export function createWorkshop(renderer:T.WebGLRenderer,scene:T.Scene) {
  if(!sources)throw new Error('Await prepareWorkshop() before creating the workshop')
  const {faces:charts,fixtures=[],height,lights}=model()
  const faces=charts.concat(fixtures)
  const [irradiance,substrate,apron,ink]=sources.images.map(texture)
  const occlusion=contactMap(faces)
  const probe=environment(sources.light)
  irradiance.generateMipmaps=false
  irradiance.minFilter=T.LinearFilter
  substrate.wrapS=substrate.wrapT=T.RepeatWrapping
  substrate.anisotropy=4
  apron.anisotropy=4
  ink.anisotropy=4
  ink.colorSpace=T.SRGBColorSpace
  const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
  const mirror=new T.WebGLRenderTarget(4,4,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,
  })
  // The loose tools and tags sit inside the existing cabinets' footprints.
  // Leave their individual edges out of the walking broad phase.
  const path=new Floor(charts)
  const exterior=createExterior(scene,{ink,substrate})
  const pad=faces.find(f=>f.zone==='contact')!
  const angles=new T.Vector2()
  const [bench,board]=workCharts(faces,height,false),[paint,screen]=workCharts(faces,height,true)
  const uniforms={
    fanAngles:{value:angles},seconds:{value:0},
    compact:{value:0},padCentre:{value:new T.Vector2(pad.x+pad.w/2,pad.y+pad.h/2)},
    irradiance:{value:irradiance},substrate:{value:substrate},apron:{value:apron},ink:{value:ink},occlusion:{value:occlusion},
    reflection:{value:mirror.texture},probe:{value:probe},capture:{value:0},walk:{value:0},
    benchChart:{value:bench},boardChart:{value:board},paintChart:{value:paint},screenChart:{value:screen},
  }
  const solid=new T.ShaderMaterial({vertexShader,fragmentShader:roomShader,uniforms})
  const polished=new T.ShaderMaterial({vertexShader,fragmentShader:slabShader,uniforms})
  const glass=new T.ShaderMaterial({vertexShader,fragmentShader:roomShader,uniforms,transparent:true,depthWrite:false})
  const room=new T.Group()
  room.name='Shiohama · Workshop 06'
  const parts=new Map<string,T.Mesh>()
  for(const name of ['floor','top','shell','detail','crew','quay','glass'] as const) {
    const pieces=faces.filter(f=>f.zone===name)
    if(!pieces.length)continue
    const mesh=new T.Mesh(batch(pieces,height),name==='floor'?polished:name==='glass'?glass:solid)
    mesh.name='Workshop '+name
    mesh.matrixAutoUpdate=false
    room.add(mesh)
    parts.set(name,mesh)
  }
  const floor=parts.get('floor')!
  const particles=scatter(lights,uniforms.seconds,uniforms.capture)
  room.add(particles)
  const previous={background:scene.background,environment:scene.environment,intensity:scene.environmentIntensity}
  const sky=new T.Color(.009,.018,.042)
  scene.add(room)
  scene.background=sky
  scene.environment=probe
  scene.environmentIntensity=.72

  // The room uses its lightmap. These lights affect only the live vehicle.
  const ambient=new T.HemisphereLight(0xd2e7fb,0xa39885,.1)
  const key=new T.PointLight(0xa0ddff,12.5,11)
  key.position.set(2.44,2.45,-1.29)
  const rim=new T.PointLight(0xffc287,11.7,11)
  rim.position.set(-2.37,2.83,1.95)
  room.add(ambient,key,rim)

  const reflected=new T.PerspectiveCamera()
  reflected.matrixAutoUpdate=false
  const flipY=new T.Matrix4().makeScale(1,-1,1), flipX=new T.Matrix4().makeScale(-1,1,1)
  const view=new T.Vector2()

  function update(dt:number,camera:T.PerspectiveCamera,walking=false) {
    uniforms.walk.value=walking?1:0
    uniforms.seconds.value=(uniforms.seconds.value+dt)%4096
    exterior.update(dt,camera,walking)
    // The game can replace the root between frames. Choose the corresponding
    // shadow patch without importing or retaining vehicle meshes.
    uniforms.compact.value=scene.children.some(o=>o.visible&&o.name==='Kogane Tobi 16T')?2:
      scene.children.some(o=>o.visible&&o.name==='Kogane Ibis M36')?1:0
    angles.x=(angles.x+fanSpeed[0]*dt)%(Math.PI*2)
    angles.y=(angles.y+fanSpeed[1]*dt)%(Math.PI*2)
    camera.updateWorldMatrix(true,false)
    renderer.getDrawingBufferSize(view)
    const size=Math.min(.5,920/Math.max(1,view.x,view.y))
    mirror.setSize(Math.max(2,Math.ceil(view.x*size)),Math.max(2,Math.ceil(view.y*size)))
    // Reflect in y=0, then negate local X to preserve camera handedness.
    // Also mirror an asymmetric projection used to leave space for the menu.
    reflected.matrix.copy(flipY).multiply(camera.matrixWorld).multiply(flipX)
    reflected.projectionMatrix.copy(camera.projectionMatrix)
    reflected.projectionMatrix.elements[8]*=-1
    reflected.projectionMatrix.elements[12]*=-1
    reflected.projectionMatrixInverse.copy(reflected.projectionMatrix).invert()
    reflected.far=camera.far
    reflected.near=camera.near
    reflected.updateMatrixWorld(true)
    const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel()
    floor.visible=false
    try {
      renderer.setRenderTarget(mirror)
      if(!renderer.autoClear)renderer.clear()
      renderer.render(scene,reflected)
    } finally {
      renderer.setRenderTarget(target,face,mip)
      floor.visible=true
    }
  }
  function dispose() {
    exterior.dispose()
    room.removeFromParent()
    if(scene.background===sky)scene.background=previous.background
    if(scene.environment===probe) {
      scene.environment=previous.environment
      scene.environmentIntensity=previous.intensity
    }
    for(const part of parts.values())part.geometry.dispose()
    particles.geometry.dispose()
    particles.material.dispose()
    for(const m of [solid,polished,glass])m.dispose()
    for(const tex of [irradiance,substrate,apron,ink,occlusion])tex.dispose()
    mirror.dispose()
    probe.dispose()
    room.clear()
  }
  return {update,dispose,path}
}
