import { Brush, pixel } from './ink.ts';
import { clamp, random, TAU } from './world.ts';

export type Vista='bloom'|'harbour'|'ice'|'glow'|'echo'|'night';
export const W=512,H=288,SHORE=143;
type Rand=()=>number;
const {floor,round,sin,cos}=Math;
const colors={
  bloom:  ['#564c99','#e48196','#ffe495','#fffbd2','#f39d5b','#c37a84','#945685','#653563','#343451','#4a6255','#93a358','#ecd472','#f56876'],
  night:  ['#192042','#4f4d92','#e39eb8','#fff6cb','#8c83c8','#63538d','#473f75','#303060','#1e2448','#256070','#61a38b','#c3d8a1','#f27fb7'],
  harbour:['#156c96','#7ec7ce','#ffdf9c','#ffffd3','#f3bf87','#82989a','#577991','#375177','#233c58','#356c5f','#79a966','#e7df8b','#fe8166'],
  ice:    ['#224877','#63bcbf','#ffedc7','#fffde2','#9ecec6','#799eb9','#536499','#35447b','#21204b','#477bb3','#96c4e1','#ecfff4','#f87f7d'],
  glow:   ['#201838','#49286b','#ef8994','#fff4b3','#9e5580','#8b4b85','#52386e','#392051','#211634','#444375','#9c6c9c','#ffc876','#ff7956'],
  echo:   ['#271a53','#935991','#ecd0cc','#fff6dc','#ba7fa9','#866595','#615585','#373061','#232142','#545083','#8f8ac1','#f2b979','#c2ebff'],
};
export const palette=(v:Vista)=>colors[v];
function blend(a:string,b:string,t:number){
  const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
  const n=(s:number)=>round(((x>>s)&255)*(1-t)+((y>>s)&255)*t);
  return '#'+((n(16)<<16)|(n(8)<<8)|n(0)).toString(16).padStart(6,'0');
}
function mix(a:number,b:number,t:number){
  const q=1-t;
  return (0xff000000|(((a>>16&255)*q+(b>>16&255)*t)<<16)|
    (((a>>8&255)*q+(b>>8&255)*t)<<8)|((a&255)*q+(b&255)*t))>>>0;
}

