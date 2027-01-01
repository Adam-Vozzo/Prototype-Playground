import * as T from 'three'
import type {RidgeAir,RidgeView} from '../air.ts'
import {makeFinish,plume} from './dawn.ts'
import {Contacts} from './contact.ts'
import {streets} from './layout.ts'
import type {Batch} from './model.ts'
import inkURL from './ink.webp?url'
import grainURL from './grain.webp?url'

async function decode(url:string) {
  const image=new Image()
  image.src=url
  await image.decode()
  return image
}

async function build() {
  const scheduler=(globalThis as {scheduler?:{yield?:()=>Promise<void>}}).scheduler
  const yard=new Contacts()
  const cells:(ReturnType<Batch['finish']>&{name:string})[]=[]
  let then=performance.now()
  for(const [name,block] of streets()) {
    for(const footprint of block.footprints)yard.stamp(...footprint)
    cells.push({...block.finish(),name})
    if(performance.now()-then>7){
      if(scheduler?.yield)await scheduler.yield()
      else await new Promise<void>(resolve=>setTimeout(resolve,0))
      then=performance.now()
    }
  }
  return {cells,yard}
}

let sheets:Awaited<ReturnType<typeof load>>|undefined
let pending:Promise<void>|undefined
function load(){return Promise.all([decode(inkURL),decode(grainURL),build()])}

export function prepareHamlet():Promise<void> {
  return pending??=load().then(value=>{sheets=value}).catch(error=>{
    pending=undefined
    throw error
  })
}

export function createHamlet(scene:T.Scene,air:RidgeAir) {
  if(!sheets)throw Error('Await prepareHamlet() before creating the roadside')
  const [art,paper,{cells,yard}]=sheets
  const ink=new T.Texture(art),noise=new T.Texture(paper)
  ink.colorSpace=T.SRGBColorSpace
  ink.flipY=false
  ink.anisotropy=4
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  ink.needsUpdate=noise.needsUpdate=true
  const contact=yard.texture()
  const clock={value:.62}
  const finish=makeFinish(air,ink,noise,contact,clock),root=new T.Group()
  const eye=new T.Vector3(),vp=new T.Matrix4(),clip=new T.Frustum()
  root.name='Nami Pass · roadside'
  scene.add(root)
  const plots=cells.map(({geometry,counts,smoke,name})=>{
    // Share immutable vertex storage between visits, but keep draw ranges local.
    const g=new T.BufferGeometry()
    for(const [id,attr] of Object.entries(geometry.attributes))g.setAttribute(id,attr)
    g.setIndex(geometry.index)
    // Account for wind in the curtains and the subpixel width of the wires.
    g.boundingBox=geometry.boundingBox!.clone().expandByScalar(.25)
    g.boundingSphere=geometry.boundingSphere!.clone()
    g.boundingSphere.radius+=.25
    const solid=new T.Mesh(g,finish)
    solid.name=name
    solid.matrixAutoUpdate=false
    root.add(solid)
    const steam=smoke.length?plume(smoke,air,noise,clock):null
    if(steam){
      steam.name=name+' · vapour'
      steam.matrixAutoUpdate=false
      root.add(steam)
    }
    return {solid,counts,steam}
  })
  function update(view:RidgeView,camera:T.PerspectiveCamera) {
    clock.value=.62+(air.u.rClock.value-.62)*view.motion
    camera.getWorldPosition(eye)
    clip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const q=view.quality
    const fine=q===0?44:q===1?76:108
    const mid=q===0?115:q===1?174:225
    for(const {solid,counts,steam} of plots){
      const g=solid.geometry,box=g.boundingBox!,d=box.distanceToPoint(eye)
      // Keep the corners of the 3:1, 244 m cockpit mirror in range. Its
      // buildings retain their silhouettes, screens and lamps at low cost.
      // Three applies the final frustum test separately to each camera.
      solid.visible=d<592
      if(solid.visible){
        const main=d<mid&&clip.intersectsBox(box)
        const level=main?(d<fine?2:1):(d<44?1:0)
        g.setDrawRange(0,counts[level])
      }
      if(steam) {
        steam.visible=d<mid
        steam.material.uniforms.fade.value=Math.min(1,Math.max(0,(mid-d)/29))
      }
    }
  }
  function dispose(){
    root.removeFromParent()
    for(const {solid,steam} of plots){
      solid.geometry.dispose()
      if(steam){steam.geometry.dispose();steam.material.dispose()}
    }
    finish.dispose()
    ink.dispose()
    noise.dispose()
    contact.dispose()
  }
  return {update,dispose}
}
