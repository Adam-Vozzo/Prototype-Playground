import { Kit, cream, white, gold, green, deep, zinc, grey, cement, charcoal, rubber, tyre, metal, stone, glow, both } from './stock.ts';
import { card, enamelFace, fascia, meter, notice, numbers, owl, refuel, repair, seal, serial } from './print.ts';
import { handles } from './handles.ts';

function screw(f:Kit,x:number,y:number,z:number) {
  f.pipe([[x,y,z-.007],[x,y,z+.003]],.012,zinc,metal,1,8);
  f.block(x,y,z+.004,.016,.003,.003,charcoal);
}

export function pump(f:Kit,number:number,detail:boolean) {
  if (!detail) {
    // A battered concrete kerb with an amber painted nosing.
    f.slab(0,.047,-.428,4.208,.17,1.319,.258,cement,stone);
    f.slab(0,.118,-.428,4.213,.038,1.331,.261,gold);
    f.slab(0,.15,-.428,4.16,.039,1.291,.246,0xb0aca0,stone);
    f.slab(0,.275,-.42,1.83,.226,.832,.084,grey,metal);
    f.slab(0,.719,-.418,1.71,.804,.753,.079,green);
    f.slab(0,1.449,-.427,1.751,1.353,.767,.067,cream,1,enamelFace);
    f.slab(0,2.141,-.421,1.81,.111,.807,.086,green);
    f.slab(0,2.246,-.42,1.812,.117,.812,.078,white);
    for (const k of both) {
      f.block(k*.817,2.391,-.636,.097,.294,.307,grey,metal);
      f.block(k*.817,2.37,-.458,.104,.271,.056,gold);
      f.pipe([[k*1.73,.169,-.795],[k*1.73,.847,-.785],[k*1.73,.998,-.662],
        [k*1.73,.998,-.299],[k*1.73,.847,-.163],[k*1.73,.169,-.163]],.062,gold,1,14);
    }
    f.slab(0,2.58,-.464,1.932,.216,.813,.084,deep);
    f.panel(0,2.579,-.032,1.419,.199,.066,fascia,.86);
    f.block(0,2.451,-.12,1.203,.048,.117,0xffe9aa,glow+.95);
    f.block(0,1.759,-.049,1.561,.629,.096,charcoal);
    f.panel(-.22,1.757,.012,.874,.496,.075,meter,.69);
    f.panel(.522,1.757,.023,.488,.499,.062,numbers[number],.92);
    // Front coordinates are shared with the service camera. Keep these
    // four windows flat and unobstructed for the projected instruments.
    f.block(.30,1.089,-.01,.956,.71,.104,charcoal,metal);
    f.panel(.07,1.35,.06,.44,.18,.112,refuel,.646);
    f.panel(.53,1.35,.06,.44,.18,.112,repair,.586);
    f.slab(-.482,1.132,-.022,.438,.535,.076,.032,grey,metal);
    f.panel(-.482,1.132,.022,.379,.481,.084,card,.63);
    f.block(0,.682,-.036,1.588,.059,.052,gold);
    f.panel(-.534,.529,-.007,.426,.224,.063,notice);
  } else {
    handles(f,number===1);
    // Brushed bezels, card mouth, a hinged receipt printer and lock.
    f.block(-.22,1.757,.002,.913,.529,.014,zinc,metal);
    f.block(.522,1.757,.005,.514,.522,.014,grey,metal);
    f.block(-.482,1.029,.032,.286,.044,.025,charcoal);
    f.block(-.482,1.033,.048,.247,.017,.012,rubber,tyre);
    f.panel(-.483,1.42,-.013,.347,.041,.042,serial);
    f.panel(-.239,1.171,-.018,.07,.083,.039,seal);
    f.pipe([[-.238,.928,-.057],[-.238,.928,-.016]],.026,zinc,metal,1,10);
    f.block(-.238,.928,-.014,.006,.027,.006,charcoal);
    f.block(-.483,.778,.029,.328,.121,.112,grey,metal);
    f.block(-.483,.785,.092,.267,.03,.021,rubber,tyre);
    f.block(-.482,1.006,.044,.194,.008,.011,0x87ff9b,glow);
    f.block(-.227,2.053,.05,.952,.052,.164,cream);
    f.block(-.227,2.021,.11,.791,.02,.034,white,glow);
    for (const k of both) {
      f.block(k*.822,2.576,-.05,.172,.038,.032,gold,glow);
      f.block(k*.822,2.527,-.05,.172,.018,.032,0x75e8b6,glow);
      f.block(k*.798,1.446,-.039,.012,1.198,.018,zinc,metal);
      f.block(-.227+k*.457,2.057,.128,.038,.062,.027,grey,metal);
    }
    for (const k of both) {
      f.block(k*.79,.543,-.051,.033,.311,.038,zinc,metal);
      for (const z of [-.791,-.163]) {
        f.pipe([[k*1.73,.157,z],[k*1.73,.241,z]],.101,grey,metal);
        f.pipe([[k*1.73,.604,z],[k*1.73,.739,z]],.066,deep);
      }
      f.set(k*.872,0,-.401,k*Math.PI/2,()=>{
        f.block(0,1.143,.006,.537,.752,.017,grey,metal);
        f.panel(0,1.817,.019,.421,.421,.026,owl,.415);
        for (let i=0;i<8;i++) f.block(0,.849+i*.078,.028,.463,.032,.032,cream);
      });
    }
    f.set(0,0,-.819,Math.PI,()=>{
      f.block(0,1.451,0,1.519,1.091,.064,grey,metal);
      f.panel(.404,1.771,.074,.539,.304,.055,notice);
      for (let i=0;i<6;i++) f.block(-.39,1.121+i*.099,.044,.551,.052,.053,charcoal);
    });
    for (const x of [-.733,.742]) {
      screw(f,x,1.48,.002);screw(f,x,2.036,.002);
    }
    for (const x of [-.65,-.314]) {
      screw(f,x,.878,.016);screw(f,x,1.385,.016);
    }
  }
}
