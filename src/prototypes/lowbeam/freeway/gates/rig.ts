import { sides } from '../surface/plan.ts';
import { name, open, radio, start, flag, passage, timing } from './art.ts';
import { Frame, alloy, bar, dark, edge, shadow, amber, mint } from './hardware.ts';

const blue=0x6458db,red=0xe75621;
const run=0x98f8ff;

// The return on the concrete parapet is at half + .48. Bridge its drain
// bead with two contact pads. Keep all steel below headroom outboard.
function seat(f:Frame,k:number,half:number,detail:boolean) {
  const x=(a:number)=>k*(half+a);
  if (!detail) {
    f.block(x(.81),.601,0,.572,.138,1.065,bar);
    f.block(x(.558),.172,0,.098,.722,.973,bar);
    for (const h of [-.091,.432]) f.block(x(.501),h,0,.04,.145,.922,shadow);
    for (const j of sides) f.arm([x(.59),-.098,j*.36],[x(.998),.568,j*.36],.112,alloy);
  } else {
    f.block(x(.818),.705,0,.537,.073,.987,shadow);
    for (const j of sides) for (const q of sides) {
      f.block(x(.814+j*.201),.772,q*.403,.084,.071,.084,edge);
      f.block(x(.622),.17+j*.262,q*.367,.077,.091,.091,edge);
    }
  }
}

// A sealed optical head, held from both sides on a short swinging yoke.
// The crossbar and the lens stay on the surveyed line even when the
// carriage frame has to stand farther down-road to clear a lamp.
function camera(f:Frame,x:number,z:number,sprint:boolean,detail:boolean) {
  // The long beam falls towards its tip to keep the bottom of START
  // visible past the camera housings on the approach.
  const y=z>1?5.848:5.945;
  if (!detail) {
    if (z>1) {
      f.arm([x,6.321,-.23],[x,6.183,z-.058],.092,bar);
      f.block(x,6.123,.257,.244,.442,.231,bar);
      f.arm([x,5.967,.289],[x,6.18,z-.389],.083,alloy);
    } else f.block(x,6.316,z*.5,.18,.122,z+.46,bar);
    f.block(x,y+.297,z,.591,.078,.228,alloy);
    for (const k of sides) f.block(x+k*.258,y+.134,z,.067,.356,.137,alloy);
    f.pitch(y,z,.285,()=>{
      f.block(x,y,z,.438,.348,.66,edge);
      f.block(x,y,z+.316,.397,.312,.097,dark);
      f.block(x,y+.182,z+.042,.48,.053,.847,alloy);
      f.eye(x,y,z+.43,.135,0x295781,1);
      f.block(x,y+.108,z+.373,.059,.036,.027,sprint?amber:mint,5);
    });
  } else {
    for (const k of sides) f.block(x+k*.293,y,z,.052,.129,.13,bar);
    f.pitch(y,z,.285,()=>{
      f.block(x,y,z-.345,.352,.255,.059,shadow);
      f.block(x-.026,y+.021,z+.456,.031,.016,.008,0x9ccdee,1.32);
      for (const k of sides) f.block(x+k*.156,y-.17,z,.037,.044,.592,bar);
    });
    f.arm([x,y,z-.354],[x,y+.111,z-.516],.04,dark);
    f.arm([x,y+.111,z-.516],[x,y+.355,z-.158],.04,dark);
  }
}

function reader(f:Frame,x:number,z:number,detail:boolean) {
  const y=5.897;
  if (!detail) {
    f.block(x,6.311,z*.5,.257,.152,z+.44,bar);
    for (const k of sides) f.block(x+k*.385,6.162,z,.09,.297,.112,alloy);
    f.block(x,6.218,z,.878,.071,.138,shadow);
  }
  f.pitch(y,z,1.073,()=>{
    if (!detail) {
      f.block(x,y,z,1.228,.754,.28,edge);
      f.block(x,y,z+.14,1.141,.671,.081,shadow);
      f.block(x,y,z+.181,1.052,.578,.032,0x3e5275);
      f.block(x,y+.23,z+.204,.878,.039,.017,mint,3.72);
    } else {
      f.block(x,y,z-.148,1.121,.644,.051,bar);
      for (const k of sides) {
        f.block(x+k*.591,y,z+.141,.047,.603,.061,alloy);
        f.block(x+k*.483,y,z-.185,.07,.694,.037,shadow);
        for (const j of sides) f.block(x+k*.529,y+j*.29,z+.192,.043,.043,.029,edge);
      }
    }
  });
}

