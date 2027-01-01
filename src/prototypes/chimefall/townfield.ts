import {DARK,LIGHT,R,band,halo,line,oval,poly,rect,rope,star,surface,type Ctx} from './ink.ts';
import {random} from './world.ts';
import {pine} from './valley.ts';

// The sea is just below the viaduct. All four shelves share the same rock
// face. Their heights leave a broad saddle of sky over the middle rooftops.
export const streetX=[71,173,275,377],streetY=[163,148,126,152];
export const railY=189,waterY=206;
const W=1536,H=698,west=224-W/2,north=-242;
type Rand=()=>number;

function cirrus(c:Ctx,rng:Rand,x:number,y:number,w:number,shade:string,lit:string){
  for(let i=0;i<24;i++){
    const u=rng()-.5,xx=x+u*w,h=(1-Math.abs(u*2))*(3+rng()*7);
    oval(c,lit,xx,y-h,.055*w+rng()*w*.18,h);
    oval(c,shade,xx,y-h+1,.07*w+rng()*w*.18,h);
  }
  for(let i=0;i<7;i++)rect(c,lit,x+rng()*w-w*.6,y+rng()*3,3+w*rng()*.42);
}

function sky(evening:boolean){
  const c=surface(W,H),rng=random(49168);
  c.translate(-west,-north);
  const rim=evening?'#fc9360':'#88d2cd';
  const far=evening?'#935574':'#425881';
  band(c,north,waterY+1,evening?[
    [0,'#080e2a'],[.4,'#181536'],[.565,'#3f305d'],[.69,'#945179'],[.8,'#e78465'],[.89,'#ffce77'],[1,'#ffd897']
  ]:[[0,'#080d26'],[.4,'#101732'],[.645,'#23375e'],[.78,'#356789'],[.86,'#61a4ad'],[1,'#e4ddac']],west,W);
  for(let i=0;i<2250;i++){
    const x=west+rng()*W,y=north+rng()*345;
    c.globalAlpha=(evening?.24:.59)*(.3+rng()*.7);
    star(c,'#ffeecc',x,y,rng()>.973?1:0);
  }
  c.globalAlpha=1;
  // Both sky layers keep the source of light over the western water.
  const sx=103,sy=61;
  halo(c,sx,sy,111,evening?'#ff9655':'#81bced',.31);
  halo(c,sx,sy,45,evening?'#ffc37b':'#88cff1',.46);
  oval(c,evening?'#fff0ae':'#d8faff',sx,sy,21);
  if(evening){
    for(let j=0;j<6;j++)rect(c,'#ffbd74',sx-17+j*.7,sy+6+j*2,35-j*1.4);
  }else{
    oval(c,'#23416b',sx+6,sy-5,19);
    halo(c,sx-8,sy+8,26,'#85dfe9',.25);
    star(c,LIGHT,sx+5,sy-4,2);
  }
  for(let i=0;i<88;i++){
    c.globalAlpha=.055+rng()*.2;
    cirrus(c,rng,west+rng()*W,rng()*170-60,25+rng()*117,far,rim);
  }
  c.globalAlpha=1;

  // Jagged limestone scarps catch a final, intermittent rim of light.
  for(let layer=0;layer<3;layer++){
    let rough=0,last=200;
    const body=(evening?['#9e5c6a','#654567','#403358']:['#436681','#2f4e70','#213153'])[layer];
    for(let x=west;x<west+W;x++){
      rough=rough*.86+(rng()-.5)*3.1;
      const slope=19*Math.sin(x*.033+layer*4)+11*Math.cos(x*.053-layer*.8);
      const y=R(111+layer*22+rough+slope+7*Math.sin(x*.01));
      rect(c,body,x,y,1,waterY-y);
      if(y>last&&x>sx||y<last&&x<sx){
        c.globalAlpha=.26;
        rect(c,rim,x,y,1,1+rng()*7);
        c.globalAlpha=1;
      }
      if(rng()<.015)rect(c,body,x,y-9,1,11);
      last=y;
    }
    if(layer<2)band(c,99+layer*22,waterY,[[0,rim+'00'],[.43,rim+'55'],[1,rim+'88']],west,W);
  }
  const shadow=evening?'#28233f':'#182343';
  for(let x=west;x<west+W;x+=4){
    const d=Math.max(0,Math.abs(x-224)-159);
    const y=R(181-56*Math.min(1,d/150)+7*Math.sin(x*.065)+rng()*6);
    rect(c,shadow,x,y,5,waterY-y);
    if(rng()<.52)pine(c,x,y+3,5+rng()*19,shadow,far,rng);
  }
  for(const x of [-314,-169,-63,500,561,764]){
    const h=R(rng()*52);
    rect(c,DARK,x-3,108-h,7,91+h);
    for(let a=1;a<6;a++)line(c,shadow,x-6,108-h+a*12,x+6,117-h+a*12);
    rect(c,shadow,x-12,107-h,25,4);
    rect(c,LIGHT,x-12,107-h,3);
    rect(c,LIGHT,x+10,107-h,3);
    rope(c,DARK,[x-12,105-h],[x+152,129],16);
  }
  band(c,139,waterY,[[0,'#14183100'],[.8,'#10162b99'],[1,'#171727']],west,W);
  band(c,waterY,456,[[0,evening?'#7d5063':'#346077'],[.13,'#243353'],[.38,'#141e36'],[1,'#0c1225']],west,W);
  return c.canvas;
}

