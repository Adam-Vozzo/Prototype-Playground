import { DoubleSide, MeshBasicMaterial } from 'three'
import type { BufferAttribute, Group, Mesh, Texture } from 'three'
import type { Mount } from './dash-detail'
import { Batch } from './loft'

const strip=240
const names=['LAST FERRY','GLASS SIGNAL','OPEN CHANNEL','HIGH WATER']
// The smallest instrument sheet is 1024 px wide. Tuck the fourth display
// below the neutral lamp without enlarging any of the three textures.
const displayX=(i:number)=>i===3?672:4+i*340
const displayY=(i:number)=>i===3?177:4

// The existing clocks, four station displays and one small workshop plate
// share a material. Changing station rebinds only the four display corners.
export class CabinPrint extends Batch {
  private radio=-1
  private glass=-1
  private gear=-1
  private choice=-1
  private coords?:BufferAttribute
  private reflection?:HTMLImageElement
  private sheet?:HTMLCanvasElement
  private material:MeshBasicMaterial
  constructor(source?:string){
    const ink=new MeshBasicMaterial({side:DoubleSide,vertexColors:true})
    super(ink,'Instrument faces and panel legends')
    this.material=ink
    if(source){
      this.reflection=new Image()
      this.reflection.src=source
    }
  }
  tuner(at:Mount,w:number,h:number) {
    this.radio=this.vertexCount
    this.skin(1,1,(u,v)=>at((u-.5)*w,(v-.5)*h,0))
  }
  neutral(at:Mount,w:number,h:number) {
    this.gear=this.vertexCount
    this.skin(1,1,(u,v)=>at((u-.5)*w,(v-.5)*h,0))
  }
  mirror(at:Mount,w:number,h:number) {
    this.glass=this.vertexCount
    this.skin(1,1,(u,v)=>at((u-.5)*w,(v-.5)*h,0),0xb2bbc3)
  }
  private patch(base:number,x:number,y:number,w:number,h:number) {
    const uv=this.coords!,sheet=this.sheet!
    for(let i=0;i<4;i++)uv.setXY(base+i,(x+(i%2)*w)/sheet.width,(strip-y-(i<2?h:0))/sheet.height)
  }
  preset(index:number) {
    if(this.radio<0||!this.coords)return
    const next=Number.isInteger(index)&&index>=0&&index<names.length?index:0
    if(next===this.choice)return
    this.choice=next
    this.patch(this.radio,displayX(next),displayY(next),332,58)
    this.coords.clearUpdateRanges()
    this.coords.addUpdateRange(this.radio*2,8)
    this.coords.needsUpdate=true
  }
  allocate(draw:(extraHeight:number)=>Texture) {
    this.material.map=draw(strip)
  }
  install(parent:Group):Mesh {
    const mesh=this.flush(parent)!
    const map=this.material.map!
    const sheet=map.image as HTMLCanvasElement
    const top=sheet.height-strip
    const g=sheet.getContext('2d')!
    g.save()
    g.setTransform(1,0,0,1,0,top)
    g.textBaseline='alphabetic'
    g.fillStyle='#17212a';g.fillRect(0,0,sheet.width,strip)
    this.sheet=sheet
    this.coords=mesh.geometry.attributes.uv as BufferAttribute
    for(let i=0;i<this.coords.count;i++)this.coords.setY(i,(this.coords.getY(i)*top+strip)/sheet.height)
    if(this.glass>=0)this.patch(this.glass,4,72,640,160)
    if(this.gear>=0){
      this.patch(this.gear,663,71,70,95)
      g.fillStyle='#0a0f12';g.fillRect(655,66,84,108)
      g.fillStyle='#ffb453';g.textAlign='center';g.font='900 78px Arial, sans-serif'
      g.fillText('N',698,146,62)
    }
    g.textAlign='center';g.textBaseline='middle'
    for(let i=0;i<names.length;i++) {
      const x=displayX(i)
      g.save()
      g.translate(0,displayY(i)-4)
      g.fillStyle='#071110';g.fillRect(x-1,2,334,62)
      g.font='bold 25px Consolas, monospace'
      g.fillStyle='#e9b16d';g.fillText('P'+(i+1),x+23,30,37)
      g.fillStyle='#86e8af';g.fillText(names[i],x+146,30,195)
      g.font='bold 31px Consolas, monospace'
      g.fillStyle='#a2f2ba';g.fillText('88.7',x+291,30,72)
      for(let k=0;k<11;k++){
        g.fillStyle=k>8?'#163d2a':'#2e885c'
        g.fillRect(x+61+16*k,49,13,4)
      }
      g.restore()
    }
    g.restore()
    const image=this.reflection
    if(image&&this.glass>=0){
      const reflect=()=>{
        g.save()
        g.resetTransform()
        g.drawImage(image,4,top+72,640,160)
        g.restore()
        map.needsUpdate=true
      }
      if(image.complete&&image.naturalWidth)reflect()
      else image.onload=reflect
    }
    return mesh
  }
  dispose(){
    if(this.reflection)this.reflection.onload=null
    this.material.map?.dispose()
    this.material.dispose()
  }
}
