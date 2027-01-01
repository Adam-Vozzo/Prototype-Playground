import * as T from 'three'
import { model } from './model.ts'
import { nightPrint } from './print.ts'
import { steam } from './steam.ts'
import { packaging } from '../on-foot/labels.ts'
import printURL from './print.webp?url'
import lightURL from './lamps.webp?url'
import patinaURL from './patina.webp?url'
import { batch, vertexShader, fragmentShader, glassShader } from './finish.ts'

function prepareBatches() {
  const {pieces,height}=model()
  return Object.fromEntries(Object.entries(pieces).map(([key,p])=>[
    key,batch(p.model.faces,height,['door','tray','bowl'].indexOf(key)+1),
  ])) as Record<keyof typeof pieces,T.BufferGeometry>
}

async function decode(url:string) {
  const image=new Image()
  image.src=url
  await image.decode()
  return image
}

async function load() {
  const [art,light,grain]=await Promise.all([printURL,lightURL,patinaURL].map(decode))
  const originals=packaging()
  const labels=document.createElement('canvas')
  labels.width=448
  labels.height=768
  labels.getContext('2d')!.drawImage(originals.image,0,0,448,768)
  originals.dispose()
  return {art:nightPrint(art),labels,light,grain,pieces:prepareBatches()}
}

let prepared:Awaited<ReturnType<typeof load>>|undefined
let pending:Promise<void>|undefined

export function prepareKiosk():Promise<void> {
  return pending??=load().then(data=>{prepared=data}).catch(error=>{
    pending=undefined
    throw error
  })
}

export function createKiosk() {
  if(!prepared)throw Error('Await prepareKiosk() before creating the kiosk')
  const {pieces,art,labels,light,grain}=prepared
  const lamps=new T.Texture(light),patina=new T.Texture(grain)
  lamps.flipY=false
  lamps.minFilter=T.LinearFilter
  lamps.generateMipmaps=false
  lamps.needsUpdate=true
  patina.flipY=false
  patina.wrapS=patina.wrapT=T.RepeatWrapping
  patina.needsUpdate=true
  const lettering=new T.Texture(art),tins=new T.CanvasTexture(labels)
  lettering.flipY=false
  for(const m of [lettering,tins]){
    m.colorSpace=T.SRGBColorSpace
    m.anisotropy=4
    m.needsUpdate=true
  }
  const root=new T.Group()
  root.name='North Quay 07 · Night Udon'
  const uniforms={
    seconds:{value:0},progress:{value:0},collected:{value:0},
    lettering:{value:lettering},tins:{value:tins},lamps:{value:lamps},patina:{value:patina},
  }
  const solid=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms})
  const glaze=new T.ShaderMaterial({vertexShader,fragmentShader:glassShader,uniforms,transparent:true,depthWrite:false})
  function mesh(key:keyof typeof pieces,material=solid) {
    const m=new T.Mesh(pieces[key].clone(),material)
    m.name='Night Udon · '+key
    root.add(m)
    return m
  }
  const door=mesh('door'),tray=mesh('tray'),bowl=mesh('bowl')
  const glass=mesh('glass',glaze)
  glass.renderOrder=2
  const vapour=steam(uniforms)
  root.add(vapour)
  const parts=[mesh('frame'),mesh('fixtures'),door,tray,bowl,glass,vapour]
  let collected=false
  function update(_dt:number,clock:number,serve:number) {
    const s=T.MathUtils.clamp(serve,0,1)
    uniforms.seconds.value=clock
    if(s<uniforms.progress.value&&uniforms.progress.value>=.92)collected=true
    // Hold the pickup state until fully parked. The last 24% of the
    // return must not replay the press or lift the strainer a second time.
    if(s===0||s>uniforms.progress.value)collected=false
    uniforms.progress.value=s
    uniforms.collected.value=collected?1:0
    door.position.y=.351*T.MathUtils.smoothstep(s,.24,.59)
    tray.position.z=-.409*(1-T.MathUtils.smoothstep(s,.51,.92))
    bowl.position.z=tray.position.z
    tray.visible=s>.24
    bowl.visible=tray.visible&&!collected
  }
  update(0,0,0)
  function dispose() {
    root.removeFromParent()
    for(const part of parts)part.geometry.dispose()
    solid.dispose()
    glaze.dispose()
    vapour.material.dispose()
    lamps.dispose()
    patina.dispose()
    lettering.dispose()
    tins.dispose()
    root.clear()
  }
  return {root,update,dispose}
}
