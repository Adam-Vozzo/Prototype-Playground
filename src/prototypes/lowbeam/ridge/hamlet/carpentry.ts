import {Skin,tone,type Paint,type Site} from './model.ts'
import {label,type Label} from './fixtures.ts'

export const post=0x553a2c,soot=0x322926,lead=0x525e60
const halfPi=Math.PI/2

export function footing(g:Site,w:number,d:number,depth=1.2) {
  g.shade(w+.38,d+.37,1.971,.68)
  g.box(0,-depth/2-.068,0,w+.22,depth,d+.22,[0x817b71,Skin.Stone],15)
  g.box(0,-.06,0,w+.33,.12,d+.32,0x96907c,31)
  g.box(0,.075,0,w+.048,.15,d+.048,soot,15)
}

// Each half is one continuous UV chart from drip to ridge. The roof ends
// turn in to make a hip, or expose a plaster gable on the simpler houses.
export function roof(g:Site,w:number,d:number,y:number,rise:number,hip:number,
                     color=0x47525a,metal=false,plaster=0xb7ac91,over=.78) {
  const a=w/2+over,b=d/2+over,t=y+rise,k=a-hip
  const skin:Paint=[color,metal?Skin.Zinc:Skin.Roof]
  const cap=tone(color,.77),edge=tone(color,1.24),m=g.lod(1)
  g.box(0,y-.087,0,a*2,.174,b*2,soot,47)
  for(const side of [-1,1]){
    const q=g.move(0,0,0,side<0?Math.PI:0)
    const run=Math.hypot(rise,b)
    q.quad([-a,y,b],[a,y,b],[k,t,0],[-k,t,0],skin,[0,0,2*a,0,2*a-hip,run,hip,run])
    q.box(0,y-.021,b+.031,a*2+.04,.125,.107,cap,61)
    q.lod(1).box(0,y+.029,b+.061,a*2+.07,.042,.089,edge,61)
    // Timber eaves and occasional rafter tails. These cast the dark line
    // under the otherwise sunlit edge of the roof.
    const count=Math.ceil(w/.58)
    const f=q.lod(2)
    for(let i=0;i<=count;i++){
      const x=w*(i/count-.5)
      f.box(x,y-.212,b-over*.48,.099,.108,over*.98,post,45)
    }
    const end=g.move(a*side,0,0,side*halfPi)
    if(hip>0) {
      end.tri([-b,y,0],[b,y,0],[0,t,-hip],skin,[-b,0,b,0,0,Math.hypot(hip,rise)])
      for(const sign of [-1,1])end.beam([b*sign,y+.02,0],[0,t+.045,-hip],.153,cap,.14)
    }else {
      const face=end.move(0,0,-over)
      face.tri([-b,y-.042,0],[b,y-.042,0],[0,t,0],[plaster,Skin.Plaster,0,.69])
      face.box(0,y+.006,.042,b*2,.179,.112,post,61)
      face.lod(1).box(0,y+rise*.49,.038,.133,rise,.12,post,61)
      for(const sign of [-1,1]){
        end.beam([b*sign,y-.007,0],[0,t+.009,0],.137,cap,.197)
        end.lod(1).beam([b*sign,y+.046,.064],[0,t+.061,.064],.052,edge,.093)
        end.lod(1).beam([b*sign,y-.095,-over*.5],[0,t-.114,-over*.5],over,soot,.081,false)
      }
      face.lod(1).box(0,y+rise*.45,.041,b*.96,.079,.123,post,61)
      face.lod(1).panel(0,y+rise*.39,.123,1.08,rise*.31,[0x493933,Skin.Shutter])
    }
  }
  g.box(0,t+.042,0,k*2+.234,.182,.272,cap)
  m.box(0,t+.144,0,k*2+.294,.061,.226,edge)
  if(!metal)for(const s of [-1,1])m.box(s*(k+.133),t+.103,0,.188,.303,.304,cap)
}

export function awning(g:Site,width:number,y:number,depth:number,fall:number,tint=0x526361,tile=false) {
  const r=width/2,paint:Paint=[tint,tile?Skin.Roof:Skin.Zinc]
  g.quad([-r,y-fall,depth],[r,y-fall,depth],[r,y,0],[-r,y,0],paint)
  g.quad([-r,y-.105,0],[r,y-.105,0],[r,y-.105-fall,depth],[-r,y-.105-fall,depth],soot)
  g.box(0,y-fall-.062,depth,width+.035,.144,.114,tone(tint,.82),61)
  g.lod(1).box(0,y-fall-.015,depth+.06,width+.016,.04,.035,tone(tint,1.24),61)
  for(const s of [-1,1]){
    g.beam([r*s,y-.051,0],[r*s,y-.051-fall,depth],.114,tone(tint,.81),.119)
    g.lod(1).beam([(r-.27)*s,y-.512,0],[(r-.27)*s,y-.061-fall,depth*.88],.084,post,.081)
  }
}

