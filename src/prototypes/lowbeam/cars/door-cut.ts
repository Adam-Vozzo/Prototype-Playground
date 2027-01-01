import { BufferAttribute, BufferGeometry } from 'three'
import type { Batch, P } from './loft'
import type { Parts } from './finishes'

type Exit='frame'|'leaf'|'omit'
type Plane=(x:number,y:number,z:number)=>number
// Keep the positive side and send the rest to the fixed body or the door.
// A final 'omit' removes the old cabin's sight blockers in the access view.
export type Cut=Exit|{planes:readonly Plane[],inside:Exit,outside?:readonly Exit[]}
type Band={from:number,to:number,cut:Cut}

// The road model is batched by finish. Mark the vertices of a whole part
// at construction, before chase.ts rearranges the indices. Only an opened
// door needs the more expensive intersection and repacking step below.
export class DoorCuts {
  private bands=new Map<Batch,Band[]>()
  constructor(private readonly parts:Parts) {}
  right(s:number) {
    return (cut:Cut,emit:()=>void)=>s>0?this.mark(cut,emit):emit()
  }
  mark(cut:Cut,emit:()=>void) {
    const batches=Object.values(this.parts), first=batches.map(b=>b.vertexCount)
    emit()
    for(let i=0;i<batches.length;i++) {
      const b=batches[i]
      if(first[i]===b.vertexCount)continue
      const bands=this.bands.get(b)??[]
      bands.push({from:first[i],to:b.vertexCount,cut})
      this.bands.set(b,bands)
    }
  }
  *split(source:BufferGeometry,batch:Batch,frame?:BufferGeometry,leaf?:BufferGeometry) {
    const count=source.attributes.position.count
    const mode:Cut[]=Array(count)
    const index=source.index!.array
    const points=source.attributes.position.array
    // A dense fender may reuse a vertex six times. Classify it once.
    // If all corners leave through the same edge we can send the original
    // triangle there directly. Only a crossing needs polygon clipping.
    const stop=new Uint8Array(count)
    for(const {cut,from,to} of this.bands.get(batch)??[]){
      mode.fill(cut,from,to)
      if(typeof cut==='string')continue
      const {planes}=cut
      for(let i=from;i<to;i++){
        if((i&511)===0)yield
        const x=points[3*i],y=points[3*i+1],z=points[3*i+2]
        for(let j=0;j<planes.length;j++){
          if(planes[j](x,y,z)<0){stop[i]=j+1;break}
        }
      }
    }
    const panels={frame:[] as number[],leaf:[] as number[]}
    // Intersections remember the two source corners and a fraction. This
    // interpolates the normals, lacquer UVs and vertex colours identically
    // on the two sides, including a corner cut against multiple planes.
    const extra:{a:number,b:number,t:number,p:P}[]=[]
    const point=(i:number,k:number)=>i<count?points[3*i+k]:extra[i-count].p[k]
    function between(a:number,b:number,t:number) {
      if(t<.000001)return a
      if(t>.999999)return b
      const part=(k:number)=>point(a,k)*(1-t)+point(b,k)*t
      const p:P=[part(0),part(1),part(2)]
      extra.push({a,b,t,p})
      return count+extra.length-1
    }
    function fan(where:Exit,polygon:number[]) {
      if(where==='omit')return
      for(let j=2;j<polygon.length;j++){
        const a=polygon[0],b=polygon[j-1],c=polygon[j]
        if(a!==b&&a!==c&&b!==c)panels[where].push(a,b,c)
      }
    }
    for(let i=0;i<index.length;i+=3){
      if((i&2047)===0)yield
      const a=index[i],b=index[i+1],c=index[i+2]
      const kind=mode[a]??'frame'
      if(typeof kind==='string'){
        if(kind!=='omit')panels[kind].push(a,b,c)
        continue
      }
      const end=stop[a]
      if(end===stop[b]&&end===stop[c]){
        const where=end?kind.outside?.[end-1]??'frame':kind.inside
        if(where!=='omit')panels[where].push(a,b,c)
        continue
      }
      let polygon=[a,b,c]
      const n=kind.planes.length
      const start=Math.min(end||n+1,stop[b]||n+1,stop[c]||n+1)-1
      for(let j=start;j<n;j++) {
        const plane=kind.planes[j]
        const inner:number[]=[],outer:number[]=[]
        let u=polygon[polygon.length-1]
        let d=plane(point(u,0),point(u,1),point(u,2))
        for(const v of polygon){
          const f=plane(point(v,0),point(v,1),point(v,2))
          if((d>=0)!==(f>=0)){
            const mid=between(u,v,d/(d-f))
            inner.push(mid);outer.push(mid)
          }
          if(f>=0)inner.push(v)
          else outer.push(v)
          u=v;d=f
        }
        fan(kind.outside?.[j]??'frame',outer)
        polygon=inner
        if(polygon.length<3)break
      }
      fan(kind.inside,polygon)
    }
    function* pack(indices:number[],insert?:BufferGeometry){
      if(!indices.length)return insert
      const map=new Int32Array(count+extra.length),used:number[]=[]
      for(let i=0;i<indices.length;i++){
        if((i&8191)===0)yield
        const id=indices[i]
        if(!map[id])map[id]=used.push(id)
        indices[i]=map[id]-1
      }
      const geo=new BufferGeometry()
      if(insert)for(const i of insert.index!.array)indices.push(i+used.length)
      geo.setIndex(indices)
      for(const [name,attr] of Object.entries(source.attributes)){
        const n=attr.itemSize
        const added=insert?.attributes[name]
        const data=new Float32Array(n*(used.length+(added?.count??0)))
        const read=(id:number,k:number):number=>{
          if(id<count)return attr.array[n*id+k]
          const {a,b,t}=extra[id-count]
          return read(a,k)*(1-t)+read(b,k)*t
        }
        for(let i=0;i<used.length;i++){
          if((i&4095)===0)yield
          const id=used[i]
          if(id<count)for(let k=0;k<n;k++)data[i*n+k]=attr.array[id*n+k]
          else for(let k=0;k<n;k++)data[i*n+k]=read(id,k)
        }
        if(added)data.set(added.array,n*used.length)
        geo.setAttribute(name,new BufferAttribute(data,n))
      }
      yield
      geo.computeBoundingSphere()
      return geo
    }
    const fixed=yield* pack(panels.frame,frame)
    const swinging=yield* pack(panels.leaf,leaf)
    return {frame:fixed!,leaf:swinging}
  }
  has(batch:Batch){return this.bands.has(batch)}
}
