import { type Kit, both, metal, tyre, rubber, zinc, grey, cream, charcoal, glow } from '../stations/stock.ts';
import { blue, dark, orange } from './hall.ts';
import { corner } from './services.ts';
import { bay, dial, fire, kit, night, oil, plate } from './print.ts';

const red=0xaa3222, bronze=0xb78042, alloy=0xb7bab1, tape=0xeb9c18, panel=0x40606a;
const board=5, oily=7;
type Point=[number,number,number];

// The face of the steel skin is 0.33 m behind the edge of the aisle.
// All the portable equipment hangs or stands in that narrow strip.
function bank(f:Kit,w:number,colour:number,count:number) {
  f.block(0,.094,.138,w-.084,.188,.184,dark,metal);
  f.slab(0,.512,.128,w,.842,.251,.019,colour);
  f.block(0,.519,.254,w-.034,.78,.017,rubber,tyre);
  for(let i=0;i<count;i++){
    const h=.773/count,y=.134+(i+.5)*h;
    const z=i===count-2?.283:.269;
    f.block(0,y,z-.012,w-.053,h-.014,.043,colour);
    f.block(0,y+h*.31,z+.015,w-.092,.023,.028,alloy,metal);
    if(i===0||i===count-1)f.panel(.31*w,y-.014,z+.013,.169,.04,.008,plate,0,grey);
  }
  f.block(0,.939,.14,w+.009,.034,.281,dark);
}

function tube(f:Kit,x:number,y:number,z:number,w:number,warm:boolean) {
  f.block(x,y+.052,z,w+.067,.074,.149,blue);
  f.pipe([[x-w*.5,y,z],[x+w*.5,y,z]],.018,warm?0xffd19b:0xc6efff,glow+.28,1,8);
  for(const a of both){
    f.block(x+a*(w*.5+.003),y+.009,z,.036,.083,.12,grey,metal);
    f.block(x+a*w*.398,y+.105,z*.5,.048,.055,z+.048,zinc,metal);
  }
}

function spanner(f:Kit,length:number) {
  const size=length*.111,z=.093;
  // Hang the ring end over a pin. The two tines fork past the open jaw.
  f.pipe([[0,0,.027],[0,0,z+.029]],.011,dark,metal,1,6);
  f.ring(0,0,z-.008,size,z+.008,size,zinc,oily,1,12);
  f.ring(0,0,z+.008,size,z+.009,.58*size,alloy,oily,1,12);
  f.ring(0,0,z+.009,.58*size,z-.008,.58*size,grey,metal,1,6);
  f.block(0,-length*.443,z,.026,length*.78,.015,zinc,oily);
  f.block(0,-length*.443,z+.008,.008,length*.56,.005,grey,metal);
  for(const a of both)f.pipe([[0,-length*.797,z],[a*size*.754,-length*.87,z],
    [a*size*.74,-length,z]],.011,alloy,oily,3,6);
}

function vice(f:Kit) {
  f.slab(0,.026,0,.29,.052,.165,.028,red);
  f.pipe([[-.183,.092,0],[.186,.092,0]],.052,dark,oily);
  for(const a of both) {
    f.block(a*.082,.107,0,.084,.155,.131,red);
    f.block(a*.058,.174,0,.061,.066,.155,grey,metal);
    f.block(a*.031,.181,0,.018,.056,.164,zinc,oily);
  }
  f.pipe([[.187,.09,0],[.239,.09,0]],.039,zinc,oily,1,8);
  f.pipe([[.218,.008,-.027],[.218,.261,.037]],.012,alloy,oily);
  for(const a of both)f.pipe([[.218,.132+a*.122,a*.03],[.218,.132+a*.137,a*.035]],.019,grey,metal);
}

// A folded shop rag hangs over the rolled front edge of the tray.
function rag(f:Kit){
  const point=(i:number,j:number):Point=>{
    const fold=.008*Math.sin(i*2.36-j*.25);
    return [.034*i-.008*j,j<2?1.006+fold:1.005-.061*(j-1)+.006*Math.sin(i),j<2?.143+.153*j:.304+fold];
  };
  for(let i=0;i<8;i++)for(let j=0;j<5;j++)
    f.quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),j===3?0x694037:0x96816b,tyre);
}

