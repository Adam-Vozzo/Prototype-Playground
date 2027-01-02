import { type Yard, type District, type Point, sides, steel, paint, rubber, canvas, timber,
  milk, black, amber, ash, nickel } from '../freeway/waysides/joinery.ts';
import { type Print } from '../freeway/stations/print.ts';
import { chopsticks, drinks, teaBand, receipt, ticket } from './lettering.ts';
import { flat, stud } from './furniture-stock.ts';

const lacquer=0x732b20,tea=0x294f3d,seaweed=0x19231d;

// Keep the kit's tapered sleeve and UVs. Here the PA shader smooths
// the normals itself, so return the ink channels to the panel stock.
function sleeve(f:Yard,r:number,y:number,h:number,print:Print,top=r){
  const start=f.inks.length;
  f.wrap(0,y,0,r,h,print,top);
  f.inks.fill(.37,start);
  for(let j=start+3;j<f.inks.length;j+=4)f.inks[j]=-2;
}

// 190 ml vending can. Neck, rolled seam, broken seal and ring pull are
// separate from the printed barrel, including on the far side.
function can(f:Yard,flavour:number){
  const h=flavour===0?.101:.126;
  const c=[0x242e36,tea,0xb94c21][flavour];
  stud(f,0,.0007,0,.032,.0004,0x63391f,rubber,12);
  f.turn(0,0,0,[[0,.026],[.003,.027],[.008,.031]],nickel,steel);
  f.turn(0,0,0,[[.008,.031],[.014,.032]],c,paint);
  sleeve(f,.032,.014,h-.032,drinks[flavour]);
  f.turn(0,0,0,[[h-.018,.032],[h-.012,.032],[h-.005,.026]],c,paint);
  f.turn(0,0,0,[[h-.005,.026],[h,.027],[h,.024],[h-.002,.023],[h-.002,0]],nickel,steel);
  stud(f,0,h-.0018,-.011,.008,0,black,rubber,10);
  f.slab(0,h-.0007,.005,.012,.002,.019,.003,0x778688,steel);
  stud(f,0,h+.0004,.009,.004,0,0x343837);
  stud(f,0,h+.0004,-.002,.002,.0008,nickel);
}

function coffee(f:Yard){
  f.turn(0,0,0,[[0,.028],[.006,.029],[.055,.0348]],milk,canvas);
  sleeve(f,.0348,.055,.032,teaBand,.0386);
  f.turn(0,0,0,[[.087,.0386],[.124,.043]],milk,canvas);
  f.turn(0,0,0,[[.122,.045],[.128,.045],[.13,.04],[.139,.037],[.139,.031],[.133,.03],[.133,0]],0x373130,rubber);
  f.slab(0,.139,.034,.013,.0015,.005,.002,black,rubber);
}

function slip(f:Yard,mark:Print,x:number,z:number,a:number){
  f.set(x,.001,z,a,()=>{
    f.pitch(0,0,0,-Math.PI/2,()=>f.panel(0,0,0,.118,.063,0,mark,.42));
    // One corner curls off the damp boards.
    f.quad([.059,0,-.0315],[.059,0,.0315],[.067,.009,.0315],[.074,.003,-.0315],0xdad0b7,canvas);
  });
}

function tray(f:Yard){
  f.slab(0,.007,0,.322,.014,.215,.012,0x332323,paint);
  flat(f,0,.0145,0,.301,.194,lacquer,paint);
  for(const k of sides){
    f.block(0,.017,k*.102,.296,.012,.009,0x422220,paint);
    f.block(k*.155,.017,0,.009,.012,.19,0x422220,paint);
  }
}

// The pressed sides turn over into a small soft shoulder. Keep the
// glints of rice and dark sesame on the two exposed faces.
function rice(f:Yard){
  const edge=[[-.046,0],[-.054,.015],[-.015,.076],[-.006,.082],[.006,.083],[.014,.077],[.052,.016],[.046,0]];
  const wall=(j:number,k:number):Point=>[edge[j][0],edge[j][1],k*(.023-edge[j][1]*.072)];
  const at=(j:number,k:number):Point=>{
    const y=.035+(edge[j][1]-.035)*.935;
    return [.95*edge[j][0],y,k*(.026-y*.072)];
  };
  for(let j=0;j<edge.length;j++){
    const next=(j+1)%edge.length;
    f.quad(wall(j,-1),wall(next,-1),wall(next,1),wall(j,1),0xe5debf,canvas);
    for(const k of sides)f.quad(wall(j,k),wall(next,k),at(next,k),at(j,k),0xf2e5c4,canvas);
  }
  const grain=[0xfff8de,0xe7d9bc,0xded1ae,0x574832,0xfffcef,0xecdfbd,0xfff4d6];
  for(const k of sides){
    for(let j=0;j<3;j++)f.quad(at(j,k),at(j+1,k),at(6-j,k),at(7-j,k),0xf7edd0,canvas);
    for(let j=0;j<85;j++){
      const y=.006+.069*(j*.618%1),limit=.044-Math.max(0,y-.012)*.605;
      const x=Math.sin(j*2.3+k)*limit;
      if(Math.abs(x)<.026&&y<.047)continue;
      const z=k*(.02645-y*.072),h=.0017*Math.cos(j*6.1);
      f.quad([x-.0021,y-h,z],[x,y+.0013,z],[x+.0021,y+h,z],[x,y-.0013,z],grain[j%grain.length],canvas);
    }
    f.quad([-.024,0,.027*k],[.024,0,.027*k],[.022,.043,.0234*k],[-.024,.045,.0234*k],seaweed,rubber);
    for(let j=0;j<4;j++){
      const x=.01*j-.017;
      f.quad([x,.002,k*.0274],[x+.003,.003,k*.0274],[x+.005,.041,k*.024],[x+.003,.036,k*.0245],0x333d30,canvas);
    }
  }
  for(let i=0;i<9;i++){
    const h=.078+.002*Math.sin(i*7);
    stud(f,.005*Math.sin(i*5),h,-.017+i*.004,.0024,.005,i%3?0xe6dcbd:0x463932,canvas,5);
  }
}

