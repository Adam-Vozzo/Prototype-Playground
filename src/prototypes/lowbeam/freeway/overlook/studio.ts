import { type Kit,both,metal,enamel,tyre,rubber,glow,shutter } from '../stations/stock.ts';
import { alloy,ivory,blue,iron,orange,turquoise } from './layout.ts';
import { bulletin,cabin,labelTape,panel,playlist,remote } from './print.ts';

const black=0x1b2225,ash=0x9ea29c,oak=0x825632,cream=0xcabc96;
const live=0x75e3b6,rec=0xff552b;

// The DJ looks out toward the expressway. The little tuner and the
// confidence monitor face the window so passers-by can read both.
function mixer(f:Kit){
  f.slab(0,0,0,.794,.066,.496,.034,iron,metal);
  f.slab(0,.034,0,.749,.019,.468,.022,ash,metal);
  for(const side of both){
    f.slab(side*.387,.006,0,.035,.093,.484,.009,oak);
  }
  for(let i=0;i<9;i++){
    const x=.075*(i-4),station=i===4||i===5;
    f.block(x,.044,-.086,.044,.003,.173,0x465054);
    f.block(x,.046,-.084,.009,.004,.143,rubber,tyre);
    const z=-.145+((i*7)%11)*.012;
    f.block(x,.058,z,.048,.022,.026,station?orange:ivory);
    f.block(x,.07,z,.041,.003,.005,black);
    f.block(x,.049,-.201,.035,.009,.022,station?rec:cream,station?glow:enamel);
    for(let n=0;n<3;n++){
      f.tube(x,.043,x,.068,.017,.015,n===2?blue:n?iron:turquoise,8,.052+.054*n);
    }
    f.block(x,.049,.208,.056,.009,.019,i%4===1?live:rubber,i%4===1?glow:tyre);
  }
  f.block(-.19,-.001,.252,.28,.049,.016,blue);
  for(let i=0;i<4;i++){
    const x=.103+i*.046;
    f.pipe([[x,0,.248],[x,0,.274]],.018,alloy,metal,1,7);
    f.pipe([[x,0,.271],[x,.034,.316],[x+.028,.054,.37],[x-.011,.018,.438],[x-.046,-.038,.464]],
      .007,i===2?orange:rubber,tyre,4,5);
  }
}
function cans(f:Kit){
  const band:[number,number,number][]=[];
  for(let i=0;i<=12;i++){
    const angle=Math.PI*(i/12-.5);
    band.push([.133*Math.sin(angle),.126+.162*Math.cos(angle),0]);
  }
  f.pipe(band,.0113,rubber,tyre,1,8);
  f.pipe(band.map(([x,y,z])=>[x,y,z+.021]),.0113,black,tyre,1,8);
  for(const k of both){
    const y=.09;
    f.pipe([[k*.132,y,0],[k*.136,y+.087,0]],.009,alloy);
    for(const [l,r,radius,tint] of [[.128,.154,.051,black],[.094,.132,.066,iron],[.087,.113,.067,rubber],[.153,.156,.036,0x37626b]]){
      f.pipe([[k*l,y,0],[k*r,y,0]],radius,tint,tint===iron?metal:tyre,1,14);
    }
  }
  f.pipe([[-.14,.073,.005],[-.193,.021,.062],[-.139,.005,.132],[.117,.005,.135],[.219,.03,.065],[.329,.072,.046]],.005,black,tyre,5,5);
}

function vertical(f:Kit){
  // The air check and patch panels are fixed to the back wall rack.
  for(const side of both){
    f.block(-.317+side*.559,1.383,-.658,.046,1.57,.089,ash,metal);
    f.block(-.317+side*.578,1.383,-.674,.009,1.57,.172,iron,metal);
  }
  for(let j=0;j<5;j++){
    const y=.774+j*.304;
    for(const side of both)f.pipe([[-.317+side*.558,y,-.63],[-.317+side*.558,y,-.594]],.014,black,tyre,1,6);
    f.panel(-.465,y,-.66,.658,.165,.014,panel,.38);
    f.block(-.069,y+.008,-.644,.219,.111,.064,0x151e21);
    for(let i=0;i<6;i++){
      const hot=j===3||i<3;
      f.block(-.148+i*.031,y+.018,-.609,.023,.041,.009,hot?(i<4?live:orange):turquoise,hot?glow:enamel);
    }
    f.pipe([[.159,y,-.665],[.159,y,-.591]],.052,alloy,metal,1,12);
    f.block(.159,y+.023,-.59,.009,.039,.009,rubber,tyre);
    f.block(-.318,y-.139,-.657,1.049,.019,.042,iron,metal);
  }
  f.slab(-.313,.364,-.966,1.219,.432,.486,.039,black);
  f.block(-.317,1.37,-.709,1.21,1.503,.031,black);
  for(const x of [-1.71,.64,1.12,1.55]){
    for(let i=0;i<6;i++)f.block(x+.064*i,1.344,-1.159,.052,2.217,.024,wood(i),shutter);
  }
  f.panel(1.238,1.269,-1.123,1.057,.713,.038,bulletin,.55,blue);
  f.panel(1.529,1.978,-1.127,.404,.303,.037,cabin,.46,cream);
  f.panel(-.32,2.298,-1.105,.587,.184,.076,labelTape,1.54,black);
  for(const x of [-1.881,1.817]){
    f.block(x,2.12,-1,.07,.453,.107,iron,metal);
    f.block(x,2.281,-1.042,.071,.062,.273,alloy,metal);
    f.slab(x,2.084,-.983,.366,.447,.295,.029,black);
    f.pipe([[x,2.029,-.84],[x,2.029,-.82]],.122,iron,metal,1,14);
    f.pipe([[x,2.029,-.82],[x,2.029,-.808]],.106,rubber,tyre,1,14);
    f.pipe([[x,2.029,-.807],[x,2.029,-.79]],.049,blue,tyre,1,12);
    f.pipe([[x,2.21,-.834],[x,2.21,-.81]],.041,ash,metal,1,9);
  }
}
function wood(i:number){return [0x986f4c,0x926748,0x946c4e,0x9d754f][i%4];}

