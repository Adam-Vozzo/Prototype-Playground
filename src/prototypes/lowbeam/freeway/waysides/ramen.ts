import { Yard, type District, sides, timber, steel, canvas, paint, lit, paper,
  oak, ash, walnut, iron, bronze, nickel, milk, black, opal, vermilion } from './joinery.ts';
import { sign, story } from './lettering.ts';
import { bench } from './terrace.ts';
import { condiments, meal, meals } from './noodles.ts';
import { kitchen, sauce } from './kitchen.ts';
import { card, tag, sticker } from './wrappers.ts';
import { curtain, spun, worktop, post, paperInk } from './fitout.ts';

export function lantern(f:Yard,x:number,top:number,z:number,color:number,r=.165){
  if(!f.fine){
    const n=r>.2?18:10;
    spun(f,x,top,z,[[-3.36*r,.6*r],[-3.11*r,.88*r],[-2.7*r,r],[-1.41*r,r],[-1.02*r,.85*r],[-.84*r,.57*r]],color,paper,n);
    spun(f,x,top,z,[[-.83*r,.015],[0,.015]],black,steel,5);
    // A ferrule only needs its outside cap. Its inner end is completely
    // inside the paper shade on both the counter and the strait.
    for(const t of [-3.45,-.91]){
      const end=t< -2?t:t+.18,inner=t< -2?t+.18:t;
      spun(f,x,top,z,[[end*r,0],[end*r,.635*r],[inner*r,.635*r]],black,steel,r>.2?12:7);
    }
  }else{
    for(const t of [-3.15,-1.08])f.pin(x,z,top+t*r,top+(t+.06)*r,.922*r,bronze);
    f.pin(x,z,top-3.94*r,top-3.45*r,.013,vermilion,canvas);
    if(r>.22){
      // Cant the two prints towards the middle of the aisle. Leave the
      // last few millimetres outside the paper to survive the depth pass.
      for(const k of sides)f.set(x,top,z,(k===1?0:Math.PI)-.328*Math.sign(x)*k,()=>{
        const [u,v,w,h]=tag(0);
        for(let j=-2;j<2;j++){
          const a=(j+.5)*Math.PI/9;
          f.set(Math.sin(a)*r*1.01,-2.055*r,Math.cos(a)*r*1.01,a,()=>{
            f.panel(0,0,0,.354*r,1.284*r,0,[u+18+(j+2)*(w-36)/4,v,(w-36)/4,h]);
            for(let i=f.inks.length-1;i>=f.inks.length-16;i-=4)f.inks[i]=paperInk;
          });
        }
      });
    }
  }
}

function stool(f:Yard,x:number,z:number){
  if(!f.fine){
    spun(f,x,.437,z,[[0,.161],[.014,.171],[.044,.171],[.058,.163],[.063,.131],[.063,0]],0xb52718,paint,16);
    for(const k of sides)for(const j of sides){
      f.pipe([[x+.122*k,.012,z+.122*j],[x+.088*k,.442,z+.088*j]],.015,iron,steel,1,6);
    }
  }else{
    f.pin(x,z,.417,.437,.163,iron);
    for(const k of sides){
      f.pipe([[x-.111,.168,z+.11*k],[x+.111,.168,z+.11*k]],.011,nickel,steel,1,6);
      for(const j of sides)f.pin(x+.122*k,z+.122*j,0,.035,.021,black,paint,8);
    }
  }
}
const brass=0xc6904b;

export function ramen(f:Yard,d:District){
  if(!f.fine){
    // The gable returns down both sides. The rafter feet rest on two beams.
    for(const k of sides){
      for(const z of [-1.27,.79]){
        f.block(k*2.36,1.199,z,.102,2.398,.104,oak,post);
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
    f.block(-2.061,.909,-.217,.547,.078,.968,ash,worktop);
    f.slab(0,.909,.447,4.774,.078,.684,.038,ash,worktop);
    f.block(-.522,1.43,-1.16,3.276,.056,.297,oak,timber);
    f.block(0,2.315,.226,4.13,.084,.151,iron,steel);
    f.block(0,2.262,.226,4.04,.023,.1,opal,lit+1);
    f.block(0,2.321,1.578,2.795,.503,.148,iron,steel);
    f.panel(0,2.321,1.665,2.726,.446,.019,sign(d),.97,d.color);
    f.panel(-1.618,1.794,-1.269,1.04,.892,.047,story(d),.854,oak);
    f.block(0,2.335,1.334,5.31,.054,.065,bronze,steel);
    for(const k of sides)f.block(k*1.015,2.338,1.45,.054,.153,.237,iron,steel);
    for(const k of sides){
      curtain(f,1.629*k,2.329,1.362,.476,.587,tag(k===1?2:1),k*.3);
      curtain(f,2.14*k,2.329,1.362,.507,.596,card(0),k*.84);
      f.block(k*2.679,2.425,1.198,.053,.068,.482,walnut,timber);
    }
    // Stockpot, exhaust stack, and a raised foot rail below the bar.
    spun(f,1.522,.884,-.957,[[0,.183],[.017,.209],[.359,.21]],nickel,steel,24);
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
      f.block(i*.213,.449,.572,.198,.798,.033,i%3===0?oak:0x995027,post);
      f.block(i*.216,1.205,-1.386,.033,2.386,.043,oak,timber);
    }
    f.block(0,.825,.601,4.59,.065,.058,brass,steel);
    f.block(0,.083,.601,4.59,.084,.053,black,steel);
    for(const k of sides){
      f.pipe([[2.35*k,2.006,.797],[1.958*k,2.39,.797]],.041,oak,timber);
      f.block(k*2.346,2.353,.982,.071,.083,.822,walnut,timber);
      f.block(k*1.2,2.343,.226,.045,.219,.045,iron,steel);
      f.block(k*1.534,2.345,1.331,.05,.103,.321,iron,steel);
      for(let i=0;i<8;i++){
        f.block(k*(1.431+i*.134),2.332,1.357,.041,.081,.036,0x252738,canvas);
      }
      for(let j=-5;j<=5;j++)f.pitch(j*.508,2.586,.035+k*.719,k*.218,()=>{
        f.block(0,0,0,.021,.026,1.508,iron,steel);
      });
    }
    kitchen(f);
    for(const x of [-1.542,-.285,1.362]){
      condiments(f,x,.312);
      sauce(f,x+.024,.966,.311,0x553121);
    }
    for(const [i,item] of meals.entries())meal(f,item,i);
    // A short service rail protects the trays without closing the pass.
    for(const x of [-1.72,.059,1.724])f.pin(x,.142,.948,1.063,.012,nickel);
    f.pipe([[-1.726,1.059,.142],[1.73,1.059,.142]],.012,nickel,steel,1,8);
    f.panel(-1.929,.482,.606,.567,.494,.026,card(1),0,walnut);
    f.set(2.028,.948,.347,-.22,()=>{
      f.block(0,.024,0,.437,.048,.213,iron,steel);
      f.block(0,.103,0,.399,.119,.187,black,paint);
      f.block(0,.174,.016,.347,.031,.187,iron,steel);
      f.block(0,.244,-.025,.278,.114,.063,black,paint);
      f.panel(0,.247,.009,.198,.068,0,sticker(0),.67);
      for(let j=-2;j<=2;j++)f.block(j*.048,.139,.101,.036,.018,.023,j===2?vermilion:milk,paint);
    });
  }
  for(const k of sides)lantern(f,k*2.679,2.429,1.194,0xffa836,.228);
  for(let j=-2;j<=2;j++)stool(f,j*.818,1.136+(j===-1?.15:0));
  bench(f,5.08,-.755,0);
}
