import { Yard, type District, sides, amber, timber, steel, glass, canvas, paint, lit, paper,
  oak, ash, walnut, iron, bronze, nickel, milk, black, opal, vermilion } from './joinery.ts';
import { sign, story } from './lettering.ts';
import { bench } from './terrace.ts';

export function lantern(f:Yard,x:number,top:number,z:number,color:number,r=.165){
  if(!f.fine){
    f.turn(x,top,z,[[-3.36*r,.6*r],[-3.11*r,.88*r],[-2.7*r,r],[-1.41*r,r],[-1.02*r,.85*r],[-.84*r,.57*r]],color,paper,10);
    f.pin(x,z,top-r*.83,top,.015,black);
    for(const t of [-3.45,-.91])f.pin(x,z,top+t*r,top+(t+.18)*r,.635*r,black);
  }else{
    for(const t of [-3.15,-1.08])f.pin(x,z,top+t*r,top+(t+.06)*r,.922*r,bronze);
    f.pin(x,z,top-3.94*r,top-3.45*r,.013,vermilion,canvas);
  }
}

function bowl(f:Yard,x:number,z:number){
  f.turn(x,.948,z,[[0,.05],[.016,.05],[.025,.074],[.09,.122],[.095,.122],[.095,.112],[.07,.107]],milk,paint,14);
  f.pin(x,z,1.017,1.027,.109,0x883714,glass,14);
  f.pin(x-.025,z+.02,1.023,1.036,.036,opal,paint);
  f.pin(x-.025,z+.02,1.036,1.04,.019,amber,paint);
  for(const k of sides)f.pipe([[x-.076,1.022,z-.042+k*.014],[x+.115,1.136,z-.08+k*.009]],.004,ash,timber,1,6);
}

export function bottle(f:Yard,x:number,y:number,z:number,c:number){
  f.turn(x,y,z,[[0,.037],[.122,.037],[.146,.017],[.188,.017]],c,glass,8);
  f.pin(x,z,y+.046,y+.096,.038,milk,paint);
  f.pin(x,z,y+.18,y+.199,.021,vermilion,paint);
}

function stool(f:Yard,x:number,z:number){
  if(!f.fine){
    f.pin(x,z,.437,.498,.174,vermilion,paint,12);
    for(const k of sides)f.block(x+k*.107,.22,z,.039,.44,.199,walnut,timber);
  }else{
    f.pin(x,z,.404,.437,.163,iron);
    f.block(x,.172,z,.211,.035,.034,brass,steel);
  }
}
const brass=0xc6904b;