function ramen(f:Yard){
  f.turn(0,0,0,[[0,.045],[.009,.045],[.015,.064],[.084,.094],[.092,.095],[.094,.09],[.074,.086]],0xf3e7ce,paint,16);
  f.turn(0,0,0,[[.072,.09],[.077,.092]],lacquer,paint,16);
  stud(f,0,.074,0,.087,.003,0x9e521c,paint,16);
  // A few folds of noodle break the broth surface around the egg.
  for(const i of [-1,0,1]){
    const line:Point[]=[];
    for(let j=0;j<=18;j++){
      const t=j*.39+i,r=.042+.007*i+.005*Math.sin(t*5+i);
      line.push([r*Math.cos(t)-.006,.077+.002*Math.cos(3*t+i),.82*r*Math.sin(t)+.005]);
    }
    f.pipe(line,.0021,0xe0ae57,canvas,1,4);
  }
  // Half an egg and a slice of braised pork, partly submerged.
  f.turn(.032,0,.027,[[.075,.018],[.084,.026],[.087,.023],[.087,0]],milk,paint);
  f.turn(.031,0,.026,[[.087,.014],[.089,.012],[.09,0]],amber,paint);
  stud(f,-.036,.077,.031,.028,.004,0x784026,canvas,12);
  stud(f,-.036,.081,.031,.024,.0005,0xc6865d,canvas,12);
  f.pitch(-.036,.082,.031,-Math.PI/2,()=>f.ring(0,0,0,.018,0,.015,0xe1b087,canvas,1,12));
  for(let j=0;j<28;j++){
    const a=2.4*j,r=.073+.009*Math.sin(j*13.2);
    stud(f,r*Math.sin(a),.0774,r*Math.cos(a),.002+.0012*Math.sin(a),0,j%3?0xc98032:0x643320,paint,5);
  }
  f.pitch(-.051,.077,-.024,-.49,()=>f.block(0,.021,0,.038,.053,.002,seaweed,rubber));
  for(let i=0;i<16;i++){
    const x=.004+.022*Math.sin(i*2.9),z=-.037+.015*Math.cos(i*2.26);
    f.pitch(x,.078+i%3*.001,z,-1.55+.47*Math.sin(i),()=>{
      f.ring(0,0,0,.005,.001,.0025,i%2?0x468035:0x99b751,canvas,1,6);
    });
  }
}

function meal(f:Yard,hot:boolean){
  tray(f);
  f.set(-.046,.0146,0,.12,()=>{
    if(hot)ramen(f);
    else{
      f.slab(0,.001,0,.164,.002,.131,.004,0xeadfbd,canvas);
      f.set(-.018,.002,.008,-.19,()=>rice(f));
      for(let i=0;i<4;i++)stud(f,.052-.005*i,.002+i*.003,-.035+.02*i,.014,.005,i%2?0xeaaeb3:0x963e45,canvas,8);
    }
  });
  f.set(.097,.0146,0,-.08,()=>{
    f.slab(0,.007,0,.075,.014,.111,.007,0x282527,paint);
    // Slices of rolled egg sit on a folded shiso leaf.
    f.quad([-.032,.015,-.049],[.031,.022,-.046],[.033,.028,.046],[-.034,.015,.05],tea,canvas);
    for(let j=0;j<3;j++)f.set(.004*Math.sin(j*3.7),.017,(j-1)*.028,.18*Math.sin(j*7),()=>{
      f.pitch(0,.016,0,.36,()=>{
        f.disc(0,0,.012,.019,.024,0xd39643,canvas,10);
        f.disc(0,0,.013,.016,.001,0xf9cb63,canvas,10);
        f.ring(0,0,.0133,.013,.0133,.009,0xbf7b30,canvas,1,10);
      });
    });
  });
  f.set(.003,.001,.153,.075,()=>{
    f.pitch(0,0,0,-Math.PI/2,()=>f.panel(-.044,0,.006,.164,.028,.006,chopsticks,.42,0xd5c5a8));
    for(const k of sides)f.block(.071,.003,.005*k,.104,.005,.005,ash,timber);
  });
}

// One order per shelter. Place the meal close to the open end where
// someone can reach it. A return bank gets a different unfinished stop.
export function setting(f:Yard,d:District,variant:number){
  if(variant===0){
    f.set(.27,0,.094,.085,()=>meal(f,d.id===3));
    f.set(.55,0,.138,.04,()=>can(f,d.id===6?2:0));
    slip(f,receipt,.088,-.13,-.31);
  }else if(variant===1){
    f.set(-.34,0,-.13,.97,()=>coffee(f));
    slip(f,d.id===14?ticket:receipt,-.19,-.09,-.26);
  }else if(variant===2){
    f.set(.16,0,-.18,2.2,()=>can(f,1));
    slip(f,ticket,.375,-.14,2.9);
  }else if(variant===3){
    // A faint drink ring on one board, where the cup used to be.
    f.pitch(-.21,.001,.254,-Math.PI/2,()=>f.ring(0,0,0,.038,0,.035,0xa1653a,timber,1,14));
  }
}
