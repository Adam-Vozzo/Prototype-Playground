import type {Drive} from '../../drive.ts';
import type {Desk} from '../../on-foot/stations.ts';
import {counters} from '../../parking-area/plan.ts';
import {places} from '../navigation.ts';
import type {Roadside} from '../service-sites.ts';
import {teaHouse} from '../spur.ts';

// The price is printed on the machine or the menu. Unlike the automatic
// parking stamp this is optional and belongs only to the current walk.
const drinks={
  coffee:{name:'Yasen black coffee',price:120},
  tea:{name:'Hojicha',price:240},
};
export type Drink=keyof typeof drinks;
export type Gesture='smoke'|'drink';
const cigarettePrice=30;
export const burnTime=105; // Seconds on the same clock as the walking camera.
const tips:Record<number,number>={3:5,6:10,10:teaHouse.id,14:15,20:11};

export class Counter{
  readonly district:number;
  readonly house:boolean;
  readonly offer?:Drink;
  held?:Drink;
  servedAt=0;
  litAt?:number;
  private gesture?:Gesture;
  private started=0;
  // Use the walk clock for both hands. It stops while the Q6 is open.
  // A press during the handoff is held until the item clears the counter.
  active(clock:number){
    if(this.gesture==='smoke'&&this.smoking(clock)&&clock<this.started+2.42)return 'smoke';
    if(this.gesture==='drink'&&this.held&&clock<this.started+1.91)return 'drink';
  }
  elapsed(item:Gesture,clock:number){
    return this.active(clock)===item?Math.max(0,clock-this.started):0;
  }
  use(item:Gesture,clock:number){
    if(this.active(clock))return false;
    if(item==='drink'){
      if(!this.held)return false;
      this.started=Math.max(clock,this.servedAt+(this.held==='tea'?1.04:.75));
    }else{
      if(!this.smoking(clock)||clock>this.litAt!+burnTime-2.42)return false;
      this.started=Math.max(clock,this.litAt!+.49);
    }
    this.gesture=item;
    return true;
  }
  constructor(site:Roadside){
    this.house=site.id===teaHouse.id;
    this.district=site.id%places.length;
    if(this.house)this.offer='tea';
    else if(this.district===10)this.offer='coffee';
  }
  private destination(d:Drive){
    const j=d.freeway!;
    const id=this.house?0:tips[this.district];
    return id===teaHouse.id?j.places.find(p=>p.id===id):j.places[id];
  }
  desk(d:Drive,miles:boolean):Desk{
    const [title,action,text]=this.house?
      ['Nami tea house','Hojicha','On the back of the menu someone has drawn the bends down to the port. The last one is marked “watch the trucks”.']:
      counters[this.district];
    const items:Desk['items']=[];
    if(this.offer){
      const {name,price}=drinks[this.offer];
      items.push({key:'drink',text:this.held?name+'   /   In hand':name+'   /   ¥'+price,
        sub:this.held?'Enjoy the view':d.profile.cash<price?'Need ¥'+(price-d.profile.cash)+' more':this.house?'Roasted green tea':'Hot   /   No sugar',
        disabled:!!this.held||d.profile.cash<price});
      const short=cigarettePrice-d.profile.cash;
      items.push(this.smoking(d.clock)?
        {key:'stub',text:'Put out cigarette',sub:'Use the ashtray'}:
        {key:'smoke',text:'Light a cigarette   /   ¥'+cigarettePrice,
          sub:short>0?'Need ¥'+short+' more':'One cigarette',disabled:short>0});
    }
    const next=this.destination(d),trip=d.freeway!;
    if(next){
      const active=trip.target?.id===next.id;
      const distance=trip.preview(next).distance;
      items.push({key:'route',text:(active?'GPS set   /   ':'Set GPS   /   ')+next.name,
        sub:(distance/(miles?1609.344:1000)).toFixed(1)+(miles?' mi':' km'),active,disabled:active});
    }
    items.push({key:'shut',text:this.offer||action.startsWith('Check')?'Step away':'Thank the night shift',
      sub:this.house?'Return to the lookout':'Return to the car park'});
    return {title,text,items};
  }
  serve(d:Drive){
    if(this.held||!this.offer)return;
    const price=drinks[this.offer].price;
    if(d.profile.cash<price)return;
    d.profile.cash-=price;
    this.servedAt=d.clock;
    return this.held=this.offer;
  }
  smoking(clock:number){
    return this.litAt!==undefined&&clock>=this.litAt&&clock<this.litAt+burnTime;
  }
  light(d:Drive){
    if(!this.offer||this.smoking(d.clock)||d.profile.cash<cigarettePrice)return false;
    d.profile.cash-=cigarettePrice;
    this.litAt=d.clock;
    return true;
  }
  stubOut(){
    this.litAt=undefined;
    if(this.gesture==='smoke')this.gesture=undefined;
  }
  navigate(d:Drive){
    const next=this.destination(d);
    if(!next)return;
    d.freeway!.select(next);
    return next;
  }
}
