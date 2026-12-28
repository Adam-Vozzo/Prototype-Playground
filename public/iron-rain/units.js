'use strict';
const types=[
  {name:'Laser Gatling',cost:80,range:400,rate:.091,damage:[0,10,14,19,26,36],upgrade:[0,80,115,155,195],color:gold}
];
// Each gun uses the same six rotating emitters, cowl, and magnetic feed.
function turret(kind,x,y,angle=0,lv=1,recoil=0,fireT=0,rotation=0,heat=0,scale=1){
  const black='#02040a',steel='#384553',edge='#778695';
  c.save();c.translate(round(x),round(y-12));c.rotate(angle);
  c.scale(scale,scale);
  const flash=fireT*(reduced?.22:1);
  c.translate(-round(recoil),0);
  rect(-10,-7,21,15,black);rect(-11,-5,25,10,black);
  rect(5,-5,33,11,black);
  for(let i=0;i<6;i++){
    const a=rotation+i*PI/3, v=round(sin(a)*4), l=cos(a);
    if(l<-.45)continue;
    rect(5,v-1,31,2,v<0?'#5c6975':steel);
    rect(5,v,32,1,l<.2?'#171d29':black);
    rect(11,v-1,22,1,'#972f1d');
    if(heat>.1){
      c.save();c.globalAlpha=heat;
      rect(11,v-1,22,1,'#ff8643');
      rect(32,v-1,5,1,'#ffdb99');c.restore()
    }
  }
  for(let i of [11,26,34]){
    rect(i,-6,4,13,black);rect(i,-5,3,10,steel);
    rect(i,-5,3,2,edge);rect(i,1,3,4,'#182230');
    rect(i+2,-3,1,6,i===34?'#ba441d':'#090c13')
  }
  rect(38,-4,1,9,'#d34c25');rect(38,-2,1,4,'#ffd078');
  rect(-9,-6,18,12,'#151c27');rect(-8,-7,15,4,steel);
  rect(-7,-7,14,1,edge);rect(-10,-5,2,8,steel);
  rect(-6,-3,14,6,black);rect(-6,-3,9,1,'#bf4923');
  rect(-5,-3,5,1,'#ffba72');rect(6,-6,2,10,'#425063');
  for(let j=0;j<4;j++)rect(-5+j*3,-1,1,3,steel);
  if(heat>.04)lamp(35,0,22,11,'#ff4216',.61*heat);
  if(flash>.015){
    lamp(39,0,44,29,'#ff4814',.96*flash);
    lamp(42,0,36,6,'#ffb447',flash);
    const n=flash*20;
    poly('#ff6416',38,-3,49,-6*flash,46,-2,51+n,0,45,2,49,7*flash,38,4);
    poly('#ffeca7',38,-2,46,-3,46,-1,52+n*.65,0,42,2,38,2);
    rect(38,0,12+n*.38,1,'#ffffff')
  }
  c.restore()
}

const shell=layer(223,335),edgeMasks=[];
const muzzleHoods=layer(223,335);
const crown=37, keel=319;
// Sections through the carapace. A forward brow overhangs each gun
// port. The aft shell curves back on itself to form the hanging keel.
const sections=[
  [37,120,127],[40,110,138],[46,98,150],[52,92,159],[64,80,174],
  [72,75,181],[76,73,182],[80,71,168],[90,68,165],[104,63,161],
  [116,59,159],[119,59,160],[126,57,177],[141,54,189],[150,53,193],
  [155,53,192],[159,53,180],[175,54,177],[190,55,176],[195,56,180],
  [202,57,189],[207,58,189],[216,60,184],[225,63,175],[231,65,154],
  [247,70,149],[259,74,147],[267,76,155],[273,77,153],[290,82,134],
  [302,85,117],[313,88,99],[319,89,91]
];
function sectionAt(y,points){
  const i=points.findIndex(q=>q[0]>=y);
  if(i===0)return points[0].slice(1);
  if(i<0)return points.at(-1).slice(1);
  const [y0,x0,z0]=points[i-1],[y1,x1,z1]=points[i];
  const t=(y-y0)/(y1-y0);
  return [x0+(x1-x0)*t,z0+(z1-z0)*t]
}
const rib=Array.from({length:keel+1},(_,y)=>sectionAt(y,sections));
function axis(y){const [a,b]=rib[clamp(round(y),crown,keel)];return (a+b)/2}
function profile(y){const [a,b]=rib[clamp(round(y),crown,keel)];return (b-a)/2}

