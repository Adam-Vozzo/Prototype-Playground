import { InstancedMesh, Mesh } from 'three'
import type { BufferGeometry, Camera, Group, Material } from 'three'

// Place triangles in four contiguous runs so the same index buffer can serve
// both the chase camera and the reflection below the road. No model copies,
// geometry swaps or additional material groups are needed.
function partition(geometry:BufferGeometry,compact:boolean) {
  const index=geometry.index!
  const position=geometry.getAttribute('position')
  const mask=new Uint8Array(position.count)
  // On the narrow hatchback the same safe region ends sooner at each flank.
  const sx=compact?1.139:1,sz=compact?1.225:1
  for(let i=0;i<position.count;i++){
    const x=Math.abs(position.getX(i))*sx,y=position.getY(i),z=position.getZ(i)*sz
    if(compact){
      // The hatch is upright. Elevated chase cameras can see down to the
      // seat cushions and the road mirror can see part of the headliner.
      const front=z<-.943&&x<.723&&y<.468
      const belly=z<1.227&&x<.737&&y<.334
      const upper=z<-.524&&x<.688&&y>.492&&y<1.051
      const cabin=z<.913&&x<.635&&y>.686&&y<.949
      mask[i]=(front||belly?1:0)|(upper||cabin?2:0)
      continue
    }
    const low=(z<.62&&x<.762&&y<.68)||(z<-.86&&x<.822&&y<.608)
    const belly=z<1.34&&x<.773&&y<.463
    const upper=z<.45&&x<.748&&y>.454
    const cabin=z<1.29&&x<.637&&y>.729
    // The high rear camera sees the lower dash and the base of the
    // windscreen between the two seats, even through the cross brace.
    const aisle=x<.325&&z<-.361&&y>.503
    mask[i]=((low&&!aisle)||belly?1:0)|(upper||cabin?2:0)
  }
  const tags=new Uint8Array(index.count/3)
  const bins=[0,0,0,0]
  const faces=index.array
  for(let i=0,j=0;i<faces.length;i+=3,j++){
    // Discard only if all three vertices are in the concealed region.
    const m=mask[faces[i]]&mask[faces[i+1]]&mask[faces[i+2]]
    tags[j]=m
    bins[m]+=3
  }
  const saved=faces.slice()
  // Main only, common, mirror only, hidden in both.
  const heads=[bins[2],bins[2]+bins[0],0,bins[2]+bins[0]+bins[1]]
  for(let i=0,j=0;i<faces.length;i+=3,j++){
    const m=tags[j]
    let p=heads[m]
    faces[p++]=saved[i]
    faces[p++]=saved[i+1]
    faces[p++]=saved[i+2]
    heads[m]=p
  }
  return {main:bins[2]+bins[0],start:bins[2],mirror:bins[0]+bins[1]}
}

// Only a centred chase view can use the shorter runs. During a drift the
// camera can see around a quarter panel, and in the bay it can circle freely.
function eye(root:Group,camera:Camera) {
  // Off-axis close-ups and gallery shots can request the unabridged mesh.
  if(camera.userData.fullCar===true)return 0
  const a=root.matrixWorld.elements,c=camera.matrixWorld.elements
  const x=c[12]-a[12],y=c[13]-a[13],z=c[14]-a[14]
  const side=x*a[0]+y*a[1]+z*a[2]
  const rear=x*a[8]+y*a[9]+z*a[10]
  if(Math.abs(side)>.695||rear<3.85)return 0
  const h=x*a[4]+y*a[5]+z*a[6]
  // Only the tight inner cone hides the front wheel pair completely.
  const centred=Math.abs(side)<.136&&rear<6.85&&Math.abs(h)<.355*rear
  if(h>.79&&h<.409*rear&&h<3.09)return centred?2:1
  if(h<-.63&&h> -3.09)return centred?-2:-1
  return 0
}

export function chaseRanges(root:Group,tyre:Material,dark:Material,driver:Group,compact=false) {
  let enabled=false,cruising=false
  type Run={main:number,start:number,mirror:number}
  function use(mesh:Mesh,run:Run) {
    const geo=mesh.geometry
    if(run.main===geo.index!.count&&run.mirror===geo.index!.count)return
    mesh.onBeforeRender=(_renderer,_scene,camera)=>{
      if(!enabled)return
      const view=eye(root,camera)
      if(view>0)geo.setDrawRange(0,run.main)
      else if(view<0)geo.setDrawRange(run.start,run.mirror)
    }
    // The time trial ghost borrows this geometry. It always needs the whole
    // car and can be rendered immediately after its matching player mesh.
    mesh.onAfterRender=()=>geo.setDrawRange(0,Infinity)
  }
  function panels(group:Group) {
    for(const mesh of group.children){
      if(!(mesh instanceof Mesh))continue
      if(mesh instanceof InstancedMesh) {
        if(mesh.count!==4)continue
        // Even an oblique mirror view sees rubber underneath the body.
        // The wheel faces can disappear sooner than the two front tyres.
        const rolling=mesh.material===tyre||mesh.material===dark
        mesh.onBeforeRender=(_renderer,_scene,camera)=>{
          if(!enabled)return
          const view=eye(root,camera)
          if(view>0&&!rolling)mesh.count=0
          else if(cruising&&(view===2||view===-2&&!rolling))mesh.count=2
        }
        mesh.onAfterRender=()=>{mesh.count=4}
      }else use(mesh,partition(mesh.geometry,compact))
    }
  }
  panels(root)
  // The undertray and floor close off the cabin from the road reflection.
  driver.traverse(o=>{
    if(o instanceof Mesh)use(o,{main:o.geometry.index.count,start:0,mirror:0})
  })
  return {
    panels,
    enable(value:boolean){enabled=value},
    speed(mps:number){cruising=mps>=28},
  }
}
