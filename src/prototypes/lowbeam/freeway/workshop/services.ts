import { type Kit, both, metal, glow, rubber, charcoal, grey, zinc } from '../stations/stock.ts';
import { workshop } from '../visit.ts';
import { middle } from './shutter.ts';

const oxblood=0x9b3e27,blue=0x214452,alloy=0xacb2aa;
// One warm strip at the shutter end of each window run. The physical
// fitting, light on the inside return and fall through the sill agree.
export const corner={along:18.306,height:2.674,depth:4.222,width:1.967};

// Pressed steel extractor on the outer skin. The shroud, fan, safety
// slats and folded sill all fit in the setback behind the pier face.
export function extract(f:Kit){
  f.block(0,2.379,.053,3.352,1.529,.041,grey,metal);
  f.block(0,2.379,.074,3.27,1.446,.009,blue);
  for(const h of [1.612,3.146])f.block(0,h,.081,3.412,.052,.07,alloy,metal);
  for(const a of both){
    const x=.808*a;
    f.ring(x,2.38,.079,.644,.081,0,rubber,metal,1,22);
    f.ring(x,2.38,.079,.66,.092,.627,zinc,metal,1,22);
    for(let j=0;j<6;j++){
      const angle=j*Math.PI/3+.21*a;
      const blade=(t:number,r:number,d:number):[number,number,number]=>
        [x+Math.cos(angle+t)*r,2.38+Math.sin(angle+t)*r,d];
      f.quad(blade(0,.099,.084),blade(.062,.607,.083),blade(.588,.592,.092),blade(.936,.093,.088),grey,metal);
    }
    f.ring(x,2.38,.085,.149,.094,0,alloy,metal);
    f.block(1.59*a,2.379,.095,.044,1.451,.041,grey,metal);
  }
  f.block(0,2.379,.095,.036,1.451,.041,zinc,metal);
  for(let j=0;j<10;j++){
    const h=1.733+j*.138;
    f.quad([-1.58,h,.115],[1.58,h,.115],[1.58,h+.051,.096],[-1.58,h+.051,.096],zinc,metal);
  }
}

export function downspout(f:Kit,x:number) {
  f.pipe([[x,.155,.08],[x,6.074,.08]],.036,grey,metal,1,8);
  for(const h of [.468,2.44,4.291,5.871])f.block(x,h,.079,.102,.049,.077,zinc,metal);
}

// A supply line and conduit, on saddles bolted to the wall. Column
// passages break the long runs into lengths that follow the deck.
function main(f:Kit,street:boolean){
  f.pipe([[-2.399,3.847,.139],[2.399,3.847,.139]],.048,street?blue:oxblood,metal,1,8);
  f.pipe([[-2.399,3.681,.097],[2.399,3.681,.097]],.026,zinc,metal,1,6);
  for(const a of both){
    f.block(1.36*a,3.747,.054,.074,.375,.122,grey,metal);
    f.block(1.36*a,3.847,.139,.057,.123,.123,alloy,metal);
    f.block(1.36*a,3.681,.097,.049,.079,.078,alloy,metal);
  }
}

// Galvanised drops terminate at the backs of the task lamps and cabinets.
function drop(f:Kit,x:number,y:number){
  f.pipe([[x,3.682,.07],[x,y,.07]],.022,grey,metal,1,6);
  f.block(x,3.68,.073,.163,.147,.131,blue,metal);
  f.block(x,3.68,.141,.14,.124,.014,zinc,metal);
  f.block(x,(3.68+y)/2,.048,.076,.042,.119,alloy,metal);
}

export function lines(f:Kit){
  for(const k of both){
    for(let x=-17.5;x<=17.5;x+=5)
      f.set(x,0,k*4.355,k>0?Math.PI:0,()=>main(f,k>0));
  }
  f.set(0,0,4.355,Math.PI,()=>drop(f,3.81,2.487));
  f.set(0,0,-4.355,0,()=>{
    for(const [x,y] of [[-17.223,2.011],[-13.631,2.411],[-6.366,2.567],[8.909,2.173],[13.58,2.718],[17.29,2.021]])drop(f,x,y);
    const x=-8.557;
    f.pipe([[x,3.843,.14],[x,2.024,.14]],.032,oxblood,metal,1,8);
    for(const y of [3.718,2.919,2.196])f.pipe([[x,y,.14],[x,y+.077,.14]],.049,0xa98951,metal,1,6);
    f.ring(x,2.846,.115,.043,.238,.034,zinc,metal);
    f.block(x+.103,2.846,.239,.287,.047,.032,oxblood);
  });
}

// The office clock in the tuning room reads 02:04. A second clock hangs
// on the middle beam, with the hands facing both approaches.
export function clock(f:Kit){
  for(const side of both)f.set(0,4.678,workshop.centre-middle,side*Math.PI/2,()=>{
    for(const a of both)f.block(a*.202,.251,.159,.046,.201,.16,grey,metal);
    f.ring(0,0,.169,.365,.251,.365,blue,metal,1,28);
    f.ring(0,0,.169,.365,.169,0,charcoal,metal,1,28);
    f.ring(0,0,.251,.365,.265,.333,zinc,metal,1,28);
    f.ring(0,0,.265,.333,.266,0,0xd5c697,glow,1,28);
    const stroke=(hour:number,b:number,l:number,w:number,z:number,c:number)=>{
      const a=hour*Math.PI/6,x=Math.sin(a),y=Math.cos(a);
      f.quad([x*b-y*w,y*b+x*w,z],[x*b+y*w,y*b-x*w,z],
        [x*l+y*w,y*l-x*w,z],[x*l-y*w,y*l+x*w,z],c,metal);
    };
    for(let i=0;i<12;i++)stroke(i,i%3?.283:.255,.312,i%3?.009:.016,.271,charcoal);
    stroke(2+4/60,-.039,.179,.024,.276,blue);
    stroke(.8,-.039,.252,.015,.281,charcoal);
    stroke(7.2,-.068,.284,.006,.286,oxblood);
    f.ring(0,0,.282,.031,.291,0,oxblood,metal);
  });
}
