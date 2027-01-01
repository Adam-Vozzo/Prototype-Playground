import { CanvasTexture,SRGBColorSpace } from 'three';

// One shared sheet. u=.5 faces the player, the ingredients and product
// codes meet at the back seam. No font load or image request at pickup.
export function packaging(){
 const sheet=document.createElement('canvas');
 sheet.width=896;sheet.height=1536;
 const g=sheet.getContext('2d')!;
 const tau=Math.PI*2;
 function paint(x:number,y:number,w:number,h:number,c:string){g.fillStyle=c;g.fillRect(x,y,w,h);}
 function dot(x:number,y:number,r:number,c:string){
   g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
 }
 function text(s:string,x:number,y:number,size:number,c:string,width=378,font='800'){
   g.font=font+' '+size+'px Arial, sans-serif';g.fillStyle=c;
   g.textAlign='center';g.fillText(s,x,y,width);
 }
 function stroke(c:string,w:number){
   g.lineWidth=w;g.strokeStyle=c;g.stroke();
 }
 function base(row:number,colour:string){
   g.setTransform(1,0,0,1,0,512*row);
   paint(0,0,896,512,colour);g.save();g.beginPath();g.rect(0,0,896,512);g.clip();
 }
 function back(row:number,c:string,ink:string){
   paint(42,66,144,363,c);
   for(let i=0;i<18;i++){
     paint(52,117+i*14,i%5===4?70:124,Math.floor(i/6)===i/6?6:3,ink);
   }
   text(['BLACK','SUDACHI','MILK TEA'][row],114,101,21,ink,123);
   text('06  •  245 mL',114,407,22,ink,125);
   paint(745,219,111,183,'#f6efde');
   for(let i=0;i<34;i++)if((i%6)!==3)paint(750+i*3,233,1+(i*19%5===3?2:0),125+(i>29||i<3?12:0),'#151a23');
   text('18 00'+(33+row)+' 06',800,389,12,'#151a23',96);
   text('NORTH QUAY',800,111,20,ink,128);
   text('BATCH  /  0'+(row+1),800,138,16,ink,128);
   g.restore();
 }
 const cream='#fff3cd',brass='#e3ae61',dark='#291815',paper='#f8ead1',red='#d04525';
 base(0,dark);
 for(let i=0;i<9;i++)paint(0,32+i*4,896,1.8,i%3===0?brass:'#95582c');
 paint(0,444,896,26,'#bf4527');paint(0,486,896,3,brass);
 dot(448,157,71,brass);dot(448,157,65,dark);dot(448,157,60,red);
 // The moon and a six-car electric moving along the harbour.
 dot(464,142,38,cream);
 g.beginPath();g.moveTo(370,197);g.lineTo(432,141);g.lineTo(467,181);g.lineTo(498,149);g.lineTo(535,198);g.fillStyle=dark;g.fill();
 for(let i=0;i<5;i++)paint(383,177+i*8,130,3,i%2===0?brass:cream);
 text('Y A S E N',448,257,31,brass);text('BLACK',448,343,98,cream,331,'italic 900');
 text('NIGHT   COFFEE',448,390,35,brass,312);
 text('SLOW   ROAST    /    NO   SUGAR',448,423,18,paper);
 text('SHIOHAMA   •   NORTH QUAY',448,464,16,paper);
 back(0,brass,dark);
 const green='#123f36',lime='#c3e638',sky='#1aaaae';
 base(1,lime);
 g.save();g.translate(448,266);g.rotate(-.21);
 for(let i=-8;i<10;i++)paint(-625,66+i*28,1280,6,'#daee72');
 paint(-620,-42,1240,120,green);
 paint(-620,128,1240,119,sky);paint(-620,138,1240,8,'#9be0c9');
 for(let i=0;i<28;i++)dot(-440+i*32,160+(i*37)%74,3+i%8,cream);
 g.restore();
 dot(444,133,86,green);dot(444,133,78,cream);
 for(let i=0;i<9;i++){
   g.fillStyle=i%3?lime:'#92bd33';g.beginPath();g.moveTo(444,133);g.arc(444,133,68,i*tau/9+.045,(i+1)*tau/9-.045);g.fill();
 }
 g.save();g.translate(448,267);g.rotate(-.21);
 text('SUDACHI',0,31,88,'#fffffa',351,'italic 900');
 text('C I T R U S    S O D A',0,116,26,green,300);
 g.restore();text('SPARKLING     245 mL',443,454,21,'#fff',280);
 text('ISLAND   FRUIT   CO.',449,36,19,green);
 back(1,cream,green);
 const navy='#233b4d',tea='#c37231';
 base(2,tea);
 for(let i=0;i<34;i++)paint(i*27-8,0,6,512,'#d59450');
 paint(0,59,896,359,paper);paint(0,77,896,6,navy);paint(0,401,896,6,navy);
 dot(448,161,62,navy);
 // A late ferry in a porthole.
 g.beginPath();g.moveTo(401,175);g.lineTo(491,175);g.lineTo(474,192);g.lineTo(411,192);g.fillStyle=cream;g.fill();
 paint(416,149,59,21,cream);paint(430,131,18,17,red);
 for(let i=0;i<5;i++)paint(422+10*i,154,5,6,navy);
 for(let i=0;i<2;i++){g.beginPath();g.arc(448,105,93+i*6,.99,2.15);stroke('#8dbec8',3);}
 text('PORT No. 6',448,279,60,navy,332,'italic 800');
 text('MILK  TEA',448,352,78,tea,336);
 text('B L A C K     T E A    +    M I L K',448,382,19,navy);
 text('WARM    /    245 mL',448,478,28,cream);
 back(2,cream,navy);
 const map=new CanvasTexture(sheet);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 return map;
}
