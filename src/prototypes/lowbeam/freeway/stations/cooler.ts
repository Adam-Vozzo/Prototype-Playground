import { Kit, both, cream, white, gold, deep, zinc, grey, charcoal, rubber, metal, enamel, glass, glow, trim } from './stock.ts';
import { cold, collect, prices, seal, serial, till, wraps } from './print.ts';

const navy=0x123746, ice=0x9fefff, warm=0xffb15a;
const stock=[
  [3,3,0,2,2,4,4,0], // Hot coffee, milk tea and the two screw-top house blends
  [1,1,7,7,0,0,1,7],
  [5,5,6,6,5,5,6,5],
];
export const pitch=1.29/8;
const centre=-.108;

// Turn the shared ring stock upright. The last face closes the rim or cap.
// A shared pair of rings per section keeps the full station on 16-bit indices.
export function spin(f:Kit,x:number,y:number,z:number,r:number,h:number,R:number,color:number,type=metal) {
  const start=f.xyz.length;
  f.ring(x,-z,y,r,y+h,R,color,type,1,12);
  for(let i=start;i<f.xyz.length;i+=3) {
    const q=f.xyz[i+1];f.xyz[i+1]=f.xyz[i+2];f.xyz[i+2]=-q;
  }
}

export function lid(f:Kit,x:number,y:number,z:number,r:number,color:number,type=metal) {
  const at=(j:number):[number,number,number]=>[x+r*Math.sin(j*Math.PI/6),y,z+r*Math.cos(j*Math.PI/6)];
  for(let j=1;j<11;j+=2) f.quad(at(0),at(j),at(j+1),at(j+2),color,type);
}

function sample(f:Kit,x:number,y:number,z:number,id:number) {
  const tea=id===5||id===6,coffee=id===3||id===4;
  const r=tea?.052:coffee?.055:.051;
  const body=tea?(id===5?0x96a52e:0xb65819):coffee?(id===3?deep:0xbd742e):zinc;
  const foot=tea?.026:.009;
  const shoulder=[.18,.218,.198,.192,.173,.215,.20,.236][id];
  spin(f,x,y,z,r*.84,foot,r,body,tea?glass:metal);
  f.wrap(x,y+foot,z,r,shoulder-foot,wraps[id]);
  const h=y+shoulder;
  if(!tea&&!coffee) {
    // Rolled lip and recessed pull top, visible from above the bottom rail.
    spin(f,x,h,z,r,.011,.043,0xc1c6bd);
    spin(f,x,h+.011,z,.043,.006,.044,white);
    spin(f,x,h+.017,z,.044,-.003,.039,grey);
    lid(f,x,h+.014,z,.039,zinc);
    f.block(x,h+.015,z+.009,.017,.002,.029,grey,metal);
    return;
  }
  const neck=tea?.022:.033;
  const cap=tea?(id===5?0xf8efbf:0x993126):id===3?gold:cream;
  const a=tea?.028:.012,b=tea?.022:.014,c=tea?.014:.009;
  const finish=tea?glass:metal;
  spin(f,x,h,z,r,a,r*.94,body,finish);
  spin(f,x,h+a,z,r*.94,b,neck+.004,body,finish);
  spin(f,x,h+a+b,z,neck+.004,c,neck,body,finish);
  const t=h+a+b+c;
  spin(f,x,t,z,neck,.009,neck,tea?0xd8bc60:zinc,finish);
  spin(f,x,t+.009,z,neck+.004,.005,neck+.004,tea?0xe9cf99:grey);
  spin(f,x,t+.014,z,neck+.005,.025,neck+.005,cap,enamel);
  spin(f,x,t+.039,z,neck+.005,.004,neck+.002,cap,enamel);
  lid(f,x,t+.043,z,neck+.002,cap,enamel);
}

function key(f:Kit,x:number,y:number,color:number) {
  const start=f.xyz.length;
  // Stamped oval surround, a translucent button and a short highlight.
  f.ring(x,y,.619,.054,.63,.046,charcoal,metal,1,8);
  f.ring(x,y,.63,.046,.637,.039,zinc,metal,1,8);
  f.ring(x,y,.637,.039,.642,0,color,glow,1,8);
  for(let i=start+1;i<f.xyz.length;i+=3) f.xyz[i]=y+(f.xyz[i]-y)*.407;
}

