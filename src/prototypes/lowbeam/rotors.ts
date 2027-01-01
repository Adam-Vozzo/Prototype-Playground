import type { Car } from './chassis.ts';
import { clamp } from './route.ts';

// Masses in kg. Use the friction rings alone for heat capacity. These are
// tuning values for the three fictional chassis, independent of braking force.
const setup=[
 {mass:1430,bias:.67,front:7.45,rear:5.62},
 {mass:1350,bias:.57,front:7.31,rear:6.71},
 {mass:1080,bias:.72,front:5.72,rear:4.27},
] as const;

class Axle {
 // Both temperatures are rises above ambient. Keep a thin, fast-responding
 // surface on the friction ring. It can glow before the whole disc gets hot.
 core=0;
 skin=0;
 get glow(){return clamp(this.skin/870);}
 step(dt:number,rise:number,cooling:number){
   if(!rise&&!this.skin&&!this.core)return;
   const fraction=.16;
   this.skin+=rise*.88/fraction;
   this.core+=rise*.12/(1-fraction);
   const diffusion=(this.skin-this.core)*(1-Math.exp(-dt*.74));
   this.skin-=diffusion*(1-fraction);
   this.core+=diffusion*fraction;
   const loss=cooling+this.skin*this.skin*.000000019;
   this.skin*=Math.max(0,1-dt*loss*1.4);
   this.core*=Math.max(0,1-dt*loss*.78);
   if(this.skin+this.core<.002)this.core=this.skin=0;
 }
}

export class Rotors {
 front=new Axle();
 rear=new Axle();
 step(car:Car,dt:number,v:number,braking:number,slide:number,water:number){
   const spec=setup[car];
   // Convert the distance actually covered under pedal load into work at
   // each disc. Collision losses and aerodynamic drag never reach the rotors.
   const perSide=spec.mass*v*dt*.84*.5/486;
   const front=perSide*braking*spec.bias/spec.front;
   // A locked rear tyre dissipates most of its energy at the road surface.
   const rear=perSide*(braking*(1-spec.bias)+slide*1.31)/spec.rear;
   const cooling=.018+Math.min(v,105)*(.00073+.00032*clamp(water));
   this.front.step(dt,front,cooling);
   this.rear.step(dt,rear,cooling*.94);
 }
 copy(){
   const other=new Rotors();
   Object.assign(other.front,this.front);
   Object.assign(other.rear,this.rear);
   return other;
 }
}
