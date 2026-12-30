import { centre, elevation } from '../../court.ts';
import type { Effect, Point } from '../../fight';
import { frameCourt } from '../../camera.ts';

const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export const floorHeight=(p:Point)=>56*elevation(p);
export const pitch=53*Math.PI/180;
const c=Math.cos(pitch),s=Math.sin(pitch);

// The exact pinhole projection used by the 3D camera, in CSS pixels.
// Only this study has perspective. The arena remains a circle in XZ.
export class Camera {
  width=1; height=1; scale=1; left=0; top=0;
  focusX=centre.x;focusY=centre.y;rise=0;distance=2650;
  private zoom=1;
  private previousSetting=1;
  resize(width:number,height:number){this.width=width;this.height=height;}
  scroll(y:number){this.zoom=clamp(this.zoom*Math.exp(-y*.0018),.27,1.25);}
  follow(player:Point,setting:number,blink?:Effect) {
    if(this.previousSetting!==setting)this.zoom=this.previousSetting=setting;
    const w=this.width,h=this.height;
    const normal=Math.min(w/1810,h/1270);
    const wide=Math.min(w/3630,h/3290);
    this.scale=Math.max(wide,this.zoom*normal);
    const focus=clamp((this.scale-wide)/(normal-wide),0,1);
    this.distance=2570*normal/this.scale;
    const frame=frameCourt(player,w/this.scale,h/this.scale,focus,blink);
    this.focusX=frame.x;
    this.focusY=frame.y-(.04*focus-.058*(1-focus))*h/this.scale;
    this.rise=56*frame.rise;
    this.left=this.focusX-w/(2*this.scale);
    this.top=this.focusY-h/(2*this.scale*s)-this.rise*c/s;
  }
  project(p:Point,altitude:number){
    const dy=p.y-this.focusY, dh=altitude-this.rise;
    const k=this.scale*this.distance/(this.distance-c*dy-s*dh);
    return {x:this.width/2+(p.x-this.focusX)*k,y:this.height/2+(dy*s-dh*c)*k,k};
  }
  screen(p:Point){return this.project(p,floorHeight(p));}
  onHelmet(p:Point,x:number,y:number){
    const head=this.project(p,floorHeight(p)+84);
    return Math.hypot(x-head.x,y-head.y)<=head.k*36;
  }
  world(x:number,y:number) {
    // Intersect the pointer ray with the sloped stair profile. The small
    // change in height between landings makes this a contracting iteration.
    const u=(x-this.width/2)/this.scale, v=(y-this.height/2)/this.scale;
    let h=this.rise;
    const pt={x:0,y:0};
    for(let n=0;n<12;n++) {
      const b=h-this.rise, z=(v*(this.distance-s*b)+this.distance*c*b)/(this.distance*s+v*c);
      pt.x=this.focusX+u*(this.distance-c*z-s*b)/this.distance;
      pt.y=this.focusY+z;
      const next=floorHeight(pt);
      if(Math.abs(h-next)<1e-7)break;
      h=next;
    }
    return pt;
  }
}