function bench(f:Kit){
  for(const a of both)f.set(a*1.394,0,0,0,()=>bank(f,.839,a<0?red:panel,a<0?6:4));
  f.block(0,.778,.062,2.127,.296,.142,dark);
  f.block(0,.965,.141,3.802,.056,.293,0x8a6952);
  f.block(0,.989,.147,3.83,.018,.299,alloy,oily);
  f.block(0,1.626,.013,3.781,1.273,.054,0x668184,board);
  f.block(0,2.277,.127,3.871,.197,.264,dark);
  for(let i=0;i<4;i++){
    const x=-1.442+i*.96;
    f.block(x,2.28,.263,.939,.169,.022,panel);
    f.block(x,2.228,.277,.68,.021,.021,zinc,metal);
    if(i%2===0)f.panel(x-.221,2.302,.281,.268,.057,.012,plate);
  }
  tube(f,0,2.102,.194,3.55,true);
  f.block(-1.051,1.877,.054,1.354,.042,.031,charcoal);
  for(let i=0;i<9;i++)f.set(-1.642+.146*i,1.868,0,0,()=>spanner(f,.496-i*.031));
  f.block(.851,1.666,.101,.985,.041,.13,dark,metal);
  for(let i=0;i<7;i++){
    const x=.459+i*.127;
    f.pipe([[x,1.392,.13],[x,1.727,.13]],.009,grey,oily,1,6);
    f.pipe([[x,1.688,.13],[x,1.874+i%3*.031,.13]],.034,[red,tape,charcoal][i%3]);
  }
  f.panel(-.076,1.667,.067,.368,.468,.029,kit,0,grey);
  f.block(-.076,1.904,.071,.105,.052,.029,grey,metal);
  f.set(-1.264,1,.17,0,()=>vice(f));
  f.slab(-.248,1.017,.161,.791,.036,.154,.019,red);
  for(let i=0;i<9;i++){
    if(i===5)continue;
    const x=i*.086-.584,h=1.102+.009*i,r=.023+i*.002;
    f.pipe([[x,1.035,.161],[x,h,.161]],r,alloy,oily,1,8);
    f.pipe([[x,h,.161],[x,h+.003,.161]],r*.67,rubber,tyre,1,6);
  }
  f.set(.403,0,0,0,()=>rag(f));
  for(let i=0;i<3;i++)can(f,.997+i*.268,.998,i!==1);
}

function can(f:Kit,x:number,y:number,pale:boolean) {
  f.slab(x,y+.152,.138,.232,.301,.173,.024,pale?cream:orange);
  for(const h of [.013,.294])f.slab(x,y+h,.138,.238,.017,.179,.026,grey,metal);
  f.pipe([[x+.048,y+.301,.138],[x+.048,y+.343,.138]],.042,red);
  f.panel(x,y+.16,.228,.19,.131,.008,oil);
}

function stock(f:Kit) {
  for(const a of both)f.block(1.71*a,1.239,.124,.067,2.478,.246,grey,metal);
  for(let j=0;j<4;j++){
    const h=.208+.656*j;
    f.block(0,h,.14,3.554,.054,.282,zinc,metal);
    f.block(0,h,.285,3.549,.061,.026,blue);
    if(j===0){
      for(let i=0;i<3;i++){
        const x=-1.173+1.079*i;
        f.block(x,h+.231,.147,.968,.407,.239,i===2?panel:0xad8661);
        f.block(x,h+.42,.149,.995,.042,.26,i===2?dark:0xbf9c66);
        f.panel(x-.268,h+.221,.272,.32,.082,.027,plate,0,grey);
      }
    }else if(j===1||j===2){
      for(let i=0;i<(j===1?6:4);i++)can(f,-1.443+i*.277+(j===2?1.977:0),h+.028,i%3!==0);
      const x=j===1?1.127:-.988;
      for(let i=0;i<3;i++)f.block(x+.023*i,h+.095+i*.137,.147,.813,.134,.255,i%2===1?dark:panel);
    }
  }
  f.panel(0,2.329,.216,3.451,.38,.207,night,0,blue);
  tube(f,0,2.636,.19,2.714,false);
}

