import type { Ink } from './ink.ts';

// Die-cut numbers for the speed window and start lights. Keeping a common
// advance and baseline stops the window jumping when 199 turns into 200.
const figures=[
  'M5 0H21L26 5V34L20 40H5L0 35V6ZM9 7L7 9V31L9 33H17L19 31V9L17 7Z',
  'M6 6L13 0H20V40H12V9H6Z',
  'M0 5L5 0H21L26 5V18L21 23H9L7 25V33H26V40H0V22L6 16H17L19 14V9L17 7H9L7 9V11H0Z',
  'M0 0H21L26 5V16L22 20L26 24V35L21 40H0V33H17L19 31V25L17 23H6V16H17L19 14V9L17 7H0Z',
  'M2 0H9L7 21H17V8H24V21H27V28H24V40H17V28H0Z',
  'M0 0H26V7H7V16H21L26 21V34L20 40H0V33H17L19 31V25L17 23H0Z',
  'M6 0H25V7H9L7 9V16H21L26 21V35L21 40H5L0 35V6ZM7 23V31L9 33H17L19 31V25L17 23Z',
  'M0 0H26V7L13 40H5L18 7H0Z',
  'M5 0H21L26 5V16L22 20L26 24V35L21 40H5L0 35V24L4 20L0 16V5ZM9 7L7 9V14L9 16H17L19 14V9L17 7ZM9 23L7 25V31L9 33H17L19 31V25L17 23Z',
  'M5 0H21L26 5V34L20 40H1V33H17L19 31V23H5L0 18V5ZM9 7L7 9V14L9 16H19V9L17 7Z',
  'M0 40V0H21L26 5V18L20 24L27 40H18L11 25H8V40ZM8 7V18H16L18 16V9L16 7Z',
];
const dies:Path2D[]=[];

export function numeral(c:Ink,n:number,x:number,y:number,h:number,colour:string,lean=.17){
  c.save();c.translate(x,y);c.scale(h/40,h/40);c.transform(1,0,-lean,1,-13+20*lean,-40);
  c.fillStyle=colour;c.fill(dies[n]??=new Path2D(figures[n]),'evenodd');c.restore();
}

// A low-resolution stopwatch. The shift in the decimal point and the open
// corners of the 4 stay visible at the smallest setting. One atlas per HUD.
const segments=[
  [0x3e,0x63,0x63,0x67,0x6b,0x73,0x63,0x63,0x3e],
  [0x0c,0x1c,0x3c,0x0c,0x0c,0x0c,0x0c,0x0c,0x3f],
  [0x3e,0x63,0x03,0x07,0x0e,0x1c,0x38,0x70,0x7f],
  [0x7e,0x03,0x03,0x06,0x1c,0x06,0x03,0x63,0x3e],
  [0x06,0x0e,0x1e,0x36,0x66,0x66,0x7f,0x06,0x06],
  [0x7f,0x60,0x60,0x7e,0x03,0x03,0x03,0x63,0x3e],
  [0x1e,0x30,0x60,0x7e,0x63,0x63,0x63,0x63,0x3e],
  [0x7f,0x03,0x06,0x06,0x0c,0x0c,0x18,0x18,0x18],
  [0x3e,0x63,0x63,0x63,0x3e,0x63,0x63,0x63,0x3e],
  [0x3e,0x63,0x63,0x63,0x63,0x3f,0x03,0x06,0x3c],
  [0,0,3,3,0,0,3,3,0],[0,0,0,0,0,0,0,3,3],
];

export function makeClock(){
  const sheet=document.createElement('canvas');
  // Supersample the edges of each phosphor square. The face is seen on a
  // slight rake and nearest-neighbour sampling drops strokes on a phone.
  const pitch=4;
  sheet.width=96*pitch;sheet.height=20*pitch;
  const a=sheet.getContext('2d')!;
  a.scale(pitch,pitch);
  for(let row=0;row<2;row++){
    a.fillStyle=row?'#ff8870':'#d7fff2';
    segments.forEach((glyph,i)=>glyph.forEach((mask,j)=>{
      for(let k=0;k<7;k++)if(mask&(64>>k))a.fillRect(i*8+k,j+row*10,.97,.95);
    }));
  }
  return (c:Ink,time:string,x:number,y:number,h:number,width:number,warning=false)=>{
    c.save();c.translate(x,y);
    const cols=time.includes('.')?8.2*(time.length-4)+4.5+21*.76:8.2*(time.length-1)+4.5;
    c.transform(Math.min(h/10,width/cols),0,-.158*h/9,h/9,0,0);
    for(const ch of time){
      const n=ch===':'?10:ch==='.'?11:Number(ch),small=n>=10;
      if(n===11)c.scale(.76,.76);
      c.drawImage(sheet,(n*8+(small?5:0))*pitch,warning?10*pitch:0,(small?2:7)*pitch,9*pitch,0,-9,small?2:7,9);
      c.translate(small?4.5:8.2,0);
    }
    c.restore();
  };
}
