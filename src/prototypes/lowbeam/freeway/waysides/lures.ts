import { type Yard, sides, steel, rubber, glass, timber, paint, nickel, oak, bronze, iron, amber,
  milk, black, ash, vermilion } from './joinery.ts';
import { card, sticker } from './wrappers.ts';
import { drink, pressed, spun, vent } from './fitout.ts';

const tones=[0xb22631,0x408788,0xee9d2f,0xa2b674,0xb74c8b,0x5e91be];
const caseBlue=0x203c46;

function shrimp(f:Yard,x:number,y:number,z:number,c:number,hand:number){
  // Two-sided foil over a tapered belly, a live eye and a barbed crown.
  for(const k of sides){
    f.quad([x,y+.008,z+.01],[x+.057*hand,y+.019*k,z+.013],
      [x+.103*hand,y+.005*k-.01,z+.006],[x+.048*hand,y-.008,z+.025],k>0?c:nickel,paint);
  }
  f.disc(x+.022*hand,y+.005,z+.026,.007,.008,amber,paint,7);
  f.disc(x+.022*hand,y+.005,z+.028,.004,.003,black,rubber,7);
  for(const k of sides)f.pipe([[x+.097*hand,y-.01,z+.006],[x+.117*hand,y-.012,z+.006],
    [x+.107*hand,y-.011+.013*k,z+.007]],.002,nickel,steel,1,4);
}

export function packet(f:Yard,x:number,y:number,i:number,j:number,k:number){
  const kind=(i+3*j+(k>0?1:0))%3;
  const c=tones[(i+2*j)%tones.length];
  const empty=(i===2&&j===1&&k===1)||(i===4&&j===2&&k===-1);
  if(!f.fine){
    if(!empty)f.panel(x,y,-.988,.176,.228,0,card(9+kind));
    return;
  }
  f.block(x,y+.103,-.997,.012,.012,.112,nickel,steel);
  f.disc(x,y+.103,-.934,.008,.012,bronze,steel,6);
  if(empty)return;
  f.block(x,y,-.995,.176,.228,.012,milk,paint);
  if(kind===0)shrimp(f,x-.064*k,y-.019,-.983,c,k);
  else if(kind===1){
    f.disc(x,y-.017,-.97,.051,.019,c,paint);
    f.disc(x,y-.017,-.966,.034,.005,iron,steel);
    f.disc(x,y-.017,-.962,.021,.005,milk,paint,10);
  }else{
    for(const side of sides){
      const u=x+.031*side;
      f.pin(u,-.967,y-.076,y+.046,.0028,black,paint,6);
      spun(f,u,y-.014,-.967,[[-.028,.004],[-.016,.014],[0,.015],[.017,.009],[.027,.004]],side===1?vermilion:amber,paint,7);
    }
  }
}

function tackleCase(f:Yard,x:number,style:number){
  f.slab(x,.929,.581,.754,.062,.482,.025,caseBlue,paint);
  f.block(x,.964,.581,.711,.012,.442,0x173235,rubber);
  for(const k of sides){
    f.block(x+.363*k,.991,.581,.024,.076,.465,nickel,steel);
    f.block(x,.991,.581+k*.227,.709,.076,.021,iron,steel);
    f.block(x+.197*k,1.029,.353,.078,.028,.028,bronze,steel);
    f.block(x+.216*k,.987,.821,.049,.046,.016,nickel,steel);
  }
  for(const k of [-1,0,1])f.block(x+.174*k,.986,.582,.006,.042,.421,iron,steel);
  for(let i=-1;i<=1;i++)f.block(x,.99,.582+i*.14,.688,.046,.006,nickel,steel);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const u=x+.174*(i-1.5),v=.582+j*.14-.14;
    const c=tones[(i*2+j+style)%6];
    if(style===0){
      f.pitch(u,.973,v,-Math.PI/2,()=>shrimp(f,-.055,0,0,c,1));
    }else if((i+j)%2){
      spun(f,u,.972,v,[[0,.048],[.012,.049],[.013,.044],[.086,.043],[.089,.048],[.098,.048],[.098,.014],[.063,.014]],c,paint,10);
      spun(f,u,1.065,v,[[0,.05],[.007,.05],[.007,.015]],nickel,steel,10);
    }else{
      for(const t of sides){
        const px=u+.023*t;
        spun(f,px,.972,v,[[0,.008],[.028,.017],[.049,.014],[.069,.005],[.091,.003]],t===1?c:vermilion,paint,8);
        f.pin(px,v,1.024,1.032,.013,milk,paint,8);
      }
    }
  }
  // A hinged lid stops against the rear of the case. It carries the
  // matching maker's card and small catches on the inside of the frame.
  f.pitch(x,1.023,.351,-.251,()=>{
    f.block(0,.207,0,.743,.414,.024,0x17414c,glass);
    f.block(0,.204,.014,.719,.392,.009,caseBlue,paint);
    for(const k of sides){
      f.block(k*.36,.207,.011,.014,.415,.024,nickel,steel);
      f.block(0,.207+k*.199,.011,.724,.014,.024,nickel,steel);
      f.block(k*.223,.419,.02,.052,.032,.016,bronze,steel);
    }
    for(let j=0;j<3;j++){
      const u=(j-1)*.217,kind=(style+j)%3;
      f.panel(u,.203,.027,.18,.304,.009,card(9+kind));
      if(kind===0){
        for(const k of sides)shrimp(f,u-.057,.174+.03*k,.032,k===1?vermilion:caseBlue,1);
      }else if(kind===1){
        f.disc(u,.181,.052,.062,.024,vermilion,paint,16);
        f.disc(u,.181,.055,.05,.005,iron,steel,16);
        f.disc(u,.181,.057,.035,.003,amber,paint,16);
        f.disc(u,.181,.059,.014,.003,caseBlue,rubber,12);
      }else for(const k of sides){
        const t=u+.026*k;
        f.pin(t,.047,.116,.246,.004,black,paint,6);
        spun(f,t,.178,.047,[[-.038,.004],[-.01,.017],[.016,.016],[.042,.004]],k>0?vermilion:caseBlue,paint,10);
        f.pin(t,.047,.169,.176,.018,milk,paint,8);
      }
      f.block(u,.343,.034,.042,.014,.017,bronze,steel);
    }
  });
}