export function broadcast(f:Kit){
  vertical(f);
  f.slab(-.48,1.025,.735,.872,.092,.541,.021,black);
  f.set(-.48,1.104,.735,0,()=>mixer(f));
  f.panel(-.501,1.04,1.015,.35,.095,.025,remote,.98,black);
  f.block(-1.294,.849,.748,1.163,.091,.44,iron,metal);
  f.panel(-1.401,1.107,.951,.641,.103,.125,panel,.31,black);
  for(const side of both){
    f.block(-1.404+side*.329,1.346,.841,.025,.407,.083,0x323e40);
    f.pipe([[-1.41+side*.219,1.109,.952],[-1.41+side*.219,1.109,.964]],.022,ash,metal,1,9);
    f.block(-1.403+side*.245,1.548,.852,.093,.012,.028,iron,metal);
  }
  f.block(-1.404,1.398,.89,.619,.007,.009,0x162d2f);
  // Shock mount, windscreen and suspension. A cable loops deliberately
  // around both elbows to leave enough slack when someone swings the arm.
  f.slab(.549,1.003,.647,.172,.045,.204,.028,iron,metal);
  f.tube(.548,1.009,.548,1.282,.024,.021,alloy,9,.653);
  for(const v of [-.013,.013]){
    f.pipe([[.547+v,1.259,.656],[.375+v,1.604,.627],[.095+v,1.545,.418]],.0109,black,metal,1,6);
  }
  for(const [x,y,z] of [[.548,1.259,.656],[.375,1.604,.627],[.095,1.545,.418]]){
    f.pipe([[x-.035,y,z],[x+.033,y,z]],.028,ash,metal,1,9);
  }
  f.pipe([[.093,1.546,.419],[.084,1.453,.385]],.016,iron);
  f.pipe([[.118,1.487,.467],[.049,1.422,.264]],.047,alloy,metal,1,16);
  f.pipe([[.073,1.446,.336],[.023,1.399,.186]],.061,black,tyre,1,14);
  f.pipe([[.119,1.493,.464],[.213,1.532,.571],[.4,1.56,.644],[.576,1.266,.695],
    [.614,1.061,.582],[.669,.904,.378],[.726,.88,.476]],.0065,rubber,tyre,5,6);
  f.set(.264,.982,.845,-.109,()=>cans(f));
  // Small log, red pencil, paper cup. Seat switched to manual cue.
  f.set(.748,1.203,.813,.091,()=>{
    f.slab(0,0,0,.253,.332,.036,.023,oak);
    f.panel(0,.006,.021,.221,.274,.009,playlist);
    f.block(0,.154,.025,.131,.041,.016,alloy,metal);
    f.pipe([[-.109,-.09,.036],[.081,-.107,.038]],.008,0xa7452c);
    for(const k of both)f.block(k*.084,-.188,-.021,.02,.091,.02,iron);
  });
  f.tube(.697,.983,.697,1.092,.033,.047,cream,14,.984);
  f.tube(.697,1.024,.697,1.071,.04,.045,0xa23329,14,.984);
  f.tube(.697,1.089,.697,1.102,.052,.052,ivory,14,.984);
  f.tube(.697,1.101,.697,1.104,.045,.045,0x3b2113,14,.984);
  for(const side of both){
    f.block(.033+side*.231,.782,-.175,.03,.246,.039,iron,metal);
    f.slab(.033+side*.232,.903,-.129,.06,.056,.351,.021,black,tyre);
  }
  f.slab(.033,.844,-.364,.441,.427,.118,.046,0x245360);
  f.slab(.033,.652,-.151,.478,.081,.417,.047,0x245360);
  // Rolled edges, dividers, drip lip and individually seated fasteners.
  for(const x of [-2.064,-1.007,.02,.982]){
    f.block(x,1.606,1.272,.045,1.156,.011,iron,metal);
    for(const y of [1.102,2.061])f.pipe([[x,y,1.278],[x,y,1.285]],.013,alloy,metal,1,7);
  }
  for(const y of [.221,.943]){
    f.block(-.501,y,1.311,2.996,.052,.058,blue);
    f.block(-.501,y+.028,1.332,2.996,.009,.044,alloy,metal);
  }
  for(let i=0;i<5;i++){
    const x=-1.996+i*.594;
    f.block(x,.578,1.294,.025,.681,.027,blue);
    for(const y of [.293,.865])f.block(x+.087,y,1.294,.026,.026,.021,alloy,metal);
  }
  f.block(-.541,1.007,1.383,3.034,.042,.098,alloy,metal);
  f.block(-.541,.973,1.387,3.036,.027,.035,rubber,tyre);
  f.block(-.541,.954,1.321,2.811,.012,.021,0xffc687,glow);
  f.block(1.486,.423,1.344,.741,.019,.037,alloy,metal);
  f.block(1.473,1.641,1.302,.675,.006,.021,alloy,metal);
  f.pipe([[1.87,.989,1.356],[1.87,.989,1.39]],.034,alloy,metal,1,9);
  f.block(1.87,.99,1.391,.01,.032,.007,rubber);
}
