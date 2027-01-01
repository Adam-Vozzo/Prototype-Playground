import {Skin,type Batch,type Site,type V} from './model.ts'

const cable=0x20242a,strap=0x494a46
const taps=[[-.757,9.38],[.074,9.38],[.799,9.38],[-.124,7.772],[.332,6.729]] as const

// The conductors really are straight in plan. Closely spaced supports keep
// the inside chord of the tightest bend well outside the road.
function wire(g:Site,a:V,b:V,sag:number,radius:number,n=7) {
  let p=a
  const dx=b[0]-a[0],dz=b[2]-a[2],k=radius/Math.hypot(dx,dz)
  const x=dz*k,z=-dx*k
  for(let i=1;i<=n;i++){
    const t=i/n
    const q:V=[a[0]+dx*t,a[1]+(b[1]-a[1])*t-4*sag*t*(1-t),a[2]+dz*t]
    g.quad([p[0]+x,p[1],p[2]+z],[q[0]+x,q[1],q[2]+z],[q[0]-x,q[1],q[2]-z],[p[0]-x,p[1],p[2]-z],
      [cable,Skin.Cable],[x,z,x,z,-x,-z,-x,-z])
    p=q
  }
}

function support(g:Site,drum:boolean) {
  g.shade(.292,.284,.392,.604)
  const m=g.lod(1),f=g.lod(2)
  g.pipe([0,-.57,0],[0,9.51,0],.173,[0x888985,Skin.Plaster],8,.104,true)
  g.box(0,9.126,0,.115,.113,2.035,strap)
  g.box(0,7.733,0,.091,.091,.96,strap)
  m.box(0,6.679,.177,.087,.099,.613,strap)
  for(const sign of [-1,1]) {
    m.beam([0,8.508,0],[0,9.099,.733*sign],.056,strap)
    m.pipe([0,.167*sign+1.145,0],[0,.167*sign+1.398,0],.185,sign<0?0xb1984f:0x292827,8)
  }
  for(const [z,y] of taps) {
    m.pipe([0,y-.224,z],[0,y+.012,z],.046,0x9ea89c,5,.054)
    for(let i=0;i<2;i++)f.pipe([0,y-.147+i*.069,z],[0,y-.104+i*.069,z],.092,0xb6c5b7,6,.067)
  }
  for(let i=0;i<13;i++){
    f.box(i%2?.139:-.139,2.682+i*.34,0,.297,.029,.05,strap,51)
  }
  f.box(0,1.88,.164,.131,.19,.017,0xacc5c4)
  f.panel(0,1.869,.18,.087,.035,0x464a51)
  m.box(.113,5.734,0,.146,.728,.219,strap)
  if(drum){
    g.box(0,7.019,-.411,.88,.088,.856,strap)
    m.beam([0,6.256,0],[0,7.016,-.777],.063,strap)
    g.pipe([0,7.104,-.526],[0,8.023,-.526],.334,0x8e9591,9,.323,true)
    for(const y of [7.129,7.293,7.829,8.024])m.pipe([0,y,-.526],[0,y+.047,-.526],.364,0x737b76,9,.359,true)
    for(const sign of [-1,1]){
      const x=sign*.164
      m.pipe([x,8.048,-.526],[x,8.272,-.526],.057,0x525e60,6)
      m.beam([x,8.264,-.526],[0,9.366,sign*.757],.023,cable)
    }
  }
}

export function lines(b:Batch,poles:readonly number[],terminal=false) {
  const world=b.world()
  for(let i=0;i<poles.length;i++){
    const s=poles[i],g=b.at(s,-7.567)
    if(i===poles.length-1) {
      if(terminal)support(g,false)
      break
    }
    support(g,s%3===0)
    const next=b.at(poles[i+1],-7.567)
    for(let j=0;j<taps.length;j++) {
      const [z,y]=taps[j]
      const span=poles[i+1]-s
      wire(j===1||j===3?world.lod(1):world,g.point(0,y,z),next.point(0,y,z),
        span*(j===4?.025:j===3?.042:.019),j===4?.033:.019)
    }
  }
}

// Lower-voltage drop to the eaves. The single service wire and its bracket
// tie the end of a run to a building instead of cutting off above the verge.
export function service(pole:number,end:Site) {
  const start=end.batch.at(pole,-7.567)
  wire(end.batch.world().lod(1),start.point(0,6.729,.332),end.point(0,.408,0),.259,.023,6)
  end.lod(1).pipe([0,-.386,0],[0,.476,0],.047,strap,6)
  end.lod(1).box(0,.382,0,.136,.097,.14,0x9da694)
  end.lod(1).box(0,-.137,-.467,.082,.082,1.049,strap)
}
