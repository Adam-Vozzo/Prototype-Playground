import { parkedInRow,plaza } from '../parking-area/plan.ts';
import type { Drive } from '../drive.ts';
import { inParkingBox,parkingCentre,parkingBox } from './parking-box.ts';
import { models } from '../chassis.ts';
import { spur,turningBay } from './spur.ts';
import { clamp,smooth } from '../route.ts';
import { bayWidth, fuelWidth, placeSite, type Roadside } from './service-sites.ts';
import type { Place } from './navigation.ts';

// Road x is positive on the right. These dimensions are shared by the
// swept collision volume and the visible doors, kerbs and parking lines.
export const workshop={end:20.5,front:-6.15,back:-15.2,head:4.22,centre:parkingCentre(true)};
export const stand={centre:parkingCentre(false),edge:-11.45};
export const enclosed=(p:Roadside)=>p.kind==='garage'||p.kind==='meet';
export function driveWidth(id:number,s:number){
  if(id===spur.road)return turningBay(s);
  if(id===spur.from){
    const gate=smooth((s-spur.station+17)/8);
    return Math.min(-plaza.kerb-4.8+gate*(plaza.kerb-spur.edge),bayWidth(id,s));
  }
  const fuel=fuelWidth(id,s);
  if(fuel)return Math.min(-stand.edge-4.8,fuel);
  const place=placeSite(id);
  if(place?.kind==='rest')return Math.min(-plaza.kerb-4.8,bayWidth(id,s));
  return place?Math.min(enclosed(place)?-workshop.back-4.8:-stand.edge-4.8,bayWidth(id,s)):0;
}
export class Visit {
  shutter=0;
  inside=false;
  stopped=false;
  departing=false;
  dwell=0;
  pending?:Place;
  blocked=false;alongside=false;
  private link=-1;
  private last=0;
  // End of the wall available to the front (or rear) bumper this tick.
  edge(d:Drive,id:number,s:number,dt:number){
    const site=placeSite(id);
    const z=site?s-site.s:0;
    const fresh=this.link!==id;
    this.blocked=this.alongside=false;
    if(fresh){
      this.shutter=this.dwell=0;this.stopped=this.inside=this.departing=false;
      this.link=id;this.last=z;
    }
    if(!site||!enclosed(site))return 0;
    const extent=models[d.car].nose;
    const side=Math.sign(z);
    const request=Math.abs(z)<workshop.end+36&&d.x<-4.6;
    // Photo and rendering use this simulation value too. It never advances
    // on draw, during pause, or while seeking between replay frames.
    const open=request||this.inside;
    this.shutter=site.kind==='meet'?1:clamp(this.shutter+dt*(open?1.13:-.62));
    const wall=workshop.end+extent;
    const past=Math.abs(z)<wall;
    if(!past)this.inside=false;
    else if(Math.abs(this.last)>=wall||fresh){
      const straddling=d.x<workshop.front+1.08&&d.x>-7.72;
      const entering=d.x<workshop.front;
      if(straddling||entering&&(d.x<-13.68||this.shutter*workshop.head<1.96)){
        this.blocked=true;
        this.last=side*(wall+.012);
        return this.last-z;
      }
      this.inside=entering;
    }
    this.last=z;this.alongside=past;
    return 0;
  }
  // Reserve every parking area for a deliberate stop. Driving along the
  // motorway or through an access lane cannot count as visiting a site.
  update(d:Drive,place:Place|undefined,ds:number,dt:number){
    const building=place?.kind==='garage'||place?.kind==='meet';
    const stall=place?.kind==='rest'&&parkedInRow(d.x,ds,d.yaw);
    if(!place||(!stall&&!inParkingBox(building,d.x,ds))){
      this.departing=!!place&&Math.abs(ds)<18&&(this.departing||this.stopped);
      this.stopped=false;this.dwell=0;
      return;
    }
    if(this.stopped||this.pending)return;
    const ready=(!building||this.inside)&&d.speed<parkingBox.stopSpeed&&d.gas<.29;
    this.dwell=ready?this.dwell+dt:0;
    if(this.dwell<.18)return;
    this.stopped=true;this.departing=false;this.pending=place;
    d.speed=d.yawRate=d.lateral=d.acceleration=d.gas=d.push=d.selector=0;
  }
  copy(){return Object.assign(new Visit(),this);}
}