function sky(b:Brush,v:Vista,r:Rand) {
  const p=palette(v),dark=v==='glow'||v==='night'||v==='echo';
  const x0=210,y0=dark?72:88,rad=v==='ice'?24:dark?23:29;
  const sun=pixel(p[3]);
  for(let y=0;y<SHORE;y++){
    const t=Math.round(y*49/SHORE)/49;
    const sky=t<.5?blend(p[0],p[1],t*2):blend(p[1],p[2],2*t-1);
    const ink=pixel(sky);
    for(let x=0;x<W;x++){
      const d=Math.hypot(x-x0,(y-y0)*1.12);
      const glow=Math.max(0,1-d/164);
      const amount=Math.round((glow*glow*(dark?.35:.79))*48)/48;
      b.data[y*W+x]=mix(ink,sun,amount);
    }
  }
  if(v==='ice'){
    // Two torn ribbons crossing the sky well above the peaks.
    for(let wave=0;wave<2;wave++)for(let x=0;x<W;x++){
      const y=round(17+wave*15+18*sin(.031*x+wave)+7*cos(.016*x));
      const len=round(18+13*sin(.08*x)*sin(.072*x)+r()*6);
      const tint=pixel(wave?'#a0e7fb':'#77ffdb');
      for(let j=0;j<len;j++){
        if(y-j<0)break;
        const k=(y-j)*W+x;
        b.data[k]=mix(b.data[k],tint,Math.round((1-j/len)*13)*.036);
      }
    }
  }
  for(let i=0;i<(dark?128:24);i++){
    const x=floor(W*r()),y=floor(74*r());
    if((x-x0)**2+(y-y0)**2<(rad+7)**2)continue;
    const bright=r()>.82;
    b.dot(bright?p[3]:blend(p[1],p[3],.5),x,y);
    if(bright&&r()<.4){
      b.line(p[3],x-1,y,x+1,y);b.line(p[3],x,y-2,x,y+2);
    }
  }
  b.oval(blend(p[2],p[3],.53),x0,y0,rad+1);
  b.oval(p[3],x0,y0,rad);
  if(dark){
    const moon=blend(p[2],p[3],.59);
    for(const [x,y,radius] of [[-13,-3,3],[-6,-12,1],[6,13,2],[11,9,1],[-15,1,1]])b.oval(moon,x0+x,y0+y,radius);
  }
  if(v==='echo')b.oval(blend(p[3],p[1],.18),x0+42,y0-34,8);
  // Clustered wind-swept shelves with warm undersides, edging across the sun.
  for(let i=0;i<21;i++){
    const x=round(r()*W),y=round(32+r()*77);
    if(Math.abs(x-x0)<52&&Math.abs(y-y0)<26)continue;
    const base=b.data[y*W+x];
    const c=mix(base,pixel(p[1]),.53),lit=mix(base,pixel(p[3]),dark?.20:.47);
    const len=round(15+r()*74),puffs=4+floor(r()*5);
    for(let j=0;j<puffs;j++){
      const cx=x+round(len*(j/(puffs-1)-.5));
      const width=round(8+r()*19);
      const h=round(1+r()*5+3*sin(j*3.14/(puffs-1)));
      for(let dy=-h;dy<2;dy++){
        const t=round(width*Math.sqrt(Math.max(0,1-(dy/h)**2)));
        for(let dx=-t;dx<=t;dx++){
          if(cx+dx<0||cx+dx>=W)continue;
          const k=(y+dy)*W+cx+dx;
          const haze=dy===1?lit:c;
          b.data[k]=(cx+dx-x0)**2+(y+dy-y0)**2<rad*rad
            ? mix(b.data[k],haze,.15):haze;
        }
      }
    }
    b.box(blend(p[2],p[3],.51),x-len*.48,y+3,len*.85,1);
  }
  for(const [x,y,w] of [[182,95,43],[201,99,49],[217,86,30]]){
    b.box(blend(p[2],p[3],.43),x,y,w,1);
  }
}

function fir(b:Brush,x:number,y:number,size:number,ink:string,edge:string,r:Rand,snow=false) {
  x=round(x);y=round(y);size=round(size);
  const top=y-size;
  if(size<21){
    b.line(ink,x,top,x,y);
    for(let k=1;k<=3;k++){
      const reach=round((.07+k*.047)*size),at=top+round((k-.8)*size*.21);
      b.poly(ink,x,at,x+reach,at+size*.36,x,at+size*.33,x-reach,at+size*.37);
    }
    return;
  }
  const bend=(r()-.5)*.11*size;
  const trunk=(t:number)=>round(x+bend*(1-t));
  // Narrow leading shoot, then alternating sprays of uneven length with
  // upturned ends and breaks in the outer needles.
  b.line(ink,trunk(0),top,trunk(.4),top+size*.4);
  b.stroke(ink,Math.max(2,round(size*.028)),trunk(.28),top+.28*size,x,y);
  const shade=blend(ink,edge,.31);
  const n=Math.max(6,floor(size*.14));
  for(let k=0;k<n;k++){
    const t=k/n,at=round(top+size*(.017+.8*t)),u=trunk(t);
    const height=round(size*(.074+t*.044));
    for(const side of [-1,1]){
      const span=(.038+.17*t)*size*(r()*.48+.7);
      const end=round(u+side*span),base=at+round(height*(.88+r()*.24));
      const d=round(u+side*span*.61);
      b.poly(ink,u,at,d,base-2,end,base-3,d,base+1,u,base+height*.43);
      if(side<0||snow)b.stroke(snow?edge:shade,1,u,at+1,d,base-3,end,base-4);
      for(let j=0;j<5;j++){
        const a=.23+r()*.82,v=round(u+side*a*span),w=round(at+height*(.26+.7*a));
        b.stroke(ink,1,v-side*2,w-1,v+side*2,w+1,v+side*3,w-1);
        if((side<0||snow)&&r()>.27)b.line(edge,v,w-2,v+side*(1+floor(span*.11)),w-3);
      }
    }
  }
}

