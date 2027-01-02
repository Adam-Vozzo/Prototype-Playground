import { type Yard, type Point, sides, steel, timber, paint, ash, nickel, black } from './joinery.ts';
import { broth, glaze, leaf, spun } from './fitout.ts';

// One place setting, including the start of its steam column. The other
// serving has a different garnish and a slightly turned lacquer tray.
export const meals=[[-.845,.578,-.065],[.652,.581,.051]];
export const soupLevel=1.056;
const porcelain=0xebe5cf,blue=0x194273,lacquer=0x701815;
const tau=2*Math.PI;

function porcelainBowl(f:Yard){
  spun(f,0,0,0,[[0,.043],[.006,.047],[.012,.047],[.017,.057],[.031,.075],
    [.056,.093],[.085,.113],[.107,.125],[.111,.1255]],porcelain,glaze,32);
  spun(f,0,0,0,[[.11,.1255],[.114,.125],[.115,.121],[.113,.118],[.086,.105]],0xf7f0d8,glaze,32);
  for(const [a,b,r,R] of [[.101,.105,.1225,.1245],[.094,.096,.1185,.1195],[.011,.014,.0476,.0519]]){
    spun(f,0,0,0,[[a,r],[b,R]],blue,glaze,32);
  }
  // Dark rotating brush strokes in the band on the outside of the foot.
  for(let i=0;i<20;i++){
    const t=i*tau/20;
    const at=(a:number,r:number,h:number):Point=>[r*Math.sin(a),h,r*Math.cos(a)];
    f.quad(at(t,.0914,.053),at(t+.052,.0914,.053),at(t+.198,.1116,.082),at(t+.058,.1116,.082),blue,glaze);
  }
}

function egg(f:Yard){
  // A steeply cut ajitama. The stained outside turns up into a white face
  // and the soft orange yolk sits below its lighter outer ring.
  f.pitch(.046,.006,.034,.451,()=>{
    spun(f,0,0,0,[[-.019,.012],[-.014,.021],[-.005,.026],[.002,.026]],0xb7783a,glaze,16,1.185);
    spun(f,0,0,0,[[.002,.026],[.003,.024],[.003,0]],0xffefbc,glaze,16,1.185);
    spun(f,0,.003,-.003,[[0,.0167],[.002,.015],[.004,.011],[.003,0]],0xff9e18,glaze,16,1.024);
    spun(f,0,.003,-.003,[[.0009,.013],[.004,.012],[.0047,0]],0xe35d07,broth,12);
  });
}

function pork(f:Yard,x:number,z:number){
  f.pitch(x,.005,z,.31,()=>{
    spun(f,0,0,0,[[-.006,.031],[0,.038],[.003,.037],[.004,0]],0x98371a,glaze,15,.86);
    spun(f,0,0,0,[[.004,.036],[.005,.033],[.005,0]],0xdb9963,glaze,15,.86);
    const point=(i:number,r:number):Point=>[(r+.002*Math.sin(i*2.9))*Math.cos(i*.48),.0058,.846*r*Math.sin(i*.48)];
    for(let j=0;j<26;j++){
      const r=.003+.0011*j;
      f.quad(point(j,r),point(j+1,r+.0011),point(j+1,r+.0062),point(j,r+.0051),j%6===0?0x913e22:0x9b4528,glaze);
    }
    for(let j=0;j<9;j++){
      const a=j*2.319,r=.023+.009*Math.sin(9.83*j);
      spun(f,r*Math.cos(a),.006,r*.86*Math.sin(a),[[0,.001+.0006*(j%3)],[.001,0]],0x722616,glaze,5);
    }
  });
}