function wheel(f:Kit,rim:boolean) {
  const profile=[[.2,.067],[.292,.067],[.33,.102],[.33,.253],[.294,.286],[.198,.286],[.198,.067]];
  for(let j=1;j<profile.length;j++){
    const [r,z]=profile[j-1],[R,Z]=profile[j];
    f.ring(0,0,z,r,Z,R,j===5?0x282c2e:rubber,tyre,1,20);
  }
  f.ring(0,0,.286,.262,.29,.253,grey,tyre,1,20);
  if(!rim)return;
  f.ring(0,0,.094,.196,.28,.198,grey,metal,1,20);
  f.ring(0,0,.28,.201,.29,.18,alloy,metal,1,20);
  f.ring(0,0,.187,.178,.189,0,dark,oily,1,20);
  f.ring(0,0,.177,.07,.27,.079,zinc,metal,1,12);
  f.ring(0,0,.27,.079,.278,0,grey,metal,1,12);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4,x=Math.sin(a),y=Math.cos(a);
    f.pipe([[.064*x,.064*y,.254],[.189*x,.189*y,.257]],.027,alloy,metal,1,6);
    f.ring(.049*x,.049*y,.272,.014,.284,0,zinc,metal,1,6);
  }
}

function tyreRack(f:Kit){
  for(const a of both){
    f.block(1.646*a,1.084,.165,.076,2.168,.29,orange);
    f.block(1.646*a,.067,.165,.181,.134,.303,grey,metal);
  }
  for(let j=0;j<2;j++){
    const h=.292+j*.812;
    f.block(0,h,.152,3.274,.079,.285,grey,metal);
    f.block(0,h+.045,.051,3.33,.105,.062,blue);
    for(let i=0;i<4;i++)if(j===0||i!==2)
      f.set((i-1.5)*.756,h+.369,0,0,()=>wheel(f,i===1||i===3&&j===1));
  }
  f.block(0,2.088,.128,3.301,.148,.244,blue);
  f.panel(.998,2.089,.255,.371,.089,.014,plate);
  tube(f,0,2.327,.171,2.9,false);
}

function reel(f:Kit){
  // The gauge taps the supply upstream of the reel. The return end is
  // locked to the heel of the impact driver in its holster.
  f.block(-1.057,1.822,.057,.45,.477,.155,blue);
  f.panel(-1.057,1.829,.154,.368,.368,.029,dial,0,grey);
  f.pipe([[-1.06,1.562,.094],[-1.06,1.263,.094],[-.921,1.207,.094],
    [-.772,1.245,.094],[-.612,1.721,.094],[-.201,1.723,.094]],.027,bronze,metal,9,8);
  f.block(0,1.733,.053,.502,.47,.136,dark,metal);
  for(const z of [.09,.236]){
    f.ring(0,1.748,z,.39,z+.043,.383,red,metal,1,24);
    f.ring(0,1.748,z+.043,.383,z+.044,0,orange,1,1,24);
  }
  f.ring(0,1.748,.123,.322,.243,.322,rubber,tyre,1,24);
  f.ring(0,1.748,.281,.233,.286,0,red,1,1,24);
  f.ring(0,1.748,.287,.089,.297,0,charcoal,metal,1,12);
  f.ring(0,1.748,.297,.047,.309,0,alloy,metal,1,6);
  const line:Point[]=[[.307,1.778,.191],[.328,1.531,.188],[.19,.989,.167],
    [.23,.45,.193],[.506,.276,.216],[.922,.343,.188],[1.074,.659,.158],[1.032,1.081,.169]];
  f.pipe(line,.024,orange,1,28,8);
  f.pipe([[1.032,1.048,.169],[1.032,1.188,.169]],.034,bronze,metal,1,6);
  f.block(1.037,1.353,.038,.442,.492,.095,panel,metal);
  f.block(1.041,1.345,.118,.219,.057,.184,grey,metal);
  f.pipe([[1.032,1.161,.169],[.993,1.478,.184]],.059,charcoal,tyre,1,8);
  f.pipe([[.873,1.486,.181],[1.103,1.486,.181]],.101,orange,1,1,12);
  f.pipe([[1.105,1.486,.181],[1.179,1.486,.181]],.078,zinc,oily,1,10);
  f.pipe([[1.177,1.486,.181],[1.272,1.486,.181]],.036,grey,oily,1,6);
  f.block(1.077,1.399,.18,.051,.081,.064,red);
  f.panel(.978,1.49,.283,.159,.054,.009,plate);
  tube(f,0,2.49,.19,2.79,true);
}