function readerBridge(f:Frame,half:number,z:number,detail:boolean) {
  const span=half+.812;
  if (!detail) {
    f.block(0,6.777,0,2*span+.43,.831,1.237,bar);
    f.block(0,7.316,0,2*span+.653,.293,1.793,alloy);
    f.block(0,7.57,0,2*span+.791,.223,1.946,blue);
    f.block(0,7.586,.981,2*span+.742,.071,.04,0xb4a7ff,2.12);
    f.block(0,6.419,-.667,2*span+.327,.117,.168,shadow);
    f.case(0,8.174,1.04,5.98,.883,.239,name);
  } else {
    // Walkway and folded drip edge behind the rack.
    f.block(0,7.406,-1.115,2*span+.197,.111,.719,shadow);
    f.block(0,7.699,0,2*span+.832,.05,1.989,edge);
    for (const h of [7.952,8.417]) f.block(0,h,-1.386,2*span,.054,.054,alloy);
    for (let j=-5;j<=5;j++) f.block(j*span/5,7.944,-1.386,.057,.981,.062,alloy);
    for (let j=-4;j<=4;j++) {
      f.block(j*span/4.5,6.82,-.637,.087,.77,.103,alloy);
      f.block(j*span/4.5,7.22,-1.047,.081,.283,.689,bar);
    }
    for (const x of [-2.29,0,2.29]) f.block(x,8.061,.874,.126,.893,.154,bar);
    f.block(0,8.633,1.041,6.062,.048,.287,alloy);
  }
  for (const k of sides) {
    const a=k*span,x=k*half*.5;
    reader(f,x,z,detail);
    camera(f,k*(half-.985),.517,false,detail);
    if (!detail) {
      f.block(a,3.635,0,.408,5.914,.785,alloy);
      f.block(a,5.984,0,.52,.844,1.039,bar);
      f.arm([a,5.732,0],[a-1.201*k,6.446,0],.228,bar);
      f.block(a,3.494,.417,.227,4.197,.079,blue);
      f.block(a,3.518,.459,.086,3.779,.036,0x9785ff,1.76);
      f.case(a,3.426,.532,.547,1.252,.189,passage);
      f.case(a,4.829,.56,.629,.628,.188,radio);
      f.block(x,6.838,.773,4.318,1.249,.387,dark);
      f.case(x,6.84,.989,4.064,1.093,.122,open);
      f.block(x,5.978,-.498,2.173,.194,.31,shadow);
      f.block(x,5.879,-.498,2.037,.047,.224,0xffe4ba,5.3);
      for (const j of sides) f.block(x+j*.783,6.196,-.495,.106,.339,.121,alloy);
    } else {
      f.block(a,1.008,0,.492,.562,.865,bar);
      f.block(a,1.313,0,.518,.075,.882,edge);
      f.block(a,3.612,-.421,.103,4.725,.101,shadow);
      for (const h of [1.852,3.431,4.924]) f.block(a,h,-.441,.184,.093,.114,alloy);
      f.block(x,7.444,1.095,4.352,.082,.386,bar);
      f.block(x,6.244,1.009,4.354,.069,.172,alloy);
      for (const j of sides) {
        f.block(x+j*2.107,6.841,1.004,.067,1.135,.131,bar);
        f.block(x+j*1.115,6.665,-.716,.296,.413,.15,shadow);
        for (let i=0;i<4;i++) f.block(x+j*1.115,6.565+i*.07,-.806,.203,.027,.045,bar);
      }
    }
  }
}

