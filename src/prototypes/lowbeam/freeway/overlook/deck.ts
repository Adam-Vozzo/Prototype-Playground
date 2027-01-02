import { type Kit,both,enamel,metal,stone,glow,rubber,tyre } from '../stations/stock.ts';
import { roofLights } from '../surface/plan.ts';
import { alloy,asphalt,back,blue,cast,cool,end,front,head,iron,ivory,mid,orange,piers,rows,top,turquoise,warm } from './layout.ts';
import { fascia,level,parking,quay } from './print.ts';

const span=end-.16;
const width=front-back-.12;

// Short sections follow the survey instead of cutting across the bend.
// Share the upper and lower edges between consecutive pours. Only the
// actual ends are capped, so there are no duplicate faces at the joints.
function slab(f:Kit,detail:boolean){
  const near=mid+width/2,far=mid-width/2;
  const below=4.86;
  for(let j=0;j<16;j++){
    const a=span*(j/8-1),b=span*((j+1)/8-1),x=(a+b)*.5;
    if(!detail){
      f.quad([a,top,far],[a,top,near],[b,top,near],[b,top,far],0x55575a,asphalt);
      f.quad([a,below,far],[a,below,near],[b,below,near],[b,below,far],0xadaeaa,stone);
    }
    for(const s of both){
      const edge=s>0?near:far,z=edge-s*.201;
      // The steel rail terminates in the jamb. Extending it to the slab
      // edge would leave a bare steel end poking through the warning tape.
      const left=Math.max(a,piers[0]),right=Math.min(b,piers[piers.length-1]);
      const rail=(left+right)/2,run=right-left;
      const doorway=s<0&&x>=5&&x<7.63;
      if(!detail){
        f.quad([a,top,edge],[a,below,edge],[b,below,edge],[b,top,edge],cast,stone);
        f.block(x,4.624,z,b-a,.478,.363,blue);
        f.block(x,4.417,z+s*.191,b-a,.067,.054,turquoise);
        f.block(x,4.747,z+s*.195,b-a,.053,.051,0x62c3bc,glow);
        if(doorway||(s<0&&Math.abs(x)<5))continue; // The ticket wall fills this bay.
        // Keep a low, continuous bumper between bays. Through traffic
        // stays visible over the rail from a seated driver's eye.
        f.block(rail,.162,z,run,.347,.338,cast,stone);
        f.block(rail,.374,z,run,.08,.361,iron,metal);
        f.block(rail,.686,z,run,.154,.187,alloy,metal);
      }else{
        f.block(x,4.87,z+s*.181,b-a,.058,.079,alloy,metal);
        f.block(a+.014,4.624,z+s*.201,.026,.317,.052,iron,metal);
        if(doorway||(s<0&&Math.abs(x)<5))continue;
        f.block(rail,.69,z-s*.107,run,.049,.046,iron,metal);
        f.block(rail,.226,z-s*.179,run-.038,.071,.017,j%4===1?orange:ivory);
        const t=j%4===2?0xff9933:0xe9dcb3;
        f.block(x,.523,z,.092,.42,.093,iron,metal);
        f.block(x,.698,z-s*.127,.231,.125,.055,rubber,tyre);
        f.block(x,.702,z-s*.162,.157,.061,.026,t,glow);
      }
    }
  }
  for(const s of both)if(!detail){
    const x=s*span;
    f.quad([x,below,far],[x,below,near],[x,top,near],[x,top,far],cast,stone);
  }
}

// A heel plate and two folded flanges carry each transverse girder.
// The lowest flange stays above the swept height even at a portal.
function bent(f:Kit,x:number,detail:boolean){
  const low=head+.062;
  if(!detail){
    f.block(x,(low+4.86)*.5,mid,.166,4.86-low,width-.23,0x5a6a70,metal);
    f.block(x,low+.033,mid,.438,.066,width-.276,iron,metal);
    f.block(x,4.808,mid,.482,.104,width-.236,iron,metal);
  }
  for(const [i,z] of rows.entries()){
    const inwards=i?-1:1;
    if(!detail){
      f.slab(x,.187,z,.775,.395,.464,.069,iron,stone);
      f.slab(x,2.319,z,.57,3.93,.369,.058,0xb6b5a7,stone);
      f.slab(x,.898,z,.626,1.054,.412,.067,turquoise);
      f.slab(x,1.518,z,.609,.191,.398,.058,orange);
      f.slab(x,1.678,z,.587,.088,.383,.054,ivory);
      f.slab(x,4.156,z,.73,.246,.438,.062,0x697276,metal);
      f.block(x,4.286,z,.736,.08,.434,iron,metal);
      for(const s of both)f.set(x,0,z,s===1?0:Math.PI,()=>{
        f.panel(0,2.925,.207,.52,.316,.036,level,.45,blue);
      });
    }else{
      for(const side of both){
        // Diagonal reflectors follow the chamfered corners of the guard.
        f.set(x,0,z,side*Math.PI/2,()=>{
          f.block(0,.928,.32,.255,.898,.023,0x2c3136,tyre);
          for(let j=0;j<4;j++){
            const y=.503+j*.19;
            f.quad([-.118,y,.334],[.118,y+.143,.334],[.118,y+.234,.334],[-.118,y+.091,.334],orange,enamel);
          }
          f.block(0,2.51,.291,.198,.454,.032,blue);
          f.block(0,2.578,.316,.102,.254,.024,0x9affdc,glow);
        });
      }
      // The downpipe sits beside the pier rather than crossing the web.
      const a=x+(x<0?1:-1)*.38;
      f.pipe([[a,.071,z],[a,4.406,z]],.05,iron,metal,1,10);
      for(const y of [.326,1.211,3.77,4.24])f.block(a+(x-a)*.046,y,z,.194,.079,.128,alloy,metal);
      f.block(x,3.954,z+.195*inwards,.391,.158,.033,iron,metal);
      for(const sign of both)f.block(x+sign*.141,3.949,z+.219*inwards,.052,.054,.032,alloy,metal);
    }
  }
  if(detail){
    f.pipe([[x-.131,4.658,mid],[x+.131,4.658,mid]],.101,iron);
    for(const side of both){
      const z=mid+side*3.83;
      const bus=side===1?roofLights.inner+.55:roofLights.outer-.55;
      f.block(x,4.726,bus,.236,.163,.337,iron,metal);
      // Stiffeners stand between the flanges, including on the inner face.
      for(const t of [-.21,0,.21])f.block(x,4.552,z+t,.397,.41,.029,0x7c898d,metal);
      f.block(x,low-.006,z,.374,.021,.749,orange);
    }
  }
}