function granite(c:Ctx,rng:Rand,x:number,y:number,i:number){
  const edge=i===2?'#697798':'#765267';
  const face=i===2?'#3e4c72':'#4b364e';
  const crack='#221e37';
  for(let xx=x-54;xx<=x+54;xx++){
    const k=Math.abs(xx-x)/54,yy=R(y-7+Math.pow(k,6)*14+rng()*5);
    rect(c,crack,xx,yy,1,waterY-yy);
  }
  for(let j=0;j<75;j++){
    const xx=R(x-48+rng()*95),yy=R(y-3+rng()*(192-y)),h=R(3+rng()*24),w=R(2+rng()*10);
    const foot=Math.min(yy+h,waterY);
    poly(c,j%2?face:'#30243e',[[xx,yy],[xx+w,yy+2],[xx+w-2,foot-3],[xx+2,foot],[xx-2,yy+8]]);
    line(c,edge,xx,yy,xx+w,yy+2);
    if(j%3===1)line(c,crack,xx+1,yy+2,xx,foot);
  }
  // The tidal cut in the first shelf reaches down to the boats.
  if(i===0){
    for(const xx of [x-25,x+10]){
      oval(c,DARK,xx,183,13,12);rect(c,DARK,xx-13,183,27,23);
      rect(c,'#513b44',xx-10,183,2,23);rect(c,'#745047',xx+10,183,2,23);
      rect(c,'#224460',xx-9,199,18,7);
    }
  }
  for(let j=0;j<22;j++){
    const xx=x+rng()*100-50,yy=y+2+rng()*5;
    const col=i===2?'#557898':'#274251';
    rect(c,col,xx,yy,3,rng()*13);
    rect(c,i===2?'#a7c8d5':'#547766',xx,yy,4,2);
  }
  for(let j=0;j<5;j++){
    const xx=x-44+j*22;
    rect(c,DARK,xx-2,y-1,6,15);
    rect(c,'#725047',xx-1,y-1,3,13);
    line(c,DARK,xx+3,y+12,xx+13,y+3,2);
    rect(c,'#d19b69',xx-1,y+3,3);
  }
  rect(c,DARK,x-51,y,103,5);
  rect(c,'#9b6251',x-50,y,101,2);
  rect(c,i===2?'#cce0ed':'#e6a669',x-50,y,101);
  for(let j=0;j<11;j++)rect(c,'#483548',x-50+10*j,y,1,2);
}