function uplands(b:Brush,v:Vista,r:Rand){
  const p=palette(v),frost=v==='ice';
  for(let j=0;j<4;j++){
    const a=r()*3.14,q=r()*6.28;
    const mass=j<1?blend(p[5],p[2],.41):j===1?p[5]:j===2?p[6]:p[7];
    const edge=blend(mass,frost?p[11]:p[2],j===0?.43:.23);
    const frostInk=blend(p[11],mass,.29);
    let previous=131,n=0;
    for(let x=0;x<W;x++){
      const flank=Math.min(1,Math.abs(x-183)/154);
      const broad=sin(x*.024+q)*.61+sin(x*.044+a)*.28+cos(x*.124+a)*.11;
      n=n*.81+(r()-.5)*1.29;
      const amount=(11+flank*(j<2?36:17))*(v==='harbour'?.67:1);
      const y=round(116+j*7+n+(broad-.64)*amount);
      b.box(mass,x,y,1,SHORE-y);
      if(j<2){
        if(y<previous)b.box(edge,x,y,1,round(3+r()*8));
        if(frost&&y<90&&j===0)b.box(frostInk,x,y,1,round(6+r()*4+3*sin(x*.37)));
      }
      if((j===1||j===2)&&r()<.23){
        const dx=(j===1?3:6)+r()*(j===1?5:9);
        if(v==='harbour')b.oval(mass,x,y-2,dx*.37,dx*.46);
        else fir(b,x,y+1,dx,mass,edge,r);
      }
      previous=y;
    }
  }
  // A distant bell house on a thin spur poking out of the mist.
  const stone=p[7],face=blend(p[7],p[4],.47),trim=p[2];
  const x=282;
  b.poly(stone,x-45,142,x-23,134,x-13,118,x+10,116,x+19,122,x+43,140,x+66,142);
  if(v==='harbour'){
    b.oval(stone,x-10,117,12,13);
    b.oval(stone,x+12,119,12,15);
    b.stroke(stone,8,x-17,109,x-9,99,x,96,x+10,99,x+17,108);
    b.stroke(face,3,x-20,109,x-10,97,x,94,x+11,97);
    b.oval(face,x-9,102,5,3);
    b.stroke(trim,1,x-16,102,x-10,96,x-5,95);
  }else{
    for(const side of [-10,8]){
      b.box(stone,x+side,93,4,29);b.box(face,x+side,95,1,24);
    }
    b.box(stone,x-13,91,26,5);
    b.box(face,x-11,116,24,3);
    b.stroke(stone,3,x-18,92,x-8,87,x,78,x+10,87,x+18,92);
    b.poly(stone,x-15,91,x,78,x+16,91);
    b.stroke(frost?p[10]:face,2,x-17,90,x-10,88,x,78,x+9,86);
    b.stroke(stone,1,x,74,x,92);
    b.box(stone,x-2,95,3,6);
    b.oval(p[4],x,104,4,5);
    b.box(p[3],x-3,104,1,4);
    b.line(trim,x-5,108,x+5,108,2);
    b.dot(trim,x,111);
    fir(b,x+21,128,38,stone,face,r,frost);
    fir(b,x-20,136,24,stone,face,r,frost);
  }
}

function lake(b:Brush,v:Vista,r:Rand){
  const p=palette(v),base=pixel(v==='harbour'?'#227697':p[6]),sky=pixel(p[2]);
  for(let y=SHORE;y<H;y++){
    const t=(y-SHORE)/(H-SHORE);
    const delta=round((r()-.5)*(2+t*39)+3*sin(y*1.45));
    const row=clamp(round(SHORE-1-(y-SHORE)*1.61+r()*6-3),0,SHORE-1)*W;
    const light=mix(sky,base,.2+t*.8);
    const tint=.33+t*.64;
    for(let x=0;x<W;x++){
      const ref=b.data[row+clamp(x+delta,0,W-1)];
      b.data[y*W+x]=mix(ref,light,tint);
    }
    // Ragged ladder of reflected sun. The lowest glints are lost behind the grass.
    const spread=8+50*t;
    for (let j=0;j<3;j++){
      const x=round(211+(r()-.5)*spread*2+delta*.43);
      if(r()>.05+t)b.box(r()>.36?p[3]:p[2],x,y,r()*9+1,1);
    }
    if(r()>.72)b.box(p[2],r()*W,y,4+r()*20,1);
  }
  b.line(blend(p[5],p[2],.45),0,SHORE,W-1,SHORE);
  if(v==='harbour'){
    // A lone sail, breaking the long reflection under the natural arch.
    b.poly(p[7],244,156,266,156,262,160,249,160);
    b.line(p[6],254,134,254,157);
    b.poly(p[3],253,136,244,154,253,154);
    b.poly(p[12],255,143,264,154,255,154);
    b.line(p[3],245,161,269,161);
    b.line(p[2],250,163,258,163);
  }
}


