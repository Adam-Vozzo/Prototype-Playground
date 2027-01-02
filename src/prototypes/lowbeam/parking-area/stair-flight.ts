import { type Yard, type Point, sides, steel, paint, stone, rubber, lit, nickel } from '../freeway/waysides/joinery.ts';
import { plaza as a } from './plan.ts';
import { frame, web, zinc, seal, recess, plinth, rake, section, stud, warning, drain } from './stair-steel.ts';

const count=42,floor=.16,span=a.base-a.landing,run=span/count,rise=(a.top-floor)/count;
const grade=(x:number)=>floor+x*rise/run;
const pan=1.119,beam=1.12,rail=a.width-.02;
// The road frame bends the whole apron. A single 13 m chord misses its
// middle brackets by several centimetres. Break all stock on the posts.
const stations=Array.from({length:count/6},(_,i)=>(i+1)*6*run);

// Each folded pan straddles the smooth walking grade. The stair ends on
// the same half-pitch it starts on. A slip plate covers the top joint.
function tread(f:Yard,i:number){
  const x=(i-.5)*run,y=floor+i*rise-(i===count?.016:0);
  const end=i===count?span+.22:x+run,h=i===count?rise-.016:rise;
  const strip=(u:number,v:number,U:number,V:number,c:number,finish:number,d=pan)=>
    f.quad([u,v,-d],[u,v,d],[U,V,d],[U,V,-d],c,finish);
  const tile=[0x888885,0x858785,0x8a8984,0x848584][(i*7+Math.floor(i/5))%4];
  const safety=i===1||i===count||i%7===0;
  const edge=safety?0xe2ac45:0xb3bab5;
  if(!f.fine){
    strip(x,y-h,x,y-.029,0x697777,paint);
    strip(x,y-.029,x+.025,y,edge,steel);
    strip(x+.025,y,end,y,tile,stone);
    return;
  }

  // The return below the nosing shades the riser. The back and bottom
  // faces form a second, narrower zigzag visible between the stringers.
  strip(x,y-h-.001,x,y-h+.011,0x46585a,rubber);
  strip(x,y-h+.011,x,y-.038,i%11===3?0x808783:0x748180,paint);
  strip(x,y-.038,x-.016,y-.038,recess,steel);
  strip(x-.016,y-.038,x-.016,y-.009,edge,safety?paint:steel);
  strip(x-.016,y-.009,x-.006,y,zinc,steel);
  strip(x-.006,y,x+.015,y,edge,safety?paint:steel);
  strip(x+.015,y,x+.086,y,0x36454a,rubber);
  strip(x+.086,y,x+.097,y,zinc,steel);
  strip(x+.097,y,end-.014,y,tile,stone);
  strip(end-.014,y,end,y,seal,rubber);
  strip(x+.026,Math.max(floor,y-h-.066),x+.026,y-.107,recess,paint);
  strip(x+.026,y-.107,x+.026,y-.086,web,steel);
  strip(x+.026,y-.086,x+.065,y-.086,frame,steel);
  strip(x+.065,y-.086,x+.065,y-.066,web,steel);
  strip(x+.065,y-.066,end+.026,y-.066,0x445e61,steel);
  // Replaceable four-piece abrasive strips, a rolled front edge and
  // narrow wet joints at the back of each tile.
  for(let j=0;j<4;j++){
    const z=(j-1.5)*pan/2,d=pan/2-.022;
    for(const u of [.027,.052,.077]){
      f.quad([x+u-.006,y+.001,z-d/2],[x+u,y+.005,z-d/2],
        [x+u,y+.005,z+d/2],[x+u-.006,y+.001,z+d/2],safety?edge:0x697471,safety?paint:rubber);
      f.quad([x+u,y+.005,z-d/2],[x+u+.006,y+.001,z-d/2],
        [x+u+.006,y+.001,z+d/2],[x+u,y+.005,z+d/2],seal,rubber);
    }
    if(j===3)break;
    const joint=z+pan/4,wear=Math.sin(71*i+12*j);
    f.quad([x+.015,y+.002,joint-.005],[end-.014,y+.002,joint-.005],
      [end-.014,y+.002,joint+.005],[x+.015,y+.002,joint+.005],seal,rubber);
    if(wear<-.32)continue;
    const L=.027+.081*wear,W=.007+.014*wear;
    f.quad([x-.001,y-.039,joint-W],[x-.001,y-.039,joint+W],
      [x-.001,y-.039-L,joint+.004],[x-.001,y-.041-L,joint-.003],0x5e706f,paint);
  }
  for(const k of sides){
    const z=k*(pan-.009);
    f.quad([x-.002,y-h,z],[x-.002,y-h,z-k*.083],
      [x-.002,y-.041,z-k*.027],[x-.002,y-.041,z],0x495857,paint);
    f.quad([x+.096,y+.001,z],[end,y+.001,z],[end,y+.001,z-k*.068],
      [x+.096,y+.001,z-k*.041],0x606a67,stone);
  }
}