export function ramen(f:Yard,d:District){
  if(!f.fine){
    // The gable returns down both sides. The rafter feet rest on two beams.
    for(const k of sides){
      for(const z of [-1.27,.79]){
        f.block(k*2.36,1.199,z,.102,2.398,.104,oak,timber);
        f.block(k*2.36,.079,z,.149,.158,.153,iron,steel);
      }
      f.block(0,2.42,k*1.03-.24,5.02,.137,.128,walnut,timber);
      f.pitch(0,2.534,.035+k*.719,k*.218,()=>{
        f.block(0,0,0,5.76,.091,1.515,0x39394b,paint);
        f.block(0,-.056,k*.729,5.83,.117,.094,d.color,paint);
      });
    }
    f.block(0,2.705,.035,5.81,.064,.157,iron,steel);
    f.block(0,1.209,-1.347,4.78,2.415,.063,walnut,timber);
    // Recessed preparation shelf, pass and short return at the end.
    f.block(0,.415,-1.014,4.56,.83,.554,iron,paint);
    f.block(0,.857,-1.014,4.61,.054,.608,nickel,steel);
    f.block(0,.429,.363,4.61,.858,.4,walnut,timber);
    f.block(-2.061,.433,-.205,.469,.866,.814,oak,timber);
    f.block(-2.061,.909,-.217,.547,.078,.968,ash,timber);
    f.slab(0,.909,.447,4.774,.078,.684,.038,ash,timber);
    f.block(-.522,1.43,-1.16,3.276,.056,.297,oak,timber);
    f.block(0,2.315,.226,4.13,.084,.151,iron,steel);
    f.block(0,2.262,.226,4.04,.023,.1,opal,lit+1);
    f.panel(0,2.112,1.541,3.17,.57,.066,sign(d),.99,d.color);
    f.panel(-1.618,1.794,-1.269,1.04,.892,.047,story(d),.854,oak);
    f.block(0,2.335,1.334,5.31,.054,.065,bronze,steel);
    for(const k of sides)for(let j=0;j<2;j++){
      f.block(k*(1.836+.437*j),2.021,1.362,.421,.623,.023,0x452536,canvas);
    }
    // Stockpot, exhaust stack, and a raised foot rail below the bar.
    f.pin(1.522,-.957,.88,1.243,.21,nickel,steel,16);
    f.pin(1.522,-.957,1.243,1.255,.217,black,steel,16);
    f.pin(1.936,-.931,2.448,3.126,.123,iron);
    f.pin(1.936,-.931,3.126,3.192,.182,nickel);
    f.block(0,.19,.772,4.406,.042,.041,bronze,steel);
  }else{
    for(let i=-2;i<=2;i++){
      const x=i*1.174;
      for(const k of sides)f.pitch(x,2.448,.035+k*.719,k*.218,()=>{
        f.block(0,0,0,.079,.081,1.523,ash,timber);
      });
      f.block(x*.899,.147,.685,.025,.119,.198,iron,steel);
    }
    for(let i=-10;i<=10;i++){
      f.block(i*.213,.449,.572,.198,.798,.033,i%3===0?oak:0x995027,timber);
      f.block(i*.216,1.205,-1.386,.033,2.386,.043,oak,timber);
    }
    f.block(0,.825,.601,4.59,.065,.058,brass,steel);
    f.block(0,.083,.601,4.59,.084,.053,black,steel);
    for(const k of sides){
      f.pipe([[2.35*k,2.006,.797],[1.958*k,2.39,.797]],.041,oak,timber);
      f.block(k*2.346,2.353,.982,.071,.083,.822,walnut,timber);
      f.block(k*1.2,2.343,.226,.045,.219,.045,iron,steel);
      f.block(k*1.534,2.345,1.331,.05,.103,.321,iron,steel);
      for(let i=0;i<2;i++)f.block(k*(1.836+.437*i),1.745,1.379,.403,.02,.014,milk,canvas);
    }
    for(let j=0;j<9;j++)bottle(f,-.85+.143*j,1.458,-1.105,j%2?0x286255:0x9c4737);
    for(let j=0;j<4;j++)f.pin(.824,-1.121,1.46+.036*j,1.5+.036*j,.115,milk,paint);
    for(const x of [-1.724,-.275,1.92]){
      f.pin(x,.289,.945,1.068,.05,iron,steel);
      for(let i=-2;i<=2;i++)f.pipe([[x+i*.012,.955,.298],[x+i*.021,1.184-i*.01,.295]],.006,ash,timber,1,6);
      bottle(f,x+.116,.948,.331,0x613329);
    }
    bowl(f,-.861,.592);bowl(f,.713,.582);
    f.pin(1.522,-.957,1.256,1.262,.204,0xe4ad56,paint);
    for(const k of sides)f.block(1.522+k*.23,1.167,-.957,.088,.036,.109,black,steel);
    f.block(1.558,2.124,-.98,1,.16,.547,nickel,steel);
    f.block(1.916,2.365,-.988,.251,.388,.286,iron,steel);
    for(let j=0;j<5;j++)f.block(1.516,2.076+j*.019,-.702,.596,.011,.024,black,steel);
  }
  for(const k of sides)lantern(f,k*2.679,2.429,1.194,0xffa836,.228);
  for(let j=-2;j<=2;j++)stool(f,j*.818,1.136+(j===-1?.15:0));
  bench(f,5.08,-.755,0);
}