function spray(b:Brush,x:number,y:number,size:number,tone:string[],r:Rand){
  // Large clusters, a short rim of catching leaves and fine, broken tips.
  b.oval(tone[0],x,y,size,size*.62);
  for(let i=0;i<14;i++){
    const a=i*TAU/14,dx=cos(a)*size*.81,dy=sin(a)*size*.49;
    const rad=(.18+r()*.26)*size;
    b.oval(tone[0],x+dx,y+dy,rad,rad*.74);
    if(dy<0||dx>size*.47)b.oval(tone[1],x+dx+rad*.14,y+dy-1,rad*.81,rad*.56);
  }
  for(let i=0;i<52;i++){
    const a=r()*TAU,len=(.2+r())*size;
    const u=x+cos(a)*len,w=y+sin(a)*len*.58;
    const lit=w<y-1||u>x+.7*size;
    const toneIndex=lit?(r()>.87?3:r()>.54?2:1):r()>.63?1:0;
    b.line(tone[toneIndex],u,w,u+r()*4+1,w-r()*2,r()>.5?2:1);
  }
}

// Curved redroot palms recall the high-water line of the strand.
function palm(b:Brush,x:number,y:number,height:number,lean:number,ink:string,warm:string,leaf:string,edge:string,r:Rand){
  const cx=x+lean,cy=y-height;
  const z=(t:number)=>x+lean*t*t;
  const width=Math.max(2,round(height*.113));
  for(let j=0;j<13;j++){
    const t=j/13,q=(j+1)/13,w=round(width*(1-.57*t)),u=z(t),v=z(q);
    const a=y-height*t,d=y-height*q;
    b.line(ink,u,a,v,d,w);
    b.line(warm,u+w*.43,a,v+w*.43,d,Math.max(1,round(w*.26)));
    if(height>75) {
      b.line(leaf,v-w*.48,d+1,v+w*.38,d+4,1);
      b.line(ink,v+w*.12,d-1,v+w*.38,d,2);
    }
  }
  const count=height>75?28:10;
  for(const [dir,length,arch,slope] of [[1,.42,.13,-.17],[-1,.36,.13,-.14],[1,.63,.17,.04],[-1,.61,.14,.08],
    [1,.51,.13,.17],[-1,.4,.10,.24],[1,.29,.1,.27],[-1,.23,.05,.33]]){
    const w=length*height;
    let u=cx,v=cy;
    for(let i=1;i<=count;i++){
      const t=i/count;
      const dx=cx+dir*w*t,dy=cy+height*(t*slope-arch*4*t*(1-t));
      const h=height*(.086+.05*r())*(1-t*t);
      const tip=dy+h;
      b.line(ink,u,v,dx,dy,height>76?3:1);
      b.line(ink,dx,dy,dx+dir*h*.29,tip,Math.max(1,round(.021*height)));
      if(r()>.11)b.line(r()>.17?leaf:warm,dx,dy,dx+dir*h*.37,tip-h*.29,Math.max(1,round(.013*height)));
      if(r()>.34)b.line(edge,u,v-1,dx,dy-1);
      u=dx;v=dy;
    }
  }
  for(const [u,v] of [[0,0],[-.04,.02],[.027,.035],[-.02,.069]]) {
    b.oval(ink,cx+u*height,cy+v*height,height*.047);
    b.oval(warm,cx+u*height+1,cy+v*height-1,height*.027);
  }
}
function headlands(b:Brush,r:Rand){
  const p=palette('harbour');
  for(let j=0;j<3;j++){
    const ink=blend(p[7],p[8],.47+j*.24),lit=blend(ink,p[4],.43);
    const left=295+j*61,at=143+j*16;
    b.poly(ink,left,at,left+36,at-11,left+51,at-9,left+79,at-16,W,at-24,W,at+14,left+52,at+3);
    for(let i=0;i<38;i++){
      const x=left+28+r()*140;
      const y=at-4-6*r()-(x-left)*.1;
      b.oval(ink,x,y,6+r()*10,4+r()*7);
      if(i%4===0)b.line(lit,x-4,y-7,x+2,y-7);
    }
    for(let i=0;i<5;i++){
      const x=left+56+i*34+r()*16,y=at-7-(x-left)*.073;
      palm(b,x,y,(x-310)*.36+13+r()*21,-10+(r()-.5)*41,ink,lit,ink,lit,r);
    }
    for(let k=0;k<26;k++){
      const x=left+r()*180;
      b.box(k%3?p[5]:p[3],x,at+1+(x-left)*.069+4*r(),r()*10+1,1);
    }
  }
  palm(b,-5,176,152,75,p[8],'#855359','#236064','#70b786',r);
  palm(b,-8,179,112,31,'#1d374f','#563852','#214757','#558567',r);
}

