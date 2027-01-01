import {randomStream} from '../../route.ts'
import {Skin,tone,type Paint,type Site,type V} from './model.ts'

// A dense branch shape in the alpha channel of the grain map. Turn and
// tilt each spray so it still has volume from above and from either lane.
export function bush(g:Site,r:number,h:number,tint:number,phase=0) {
  for(let j=0;j<5;j++) {
    const side=j>2
    const tilt=phase+j*2.371
    const q=(j<2?g:g.lod(1)).move(0,0,0,tilt).move(0,0,side?.47*r:0)
    const z=(j%2?-.296:.319)*r
    const w=r*(side?.693:1.079-.045*j)
    const low=(side?-.19:-.432)*h,top=h*(side?.939:1.134-.037*j)
    q.quad([-w,low,-z],[w,low,-z],[w,top,z],[-w,top,z],
      [tone(tint,1-.029*j),Skin.Leaf])
  }
  const m=g.lod(1).move(0,.449*h,0,phase)
  m.quad([-r,.294*h,r],[r,.164*h,r],[r,.316*h,-r],[-r,.207*h,-r],[tint,Skin.Leaf])
}

// Low stone borders keep soil off the paved yards. The nearest ring is
// visible from a low driving camera even when the crown hides the centre.
export function bed(g:Site,r:number,h:number,tint:number) {
  const edge=r*.719
  g.shade(edge*1.937,edge*1.891,.57,.741)
  g.pipe([0,-.263,0],[0,.143,0],edge,0x7a725e,9,edge*1.035,true)
  g.lod(1).pipe([0,.142,0],[0,.154,0],edge*.861,0x43372b,9,edge*.88,true)
  bush(g.move(0,.156,0),r,h,tint,r*2.17)
}

export function clippedPine(g:Site,height:number,seed:number,autumn=false) {
  g.shade(.3,.3,height*.318,.678)
  const rand=randomStream(seed),bark:Paint=[0x594638,Skin.Bark]
  const a=height
  const joints:V[]=[[0,-.48,0],[.062*a,a*.32,-.05*a],[-.016*a,.561*a,.014*a],
    [.071*a,.773*a,.041*a],[.026*a,.901*a,.066*a]]
  for(let j=0;j<joints.length-1;j++)g.pipe(joints[j],joints[j+1],a*(.033-.006*j),bark,6,a*(.026-.006*j))
  for(let i=0;i<9;i++){
    const root=joints[1+(i>>2)]
    const s=i*2.37+seed
    const len=a*(.334-i*.022)*(.74+.36*rand())
    const dx=Math.cos(s)*len,dz=Math.sin(s)*len
    const y=a*(.281+.066*i)
    const tip:V=[root[0]+dx,y+.026*a,root[2]+dz]
    const joint:V=[root[0]+dx*.58,y-.031*a,root[2]+dz*.58]
    g.pipe(root,joint,.012*a,bark,5,.009*a)
    g.lod(1).pipe(joint,tip,.009*a,bark,5,.004*a)
    const tint=tone(autumn?0xb34e29:0x53643b,.747+.46*rand())
    bush(g.move(...tip),a*(.132+.077*rand()),a*(autumn?.226:.145),tint,s)
  }
  bush(g.move(...joints[4]),.218*a,.167*a,autumn?0xc86935:0x5d702f,rand()*Math.PI)
}

export function treeWell(g:Site,height:number,seed:number,autumn=false) {
  g.shade(1.43,1.43,.629,.716)
  g.box(0,-.117,0,1.456,.287,1.456,0x41382d,31)
  for(let j=0;j<4;j++){
    const f=g.move(0,0,0,j*Math.PI/2)
    f.box(-.071,-.061,.704,1.408,.287,.142,0x817d70,31)
    for(let k=0;k<4;k++)f.lod(2).box(-.465+k*.307,.046,.542,.176,.038,.188,0x57503e,31)
  }
  clippedPine(g,height,seed,autumn)
}

export function pots(g:Site,count=3) {
  const m=g.lod(1)
  for(let i=0;i<count;i++){
    const x=(i-(count-1)/2)*.531
    const q=m.move(x,0,Math.sin(i)*.067)
    q.shade(.232,.236,.299,.716)
    const k=i%2?.78:1
    q.pipe([0,-.037,0],[0,.343*k,0],.139*k,i%2?0x8c5036:0x9a6a52,8,.205*k)
    q.pipe([0,.298*k,0],[0,.356*k,0],.228*k,0xbb7853,8,.226*k,true)
    q.pipe([0,.355*k,0],[0,.367*k,0],.191*k,0x343329,8,.191*k,true)
    bush(q.move(0,.328*k,0),.364*k,(.589+.21*Math.sin(i*2.64))*k,i%3?0x6d8e44:0x9da054,i)
    if(i%3===1)bush(q.lod(2).move(.038,.684*k,.065),.206,.235,0xda906a,2)
  }
}

export function hedge(g:Site,length:number,h:number,seed:number) {
  const rand=randomStream(seed),n=Math.ceil(length/.77)
  g.box(0,-.13,0,length,.42,.835,[0x625e4f,Skin.Stone],31)
  g.box(0,.125,0,length+.038,.113,.887,0x777264,31)
  for(let i=0;i<n;i++){
    const x=length*((i+.5)/n-.5)
    const q=g.move(x,.123,-.08+.16*rand())
    bush(q,.71+rand()*.17,h*(.79+.311*rand()),i%3?0x586f3b:0x67733b,rand()*3.14)
  }
}
