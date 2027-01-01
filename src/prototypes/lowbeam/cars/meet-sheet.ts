import { CanvasTexture, DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace } from 'three'
import { drivers } from '../drive'
import { rivalMarks } from './crests'
import { createPlate } from './finishes'
import { liveries } from './rival'
import type { BufferAttribute } from 'three'

const w=1536,h=1152

// Six padded tiles. Five hold the original competition graphics. The sixth
// carries all five registrations, quay passes and the delivery wagon slip.
function decals() {
  const sheet=document.createElement('canvas')
  sheet.width=w;sheet.height=h
  const g=sheet.getContext('2d')!
  g.imageSmoothingQuality='high'
  const art=rivalMarks(),tag=createPlate()
  for(let i=0;i<5;i++){
    art.draw(i,drivers[i].name)
    g.drawImage(art.material.map!.image as HTMLCanvasElement,768*(i%2)+3,384*Math.floor(i/2)+3,762,378)
    const x=1307+112*(i%2),y=908+78*Math.floor(i/2)
    g.save()
    g.translate(x,y)
    g.fillStyle='#e4e1c9';g.fillRect(0,0,108,74)
    g.fillStyle='#172335';g.fillRect(2,2,104,70)
    g.fillStyle='#ddd8c2';g.fillRect(5,21,98,48)
    g.fillStyle='#f4eee3';g.textBaseline='middle';g.textAlign='left'
    g.font='900 14px Arial,sans-serif';g.fillText('NORTH QUAY',7,12,94)
    g.fillStyle='#242c3b';g.font='900 48px Arial,sans-serif'
    g.fillText(['71','31','46','84','01'][i],9,48,55)
    g.save();g.translate(84,45);g.rotate(-.117)
    g.fillStyle='#bb3427';g.fillRect(-16,-17,33,33)
    g.fillStyle='#f9e9ce';g.font='900 26px Arial,sans-serif';g.textAlign='center'
    g.fillText('港',0,0,26)
    g.restore();g.restore()
    tag.draw(liveries[i].plate)
    g.drawImage(tag.map.image as HTMLCanvasElement,772+256*(i%3),772+136*Math.floor(i/3),248,124)
  }
  art.material.dispose()
  art.dispose()
  tag.map.dispose()
  g.fillStyle='#e1d7b9';g.fillRect(772,1045,526,101)
  g.fillStyle='#243242';g.fillRect(775,1049,518,92)
  g.fillStyle='#ede4cc';g.fillRect(779,1053,510,84)
  g.fillStyle='#172338'
  g.textAlign='left';g.textBaseline='middle'
  g.font='900 64px "Yu Mincho",serif';g.fillText('潮浜新聞',792,1095,279)
  g.font='900 24px Arial,sans-serif';g.fillText('MORNING',1071,1082,123)
  g.font='900 23px Arial,sans-serif';g.fillText('DELIVERY',1071,1110,119)
  g.fillStyle='#a52b19';g.font='italic 900 67px Arial,sans-serif';g.fillText('46',1201,1096,77)
  const map=new CanvasTexture(sheet)
  map.name='Orca / pooled team graphics and registrations'
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}

export function address(uv:BufferAttribute,id:number,plate:boolean) {
  const col=id%2,row=Math.floor(id/2)
  for(let i=0;i<uv.count;i++) {
    const u=uv.getX(i),v=uv.getY(i)
    const apply=(x:number,y:number,a:number,b:number,t=v)=>uv.setXY(i,(x+a*u)/w,1-(y+(1-t)*b)/h)
    if(plate)apply(772+256*(id%3),772+136*Math.floor(id/3),248,124)
    else if(v>3.5)apply(1307+112*col,908+78*row,108,74,v-4)
    else if(v>1.5)apply(772,1045,526,101,v-2)
    else apply(768*col+3,384*row+3,762,378)
  }
}

// All solid surfaces in a parked car can share a draw. The two free UV
// components encode roughness and metalness. Positive roughness identifies
// the lacquered upper panels. Lamps and printed ink retain their own shaders.
function finishes() {
  const map=decals()
  const coat=new MeshPhysicalMaterial({side:DoubleSide,vertexColors:true,
    roughness:.29,metalness:.36,clearcoat:.89,clearcoatRoughness:.128})
  coat.customProgramCacheKey=()=> 'Orca / parked finishes'
  coat.onBeforeCompile=shader=>{
    const varying='varying vec2 orcaFinish;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n orcaFinish=uv;')
    shader.fragmentShader=varying+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=abs(orcaFinish.x);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=orcaFinish.y;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat*=step(0.,orcaFinish.x);')
  }
  const glow=new MeshBasicMaterial({vertexColors:true,side:DoubleSide})
  const print=new MeshStandardMaterial({side:DoubleSide,map,alphaTest:.34,roughness:.46,metalness:.12,
    emissiveMap:map,emissive:0xa7a7a2,emissiveIntensity:.19})
  return {coat,glow,print,dispose(){
    coat.dispose();glow.dispose();print.dispose()
    map.dispose()
  }}
}

export type MeetSheet=ReturnType<typeof finishes>
let shared:MeetSheet|undefined
let uses=0

export function acquireMeetSheet() {
  const sheet=shared??=finishes()
  uses++
  return {sheet,release(){
    if(--uses===0){
      sheet.dispose()
      shared=undefined
    }
  }}
}
