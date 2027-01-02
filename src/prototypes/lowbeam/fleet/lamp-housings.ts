import { coat, end, side, sides, unit, type Finish, type Panels, type Point } from './mesh';
import { cheek, edgeHeight, faceAt, flankAt, foldQ, span } from './coachwork';
import { lerp, pressing, sheet, type Die } from './press';
import { valance, frontPlate, rearPlinth } from './valance';
import type { Shape } from './dimensions';

// A separate reflector and gasket for every chamber. Each cover has a full
// [0,1] optical field, even where it turns around the corner of the wing.
function chamber(m:Panels,base:Die,out:Point,w:number,h:number,finish:Finish,
                 x0:number,x1:number,y0:number,y1:number,cols:number,light=false) {
  const width=w*Math.abs(x1-x0),height=h*(y1-y0);
  const lens:Die=(u,v,d)=>{
    const bulge=(light?.006:.003)*4*v*(1-v);
    return base(lerp(x0,x1,u),lerp(y0,y1,v),.016+d+bulge);
  };
  const radius=Math.min(light?.025:.016,.36*height,.30*width);
  const lip=Math.min(.005,height*.088,width*.073);
  pressing(m,lens,out,width,height,radius,[
    [0,0,light?coat.iron:coat.seal],[lip,.003,light?coat.bright:finish===coat.turn?coat.plastic:coat.reflector],
    [lip*1.6,.006,finish],
  ],cols,light?3:2,2);
}

function emblem(m:Panels,at:Die) {
  // Two offset, folded fins. This stamp belongs to the commuter family.
  for(const k of sides){
    const p=(u:number,v:number,d:number)=>at(.5+k*u,v,d);
    const a=p(0,.328,.033),b=p(.073,.429,.027),c=p(.033,.616,.027),d=p(0,.675,.033);
    m.patch(a,b,c,d,coat.bright,end(-1));
    m.patch(p(.008,.422,.035),p(.05,.463,.031),p(.024,.54,.032),p(.008,.563,.035),coat.gunmetal,end(-1));
  }
}

function grille(m:Panels,s:Shape,half:number,y:number) {
  const taxi=s.kind===2,truck=s.kind===5,van=s.kind===4;
  const bright=taxi||s.kind===1||truck;
  const estate=s.kind===3,liftback=s.kind===0;
  const h=[.102,.157,.223,.174,.244,.354][s.kind];
  const shift=truck?.09:van?.036:taxi?-.013:0;
  const w=2*(half-.019);
  const at:Die=(u,v,d)=>{
    const taper=taxi||truck?.009:estate?.107:liftback?.078:.054;
    return faceAt(s,-1,(u-.5)*(w+taper*(.46-v)),y+shift+h*(.5-v),d);
  };
  pressing(m,at,end(-1),w,h,.027,[
    [0,.001,coat.seal],[.006,.016,bright?coat.bright:coat.lip],
    [.012,.019,coat.gunmetal],[.018,.007,coat.void],
  ],8,3,3);
  if(taxi){
    for(let i=-7;i<=7;i++){
      sheet(m,(u,v)=>at(.5+i*.058+.012*u,.105+.796*v,.020-.004*u),end(-1),coat.satin,1,3);
    }
  }else if(estate){
    // A small inset diamond mesh on the touring car. Finish the openings
    // before the painted edge so the chrome return has a clean silhouette.
    for(const dir of sides)for(let j=0;j<12;j++){
      sheet(m,(u,v)=>at(.093+j*.074+(v-.5)*dir*.102+u*.009,.132+.736*v,.012+dir*.001),
        end(-1),coat.gunmetal,1,3);
    }
    sheet(m,(u,v)=>at(.035+.93*u,.444+.10*v,.021-.003*v),end(-1),coat.satin,9,1);
  }else{
    const bars=truck?5:van?4:liftback?1:3;
    for(let i=1;i<=bars;i++){
      const v=i/(bars+1);
      const width=liftback?.018:.010;
      sheet(m,(u,t)=>at(.038+.924*u,v+(t-.5)*width/h,.021-.005*t),end(-1),bright?coat.satin:coat.iron,8,1);
    }
    for(const k of sides)sheet(m,(u,v)=>at(.5+k*.289+u*.008,.13+v*.74,.012),end(-1),coat.plastic,1,3);
  }
  emblem(m,at);
}

function bonnetFold(m:Panels,s:Shape,y:number,h:number) {
  const limit=foldQ(s),taxi=s.kind===2;
  const shoulder=(u:number)=>y+h*.5+.009+(taxi?.021*(1-u*u):s.kind===3?.017+.010*u:.029*u);
  for(const k of sides) {
    sheet(m,(u,v)=>faceAt(s,-1,k*limit*u,shoulder(u)+.005*v,.005),end(-1),coat.seal,9,1);
    sheet(m,(u,v)=>{
      const q=k*(limit+.007*u);
      const top=edgeHeight(s,-1,q);
      return faceAt(s,-1,q,lerp(shoulder(1),top,v),.005*(1-v*v));
    },end(-1),coat.seal,1,7);
  }
}