function armor(){
  const ctx=shell.getContext('2d'), w=shell.width,h=shell.height;
  const plate=ctx.createImageData(w,h),cold=ctx.createImageData(w,h),warm=ctx.createImageData(w,h);
  const put=(array,i,r,g,b,a=255)=>{array.data[i]=r;array.data[i+1]=g;array.data[i+2]=b;array.data[i+3]=a};
  // Project engraved meridians, armor courses and vertical weathering onto
  // a curved mantle. Save independent normals for sky and weapons light.
  for(let y=crown;y<=keel;y++){
    let radius=profile(y),cx=axis(y),v=(y-173)/141;
    for(let x=ceil(cx-radius);x<=cx+radius;x++){
      let i=4*(x+y*w),u=(x-cx)/max(.01,radius),z=sqrt(max(0,1-u*u));
      let longitude=Math.asin(u),arc=longitude*64;
      let localY=y+(y-190)*.054*(1-z),a=round(arc+100);
      let ridge=(a+168)%28, groove=(a+84)%14;
      const cut=abs(localY-69)<1.3||abs(localY-272)<1.6||abs(localY-200)<.8||abs(localY-118)<1.15;
      let seam=groove===0||cut;
      const frost=N(x*.12,y*.019),rainMark=N(x*1.84,y*.024),grit=N(x,y);
      const rim=pow(1-z,4);
      let l=4+8*z+16*max(0,u)-v*8+9*frost+6*grit+rainMark*8;
      // Alternating strips reflect a narrow light along the near shoulder.
      l+=pow(max(0,1-abs(u-.56)*5.8),2)*18*rainMark+rim*38;
      if(ridge===1)l+=9;
      if(ridge>21)l*=.8;
      if(seam)l*=.39;
      if(abs(localY-71)<.56||abs(localY-274.5)<.56)l+=16;
      if((groove===4||groove===11)&&frost>.67)l*=.58;
      // Deep, overlapping shells conceal the battery's feed mechanisms.
      let cutaway=arc+11+6*sin((y-70)*.014);
      if(y>70&&y<270){
        if(abs(cutaway)<3.5)l*=.21;
        if(abs(cutaway+4)<.85||abs(cutaway-5)<.6)l+=12;
        if(cutaway>7&&cutaway<20)l*=.7;
      }
      const topEdge=(y<crown+3||abs(x-axis(y-1))>profile(y-1)+.01)&&v<0;
      const sideEdge=abs(x-cx)>radius-.85;
      l=max(4,round(l/5)*5);
      if(topEdge||sideEdge)l+=x<cx?9:25;
      // Salt and grit collect against the plate lips. Impacts expose
      // patches of raw steel under the rain-blackened finish.
      const weathering=N(x*.29+27,y*.083)*.62+N(x*1.24,y*.48)*.38;
      const pitted=grit>.955&&weathering>.42;
      let rust=weathering>.63&&grit>.37?clamp((weathering-.62)*4.6,0,.83):0;
      if(grit<.12)l*=.44;
      if(pitted)l+=30;
      put(plate,i,l*(.44+.75*rust),l*(.525+.16*rust),l*(.64-.15*rust)+2);
      put(cold,i,135,182,222,clamp((1-v)*l*1.16+rim*43+(topEdge?123:0),0,241));
      put(warm,i,255,115,49,clamp((u+.21)*l*2.45+(sideEdge&&u>0?85:0),0,212))
    }
  }
  // A second crescent of armor is held off the spine on three recessed
  // bridges. The openings leave the storm visible through the silhouette.
  const vane=[
    [40,89,92],[52,70,81],[73,51,64],[91,41,54],[116,31,47],
    [130,29,46],[138,22,45],[157,18,43],[183,19,41],[192,24,42],
    [218,29,46],[236,35,52],[257,44,59],[279,58,68],[300,73,76]
  ];
  for(let y=40;y<=300;y++){
    let [left,right]=sectionAt(y,vane);
    for(let x=ceil(left);x<=right;x++){
      let i=(y*w+x)*4,u=(x-left)/(right-left);
      let base=4+N(x,y)*6+N(x*.89,y*.035)*10;
      if(u<.09)base+=32;
      if(u>.69)base*=.47;
      if(u>.34&&u<.45)base+=12;
      if((y+floor(u*4))%39<2)base*=.35;
      let light=x>right-1&&y>68&&y<267&&y%23>2;
      put(plate,i,base*.49+(light?132:0),base*.63+(light?30:0),base*.85);
      put(cold,i,130,181,231,min(230,base*1.8+(u<.1?130:0)));
      put(warm,i,244,92,41,u*47)
    }
  }
  ctx.putImageData(plate,0,0);
  for(let mask of [cold,warm]){
    const layerMask=layer(w,h);layerMask.getContext('2d').putImageData(mask,0,0);edgeMasks.push(layerMask)
  }
  c=ctx;
  for(let y of [83,159,238]){
    let x=floor(sectionAt(y,vane)[1])-4,u=ceil(rib[y][0])+6;
    poly('#030407',x,y-8,u,y-14,u,y+4,x,y+9);
    for(let j=0;j<5;j++)line(x,y-6+j*3,u,y-12+j*3,j===0?'#3d4650':'#121518',2);
    line(x,y-4,u-5,y-9,'#6f2c14')
  }
  // Deck seams cut down towards the stern and disappear around the hull.
  for(let y of [76,125,151,204,224,270]){
    let left=ceil(rib[y][0])+3,right=floor(rib[y][1])-3;
    for(let x=left;x<right;x++){
      let t=(x-left)/(right-left),b=round(y+8*(1-t)**2);
      if(x<rib[b][0]||x>rib[b][1])continue;
      rect(x,b-2,1,1,'#38414b');rect(x,b-1,1,4,'#06070a');
      if(x%4===0)rect(x,b,1,2,'#252935');
      if((y===76||y===270)&&t>.44&&t<.95){
        rect(x,b,1,1,x%13===0?'#ffe3a5':'#e64e1c');
        rect(x,b+1,1,1,'#71220f')
      }
    }
  }
  // Black glass radar slit and a scarred, ribbed dorsal ridge.
  for(let y=54;y<298;y++){
    let [left,right]=rib[y],x=round(left+(right-left)*.264);
    const w=round(4+3*sin((y-54)*.013));
    rect(x-w,y,w+2,1,'#050609');
    rect(x-w-1,y,1,1,'#363c40');
    if(y%5===0)rect(x-w+1,y,w-1,1,'#262a30');
    if(y%35>6&&y%35<28)rect(x-1,y,1,1,y%4?'#ad3212':'#f05c24')
  }
  for(let j=0;j<105;j++){
    let y=round(69+212*N(j,371)),x=round(axis(y)-profile(y)*(.42+N(j,92)*.47));
    if(j%3===0)rect(x,y,1,1,'#a8835a');
    else rect(x,y,2,1,'#050914')
  }
  const roll=rng(93341);
  for(let n=0;n<38;n++){
    let y=round(66+roll()*207),x=round(axis(y)+(roll()-.5)*1.39*profile(y));
    for(let j=0;j<13;j++){
      let dx=round((roll()-.5)*9),dy=round((roll()-.5)*9);
      rect(x+dx,y+dy,1,1+4*roll(),'#03040790');
      if(roll()>.52)rect(x+dx,y+dy,2,1,j%3?'#74614b99':'#84949d77')
    }
    if(n%3===0)line(x-3,y+4,x+6,y-3,'#98907960')
  }
  // Cut the apertures out of one continuous skin. Save the original
  // surface, including its light maps, where it obscures the elevators.
  const hood=muzzleHoods.getContext('2d');
  for(let [x,y] of slots){
    y-=12;
    for(let d=-20;d<=20;d++){
      const tuck=round(.041*d*d),lip=x+14-tuck;
      const start=x-34,extent=lip-start;
      const end=ceil(rib[y+d][1]);
      hood.drawImage(shell,start,y+d,extent,1,start,y+d,extent,1);
      if(abs(d)<=16){
        for(let mask of edgeMasks)mask.getContext('2d').clearRect(lip,y+d,end-lip+1,1);
        rect(x-17,y+d,end-x+17,1,abs(d)>13?'#181c22':'#010203');
        if(d%4===0)rect(x-14,y+d,end-x+13,1,'#151619');
        c=hood;
        rect(lip-3,y+d,3,1,'#070609');
        rect(lip-1,y+d,1,1,d<1?'#4a4b4c':'#20252a');
        if(abs(d)<12&&d%4!==0)rect(lip-4,y+d,1,1,'#b5431f');
        if(abs(d)<6)rect(lip-8,y+d,3,1,d%2?'#120907':'#78371e');
        c=ctx
      }
    }
    // The narrow brass-lined slot below each breech ejects spent cells.
    c=hood;
    rect(x-24,y+6,18,6,'#040506');rect(x-24,y+6,17,1,'#494640');
    for(let n=0;n<5;n++)rect(x-22+3*n,y+8,1,2,'#a24721');
    c=ctx
  }
  c=screen
}
function turretMarks(p,i,x,y){
  if(mode!=='build')return;
  let on=active===i||hover===i||focus===i, k=on?gold:'#bdc5cc';
  if(on){
    lamp(x,y,37,30,'#ff8022',.38);
    for(let u of [-1,1])for(let v of [-1,1]){
      let a=x+u*23,b=y+v*21;
      rect(a-(u>0?6:0),b,7,2,k);rect(a,b-(v>0?5:0),2,6,k)
    }
  }
  for(let j=0;j<5;j++){
    rect(x-12+5*j,y+15,5,4,'#060911');
    rect(x-11+5*j,y+16,3,2,j<p.lv?k:'#434758')
  }
  if(p.focus){rect(x-20,y,5,1,aqua);rect(x-18,y-2,1,5,aqua)}
}
// Tangent of the shield follows the sides of the armor. Bake its profile
// for the moving wave of light and the rolling field around each impact.
const shieldRim=Array.from({length:keel-crown+1},(_,i)=>round(axis(i+crown)+profile(i+crown)+9));
