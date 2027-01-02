import * as T from 'three';
import type { Print } from '../stations/print.ts';

// The same blue-green, cream keyline and split number panel as the boards
// upstairs. Leave padding between the enamel faces for distant mip levels.
export const fascia:Print=[8,8,1264,160], parking:Print=[8,184,248,352];
export const quay:Print=[272,184,1000,128], level:Print=[272,328,352,208];
export const radio:Print=[640,328,632,208], panorama:Print=[8,552,640,272];
export const poster:Print=[664,552,218,272], speaker:Print=[898,552,184,134];
export const fire:Print=[1098,552,174,58], courier:Print=[898,702,374,122];
export const counter:Print=[8,840,464,112], staff:Print=[488,840,248,112];
export const ticket:Print=[752,840,240,112], clock:Print=[1008,840,112,112];
export const upstairs:Print=[1098,626,174,60];
export const permit:Print=[1136,840,136,112];

export const playlist:Print=[8,968,208,232], bulletin:Print=[232,968,348,232];
export const panel:Print=[596,968,456,92], remote:Print=[596,1076,456,124];
export const labelTape:Print=[1068,968,204,64], cabin:Print=[1068,1048,204,152];

const sea='#095767',night='#092a39',paper='#fff2d5',mint='#9cecdf',amber='#ffb351';
export function artwork(){
  const canvas=document.createElement('canvas');
  canvas.width=1280;canvas.height=1208;
  const c=canvas.getContext('2d',{alpha:false})!;
  c.fillStyle=night;c.fillRect(0,0,1280,1208);
  c.textBaseline='middle';c.textAlign='center';
  function tile([x,y,w,h]:Print,fill:string,draw:()=>void){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    c.fillStyle=fill;c.fillRect(0,0,w,h);draw();c.restore();
  }
  function label(s:string,x:number,y:number,w:number,size:number,fill=paper){
    c.fillStyle=fill;c.font='900 '+size+'px Arial, "Yu Gothic", Meiryo, sans-serif';
    c.fillText(s,x,y,w);
  }
  function line(x:number,y:number,X:number,Y:number,w:number,ink:string){
    c.lineWidth=w;c.strokeStyle=ink;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function dot(x:number,y:number,r:number,ink:string){
    c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function rim(w:number,h:number,r=11){
    c.lineWidth=5;c.strokeStyle=paper;c.beginPath();c.roundRect(6,6,w-12,h-12,r);c.stroke();
  }
  function wheel(x:number,y:number,r:number){
    c.save();c.translate(x,y);c.scale(r/100,r/100);
    for(const size of [95,85,49]){
      c.lineWidth=size===49?1.5:2.4;c.strokeStyle=size===49?amber:mint;
      c.beginPath();c.arc(0,0,size,0,Math.PI*2);c.stroke();
    }
    for(let i=0;i<24;i++){
      c.rotate(Math.PI/12);
      line(0,0,0,-87,1.7,mint);
      line(-7,-90,0,-49,1,mint);
      c.fillStyle=i%3===0?amber:mint;c.fillRect(-5,-99,10,8);
    }
    for(const s of [-1,1])line(0,0,32*s,101,6,paper);
    dot(0,0,9,amber);c.restore();
  }
  tile(fascia,sea,()=>{
    // The wheel appears here as a rising sun. Three lines carry the quay
    // across the hub, clear of the strokes in the lettering.
    rim(1264,160,14);
    c.save();c.beginPath();c.rect(24,18,170,91);c.clip();wheel(109,107,78);c.restore();
    for(let i=0;i<3;i++)line(32+i*13,110+i*11,187-i*13,110+i*11,i?4:7,paper);
    line(207,7,207,153,4,paper);line(1024,7,1024,153,4,paper);
    label('OVERLOOK',616,88,773,137);
    label('07',1143,88,196,153,amber);
  });
  tile(parking,sea,()=>{
    rim(248,352,17);label('P',123,144,190,261);
    line(7,249,241,249,6,paper);label('Q 1',124,307,199,76,amber);
  });
  tile(quay,sea,()=>{
    rim(1000,128);label('07',99,71,164,109,amber);line(194,7,194,121,5,paper);
    label('北 ふ 頭    /    NORTH QUAY',599,68,755,67);
  });
  tile(level,sea,()=>{
    label('07',176,108,301,197);line(26,187,326,187,11,amber);
  });
  tile(radio,'#96381f',()=>{
    rim(632,208);label('88.7',192,111,343,170);
    line(379,6,379,202,5,paper);label('QUAY',502,65,201,62);
    label('RADIO',502,124,196,58);label('O N   A I R',502,171,175,28,amber);
  });
  tile(panorama,night,()=>{
    // A printed pass-holder's view over the harbour, seen at eye level.
    const sky=c.createLinearGradient(0,0,0,209);
    sky.addColorStop(0,night);sky.addColorStop(.68,'#1e6878');sky.addColorStop(1,'#ee9d50');
    c.fillStyle=sky;c.fillRect(0,0,640,220);
    for(let i=0;i<35;i++){
      const x=i*20-5,y=123+Math.sin(i*7.3)*31+Math.cos(i*3.12)*26;
      c.fillStyle=night;c.fillRect(x,y,19,222-y);
      for(let j=0;j<6;j++)if(y+9*j<205)line(x+3,y+7+j*9,x+14,y+7+j*9,2,(i+j)%4?sea:amber);
    }
    wheel(498,115,96);c.fillStyle=night;c.fillRect(0,207,640,65);
    line(0,208,640,208,3,mint);
    for(let i=0;i<4;i++)line(433+14*i,218+12*i,552-14*i,218+12*i,4,i%2?sea:amber);
    label('NORTH QUAY',184,57,332,49);label('ROOF MEET',180,241,320,41,amber);
    label('07',590,243,51,42);rim(640,272,6);
  });
  tile(poster,'#e7d7ac',()=>{
    dot(109,111,84,'#de5832');
    c.fillStyle=night;
    c.fill(new Path2D('M-7 162L29 145L71 140L102 118L162 118L186 134L221 131L221 184H-7Z'));
    for(const x of [45,166]){
      dot(x,178,24,night);dot(x,178,15,paper);dot(x,178,10,sea);
    }
    line(122,128,163,128,8,paper);line(7,163,34,159,7,amber);
    label('LAST FERRY',109,26,201,36,night);
    label('OVERLOOK   /   07',109,230,191,24,night);
    label('北 ふ 頭    •    Q 1',109,254,172,17,night);
  });
  tile(speaker,'#243139',()=>{
    for(let j=0;j<11;j++)for(let i=0;i<17;i++){
      const x=9+i*10+(j%2)*5,y=8+j*10;
      dot(x,y+1,3,'#687b7c');dot(x,y,3,'#0f171f');
    }
    label('N Q   •   I N T E R C O M',92,123,157,9);
  });
  tile(fire,'#a22e20',()=>{
    label('消 火 器',87,32,146,45);
  });
  tile(courier,'#ceb88b',()=>{
    for(let k=0;k<5;k++)line(14,73+k*9,142,73+k*9,4,night);
    label('紙',75,39,109,58,night);
    label('NORTH QUAY',257,34,195,29,night);
    label('PAPER ROUTE',257,66,195,28,night);
    label('Q 1   •   0 0 4 6',257,97,195,20,night);
  });
  tile(counter,sea,()=>{rim(464,112);label('ROOF  MEET',232,60,414,70);});
  tile(staff,night,()=>{label('夜 間  /  STAFF',124,35,223,31);label('NORTH QUAY',124,82,220,30,amber);});
  tile(ticket,paper,()=>{
    label('P A S S   07',119,33,212,39,night);
    for(let i=0;i<37;i++)line(11+6*i,60,11+6*i,95,1+i%4,night);
  });
  tile(clock,night,()=>{
    dot(56,56,54,paper);
    for(let i=0;i<12;i++){
      const x=Math.sin(i*Math.PI/6),y=Math.cos(i*Math.PI/6);
      line(56+x*39,56+y*39,56+x*48,56+y*48,i%3?2:4,night);
    }
    line(56,56,56,18,4,night);line(56,56,79,43,6,night);dot(56,56,5,'#c34125');
  });
  tile(upstairs,sea,()=>{
    for(let i=0;i<4;i++)line(14+9*i,46-i*8,23+9*i,46-i*8,6,paper);
    line(13,27,33,9,4,amber);line(20,9,34,9,4,amber);line(34,9,34,22,4,amber);
    label('ROOF',108,32,102,34);
  });
  tile(permit,'#e3c68b',()=>{
    label('Q1',68,40,96,60,night);label('NIGHT',68,88,114,31,night);
  });
  // The shift's paperwork is in the lower margin of the same print.
  tile(playlist,paper,()=>{
    label('QRY   88.7 MHz',102,25,169,24,'#991c18');
    label('深夜放送   /   NIGHT LOG',100,52,170,14,night);
    for(let i=0;i<7;i++){
      const y=80+i*20;
      line(13,y+8,195,y+8,1,night);
      if(i===2){c.fillStyle='#f6bf48';c.fillRect(11,y-9,179,16);}
      const entry=['01.50   Port report','01.56   Link check','02.00   Last Ferry','02.14   Quay traffic','02.25   Tern Point','02.45   North wind','03.00   News'][i];
      c.fillStyle=night;c.font='bold 13px monospace';c.textAlign='left';c.fillText(entry,14,y);
    }
  });
  tile(bulletin,'#1f414b',()=>{
    for(let i=1;i<13;i++)line(i*29,2,i*29,232,1,'#36626c');
    for(let j=1;j<8;j++)line(0,j*29,348,j*29,1,'#36626c');
    c.lineJoin='round';c.lineCap='round';
    for(const [ink,pts] of [[amber,[[44,187],[54,131],[95,121],[111,69],[192,89],[245,61],[295,82],[309,149],[242,168],[189,145],[158,180],[44,187]]],
      [mint,[[95,121],[147,146],[178,118],[245,121],[245,61]]],
      [paper,[[192,89],[178,118],[189,145]]]] as const){
      c.strokeStyle=ink;c.beginPath();
      for(const [x,y] of pts)c.lineTo(x,y);
      c.lineWidth=4;c.stroke();
      for(const [x,y] of pts){dot(x,y,6,ink);dot(x,y,3,night);}
    }
    label('港湾交通情報   /   HAMAKAZE',174,27,307,21);
    label('PA 07',122,103,59,13);label('Q1',208,70,28,13);
    label('17   CH    /    NORTH QUAY',167,211,246,14,mint);
  });
  tile(panel,'#282d33',()=>{
    for(let i=0;i<29;i++)for(let j=0;j<3;j++)dot(14+i*15.3,15+8*j,1.95,'#070d15');
    label('STUDIO    1',76,65,115,19);label('PGM    /    AUX',298,65,125,14,amber);
  });
  tile(remote,'#102126',()=>{
    label('FM   88.7',149,63,225,54,mint);label('ST',316,46,44,26,amber);
    label('受信中',358,84,121,21,mint);
  });
  tile(labelTape,'#151821',()=>{label('放送中',102,35,171,50,'#ff4925');});
  tile(cabin,'#e6d2a1',()=>{
    label('NO SMOKING',102,112,171,17,'#872f24');
    label('禁煙',102,56,157,62,'#872f24');
  });
  const map=new T.CanvasTexture(canvas);
  map.name='Overlook 07 / parking, club notices and passes';
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