function terrace(){
  const c=surface(760,212),rng=random(7307);
  c.translate(156,0);
  // Pine and stone retain their silhouette even before any order is sent.
  for(let i=0;i<4;i++){
    const x=streetX[i],y=streetY[i];
    for(let j=0;j<11;j++){
      const xx=R(x-51+rng()*102);
      pine(c,xx,y+3,16+rng()*36,i===2?'#23385a':'#20304a',i===2?'#89aac8':'#49726c',rng);
    }
    granite(c,rng,x,y,i);
    if(i) {
      const x0=streetX[i-1]+29,y0=streetY[i-1];
      for(let j=0;j<23;j++){
        const xx=x0+2*j,yy=R(y0+(y-y0)*j/22);
        rect(c,DARK,xx,yy,3,4);
        rect(c,'#ad7b62',xx,yy,3);
        if(j%5===0)rect(c,'#4c3440',xx,yy-6,2,7);
      }
      line(c,DARK,x0,y0-6,x0+44,y-6);
    }
  }
  for(const side of [-1,1]){
    const x=224+side*222;
    for(let j=0;j<28;j++){
      const xx=x+side*j*4,y=R(156-37*Math.sin(j*.077)+rng()*11);
      rect(c,DARK,xx-3,y,7,waterY-y);
      if(j%2===1)pine(c,xx,y,14+rng()*28,'#142236','#395669',rng);
    }
    oval(c,DARK,x,180,23,24);
    oval(c,'#674755',x,180,21,22);
    oval(c,'#805d58',x,180,19,20);
    for(let j=0;j<=14;j++){
      const a=j*Math.PI/14,co=Math.cos(a),si=Math.sin(a);
      line(c,'#372535',x+co*14,180-si*15,x+co*22,180-si*23);
      if(j%2===1)line(c,'#cb8960',x+co*16+1,180-si*17,x+co*19+1,180-si*20);
    }
    rect(c,DARK,x-4,156,9,10);rect(c,'#83504a',x-3,157,7,7);
    rect(c,'#cc955c',x-3,158,6,2);
    oval(c,DARK,x,181,15,16);
    rect(c,DARK,x-15,180,31,23);
    for(const j of [-1,1]){
      const xx=x+j*17;
      rect(c,DARK,xx-3,176,7,14);rect(c,'#87605b',xx-2,177,5,13);
      rect(c,'#c88666',xx-2,177,2,9);rect(c,'#553141',xx-2,183,6,2);
      rect(c,DARK,xx-4,174,9,4);rect(c,'#b47852',xx-3,175,7,2);
    }
    rect(c,DARK,x-3,164,7,7);rect(c,'#de803f',x-2,165,5,4);
    rect(c,LIGHT,x-2,165,4,2);
    halo(c,x,167,14,'#ffad48',.38);
    for(let j=0;j<15;j++){
      const px=x+rng()*38-19,py=R(158+Math.abs(px-x)*.39);
      rect(c,'#385054',px,py,2,1+rng()*4);
      rect(c,'#53675e',px,py,2);
    }
  }
  for(let x=-154;x<594;x+=22){
    rect(c,DARK,x-3,railY+1,6,16);
    line(c,DARK,x,railY+15,x+19,railY+1,2);
    line(c,'#664552',x,railY+14,x+18,railY+2);
    line(c,'#281f32',x,railY+2,x+19,railY+14,2);
    rect(c,'#684651',x-2,railY+4,2,13);
    rect(c,'#ae7c57',x-2,railY+5,3);
    if(x%44===0)rect(c,'#bc6342',x+3,railY+12,3);
  }
  rect(c,DARK,-156,railY,760,6);
  rect(c,'#a28076',-156,railY,760);
  for(let x=-156;x<605;x+=7){
    rect(c,'#724452',x,railY+1,4,2);
    rect(c,'#de955c',x,railY+1,2);
  }
  return c.canvas;
}

export class TownField {
  private twilight=sky(true);
  private night=sky(false);
  private land=terrace();
  paint(c:Ctx,t:number){
    c.drawImage(this.twilight,west,north);
    const dark=Math.max(0,Math.min(1,.5-.72*Math.cos(t*Math.PI/108)));
    if(dark>.005){
      c.globalAlpha=dark;
      c.drawImage(this.night,west,north);
      c.globalAlpha=1;
    }
    for(let i=0;i<9;i++){
      const u=(t*.023+i*.145)%1,x=531-619*u,y=62+i*4+7*Math.sin(t*.47+i);
      const wing=R(Math.cos(t*8+i*1.7)*2);
      line(c,'#252344',x-3,y+wing,x,y);line(c,'#252344',x,y,x+3,y+wing);
    }
    c.drawImage(this.land,-156,0);
  }
}

