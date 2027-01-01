import {
  black, blue, brass, graphic, iron, ivory, light, paint, random, red, rubber, safety, steel, tau, zinc,
  type Frame, type V,
} from './model.ts'
import { sweep } from './utilities.ts'
import { carton } from './fittings.ts'
import { extinguisher } from './air.ts'
import { keyRail } from './equipment.ts'

const enamel=paint(0xd8d1ba)
const faded=paint(0x506a68)
const ink=paint(0x224856)
const trim=steel(0x747d7a)
const dark=steel(0x262c2f)
const coat=0x324e64

function cans(b:Frame,y:number,row:number) {
  // The original low-poly casters still reserve their exact lightmap
  // charts. Only the printed display in Night Orders is drawn, even in
  // the orbit view. The selection lamps stay on the shelf, not the cans.
  const caster=b.part('caster')
  const colours=[0x9d2d19,0x113955,0x22717a,0xc98417,0xebe5d6,0x293330,0x8e5539]
  b.box(0,y-.058,.012,.875,.059,.173,enamel)
  b.box(0,y-.049,.092,.871,.042,.025,ink)
  b.box(0,y+.001,-.056,.857,.179,.027,light(0xe2fbff,.481))
  b.box(0,y+.168,.013,.881,.021,.133,ivory)
  b.box(0,y+.154,.076,.849,.012,.011,light(0xb9faff,1.12))
  b.lamp([0,y+.157,.068],[.411,0,0],[0,0,.026],[0,-1,-.24],0xc1fffa,1.98)
  for(let i=0;i<9;i++){
    const x=(i-4)*.094
    const h=(i+row)%3===0?.141:.123
    const rgb=colours[(row*4+Math.floor(i/2))%colours.length]
    caster.tube([x,y,0],[x,y+h,0],.034,paint(rgb),8,.034,false)
    caster.tube([x,y+h,0],[x,y+h+.006,0],.034,zinc,8,.031)
    caster.tube([x,y+.039,0],[x,y+.088,0],.035,i===6?red:ivory,7,.035,false)
    caster.box(x,y+.049,.036,.043,.025,.002,ink)
    b.box(x,y-.037,.11,.056,.018,.009,light(i===7&&row===1?0xff3728:0xffc882,.73))
  }
}

function returnBin(b:Frame) {
  b.box(0,0,0,.389,.653,.436,putty)
  b.box(0,.652,0,.415,.038,.473,ink)
  b.box(0,.69,-.052,.382,.127,.337,zinc)
  for(const x of [-.09,.09])b.tube([x,.742,.114],[x,.742,.13],.061,black,10)
  b.front(0,.467,.221,.238,.124,graphic(25))
  b.box(0,.023,.217,.302,.034,.018,iron)
}
const putty=paint(0x969880)
export function vending(b:Frame) {
  b.box(0,0,0,.922,.111,.68,rubber)
  b.box(0,.105,0,1.083,1.734,.72,enamel)
  b.box(0,.141,.365,1.032,1.654,.059,ink)
  b.box(0,.667,.431,.994,1.141,.126,enamel)
  b.box(0,.935,.499,.93,.598,.047,dark)
  b.front(0,1.541,.499,.924,.206,graphic(31,0xffffff,.672))
  for(const s of [-1,1])b.box(.473*s,.958,.556,.026,.566,.14,trim)
  const a=b.at(0,.996,.572)
  cans(a,0,0)
  cans(a,.27,1)
  a.part('glass',0).front(0,.001,.089,.89,.441,[0x698187,9])
  b.box(0,.911,.556,.945,.047,.188,ivory)
  b.box(.293,.71,.501,.314,.158,.047,dark)
  b.box(.225,.764,.535,.109,.046,.023,black)
  b.box(.168,.786,.554,.179,.011,.003,light(0x9ffd9d,.51))
  b.tube([.391,.789,.521],[.391,.789,.582],.046,brass,10)
  b.box(.391,.769,.585,.012,.046,.009,rubber)
  b.front(-.25,.735,.499,.318,.105,graphic(25))
  b.box(-.014,.247,.402,.798,.266,.043,trim)
  b.box(-.014,.261,.431,.761,.233,.026,black)
  b.box(-.014,.312,.449,.721,.15,.023,dark)
  b.box(-.014,.303,.459,.711,.018,.045,zinc)
  b.box(-.012,.212,.448,.893,.029,.101,ink)
  for(let i=0;i<5;i++)b.box(.331,.527+i*.02,.404,.233,.009,.021,iron)
  b.lamp([0,1.261,.71],[.367,0,0],[0,.231,0],[0,-.42,1],0xcbeeff,1.79)
  b.cable([[.41,.29,-.062],[.708,.123,-.074],[.885,.014,-.272],[1.273,.014,-.297]],.013,rubber,5)
  returnBin(b.at(-.854,0,.179,-.103))
}