// The existing kerb lantern is centred 950 mm along the first bay. Its
// shoe stays outside the web. Only the outrigger and guard jog around it.
function guardZ(x:number,k:number){
  const cut=k<0?0:.159*Math.max(0,Math.min(1,(x-.155)/.48,(1.76-x)/.48));
  return k*(rail-cut);
}

function stringer(f:Yard,k:number){
  const heel=.34*run/rise;
  const points=[0,heel,1.35,...stations];
  for(let i=1;i<points.length;i++){
    const u=points[i-1],v=points[i];
    const low=Math.max(floor,grade(u)-.34),high=Math.max(floor,grade(v)-.34);
    const z=k*beam,d=.028;
    // Starter end is cropped flat onto the sill instead of piercing the plaza.
    for(const side of sides){
      const Z=z+d*side/2;
      f.quad([u,low,Z],[v,high,Z],[v,grade(v)+.152,Z],[u,grade(u)+.152,Z],web,paint);
    }
    if(!f.fine||!u)f.quad([u,low,z-d/2],[v,high,z-d/2],[v,high,z+d/2],[u,low,z+d/2],recess,steel);
    if(!u)f.block(.003,.234,z,.022,.155,d+.023,frame,paint);
    if(i===points.length-1){
      const top=grade(v)+.116,bottom=high+(f.fine?.034:0);
      f.quad([v,bottom,z-d/2],[v,bottom,z+d/2],[v,top,z+d/2],[v,top,z-d/2],web,paint);
    }
    if(f.fine&&u>=1.35){
      const caps=u===1.35?'start':i===points.length-1?'finish':'none';
      rake(f,u,low,v,high,z,.034,.217,frame,steel,caps);
    }
  }
  if(f.fine){
    // Reduced-width starter flange beside the mast shoe. Cap the step
    // in section and the exposed end of the full-width bottom flange.
    rake(f,heel,floor,1.35,grade(1.35)-.34,k*1.086,.034,.098,frame,steel,'start');
    for(const x of stations){
      f.block(x,grade(x)-.085,k*1.203,.026,.46,.145,frame,paint);
    }
    // A bolted cover plate straddles the joint between the two fabricated runs.
    const x=span/2;
    rake(f,x-.279,grade(x-.279)-.278,x+.279,grade(x+.279)-.278,k*1.15,.384,.035,frame,steel,'both');
    for(const dx of [-.21,-.106,.106,.21])for(const dy of [-.21,-.086,.038]){
      stud(f,x+dx,grade(x+dx)+dy,k*1.1675,k,.026);
    }
  }
  f.block(.182,.206,k*1.108,.53,.094,.238,0x777e7a,stone);
  // The guard has a raked kick plate and a folded top flange. They share
  // a single edge even where the first panel steps in around the pole.
  const breaks=k<0?[0,...stations]:[0,.155,.635,1.28,1.76,...stations];
  for(let i=1;i<breaks.length;i++){
    const caps=i===1?'start':i===breaks.length-1?'finish':'none';
    const rib=(y:number,h:number,w:number,col:number,faces?:number[],inside?:number)=>{
      const edge=(x:number):Point[]=>{
        const z=guardZ(x,k),low=grade(x)+y;
        const a=inside===undefined?z-k*w/2:k*inside,b=z+k*w/2;
        return [[x,low,a],[x,low,b],[x,low+h,b],[x,low+h,a]];
      };
      section(f,edge(breaks[i-1]),edge(breaks[i]),col,paint,caps,faces);
    };
    rib(.116,.043,.058,frame,undefined,1.087);
    rib(.159,.214,.019,0x779796,[1,3]);
    rib(.373,.026,.043,frame);
    rib(1.109,f.fine?.055:.065,.076,frame,f.fine?[0,1,3]:undefined);
    if(f.fine)rib(1.164,.014,.083,zinc);
  }
}