function headlamps(m:Panels,s:Shape) {
  const taxi=s.kind===2,truck=s.kind===5,van=s.kind===4;
  const y=truck?.868:van?.718:s.nose-.137;
  const h=truck?.209:van?.201:taxi?.158:s.kind===0?.137:.154;
  const inner=[.313,.334,.399,.340,.371,.475][s.kind];
  const finish=span(s)-.016;
  const split=(cheek(s)+.067-inner)/(finish-inner);
  const w=finish-inner;
  for(const k of sides) {
    const at:Die=(u,v,d)=>{
      const taper=[.066,.027,.009,.085,.022,.008][s.kind];
      const q=lerp(inner+(.5-v)*taper,finish-.011*v,u);
      const rise=[.033,.017,.004,.042,.012,.004][s.kind];
      const py=y+rise*u+h*(.5-v)*(1-(s.kind===0?.416:.26)*u**4);
      return faceAt(s,-1,k*q,py,d);
    };
    pressing(m,at,unit(k*.6,0,-1),w,h,.032,[
      [0,.002,coat.recess],[.005,.012,coat.seal],[.012,.015,coat.void],
    ],11,3,3);
    // The optical shader expects the high beam inboard on both sides.
    const a=.019,b=split-.007;
    chamber(m,at,unit(k*.17,0,-1),w,h,coat.head,k>0?b:a,k>0?a:b,.063,.937,6,true);
    chamber(m,at,unit(k*.88,0,-.69),w,h,coat.turn,split+.004,.983,.068,.931,6);
    const y0=truck?1.085:van?.90:.743;
    const z0=s.axles[0]+s.radius*(truck?.56:.748);
    const repeater:Die=(u,v,d)=>flankAt(s,k,z0+(u-.5)*.098,y0+.035*(.5-v),d);
    pressing(m,repeater,side(k),.098,.035,.017,[
      [0,.001,coat.seal],[.003,.008,coat.gunmetal],[.006,.011,coat.turn],
    ],2,2,2);
  }
  grille(m,s,inner,y);
  if(s.kind<4)bonnetFold(m,s,y,h);
}

function tailPanel(m:Panels,s:Shape) {
  const estate=s.kind===3,van=s.kind===4,tall=estate||van;
  const y=[.685,.707,.711,.715,.740][s.kind];
  const h=[.193,.166,.187,.334,.376][s.kind];
  const inner=[.378,.299,.333,.647,.703][s.kind];
  const w=span(s)-.017-inner;
  const surround=s.kind===0?coat.plastic:coat.recess;
  if(!tall){
    const plateEdge:Die=(u,v,d)=>faceAt(s,1,(u-.5)*(2*inner+.032),y+(.5-v)*(h+.018),d);
    pressing(m,plateEdge,end(1),2*inner,h+.018,.024,[
      [0,.001,coat.seal],[.007,.008,surround],
    ],10,5,2);
    const trim:Die=(u,v,d)=>faceAt(s,1,(u-.5)*1.44,y+h*.5+.014+.015*(.5-v),d);
    sheet(m,(u,v)=>trim(u,v,.012+.006*v),end(1),s.kind===0?coat.seal:coat.satin,12,1);
  }else {
    const lip:Die=(u,v,d)=>faceAt(s,1,(u-.5)*(inner*2-.046),y+.123+.017*(.5-v),d);
    sheet(m,(u,v)=>lip(u,v,.009+.006*v),end(1),van?coat.seal:coat.satin,14,1);
    sheet(m,(u,v)=>faceAt(s,1,(u-.5)*1.186,.547+.005*v,.004),end(1),coat.seal,14,1);
  }
  rearPlinth(m,s);
  for(const k of sides){
    const at:Die=(u,v,d)=>{
      const q=inner+u*w+(1-u)*(.5-v)*(tall?.018:-.031);
      return faceAt(s,1,k*q,y+.008*u+h*(.5-v)*(1-.117*u*u),d);
    };
    const out=unit(k*.61,0,1);
    pressing(m,at,out,w,h,tall?.043:.029,[
      [0,.002,coat.recess],[.005,.010,coat.seal],[.013,.014,coat.void],
    ],10,4,3);
    const cell=(a:number,b:number,c:number,d:number,f:Finish)=>{
      const angle=.5*(a+b);
      const normal=unit(k*(tall?.3+angle:.1+angle*angle),0,1.08-angle*angle);
      chamber(m,at,normal,w,h,f,a,b,c,d,Math.max(2,Math.round((b-a)*10)));
    };
    if(tall){
      cell(.035,.965,.033,.223,coat.tail);
      cell(.035,.965,.229,.424,coat.turn);
      cell(.035,.965,.434,.729,coat.tail);
      cell(.035,.965,.741,.968,coat.clear);
    }else if(s.kind===0){
      cell(.018,.577,.047,.564,coat.tail);
      cell(.582,.983,.047,.564,coat.marker);
      cell(.018,.210,.577,.948,coat.clear);
      cell(.217,.492,.577,.948,coat.tail);
      cell(.499,.983,.577,.948,coat.turn);
    }else{
      cell(.017,.143,.075,.917,coat.clear);
      cell(.15,.421,.063,.662,coat.tail);
      cell(.426,.701,.063,.662,coat.tail);
      cell(.15,.701,.675,.927,s.kind===2?coat.tail:coat.marker);
      cell(.709,.984,.061,.937,coat.turn);
    }
    // Edge of the opening for a lifting tailgate or a notched boot lid.
    const pos=tall?inner-.018:s.kind===0?inner+.568*w:foldQ(s);
    const cut:Die=(u,v,d)=>{
      const q=k*(pos+.006*u);
      const base=tall?.548:y+h*.50+.016;
      return faceAt(s,1,q,lerp(base,edgeHeight(s,1,q),v),d*(1-v**8));
    };
    sheet(m,(u,v)=>cut(u,v,.007),end(1),coat.seal,1,12);
  }
}

export function lampHousings(m:Panels,s:Shape) {
  valance(m,s,-1);
  headlamps(m,s);
  frontPlate(m,s);
  if(s.kind<5){
    valance(m,s,1);
    tailPanel(m,s);
  }
}