function locker(f:Kit,i:number) {
  const colour=[dark,panel,0x758384,red][i%4];
  f.block(0,.086,.119,.613,.172,.231,dark,metal);
  f.block(0,1.142,.133,.653,2.01,.264,colour,metal);
  f.block(0,1.145,.269,.612,1.944,.024,colour);
  for(let j=0;j<4;j++)f.block(0,1.796+j*.048,.282,.344,.021,.023,charcoal);
  f.panel(0,1.64,.287,.281,.073,.012,plate);
  f.block(-.237,1.111,.284,.058,.19,.032,zinc,metal);
  f.block(-.229,1.092,.3,.024,.108,.022,charcoal,tyre);
}

function cabinet(f:Kit,sign:number) {
  f.block(0,1.104,.021,1.533,1.808,.059,dark,metal);
  f.block(.283,1.166,.127,.861,1.359,.215,red);
  f.block(.282,1.237,.234,.697,.974,.019,orange);
  f.panel(.279,1.487,.249,.542,.139,.024,plate);
  f.pipe([[.531,.842,.239],[.531,.859,.276],[.531,1.223,.276],[.531,1.232,.239]],.015,zinc,metal,6,6);
  // Outside the fire cabinet the last loop returns to a clipped nozzle.
  f.block(-.43,1.763,.096,.358,.135,.149,red);
  f.pipe([[-.321,1.788,.136],[-.611,1.644,.141],[-.63,.961,.181],
    [-.604,.614,.205],[-.433,.572,.219],[-.306,.859,.222],[-.284,1.621,.236]],.031,rubber,tyre,19,8);
  f.pipe([[-.284,1.599,.236],[-.284,1.763,.236]],.051,bronze,metal);
  f.pipe([[-.284,1.762,.236],[-.284,1.914,.236]],.039,alloy,metal);
  f.block(-.291,1.731,.214,.126,.048,.157,zinc,metal);
  f.ring(-.44,1.445,.044,.106,.127,.074,bronze,metal);
  f.ring(-.44,1.445,.127,.074,.145,0,grey,metal);
  f.block(-.44,1.445,.149,.209,.047,.033,red);
  f.panel(0,2.1,.101,1.513,.206,.089,fire,.251,red);
  f.set(sign*1.412,0,0,0,()=>bank(f,.892,sign<0?blue:red,4));
}

export function equipment(f:Kit){
  for(const end of both)f.set(end*corner.along,0,4.355,Math.PI,()=>{
    tube(f,0,corner.height,4.355-corner.depth,corner.width,true);
  });
  f.set(-17.252,0,-4.355,0,()=>cabinet(f,1));
  f.set(-12.5,0,-4.355,0,()=>tyreRack(f));
  f.set(-7.5,0,-4.355,0,()=>reel(f));
  f.set(7.5,0,-4.355,0,()=>bench(f));
  f.set(12.5,0,-4.355,0,()=>stock(f));
  f.set(17.321,0,-4.355,0,()=>cabinet(f,-1));
  f.set(-2.5,0,4.355,Math.PI,()=>{
    for(let i=0;i<5;i++)f.set((i-2)*.709,0,0,0,()=>locker(f,i));
    tube(f,0,2.402,.163,3.279,true);
  });
  f.set(2.5,0,4.355,Math.PI,()=>{
    f.panel(0,2.217,.04,2.603,1.931,.073,bay);
    for(const a of both)f.set(a*.762,0,0,0,()=>bank(f,1.479,a<0?red:grey,a<0?7:4));
  });
}