function streamer(f:Frame,k:number,a:number) {
  const w=.943,h=2.317;
  const location=(i:number,j:number):[number,number,number]=>{
    const d=.13+w*i/5,t=j/3;
    // Both hems wrap the rods. Only the free centre of the fabric bows.
    const bow=Math.sin(t*Math.PI);
    return [a+k*d,2.02+t*h,-d*.225/1.14+bow*(.13*Math.sin(i*1.78)-.048)];
  };
  for (const y of [2.02,2.02+h]) {
    f.arm([a,y,0],[a+k*1.14,y,-.225],.067,alloy);
  }
  const [x,y,u,v]=flag;
  for (let i=0;i<5;i++) for (let j=0;j<3;j++) {
    f.face(location(i,j),location(i+1,j),location(i+1,j+1),location(i,j+1),
      [x+u*i/5,y+v*(2-j)/3,u/5,v/3],true);
  }
}

function timer(f:Frame,half:number,z:number,detail:boolean) {
  const span=half+.812;
  if (!detail) {
    for (const y of [6.357,7.645]) for (const j of sides) {
      f.block(0,y,j*.272,2*span+.231,.135,.136,alloy);
    }
    for (let i=0;i<12;i++) {
      const x=span*(i/6-1);
      f.tube(x,i%2?6.357:7.645,x+span/6,i%2?7.645:6.357,.052,.052,bar,6,-.267);
    }
    f.case(0,7.012,.481,8.49,1.274,.265,start);
    f.case(0,8.105,.577,5.137,.749,.23,name);
    f.block(0,6.003,.299,3.154,.595,.432,dark);
    for (let j=-2;j<=2;j++) f.eye(j*.604,6.003,.611,.234,amber,3.18);
    for (const k of sides) {
      f.block(k*1.136,6.34,.255,.146,.301,.221,bar);
      f.block(k*1.876,7.942,.392,.12,.968,.214,alloy);
    }
  } else {
    f.block(0,8.497,.577,5.213,.052,.283,alloy);
    f.block(0,7.678,.528,8.59,.069,.37,edge);
    f.block(0,6.361,.504,8.575,.066,.304,bar);
    for (let j=-4;j<=4;j++) {
      const x=j*.944;
      f.block(x,6.994,.273,.097,1.301,.178,bar);
      for (const y of [6.36,7.643]) f.block(x,y,0,.09,.092,.653,bar);
    }
    for (let j=-2;j<=2;j++) {
      f.block(j*.604,6,.077,.493,.487,.241,bar);
      f.block(j*.604,6,-.074,.144,.156,.113,shadow);
      f.arm([j*.604,6,-.122],[j*.604+.118,6.354,-.274],.046,dark);
    }
  }
  for (const k of sides) {
    const a=k*span;
    camera(f,half*.5*k,z,true,detail);
    if (!detail) {
      for (const j of sides) f.block(a,4.218,j*.272,.178,7.082,.187,alloy);
      f.block(a,6.35,0,.331,.407,.833,bar);
      f.block(a,7.663,0,.319,.241,.789,bar);
      f.arm([a,5.719,-.265],[a-k*1.029,6.357,-.265],.151,alloy);
      f.block(a,3.635,.391,.34,4.627,.085,red);
      f.block(a,3.657,.448,.097,4.398,.037,amber,2.32);
      f.case(a,3.475,.512,.548,1.251,.175,timing);
      f.block(k*3.652,6.21,.205,1.572,.201,.355,shadow);
      f.block(k*3.652,6.105,.205,1.472,.053,.243,run,5.2);
      streamer(f,k,a);
    } else {
      for (let j=0;j<8;j++) {
        const h=.838+j*.676;
        f.arm([a,h,j%2?-.265:.265],[a,h+.676,j%2?.265:-.265],.069,bar);
      }
      for (const h of [1.113,2.024,4.334,5.693]) f.block(a,h,0,.257,.134,.757,bar);
      f.block(k*4.275,7.019,.512,.073,1.393,.286,alloy);
      f.block(k*4.319,7.012,.52,.065,1.269,.082,amber,2.48);
      for (const y of [6.357,7.645]) f.block(a-k*.716,y,0,.078,.079,.634,shadow);
    }
  }
}

export function buildRig(sprint:boolean,half:number,reach:number) {
  const frame=new Frame();
  const build=sprint?timer:readerBridge;
  for (const k of sides) seat(frame,k,half,false);
  build(frame,half,reach,false);
  const coarse=frame.indices.length;
  for (const k of sides) seat(frame,k,half,true);
  build(frame,half,reach,true);
  return frame.buffers(coarse);
}