function bough(b:Brush,v:Vista,r:Rand){
  if(v==='harbour')return headlands(b,r);
  const p=palette(v),cold=v==='ice';
  const bark=blend(p[8],'#421c45',.36),lit=blend(bark,p[4],.31),ghost=blend(bark,p[4],.58);
  const leaves=[p[8],blend(p[8],p[9],.53),p[9],p[10]];
  if(cold)leaves.splice(1,3,p[9],p[10],p[11]);
  if(v==='bloom')leaves.splice(1,3,'#573356','#a94963','#f78e82');
  const limb=(size:number,...pts:number[])=>{
    b.stroke(bark,size,...pts);
    if(size>=6)b.stroke(lit,size*.23,...pts.map((t,i)=>t+size*(i%2?-.31:.19)));
    if(size>=11)b.stroke(ghost,1,...pts.map((t,i)=>t+size*(i%2?-.37:.31)));
  };
  limb(22,-9,224,8,176,19,144,11,97,25,66,-11,12);
  limb(13,7,106,40,60,61,42,108,22,122,0);
  limb(7,48,54,91,50,119,25);
  limb(3,90,50,116,55,146,38);
  limb(7,-8,26,41,31,57,44);
  for(let i=0;i<17;i++){
    const y=r()*157+40,x=round(9+sin(y*.079)*8+r()*11);
    b.stroke(lit,r()>.57?2:1,x,y,x+4,y-6,x+2,y-20);
  }
  for(const [x,y] of [[15,53],[34,42],[51,42],[68,32],[88,50],[116,50]]){
    let u=x;
    const n=round((r()*14+9)*(x>70?.54:1));
    for(let j=0;j<n;j++){
      u+=round(r()*2-1);
      b.line(p[8],u,y+j*3,u-1,y+j*3+3);
      const side=(j%2?1:-1);
      b.line(cold?p[10]:leaves[j%3],u,y+j*3+1,u+side*3,y+j*3+4,2);
      if(j===n-1)b.dot(p[11],u,y+j*3+4);
    }
  }
  for(let j=0;j<22;j++){
    const x=round(-9+r()*164),y=round(16+r()*24-x*.15);
    spray(b,x,y,12+r()*21,leaves,r);
  }
  for(let x=-12;x<185;x+=15)spray(b,x,-4,16+r()*24,leaves,r);
  // Thin below-canopy tracery. The sun catches blossom sprays on the
  // lower edge of the branch, leaving the heavy crown in cool shade.
  for(let i=0;i<29;i++){
    const x=round(r()*194),drop=round(43*(1-x/210)+r()*11);
    const width=5+r()*13;
    spray(b,x,drop-6,width,leaves,r);
    for(let j=0;j<16;j++){
      const a=r()*Math.PI,u=x+round(cos(a)*width),y=drop-5+round(sin(a)*width*.76);
      b.line(leaves[j%5===0?3:2],u,y,u+r()*3,y-2,1+r());
      if(i%4===0){
        b.dot(leaves[3],u-1,y+2);
        b.dot(p[3],u,y+2);
      }
    }
  }
  for(let i=0;i<12;i++){
    const x=round(41+r()*93),y=round(20+r()*30);
    const len=round((148-x)*r()*.42);
    if(len<6)continue;
    for(let j=0;j<len;j++){
      const dx=round(x+sin(j*.34)*1.5),u=j/len;
      b.dot(leaves[u>.7?1:0],dx,y+j);
      if(j%3===0){
        const v=j%2?1:-1;
        b.line(leaves[u>.6?2:1],dx,y+j,dx+v*(1.6+r()*2),y+j+2,2);
      }
    }
    if(v==='bloom'||v==='glow')b.oval(p[12],x,y+len,1.3,2.6);
  }
  // An answering shore of darker trees through the right-hand mist.
  for(let j=0;j<3;j++){
    const tone=blend(p[7],p[8],.47+j*.26);
    for(let i=0;i<10;i++){
      const x=round(317+j*51+r()*170),y=round(136+(x-327)*.11+j*12);
      const high=(x-282)*(.25+j*.084)+23*r()+6;
      fir(b,x,y,high,tone,blend(tone,cold?p[10]:p[4],.42),r,cold);
      b.oval(tone,x,y+1,16+r()*19,6);
    }
  }
}