// Mirror the rendered street once. Short ripples break up the reflected
// windows and passing train without reading pixels back from the browser.
export function tide(c:Ctx,x:number,y:number,t:number){
  const w=c.canvas.width,water=waterY-y;
  if(water<1||water>=c.canvas.height)return;
  c.save();c.resetTransform();
  const depth=Math.min(132,c.canvas.height-water,water);
  c.globalAlpha=.46;
  c.translate(0,water*2);
  c.scale(1,-1);
  c.drawImage(c.canvas,0,water-depth,w,depth,0,water-depth,w,depth);
  c.resetTransform();
  c.globalAlpha=1;
  band(c,water,water+depth,[[0,'#2c45612c'],[.4,'#20335699'],[1,'#121c33']],0,w);
  if(water+depth<c.canvas.height)rect(c,'#121c33',0,water+depth,w,c.canvas.height-water-depth);
  for(let i=0;i<155;i++){
    const k=i*.5417%1,xx=(i*47+R(4*Math.sin(t*1.5+i)))-x,yy=water+R(k*k*depth);
    const xx2=(xx%w+w)%w;
    c.globalAlpha=.13+.23*(1-k);
    rect(c,i%5===0?'#ffbd74':i%2?'#849cb1':'#121632',xx2,yy,3+k*14);
  }
  c.globalAlpha=.53;
  for(let i=0;i<8;i++)rect(c,'#ffe89f',102-x+Math.sin(i+t)*9,water+4+2*i,2+i%3*3);
  c.restore();
  harbour(c,t,y+c.canvas.height);
}


// A lamp boat under the bridge. The pier and a second skiff enter the
// composition as the portrait camera opens more space below the quay.
function harbour(c:Ctx,t:number,bottom:number){
  if(bottom<waterY+5)return;
  for(const i of [0,1]){
    const y=218+62*i+R(Math.sin(t*2+i)*1.2);
    if(y-17>bottom)continue;
    const x=i===0?R(120+74*Math.sin(t*.077)):R(321+17*Math.sin(t*.094));
    const dir=i===0?1:-1;
    c.save();c.translate(x,y);c.scale(dir,1);
    for(let j=0;j<14;j++){
      const u=(j*.53+t*.63)%1;
      c.globalAlpha=.6*(1-u);
      rect(c,'#8dc5d0',-8-u*29,1+j%4,1+5*u);
    }
    c.globalAlpha=1;
    poly(c,DARK,[[-17,-6],[-9,1],[9,1],[17,-7],[10,-6]]);
    line(c,'#985447',-14,-5,12,-5,1,2);
    line(c,'#eea952',-14,-5,3,-5);
    rect(c,'#6d4e47',-11,-10,2,5);rect(c,LIGHT,-12,-10,4,2);
    rect(c,'#503e42',7,-17,2,14);
    rope(c,'#7c674e',[7,-17],[-6,-7],3);
    poly(c,'#f4c780',[[6,-16],[6,-8],[-1,-8]]);
    rect(c,'#de6238',8,-17,7,3);
    rect(c,DARK,-7,-11,7,6);rect(c,'#619586',-6,-12,5,2);
    rect(c,LIGHT,-3,-9,1,2);rect(c,LIGHT,-1,-9,1,2);
    const angle=t*1.8+i;
    line(c,'#c59066',-5,-8,2+3*Math.sin(angle),1+Math.cos(angle));
    rect(c,'#b0d3d8',1+3*Math.sin(angle),1,4);
    halo(c,-11,-10,11,'#ffa338',.46);
    for(let j=0;j<5;j++)rect(c,j%2?'#805355':'#f9bc66',-12+Math.sin(t*3+j)*2,2+j*2,4-j*.42);
    c.restore();
  }
  if(bottom<252)return;
  for(const side of [-1,1]){
    const edge=224+side*221;
    for(let i=0;i<46;i++){
      const xx=edge-i*3*side,y=R(272+i*3+19*(1+side)+7*Math.sin(i*.74)+Math.max(0,i-20)**1.5);
      if(y>=bottom+5)break;
      rect(c,DARK,xx,y,4,Math.max(1,bottom-y));
      rect(c,'#36425a',xx,y,4,2);
      rect(c,'#536675',xx,y,3);
      if(i%3===0)rect(c,'#3d555b',xx,y-4,1,5);
    }
    const x=edge-43*side,y=279+24*side;
    rect(c,DARK,Math.min(edge,x),y,46,7);
    rect(c,'#675044',Math.min(edge,x),y,45,2);
    for(const m of [0,1,2]){
      const u=x+side*m*17;
      rect(c,DARK,u,y-4,4,24);rect(c,'#80665b',u,y-4,3,6);
      if(m===1)continue;
      rect(c,DARK,u-1,y-13,6,10);rect(c,'#cc643e',u,y-12,4,7);rect(c,LIGHT,u+1,y-12,2,5);
      halo(c,u,y-9,13,'#fc923d',.56);
      for(let j=0;j<8;j++)rect(c,'#9e755a',u+Math.sin(j+t*2)*2,y+25+j*2,4-j*.25);
    }
  }
}