function handrail(f:Yard,k:number){
  const z=k*1.067;
  const heights=f.fine?[.653,.915]:[.915];
  for(const h of heights){
    // Short straight transitions at the bottom and top, tight-radius
    // returns down into the end sockets. Keep the entire grip inboard.
    const start=floor+h,end=a.top+h,r=h>.7?.023:.0185;
    const line:Point[]=[];
    if(f.fine){
      line.push([-.315,start-.127,z]);
      for(let i=0;i<=5;i++){
        const t=i*Math.PI/10;
        line.push([-.245-.07*Math.cos(t),start-.07+.07*Math.sin(t),z]);
      }
    }
    line.push([-.049,start,z],[.044,grade(.044)+h,z]);
    for(const x of stations.slice(0,-1))line.push([x,grade(x)+h,z]);
    line.push([span-.044,grade(span-.044)+h,z],[span+.049,end,z]);
    if(f.fine){
      for(let i=0;i<=5;i++){
        const t=i*Math.PI/10;
        line.push([span+.161+.07*Math.sin(t),end-.07+.07*Math.cos(t),z]);
      }
      line.push([span+.231,end-.126,z]);
      for(const [x,y] of [[-.315,start],[span+.231,end]])
        f.pipe([[x,y-.115,z],[x,y-.134,z]],r+.002,seal,rubber,1,8);
    }
    f.pipe(line,r,nickel,steel,1,f.fine?10:6);
  }
  for(let i=0;i<=count;i+=6){
    const x=i*run,y=grade(x),Z=guardZ(x,k);
    f.block(x,y+.629,Z,.071,1.01,.062,frame,paint);
    f.block(x,y+.35,k*(a.width-.035),.26,.053,.015,0xffdc93,lit);
    if(!f.fine)continue;
    f.block(x,y+.229,Z,.123,.202,.083,web,steel);
    f.block(x,y+.364,k*1.328,.301,.099,.047,recess,steel);
    f.block(x,y+.408,k*1.306,.307,.018,.085,zinc,steel);
    for(const h of heights){
      // The short transition bends lift and drop the first and last
      // sockets by 13 mm relative to the straight flight.
      const grip=y+h+(i===0?.013:i===count?-.013:0);
      f.pipe([[x,y+h-.066,Z],[x,y+h-.066,z+k*.042],[x,y+h-.056,z+k*.01],
        [x,y+h-.034,z],[x,grip-.004,z]],.0134,zinc,steel,1,6);
      f.block(x,y+h-.066,Z-k*.033,.068,.087,.023,web,steel);
    }
    for(const u of [-.037,.037])stud(f,x+u,y+.207,Z+k*.0415,k,.016);
  }
  if(!f.fine)return;
  // Upright pickets are cut on the actual incline, seated between both
  // channels. No isolated spikes projecting over the upper landing.
  for(let i=1;i<count*2;i++){
    if(i%12===0)continue;
    const x=i*run/2;
    rake(f,x-.011,grade(x-.011)+.393,x+.011,grade(x+.011)+.393,guardZ(x,k),.72,.023,0x91a6a4,paint,'both');
  }
}

function trestle(f:Yard){
  const x=span/2,h=grade(x)-.34;
  plinth(f,x,0,floor,.819,.812,.489);
  f.pipe([[x,.542,0],[x,h-.33,0]],.204,web,paint,1,f.fine?16:8);
  // One crosshead under both bottom flanges, with the cap cut on the pitch.
  rake(f,x-.236,grade(x-.236)-.715,x+.236,grade(x+.236)-.715,0,.376,2.49,web,paint,'both');
  for(const k of sides){
    f.pipe([[x,h-1.325,0],[x,h-.356,k*1.051]],.103,frame,steel,1,f.fine?8:6);
    if(!f.fine)continue;
    rake(f,x-.234,grade(x-.234)-.736,x+.234,grade(x+.234)-.736,k*1.071,.042,.421,frame,steel,'both');
    f.block(x,.731,k*.197,.025,.364,.077,frame,steel);
    f.block(x+k*.197,.731,0,.077,.364,.025,frame,steel);
  }
  f.pipe([[x,h-.57,0],[x,h-.334,0]],.258,recess,steel,1,8);
  if(!f.fine)return;
  // Knee rakers pick up the next floor beam, leaving the view beneath open.
  const X=x+1.435,Y=grade(X)-.34;
  rake(f,X-.086,grade(X-.086)-.551,X+.086,grade(X+.086)-.551,0,.215,2.403,web,steel,'both');
  for(const k of sides)f.pipe([[x,h-1.169,0],[X,Y-.161,k*.851]],.062,zinc,steel,1,8);
  for(const i of [6,12,18,30,36,41]){
    const u=run*i;
    rake(f,u-.043,grade(u-.043)-.309,u+.043,grade(u+.043)-.309,0,.141,2.249,web,paint,'both');
  }
}

export function flight(f:Yard){
  f.set(-a.base,0,a.stairs,0,()=>{
    warning(f,-.54,floor,0);
    drain(f,-.194,floor,0,2.029);
    f.block(.063,floor+.004,0,.192,.016,pan*2,0x7e8583,stone);
    for(let i=1;i<=count;i++)tread(f,i);
    for(const k of sides){
      stringer(f,k);
      handrail(f,k);
    }
    trestle(f);
  });
}
