import { Kit } from '../stations/stock.ts';
import type { Print } from '../stations/print.ts';

// X follows traffic, height starts at the deck, +Z faces the driver's aisle.
export const timber=1, steel=2, rubber=3, stone=4, canvas=5, paint=6, glass=7, lit=8, paper=11;
export const oak=0xc47739, ash=0xe1ac67, walnut=0x6b3926, tar=0x262630, iron=0x34414b,
  bronze=0xc88d42, nickel=0xbcc9ca, milk=0xffefd0, amber=0xffb02d, black=0x131c25,
  opal=0xffdeb0, blue=0x65e6e3, vermilion=0xd64422;
export const sides=[-1,1] as const;
type Profile=[y:number,r:number];
export type Point=[x:number,y:number,z:number];
export class Yard extends Kit {
  fine=false;
  pitch(x:number,y:number,z:number,a:number,build:()=>void){
    const start=this.xyz.length,cs=Math.cos(a),sn=Math.sin(a);
    build();
    for(let j=start;j<this.xyz.length;j+=3){
      const h=this.xyz[j+1],d=this.xyz[j+2];
      this.xyz[j]+=x;this.xyz[j+1]=y+h*cs-d*sn;this.xyz[j+2]=z+h*sn+d*cs;
    }
  }
  // A stepped lathe profile. End on the axis to close a solid, or return
  // down the inside to leave the throat of an open bowl clear.
  turn(x:number,y:number,z:number,profile:Profile[],color:number,finish=steel,n=12){
    for(let i=0;i<n;i++){
      const angle=i*2*Math.PI/n,next=(i+1)*2*Math.PI/n;
      const at=([h,r]:Profile,a:number):Point=>[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r];
      for(let j=1;j<profile.length;j++){
        const lo=profile[j-1],hi=profile[j];
        this.quad(at(lo,angle),at(lo,next),at(hi,next),at(hi,angle),color,finish);
      }
    }
  }
  pin(x:number,z:number,bottom:number,top:number,r:number,color:number,finish=steel,n=8){
    this.turn(x,0,z,[[bottom,0],[bottom,r],[top,r],[top,0]],color,finish,n);
  }
  disc(x:number,y:number,z:number,r:number,d:number,color:number,finish=steel,n=12){
    this.ring(x,y,z-d,r,z,r,color,finish,1,n);
    this.ring(x,y,z,r,z,0,color,finish,1,n);
    this.ring(x,y,z-d,r,z-d,0,color,finish,1,n);
  }
  backToBack(x:number,y:number,z:number,angle:number,w:number,h:number,d:number,mark:Print,light:number,color:number){
    this.set(x,y,z,angle,()=>{
      this.block(0,0,0,w+.07,h+.07,d-.016,color,paint);
      for(const sign of sides)this.set(0,0,0,sign===1?0:Math.PI,()=>{
        this.panel(0,0,d/2,w,h,.006,mark,light,color);
      });
    });
  }
}

export const districts=[
  {id:3,name:'Furnace Works',banner:'EMBER RAMEN',small:'BONE BROTH   /   03',color:0xb12f23,accent:0xff9e33},
  {id:6,name:'Salt Market',banner:'SALT MARKET',small:'ORCHARD   /   06',color:0x106c57,accent:0xffb735},
  {id:10,name:'Tern Point',banner:'TERN  24',small:'HOT  +  COLD',color:0x0b657f,accent:0x82fff1},
  {id:14,name:'Ferry Landing',banner:'FERRY TICKETS',small:'NIGHT  CROSSING',color:0x194d87,accent:0xffbf46},
  {id:20,name:'Zinc Quay',banner:'ZINC  TACKLE',small:'RODS   /   LIVE BAIT',color:0x135b5b,accent:0xff8d44},
  {id:5,name:'Signal Ridge',banner:'SIGNAL  RIDGE',small:'SIGNAL  MAST',color:0x123d60,accent:0xffcc4d},
  {id:9,name:'Beacon Hill',banner:'BEACON  HILL',small:'LIGHT  STATION',color:0xad4028,accent:0xffb045},
  {id:11,name:'Lantern Strait',banner:'LANTERN  STRAIT',small:'SUSPENSION  SPAN',color:0x78355b,accent:0xff9463},
  {id:18,name:'Tidal Flats',banner:'TIDAL  FLATS',small:'WETLAND  VIEW',color:0x235e54,accent:0x99f4c4},
] as const;
export type District=typeof districts[number];