export function shopCounter(f:Yard){
  tackleCase(f,-1.361,0);tackleCase(f,1.106,1);
  // A line-winding jig, with the supply spool carried between cheeks.
  f.block(-.611,.915,.542,.408,.034,.286,iron,steel);
  for(const k of sides){
    const x=-.612+k*.124;
    f.block(x,1.001,.523,.023,.173,.154,nickel,steel);
  }
  f.pipe([[-.794,1.068,.521],[-.417,1.068,.521]],.016,iron,steel);
  for(const k of sides){
    const x=-.612+.085*k;
    f.pipe([[x-.008,1.068,.521],[x+.008,1.068,.521]],.103,bronze,steel,1,14);
  }
  f.pipe([[-.691,1.068,.521],[-.534,1.068,.521]],.079,0x729977,paint,1,14);
  f.pipe([[-.419,1.068,.521],[-.413,1.132,.559],[-.373,1.132,.559]],.011,black,steel,1,6);
  f.pipe([[-.612,1.088,.598],[-.303,1.051,.627],[-.266,.902,.614]],.0018,milk,paint,1,4);
  // A break halfway through rewriting the orders.
  f.set(.044,.899,.637,-.159,()=>{
    f.slab(0,.006,0,.329,.012,.256,.013,oak,timber);
    f.block(0,.015,0,.282,.006,.236,milk,paint);
    for(let j=-4;j<=4;j++)f.block(0,.0185,j*.022,.248,.001,.002,j===-4?vermilion:iron,paint);
    f.block(-.102,.024,0,.017,.014,.139,nickel,steel);
    f.pipe([[.116,.021,-.108],[.063,.022,.061]],.005,caseBlue,paint,1,6);
  });
  drink(f,.441,.898,.456,0);
  f.slab(1.691,.941,.512,.304,.084,.321,.027,iron,paint);
  pressed(f,1.69,1.048,.531,.262,.144,.117,caseBlue);
  f.panel(1.691,1.054,.533,.201,.078,0,sticker(0),.648);
  f.block(1.69,1.143,.476,.148,.054,.019,milk,paint);
  // Stamped steel lockers below the pass carry their own card holders.
  for(const k of sides){
    const x=-.103+1.013*k;
    f.block(x,.411,.843,1.936,.621,.019,caseBlue,paint);
    for(let i=0;i<6;i++){
      const u=x+(i-2.5)*.307;
      f.block(u,.406,.858,.287,.587,.019,0x175258,paint);
      f.block(u,.684,.878,.179,.022,.023,nickel,steel);
      f.block(u,.608,.878,.091,.045,.017,bronze,steel);
      f.block(u,.61,.888,.069,.032,.006,milk,paint);
    }
    f.block(x,.767,.861,1.969,.043,.063,ash,timber);
  }
  for(const x of [-2.101,-.104,1.901])f.block(x,.455,.871,.053,.754,.049,iron,steel);
  vent(f,-.103,.273,.899,.582,.191,6,nickel);
}
