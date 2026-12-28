'use strict';
// Evacuation corridor, looking past the three combat lanes. The high
// carrier is seen from below, with a dark keel cutting into the storm.
const fleet=(()=>{
  const steel=layer(512,102),lights=layer(512,102);
  const keep=c,random=rng(119021);
  c=steel.getContext('2d');
  poly('#0c121e',3,50,41,38,85,34,119,22,158,22,196,11,288,8,322,15,384,14,437,28,499,37,508,44,479,65,413,68,353,81,171,85,81,71,30,65);
  poly('#141d29',3,50,48,38,109,33,155,22,178,22,115,37,52,44);
  poly('#131c27',130,33,198,12,287,10,328,17,241,16,203,20);
  poly('#1f2834',370,16,406,20,465,34,395,22);
  poly('#040812',4,50,122,46,339,34,506,42,484,64,429,69,394,68,350,79,243,87,180,84,82,72,26,65);
  poly('#0c121c',6,51,133,55,224,54,375,41,493,44,477,54,362,53,304,65,104,66);
  poly('#03050a',34,57,107,58,196,62,315,55,491,47,466,65,414,70,271,73,209,79,53,69);
  for(let j=0;j<49;j++){
    const x=48+j*8,y=round(33-11*sin(j*.07));
    if(j>6&&j<40){
      const h=3+floor(random()*13);
      rect(x,y-h,5,h,'#0b111b');
      rect(x+3,y-h,1,h,'#1f2935');
      if(j%6===0)rect(x+1,y-h-6,1,16,'#161e29')
    }
  }
  for(let j=0;j<120;j++){
    const x=round(38+random()*438),y=round(48+10*sin(.006*x))+floor(random()*6);
    rect(x,y,random()*10+1,random()*9+2,'#03050b');
    rect(x,y,1,4,j%4?'#121925':'#232a34')
  }
  // Slotted thermal vanes, hangar clusters, and their armored overhangs.
  for(let [x,y,w] of [[52,61,31],[102,69,67],[190,76,91],[307,70,64],[408,60,39]]){
    poly('#02040a',x-6,y-10,x+w,y-12,x+w+7,y,x+w-7,y+7,x+9,y+8);
    line(x-5,y-9,x+w,y-12,'#191f29');
    for(let j=0;j<w-7;j+=5){
      rect(x+j,y-8,3,10,'#0d131b');rect(x+j+3,y-8,1,6,'#232533');
      rect(x+j,y,4,3,'#2a130e')
    }
    rect(x+6,y+2,w-13,3,'#6b2716');rect(x+7,y+2,w-15,1,'#e06738');
    for(let j=5;j<w-5;j+=9)rect(x+j,y-1,4,8,'#070910')
  }
  c.globalCompositeOperation='source-atop';
  for(let i=0;i<4200;i++){
    const x=random()*511,y=random()*97;
    rect(x,y,1+random()*7,i%15?1:random()*11,i%3?'#00020c44':'#5e646814')
  }
  c.globalCompositeOperation='source-over';
  for(let i=0;i<3;i++){
    const col=['#3b4a59','#10141b','#455461'][i];
    line(7,49+i,68,45+i,col);
    line(68,45+i,362,31+i,col);line(362,31+i,500,40+i,col)
  }
  c=lights.getContext('2d');
  for(let j=0;j<200;j++){
    const x=21+random()*456;
    const y=(x<362?49-x*.05:31+(x-362)*.066)+floor(random()*2)*4+3;
    rect(x,y,j%8?1:3,1,j%9?'#6f8396':'#ffe7b2')
  }
  for(let j=0;j<103;j++){
    const x=38+random()*412;
    rect(x,54+sin(x*.007)*8+random()*7,1,1,j%7?'#da7236':'#ffcd7f')
  }
  c=keep;
  function shafts(x,y,X,Y,w,strength){
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=strength;
    c.translate(x,y);c.rotate(atan2(Y-y,X-x)-PI/2);
    c.drawImage(shaft,-w,0,w*2,hypot(Y-y,X-x));c.restore()
  }
  function draw(p,t){
    const x=187+p.a*165+9*cos(t*.13),y=46+(p.horizon-105)*.39+2.3*sin(t*.31);
    const size=.83+.09*cos(p.a*2.3),center=y+17*size;
    const alpha=1-.72*lightning;
    lamp(x,y,373,114,'#587ea8',.23+lightning*.41);
    lamp(x-106,center,165,59,'#82afd7',.14);
    c.save();c.translate(round(x),round(y));c.scale(size,size);
    c.globalAlpha=.95-lightning*.13;
    c.drawImage(steel,-256,-51);
    c.globalAlpha=.50+lightning*.28;c.drawImage(lights,-256,-51);c.globalAlpha=1;
    for(const [u,v] of [[-190,12],[-124,20],[-25,27],[82,21],[165,11]]){
      const f=.72+.09*sin(t*1.3+u);
      lamp(u,v,37,13,'#ff4913',.27*f);
      if(sin(u+t*3)>.77){rect(u,v-4,2,1,'#ff5c2d');lamp(u,v-4,9,6,'#ff3518',.63)}
    }
    c.restore();
    // Two sweeping shafts reveal the size of the flight deck through rain.
    for(const [offset,height,dir] of [[-127,20,-1],[86,19,1]]){
      const X=x+offset*size,Y=y+height*size;
      const lx=X-28+dir*26+38*sin(t*.27+dir*1.5),ly=p.horizon+65+dir*7;
      shafts(X,Y,lx,ly,24,.21*alpha);
      lamp(X,Y,16,9,'#aacfff',.61);lamp(X,Y,45,2,'#accfff',.34);
      rect(X-1,Y,3,1,'#b6d5eb');
      lamp(lx,ly,64,11,'#92bdea',.12*alpha)
    }
    for(let i=0;i<8;i++){
      const v=(t*.087+i*.373)%1;
      const q=x+size*(i%2?79:-117)+v*(i%2?33:-51);
      const z=y+18+v*(p.horizon-y+21);
      c.globalAlpha=clamp((1-v)*1.72,0,.96);
      landingStack.draw(q,z,.085+v*.117,.28*(i%3-1),.16,0,lightning,i%3);
      if(v>.08){
        rect(q-5,z,1,2,'#ff9855');rect(q+5,z,1,2,'#ff9855');
        lamp(q,z,14,6,'#fb6724',.39)
      }
    }
    c.globalAlpha=1;
    drift(t,y-37,11,.145+lightning*.35);
    drift(t,y+4,19,.105+lightning*.32)
  }
  // The second line is deliberately small and half swallowed by sea spray.
  // Cache the close formations as strips for low-power displays.
  const column=layer(144,28);
  c=column.getContext('2d');
  for(let i=0;i<244;i++){
    const x=round(random()*142),y=round(random()*21),h=round(2+random()*2);
    rect(x,y+1,2,h,'#090e16');rect(x,y,1,1,'#445364');
    if(i%6===0)rect(x+1,y+1,1,1,'#c84b27')
  }
  c=keep;
  function ranks(x,y,j,t,p){
    const v=(j+11)*27;
    c.globalAlpha=.68;
    const breadth=42+p.cs*38,depth=10+p.cs*12;
    for(let i=0;i<2;i++){
      const k=(t*.122+.5*i+v*.5)%1;
      c.drawImage(column,round(x-7-k*73*p.sn-breadth*.35),round(y+1+k*19*p.cs),round(breadth*(.72+k*.42)),round(depth*(.41+k*.48)))
    }
    c.globalAlpha=1
  }
  return {draw,ranks}
})();