function jacket(b:Frame) {
  // Cut to a hanger at the shoulders, pleated and uneven at the hem.
  const profile=[[.039,.148,.069],[.146,.14,.058],[.309,.118,.064],
    [.497,.152,.067],[.584,.173,.072],[.63,.066,.044]] as const
  const p=(i:number,j:number):V=>{
    const a=i*tau/28,[y,w,d]=profile[j]
    const fold=.009*Math.sin(8*a+.34*j)+.004*Math.cos(13*a-.33*j)
    return [Math.sin(a)*(w+fold),y+.016*Math.cos(a*4)/(j+1),Math.cos(a)*(d+fold)+.006*j]
  }
  for(let i=0;i<28;i++)for(let j=0;j<profile.length-1;j++)
    b.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),coat)
  for(const s of [-1,1]){
    const x=s*.156
    b.tube([x,.568,.025],[x+s*.018,.324,.079],.064,coat,9,.052,false)
    b.tube([x+s*.018,.324,.079],[s*.15,.074,.103],.053,coat,9,.041)
    b.tube([x+s*.007,.499,.04],[x+s*.008,.475,.049],.064,ivory,9,.063,false)
    b.beam([0,.639,0],[s*.188,.551,.027],.024,.016,0x9b6946)
  }
  b.tube([0,.557,.026],[0,.644,.02],.062,ink,12,.064,false)
  b.beam([0,.643,.014],[0,.707,-.003],.012,.008,iron)
  b.front(0,.433,.107,.191,.093,graphic(28))
  sweep(b,[[0,.691,0],[.027,.718,-.016],[.02,.743,-.033],[-.006,.748,-.039],[-.023,.73,-.039]],.006,zinc,5)
}
function locker(b:Frame,i:number) {
  b.box(0,.081,.066,.537,1.608,.047,iron)
  for(const x of [-.256,.256])b.box(x,.083,.32,.023,1.597,.533,faded)
  const open=i===2
  for(const y of [.102,.379,1.428,1.681]){
    b.box(0,y,.322,.529,.032,.537,faded,open&&y===1.428?{side:'front',build:keyRail}:undefined)
  }
  if(open){
    b.tube([-.247,1.361,.299],[.247,1.361,.299],.015,zinc,7)
    jacket(b.at(-.004,.631,.339,.098))
    for(const s of [-1,1]){
      const p=b.at(.09*s,.133,.272,.146*s)
      p.box(0,0,.025,.138,.071,.262,rubber)
      p.box(0,.067,-.029,.124,.122,.15,0x68452d)
      p.box(0,.061,.071,.13,.065,.135,0x78543a)
    }
    carton(b,.04,1.463,.316,.364,.198,.286,-.058)
  }
  const f=b.at(-.256,0,.604,open?-1.228:0).at(.256,0,0)
  const door=i%3?faded:blue
  f.box(0,.126,0,.504,1.555,.039,door)
  const reverse=f.at(0,0,-.022,Math.PI)
  if(open){
    reverse.front(0,.751,.003,.394,.468,graphic(29))
    reverse.box(-.021,1.176,.011,.081,.045,.009,safety)
    reverse.front(.035,.483,.004,.25,.183,graphic(28))
  }
  for(const y of [.212,1.486])for(let j=0;j<4;j++){
    f.box(0,y+j*.034,.021,.344,.012,.007,black)
    f.box(0,y+.011+j*.034,.027,.346,.009,.021,door)
  }
  f.box(.163,.897,.041,.076,.174,.051,iron)
  f.box(.163,.941,.072,.032,.104,.018,zinc)
  f.front(0,1.328,.022,.163,.071,graphic(25))
  if(i===3)f.front(-.061,.698,.023,.295,.259,graphic(10))
  if(i===0)f.front(-.077,1.078,.022,.265,.211,graphic(27))
}

export function lockers(n:Frame){
  const b=n.part('shell',14)
  const rng=random(6216)
  b.box(0,0,.332,2.755,.106,.551,iron)
  for(let i=0;i<5;i++)locker(b.at((i-2)*.544,0,0),i)
  // The parts return desk and small crate of left-over stock.
  for(let i=0;i<2;i++){
    carton(b,1.572+i*.459,.003,.489,.421,.431,.623,rng()*.098)
    carton(b,1.597+i*.468,.436,.502,.362,.289,.451,-.169)
  }
  b.box(-1.82,.042,.335,.728,1.017,.663,red)
  b.box(-1.82,1.059,.333,.756,.061,.704,trim)
  b.box(-1.82,.107,.672,.652,.884,.023,paint(0x8c2717))
  b.front(-1.82,.545,.69,.47,.281,graphic(30))
  b.box(-1.58,.339,.698,.037,.158,.035,brass)
  b.box(-1.821,.916,.695,.537,.031,.023,black)
  extinguisher(b.at(-2.278,0,.847,-.264))
  b.front(1.94,.933,.004,.614,.704,graphic(29))
}