function strips(f:Kit,detail:boolean){
  const {inner,outer,reach,pitch,height:h}=roofLights;
  for(const z of [outer,inner]){
    const lamp=z===inner?cool:warm;
    for(let x=-reach;x<=reach;x+=pitch){
      if(!detail){
        f.slab(x,h+.111,z,1.975,.151,.47,.063,iron,metal);
        f.block(x,h+.024,z,1.768,.048,.33,lamp,glow);
      }else{
        for(const s of both){
          f.block(x+s*.721,h+.24,z,.109,.122,.176,iron,metal);
          f.block(x+s*.921,h+.044,z,.063,.071,.396,alloy,metal);
          f.block(x,h+.052,z+s*.193,1.796,.075,.039,alloy,metal);
        }
        f.block(x,h-.002,z,1.789,.019,.027,iron,metal);
      }
    }
    for(let j=-4;j<4;j++){
      const x=(j+.5)*pitch,bus=z+(z===inner?.55:-.55);
      if(!detail)f.block(x,4.783,bus,pitch,.154,.244,0x737e81,metal);
      else{
        f.block(x,4.702,bus,pitch,.027,.278,iron,metal);
        f.pipe([[x,4.748,bus],[x,4.748,z]],.036,iron);
        for(const k of both)f.block(x+k*1.77,4.773,bus,.065,.197,.296,alloy,metal);
      }
    }
  }
  // A sprinkler main with collars at the beams sits above the clear envelope.
  for(let j=-4;j<4;j++){
    const x=j*5;
    if(!detail)f.pipe([[x,4.658,mid],[x+5,4.658,mid]],.065,0xb55535);
    else{
      f.pipe([[x+.39,4.658,mid],[x+.514,4.658,mid]],.084,0x813c2f);
      f.block(x+2.5,4.767,mid,.058,.195,.079,iron,metal);
      f.pipe([[x+2.451,4.658,mid],[x+2.549,4.658,mid]],.079,alloy);
    }
  }
}

function portal(f:Kit,side:number,detail:boolean){
  f.set(side*(end-.014),0,mid,side*Math.PI/2,()=>{
    if(!detail){
      f.block(0,4.85,-.213,8.94,1.113,.196,blue);
      f.panel(0,4.85,0,8.286,1.034,.149,fascia,.752,iron);
      f.block(0,5.413,-.156,8.954,.064,.27,alloy,metal);
      f.block(0,4.294,-.15,8.911,.046,.234,orange);
    }else for(const k of both){
      f.block(k*4.289,4.852,-.113,.104,1.011,.102,alloy,metal);
      for(const y of [4.454,5.247])f.block(k*4.29,y,-.048,.052,.056,.041,iron,metal);
      f.block(k*3.887,4.323,-.265,.454,.086,.235,iron,metal);
    }
  });
  // A real second face on each lantern keeps the P readable in the mirror.
  f.set(side*(end-1.28),top,back+1.494,side*Math.PI/2,()=>{
    if(!detail){
      f.slab(0,.122,0,1.562,.244,.791,.115,cast,stone);
      f.slab(0,2.815,0,1.982,2.715,.432,.089,blue);
      f.slab(0,4.196,0,2.006,.088,.492,.081,alloy,metal);
      for(const k of both){
        f.block(.509*k,.872,0,.151,1.379,.194,iron,metal);
        f.set(0,0,0,k>0?0:Math.PI,()=>f.panel(0,2.822,.236,1.783,2.54,.029,parking,.891,iron));
      }
    }else for(const k of both){
      f.block(.509*k,.29,0,.353,.111,.353,iron,metal);
      f.block(.509*k,1.209,0,.172,.162,.207,orange);
      f.block(.995*k,2.798,0,.022,2.489,.132,turquoise,glow);
    }
  });
}

export function deck(f:Kit,detail:boolean){
  slab(f,detail);
  for(const x of piers)bent(f,x,detail);
  strips(f,detail);
  for(const k of both)portal(f,k,detail);
  if(!detail)for(const s of both){
    const z=s>0?front-.041:back+.041;
    f.set(0,0,z,s>0?0:Math.PI,()=>f.panel(0,4.831,0,5.683,.726,.131,quay,.77,blue));
  }
}