function toppings(f:Yard,second:boolean){
  spun(f,0,0,0,[[-.005,.11],[.001,.111],[.0015,.109],[0,.095],[0,0]],second?0x763417:0x55200d,broth,32);
  for(let j=0;j<7;j++){
    const points:Point[]=[];
    for(let i=0;i<=13;i++){
      const a=.28*i+1.3+j*.49,r=.031+j*.009+.004*Math.cos(1.4*i+j*.41);
      points.push([r*Math.cos(a),.002+.004*Math.sin(i*1.36+j),r*Math.sin(a)]);
    }
    f.pipe(points,.0028,j%2?0xffd076:0xf1ae45,glaze,1,4);
  }
  // A curl lifts clear of the soup near the lip. Leave a narrow thread
  // of dark stock between the strands at the normal standing eye height.
  for(let i=0;i<4;i++){
    const points:Point[]=[];
    for(let j=0;j<=13;j++){
      const a=j*.278-.35,r=.015+.0043*i;
      points.push([.006+.0015*j+r*Math.cos(a),.003+.003*Math.sin(a*3.+i)+.001*i,
        .059+r*Math.sin(a)+.002*Math.cos(j*1.413+i)]);
    }
    f.pipe(points,.0018,0xffca68,glaze,1,4);
  }
  // Folded seaweed leans against the back wall of the bowl.
  for(let i=0;i<(second?2:3);i++)f.set(-.069+.029*i,.002,-.044-.017*i,-.77+i*.31,()=>{
    const edge=(t:number,h:number):Point=>[(t-2)*.012,h*(.069+.004*Math.cos(t*4+i))-.013,
      -.026*h+.003*Math.cos(t*4+i)-.002*t];
    for(let j=0;j<4;j++)f.quad(edge(j,0),edge(j+1,0),edge(j+1,1),edge(j,1),j%2?0x1f3521:0x182e21,leaf);
  });
  pork(f,-.062,.005);pork(f,-.043,.044);
  egg(f);
  for(let j=0;j<19;j++){
    const x=.005+.024*Math.cos(j*2.4),z=-.02+.017*Math.sin(j*5.17);
    const h=.005+.003*(j%4),r=.004+.001*(j%3);
    f.pitch(x,h,z,.3*Math.cos(j*2),()=>{
      spun(f,0,0,0,[[-.003,r],[.003,r],[.003,.54*r],[-.003,.54*r]],j%3?0x6caa35:0xc1d957,leaf,6);
    });
  }
  for(let i=0;i<21;i++){
    const a=i*2.398,r=.088+.012*Math.cos(i*1.3);
    spun(f,r*Math.cos(a),.001,r*Math.sin(a),[[0,.0017+.0009*(i%3)],[.0006,0]],
      i%3?0xdf8726:0x34140c,glaze,6);
  }
  for(let i=0;i<4;i++){
    f.set(.055+.006*i,.006+.002*i,-.063+i*.011,-.42+.18*i,()=>{
      f.block(0,0,0,.048,.006,.008,i%2?0xb57429:0xefbb6a,glaze);
    });
  }
}

export function meal(f:Yard,[x,z,yaw]:number[],index:number){
  f.set(x,.948,z,yaw,()=>{
    f.slab(0,.007,0,.457,.014,.361,.022,0x261815,glaze);
    for(const k of sides){
      f.block(0,.017,k*.174,.421,.011,.009,lacquer,glaze);
      f.block(k*.219,.017,0,.009,.011,.335,lacquer,glaze);
    }
    f.set(0,.014,0,0,()=>porcelainBowl(f));
    f.set(0,soupLevel-.948,0,index?-.198:.061,()=>toppings(f,index===1));
    // Two tapered sticks on a blue porcelain rest. A small soup spoon
    // sits at the right with the handle outside the rim.
    f.block(.089,.02,.147,.018,.012,.044,blue,glaze);
    for(const k of sides)f.pipe([[-.109,.018,.147+k*.006],[.117,.03,.147+k*.008]],.0036,ash,timber,1,6);
    spun(f,.165,.016,.057,[[0,.008],[.006,.017],[.017,.024],[.017,.021],[.008,.015],[.005,0]],0x7c180f,glaze,16,1.48);
    f.pipe([[.165,.026,.037],[.169,.043,-.021],[.181,.081,-.091],[.185,.075,-.106]],.007,0x521315,glaze,7,8);
    if(index){
      spun(f,-.172,.014,-.074,[[0,.033],[.058,.037],[.063,.037],[.061,.033],[.024,.029]],0x224254,glaze,14);
      spun(f,-.172,.066,-.074,[[0,.033],[0,0]],0x54351b,broth,12);
    }else{
      f.set(-.173,.014,.01,-.136,()=>{
        f.block(0,.007,0,.057,.014,.136,0xf1e7cf,paint);
        f.block(0,.015,-.031,.057,.002,.029,lacquer,paint);
      });
    }
  });
}

export function condiments(f:Yard,x:number,z:number){
  f.slab(x,.957,z,.341,.018,.173,.016,black,glaze);
  spun(f,x-.094,.966,z,[[0,.042],[.115,.047],[.121,.045],[.121,.039],[.066,.037]],0x203642,glaze,14);
  for(let i=0;i<15;i++){
    const a=2.4*i,r=.008+.012*(i%3);
    f.pipe([[x-.094+.58*r*Math.sin(a),1.049,z+.58*r*Math.cos(a)],
      [x-.094+1.62*r*Math.sin(a),1.226+.014*Math.cos(i*4),z+1.49*r*Math.cos(a)]],.0036,ash,timber,1,4);
  }
  spun(f,x+.126,.966,z,[[0,.023],[.084,.024],[.091,.021],[.098,.021],[.098,0]],0x982f12,glaze);
  spun(f,x+.126,1.047,z,[[0,.024],[.014,.024],[.018,.016],[.018,0]],nickel,steel);
}