export function windowBay(g:Site,x:number,y:number,w:number,h:number,lit:number,screen=false,split=2) {
  const a=g.move(x,y,0),r=w*.5,t=h*.5
  const shade=lit>0?lit:0
  const tint=lit>0?(screen?0xffba71:0xffcb91):screen?0x8b8471:0x435563
  a.box(0,0,.044,w+.096,h+.095,.119,soot,61)
  const frame=a.lod(1)
  for(let i=0;i<split;i++){
    const u=(i+.5)/split-.5
    const color=tone(tint,1-.068*(i%3))
    a.panel(u*w,0,.116,w/split-.028,h-.032,[color,screen?Skin.Screen:Skin.Glass,shade,.62])
    if(i)frame.box(i*w/split-r,0,.151,.055,h,.069,post,13)
  }
  frame.box(0,-t,.111,w+.19,.094,.24,post,61)
  frame.box(0,t+.018,.111,w+.18,.117,.173,post,61)
  for(const s of [-1,1])frame.box(s*r,0,.131,.074,h,.091,post,13)
  if(h>1.84)frame.box(0,t-.379,.135,w,.068,.084,post,49)
  if(lit>.31)a.light(0,-h*.23,.48,0xffb875,lit*.92,3.15)
}

export function door(g:Site,x:number,w:number,h:number,shade:number) {
  const q=g.move(x,0,0)
  q.box(0,h*.5,.073,w+.128,h,.161,soot,61)
  const f=q.lod(1)
  for(const side of [-1,1]) {
    q.panel(side*w*.25,h*.549,.17,w*.46,h*.773,[shade?0xffb966:0x52616a,Skin.Screen,shade])
    f.box(side*w*.239,h*.14,.194,w*.446,h*.217,.066,post,61)
    f.box(side*w*.239,h*.888,.195,w*.459,.082,.069,post,61)
    f.box(side*w*.034,h*.475,.217,.037,.289,.039,0xb9a078)
  }
  f.box(0,h+.088,.111,w+.33,.176,.234,post,61)
  f.box(0,.042,.111,w+.26,.084,.343,0x817767,61)
}

export function blade(g:Site,id:Label,h:number,glow:number,reach:number) {
  const w=h*.25,offset=w*.5-.042
  g.box(0,0,0,.22,h+.111,w+.108,0x382f29,51)
  for(const s of [-1,1]){
    label(g.move(.111*s,0,0,halfPi*s),id,0,0,0,w+.019,h+.014,glow)
    g.box(0,s*(h/2+.036),0,.239,.086,w+.15,0x706557)
    g.box(0,0,s*(w/2+.027),.238,h+.04,.055,0x382f29)
    g.box(0,s*h*.337,-(reach+offset)*.5,.099,.119,reach-offset,0x4c4c46)
    g.lod(1).box(0,s*h*.337,-reach+.047,.176,.293,.078,0x504f49)
  }
  g.light(0,-h*.33,0,0xffb770,glow*1.72,4.25)
}

export function aircon(g:Site,x:number,y:number) {
  const a=g.lod(1).move(x,y,.232)
  a.box(0,0,0,.863,.598,.384,0xb1b4a8)
  label(a,'fan',-.117,0,.202,.512,.512)
  for(const s of [-1,1]){
    a.box(.321*s,-.32,-.077,.097,.078,.572,0x6d716c)
    a.box(.321*s,-.174,-.256,.086,.486,.101,lead)
    a.lod(2).beam([s*.321,-.341,.101],[s*.321,-.513,-.261],.041,lead)
  }
  const d=a.lod(2)
  d.box(.277,0,.198,.217,.505,.04,0x858c83)
  for(let i=0;i<5;i++)d.box(.274,-.164+i*.047,.224,.157,.017,.013,0x525a54,1)
  d.beam([.429,.081,0],[.543,.081,0],.044,0xaaa9a1)
  d.beam([.543,.081,0],[.543,.594,-.241],.044,0xaaa9a1)
}

export function balcony(g:Site,w:number,y:number,depth:number,height=.93) {
  g.box(0,y-.087,depth*.5,w,.18,depth,0x564137)
  const f=g.move(0,y,depth-.079)
  f.box(0,height,0,w+.087,.108,.122,post)
  f.box(0,.123,0,w,.101,.084,post)
  const n=Math.ceil(w/1.58)
  for(let i=0;i<=n;i++)f.lod(1).box(-w*.5+w*i/n,height*.5,0,.085,height,.092,soot,15)
  for(let i=1;i<n*6;i++)if(i%6)f.lod(2).box(-w*.5+w*i/(n*6),height*.5,0,.038,height,.054,post,15)
  for(const k of [-1,1]){
    f.box(w*k/2,height,-depth*.5,.114,.108,depth,post)
    for(let j=1;j<depth/.27;j++)f.lod(2).box(w*k/2,height*.5,-j*.27,.052,height,.041,post,15)
  }
}

export function steps(g:Site,width:number,n:number,rise=.164,run=.345) {
  g.move(0,0,n*run*.5).shade(width,n*run,.629,.731)
  for(let j=0;j<n;j++){
    const y=-j*rise
    g.box(0,y-.391,run*(j+.5),width,.782,run+.007,[0x928c81,Skin.Stone],29)
    g.lod(2).box(0,y-.024,run*(j+1),width+.012,.047,.045,0xa7a395,29)
  }
}
