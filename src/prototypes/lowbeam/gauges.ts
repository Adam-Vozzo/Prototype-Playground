import type { Drive } from './drive.ts';
import { createSignal, guidance, start, transmission } from './instruments/calls.ts';
import { createCluster, createStrip } from './instruments/cluster.ts';
import { createMap } from './instruments/map.ts';
import { createService } from './instruments/service.ts';
import { createTiming } from './instruments/timing.ts';
import { interfaceScale, type Options } from './preferences.ts';
import { clamp, smooth } from './route.ts';
import type { Lap } from './tape.ts';

export function createGauges(canvas:HTMLCanvasElement){
  const c=canvas.getContext('2d')!;
  const cluster=createCluster(),map=createMap(),timing=createTiming(),service=createService();
  const signal=createSignal(),strip=createStrip();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let tools:HTMLElement|null=null,status:HTMLElement|null=null;
  let edge=0,top=0,toolsLeft=0,toolsBottom=0,bottom=0;

  function draw(d:Drive,opt:Options,touch:boolean,best?:Lap,rear=false){
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio);
    if(!w||!h)return;
    const width=Math.round(w*dpr),height=Math.round(h*dpr);
    const resize=canvas.width!==width||canvas.height!==height;
    if(resize){canvas.width=width;canvas.height=height;}
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
    // The controls are replaced on menu/input changes. Read their actual
    // bounds once at that point, never force a style pass per instrument.
    if(resize||!tools?.isConnected){
      const host=canvas.parentElement;
      tools=host?.querySelector<HTMLElement>('.lb-tools')??null;
      const hands=host?.querySelector<HTMLElement>('.lb-hands');
      status=host?.querySelector<HTMLElement>('.lb-status')??null;
      toolsLeft=tools?.offsetLeft??w;
      toolsBottom=(tools?.offsetTop??0)+(tools?.offsetHeight??0);
      edge=clamp(w*.024,10,56);top=tools?.offsetTop??Math.max(9,h*.025);
      // Keep the gauges stationary when the approach button appears.
      const pullIn=!touch&&w<660&&d.freeway;
      const coach=!touch&&w>620&&w<795&&h>390&&host?.querySelector('.lb-coach');
      const inset=pullIn?h*.035+52:coach?h*.035+42:clamp(h*.033,12,56);
      bottom=touch?(hands?.offsetTop??h-clamp(h*.16,70,113)-10)-8:h-inset;
    }
    const motion=reduced.matches?0:opt.motion,units=opt.units;
    const nav=d.mode==='cruise'?d.freeway:undefined;
    // Size from the actual desktop playing surface. Leave the compact
    // layout available for smaller windows and as an explicit preference.
    const desktop=w>=961&&h>=501&&!touch;
    const zoom=desktop?interfaceScale(opt.uiScale):1;
    const unit=clamp(Math.min(w/1240,h/760),.82,zoom>1?3:1.5)*zoom;
    const portrait=w<h*.91;
    const room=w>=700&&h>450?234:215;
    const clockScale=!portrait&&!nav&&w<640?.75:unit;
    // In landscape, choose the shoulder-key timer when its wider case
    // would force the fuel and condition windows into the camera notice.
    const free=toolsLeft-edge;
    // In portrait a race cue lives under the receiver. Leave it a legible
    // width beside the clock, even when a camera or radio notice appears.
    const budget=portrait&&!nav?Math.min(free-7,w-2*edge-194):free-(nav&&!portrait&&free>=235?145:7);
    const scoreW=Math.max(90,Math.min((room+(d.mode==='duel'&&!d.pair?28:0))*clockScale,budget,w*.45));
    const slot=edge+scoreW+12,limit=nav?346:282;
    const gap=toolsLeft-slot;
    // Leave a steady shelf for turns even between junctions. In a short
    // windscreen the service pair may also need the row below the radio.
    const clearance=nav&&gap<132.5?105:d.rally&&gap<limit*.74?86:64;
    const available=portrait?bottom-h*.68:bottom-toolsBottom-clearance;
    const size=Math.min(unit,w*(portrait?.55:.318)/320,available/228);
    const compact=(opt.cam===2&&!rear)||size<.51;
    const scale=compact?Math.min(unit*1.04,(w*.47)/148):size;
    const side=w-edge-(compact?148:318)*scale;
    const base=bottom-(compact?63:227)*scale;
    // Leave the centre of the picture to the car. On a narrow screen the
    // same readings go between the timer and controls or under the controls.
    // On a larger instrument setting the two service pods would cover
    // the outside tail lamp in a turn. Group them with the GPS instead.
    const byMap=!!nav&&desktop&&zoom>1&&!compact&&side-69*scale<w*.67;
    const band=!!nav&&!byMap&&(scale<.75||side-(compact?183:69)*scale<w*.59);
    const under=band&&gap<132.5;
    const below=band||gap<limit*.74;
    const next=nav?.nextFork();
    const fork=next&&next.distance<=450&&next.link.next.length>=2?next:null;
    const tuck=!!fork&&(!!status?.firstChild||(below&&!portrait&&h<450));
    c.save();c.translate(edge,top+3);c.scale(clockScale,clockScale);
    timing(c,d,best,units,scoreW/clockScale,nav,tuck,dpr*clockScale);c.restore();

    if(band){
      const width=Math.min(204,under?w-edge-slot:gap-7);
      c.save();c.translate(under?w-edge-width:slot+(gap-width)*.5,under?toolsBottom+3:top+3);
      service(c,d.fuel,d.damage,dpr,false,width);c.restore();
    }
    const separate=under||below&&portrait&&!!nav&&w-slot<limit*.77;
    const left=separate?edge:slot,right=below?w-edge:toolsLeft-8;
    const fitting=Math.min(unit,(right-left)/limit);
    const half=fitting*limit*.5;
    const x=clamp(w/2,left+half,right-half);
    const row=separate?Math.max(toolsBottom+(under?41:0),top+96*unit)+5:
      below?toolsBottom+(d.rivalFinish?55:5):top;
    if(d.waiting||d.countdown>0||d.time<.58){
      c.save();c.translate(x,row+fitting*36);c.scale(fitting,fitting);
      start(c,d,tools?.dataset.input??(touch?'touch':'keys'),motion,signal);c.restore();
      if(d.mode==='duel'&&!d.waiting&&d.countdown>0&&!status?.firstChild){
        // A long radio line spans both units on phones during staging.
        const across=portrait&&below,z=across?unit:fitting;
        const caption=across?top+157*z:row+89*z;
        const space=across?w-2*edge:2*Math.min(x-left,right-x);
        if(caption+18*z<base){
          c.save();c.translate(across?w*.5:x,caption);c.scale(z,z);
          transmission(c,d,units,Math.min(414,space/z),signal);c.restore();
        }
      }
    }else{
      c.save();c.translate(x,row+fitting*30);c.scale(fitting,fitting);
      guidance(c,d,units,nav,fork,tuck,motion,signal);c.restore();
    }

    // The lower instruments give a little under acceleration. Keep the
    // physical buttons, timing clock and overhead route signs anchored.
    const flex=motion*Math.min(1,edge/22,unit)*(touch?.56:1);
    const speed=smooth((d.speed-27)/47);
    const burst=d.boostEnvelope*(1+d.boostKick);
    const spread=flex*(3.6*speed+3.3*burst);
    const sway=flex*clamp(d.roll*40,-2.4,2.4);
    const dip=flex*(clamp(-d.pitch*48,-2.2,2.2)+1.8*speed+2.6*burst);
    c.save();c.translate(side+spread+sway,base+dip);c.scale(scale,scale);
    if(nav&&!band&&!byMap)service(c,d.fuel,d.damage,scale*dpr,compact);
    if(compact)strip(c,d,units,motion,scale*dpr);
    else cluster(c,d,units,scale*dpr,motion);
    c.restore();
    const mapSize=Math.min(unit*1.05,w*(portrait?.37:.24)/190,
      portrait?Math.max(.53,(bottom-h*.675)/182):Math.max(.5,(bottom-top-105)/186));
    c.save();c.translate(edge+92*mapSize-spread+sway,bottom-88*mapSize+dip*.84);c.scale(mapSize,mapSize);
    map(c,d,nav,units,mapSize*dpr,mapSize<.76);
    if(byMap){
      c.translate(93,-89);
      service(c,d.fuel,d.damage,mapSize*dpr,false,0,true);
    }
    c.restore();
  }
  return {draw};
}