function rail(f:Kit,j:number) {
  const h=.595+.483*j;
  const hot=j===0;
  f.block(centre,h-.0055,.493,1.33,.082,.216,grey,metal);
  f.block(centre,h+.041,.4925,1.30,.011,.216,0xb9ccc6,metal);
  f.block(centre,h,.61,1.32,.093,.018,hot?0x9c3020:navy);
  f.block(centre,h+.043,.619,1.32,.009,.012,zinc,metal);
  f.block(centre,h+.4195,.549,1.29,.034,.085,charcoal);
  f.block(centre,h+.396,.55,1.268,.014,.048,hot?0xffcf8b:0xb9f5ff,glow+.51);
  for(const [k,id] of stock[j].entries()) {
    const start=f.inks.length,x=centre+(k-3.5)*pitch;
    const empty=j===1&&k===2;
    sample(f,x,h+.0465,.504+.007*Math.sin(k*2+j),id);
    f.panel(x,h+.019,.621,.103,.039,0,prices[empty?3:id>=5?2:id===0?0:1],.83);
    key(f,x,h-.021,empty?0x9b3426:hot?warm:ice);
    // Encode the slot on the sample AND its key. The vertex shader can
    // shift a whole bank by two slots per site with no extra buffers.
    for(let i=start+3;i<f.inks.length;i+=4) f.inks[i]+=32*(k+1);
  }
}

function payment(f:Kit) {
  const x=.684;
  f.block(x,1.213,.613,.225,.61,.038,charcoal,metal);
  f.panel(x,1.437,.636,.2,.072,.012,till,.77);
  f.pipe([[x,1.292,.63],[x,1.292,.644]],.079,zinc,metal,1,16);
  f.pipe([[x,1.292,.641],[x,1.292,.65]],.064,0xbc9e66,metal,1,16);
  f.block(x,1.292,.651,.012,.076,.006,rubber);
  f.block(x,1.174,.643,.11,.021,.031,gold);
  f.block(x,1.057,.635,.182,.092,.041,grey,metal);
  f.block(x,1.067,.657,.154,.026,.012,rubber);
  f.block(x,1.093,.663,.136,.008,.014,0x82edbb,glow);
  f.block(x,.729,.623,.197,.144,.049,zinc,metal);
  f.block(x,.728,.648,.15,.099,.025,rubber);
  f.block(x,.67,.658,.147,.026,.043,grey,metal);
  f.panel(x,1.783,.613,.129,.153,.012,seal,.42);
}

export function cooler(f:Kit,detail:boolean) {
  // The rear skin is against the wall. Feet land on the 164.5 mm apron.
  if(!detail) {
    for(const k of both) f.block(k*.582,.1995,.19,.328,.07,.302,rubber);
    f.slab(0,1.357,.196,1.708,2.25,.392,.026,navy);
    f.block(centre,1.321,.392,1.31,1.554,.017,0x537073,metal);
    f.block(-.804,1.341,.488,.102,2.216,.238,cream);
    f.block(.695,1.343,.488,.30,2.22,.238,cream);
    f.block(-.104,2.239,.483,1.298,.483,.228,navy);
    f.panel(centre,2.279,.616,1.222,.30,.042,cold,.72);
    f.block(centre,.392,.43,1.33,.317,.107,navy);
    f.block(centre,.488,.496,.914,.065,.233,navy);
    f.block(centre,.268,.496,.914,.066,.233,navy);
    for(const k of both) f.block(centre+k*.55,.395,.491,.22,.315,.222,navy);
    f.block(centre,.379,.49,.886,.164,.014,charcoal,glass);
    f.block(centre,.525,.608,1.29,.045,.019,white,trim);
    return;
  }
  for(let j=0;j<3;j++) rail(f,j);
  for(const k of both) {
    f.block(centre+k*.649,1.318,.598,.023,1.542,.049,zinc,metal);
    f.block(centre+k*.454,.38,.609,.043,.208,.029,grey,metal);
  }
  f.block(centre,.456,.611,.948,.028,.031,zinc,metal);
  f.block(centre,.301,.612,.934,.028,.031,grey,metal);
  f.panel(centre,.398,.5,.403,.053,.016,collect,.36);
  f.block(centre,.316,.553,.837,.019,.129,rubber);
  for(let i=0;i<5;i++) f.block(.684,.284+.047*i,.61,.195,.021,.023,deep);
  f.panel(.684,2.236,.611,.22,.042,.014,serial,.37);
  payment(f);
}