function meadow(b:Brush,v:Vista,r:Rand){
  const p=palette(v),snow=v==='ice';
  const edge=(x:number)=>round(184+2.7*sin(x*.069)+1.3*cos(x*.151)-Math.max(0,72-x)*.34+Math.max(0,x-190)*.39);
  const under=blend(p[8],'#0f1122',.48);
  const cliff=[under,p[8],blend(p[8],p[7],.46),p[7]];
  // A broad turf shelf over an undercut bank.
  b.poly(under,-1,159,188,183,220,195,210,211,201,219,193,243,168,260,145,270,98,H,-1,H);
  for(let x=0;x<219;x++){
    const y=edge(x);
    for(let j=0;j<28;j++){
      const length=round(7+sin(x*.046)*5+cos(x*.21)*2);
      const color=j<2?p[11]:j<7?p[10]:j<length+7?p[9]:j<length+11?cliff[2]:cliff[1];
      b.dot(color,x,y+j);
    }
    if(r()>.28)b.box(p[10],x,y-2,1,3);
  }
  for(let i=0;i<172;i++){
    const x=round(r()*205),y=edge(x)+8+r()*36;
    const w=3+r()*14;
    if(y>219&&x>184)continue;
    b.stroke(cliff[floor(r()*4)],1+round(r()*3),x,y,x-w,y+1,x-w-4,y+4);
  }
  for(let i=0;i<83;i++) {
    const x=round(r()*210),y=edge(x)+r()*13;
    const n=round(4+r()*10);
    for(let j=0;j<n;j++){
      const u=x+sin(j*.7)*3;
      const shade=j<4?p[11]:j<n*.55?p[10]:p[9];
      b.box(shade,u,y+j,1+r()*5,1);
    }
  }
  if(snow)for(let x=0;x<211;x++)b.box(p[11],x,edge(x)-1,2,5+r()*3);
  for(let i=0;i<108;i++){
    const x=round(r()*223-6),y=edge(x)+r()*6;
    const height=4+r()*(x>73&&x<186?3:18);
    for(let blade=0;blade<3;blade++){
      const dx=round((r()-.4)*height*.6),dy=round(height*(.72+r()*.28));
      b.line(r()>.5?p[9]:p[10],x,y,x+dx,y-dy,1+r());
      b.line(p[11],x+dx-1,y-dy+2,x+dx,y-dy);
    }
    if((x<90||x>186)&&i%3===0){
      b.oval(p[12],x,y-height-1,3,2);
      b.oval(p[3],x+1,y-height-2,1);
    }
  }
  // Dark leaves in front give the ridge a clear lower silhouette.
  const fringe=[under,blend(under,p[8],.49),p[8],blend(p[8],p[9],.52)];
  for(let i=0;i<31;i++){
    const x=round(r()*217),y=round(223+r()*60+x*.17);
    spray(b,x,y,12+r()*27,fringe,r);
  }
  // A crossing of sedges, sandstone and bells. Keep the water around the
  // actual party clear of foreground shapes on both sides of the ridge.
  b.poly(under,0,263,87,244,138,267,203,257,229,271,281,263,332,267,399,243,W,208,W,H,0,H);
  for(let x=0;x<W;x+=19){
    const y=round(279+sin(x*.043)*7-Math.max(0,x-320)*.21);
    const size=round(13+r()*22);
    b.poly(fringe[1],x-size,y,x-3,y-size*.48,x+size*.74,y-size*.38,x+size,y+size*.31,x-size,y+size*.41);
    b.stroke(fringe[2],2,x-size,y,x-3,y-size*.48,x+size*.74,y-size*.38);
  }
  for(let i=0;i<25;i++){
    const x=round(372+r()*170),y=round(267+r()*21-(x-367)*.27);
    const high=22+r()*47,slope=-.41+r()*.33;
    const ink=i%3?under:fringe[1],rim=i%4?fringe[3]:p[9];
    for(let j=-3;j<=3;j++){
      const l=round((j/3)*high*.62+slope*high);
      const h=round(high*(.42+r()*.61));
      const top=y-h;
      const end=x+l;
      const d=round(3+r()*4),u=round(x+l*.39+4),v=y-.54*h;
      b.poly(ink,x-2,y,u-d,v,end,top,u+d,v,x+2,y);
      if(r()>.46)b.stroke(rim,1,u-d,v,end,top,u-2,v);
    }
    if(i%4===2){
      const u=x-high*.63,h=y-high;
      const tone=blend(p[11],p[8],.36);
      b.stroke(under,3,x,y,x-high*.25,y-high*.78,u,h);
      b.stroke(rim,1,x-1,y,x-high*.25-1,y-high*.78,u,h);
      if(v==='harbour'||snow){
        for(let j=0;j<14;j++)b.line(j%3?rim:tone,u+j,h+j*.44,u+j-5,h-6+j*.26,2);
      }else{
        for(let j=0;j<3;j++){
          const a=u+j*7,d=h+j*j*1.43;
          b.stroke(under,2,a+3,d,a,d+3,a,d+7);
          b.poly(p[8],a,d+4,a+3,d+6,a+4,d+14,a-5,d+13,a-3,d+7);
          b.stroke(p[12],1,a-3,d+9,a-5,d+13,a-2,d+12);
          b.box(tone,a-1,d+13,1,3);
        }
      }
    }
  }
  for(let i=0;i<94;i++){
    const x=round(r()*(i<62?186:W)),y=round(i<62?228+x*.24+r()*27:274+r()*25);
    const high=round(8+r()*22);
    for(let k=0;k<5;k++){
      const u=round(x+(k-2)*r()*9),w=round(y-high*(.48+r()*.6));
      b.line(p[8],x,y,u,w,3);
      b.line(k===3?p[9]:fringe[3],x,y,u,w);
    }
    if(i%5===0){
      const shade=blend(p[12],p[8],.28);
      b.line(p[8],x,y,x-4,y-high-2,2);
      for(let k=-2;k<=2;k++)b.oval(k%2?p[12]:shade,x-4+k*1.6,y-high-3+Math.abs(k),1.7,2.2);
      b.box(snow?p[11]:p[2],x-5,y-high-6,2,3);
    }
  }
  for(let i=0;i<12;i++){
    const x=round(164+r()*53),y=edge(x)+12;
    const n=round(13+r()*33);
    for(let j=0;j<n;j+=2){
      const u=round(x+sin(.23*j+i)*1.84);
      b.line(p[8],u,y+j,u+1,y+j+2);
      b.line(j>8?p[9]:p[10],u,y+j,u+(j%4?-3:2),y+j+2,2);
    }
    if(i%3===0)b.oval(p[12],x,y+n,1,2);
  }
}

export function panorama(seed:number,v:Vista){
  const b=new Brush(W,H),r=random(seed^0x1da22a1);
  sky(b,v,r);uplands(b,v,r);lake(b,v,r);bough(b,v,r);meadow(b,v,r);
  return b.finish();
}

