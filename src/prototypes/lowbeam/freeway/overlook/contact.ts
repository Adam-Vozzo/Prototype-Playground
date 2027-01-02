import * as T from 'three';
import { inPerson } from '../../regulars/presence.ts';
import { floods,mid,regulars,top,type Stall } from './layout.ts';

// Each channel stores visibility to one roof lamp. Draw the shadows on
// the receiver, since these cars stay parked and ankles stay planted.
// Occlusion common to the three channels also masks the reflected sky.
export function paintDeck(stalls:Stall[],soles:T.Matrix4[]){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=512;
  const c=canvas.getContext('2d',{alpha:false})!;
  c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);
  c.setTransform(48,0,0,48,1024,256-48*mid);
  c.globalCompositeOperation='multiply';
  function pool(x:number,z:number,w:number,h:number,feather:number,weight:number,colour='0,0,0'){
    c.save();
    c.translate(x,z);c.scale(w+feather,h+feather);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    const stop=1-feather/(Math.min(w,h)+feather);
    g.addColorStop(0,'rgba('+colour+','+weight+')');
    g.addColorStop(stop,'rgba('+colour+','+weight*.86+')');
    g.addColorStop(1,'rgba('+colour+',0)');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);
    c.restore();
  }
  function local(x:number,z:number,yaw:number,draw:()=>void){
    c.save();c.translate(x,z);c.rotate(-yaw);draw();c.restore();
  }
  for(const [i,[a,h,b]] of floods.entries()){
    const channel=['0,255,255','255,0,255','255,255,0'][i];
    function project(x:number,z:number,high:number,yaw:number,w:number,d:number,weight:number){
      const m=(h-top)/(h-top-high);
      const reach=Math.max(0,Math.hypot(a-x,b-z)-8);
      const strength=weight*Math.max(0,1-reach*.1);
      if(strength===0)return;
      local(a+(x-a)*m,b+(z-b)*m,yaw,()=>{
        pool(0,0,w*m,d*m,.037+high*.136,strength,channel);
      });
    }
    for(const car of stalls){
      const {along,x,yaw,driver}=car;
      for(const shift of [-1.1,0,1.1]){
        const s=along+Math.sin(yaw)*shift,t=x+Math.cos(yaw)*shift;
        project(s,t,.53,yaw,.94,1.14,.95);
      }
      project(along,x,1.21,yaw,.78,1.29,.93);
      if(!inPerson(driver))continue;
      const person=regulars[driver];
      for(const [y,w,d] of [[.31,.25,.135],[.65,.24,.126],[.95,.202,.161],[1.24,.271,.154],[1.45,.232,.152],[1.64,.114,.12]])
        project(person.along,person.x,y,person.yaw,w,d,.73);
    }
    for(const v of [-1.71,-.85,0,.85,1.71]){
      project(-.17+v,-12.989,2.73,0,.93,1.84,.95);
      project(-.17+v,-12.989,1.16,0,.83,1.6,.95);
    }
    project(3.72,-12.21,.47,0,1.28,.367,.82);
  }
  for(const {along,x,yaw,driver} of stalls){
    local(along,x,yaw,()=>{
      for(const z of [-1.32,1.29]){
        for(const side of [-1,1]){
          const track=driver===4?(z<0?.814:.827):.775;
          pool(track*side,z,.13,.165,.128,1);
        }
      }
    });
    if(!inPerson(driver))continue;
    const person=regulars[driver];
    pool(person.along,person.x,.22,.24,.53,.41);
  }
  for(const {elements:m} of soles){
    c.save();c.transform(m[0],m[2],m[8],m[10],m[12],m[14]);
    pool(0,-30,53,59,47,.99);pool(0,78,61,103,47,.99);c.restore();
  }
  for(const [x,,z] of floods)pool(x,z+(z<mid?-.94:.94),.295,.295,.37,.92);
  for(const x of [2.86,4.58])pool(x,-12.21,.165,.354,.266,.92);
  const tex=new T.CanvasTexture(canvas);
  tex.name='Overlook · three practicals and contact';
  tex.anisotropy=4;
  return tex;
}
