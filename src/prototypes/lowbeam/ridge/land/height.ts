import {clamp, smooth} from '../../route.ts';
import {apron, ridge, summit} from '../route.ts';
import {cleft,hillside,noise,pitch} from './relief.ts';

const end=summit+apron;
type Mark={x:number;z:number;s:number};
const bins=new Map<number,Mark[]>();
const cell=32,reach=64;
function indexRoute(){
  for(let s=-apron;s<=end;s+=8){
    const p=ridge.frame(s).p;
    const mark={s,x:p.x,z:p.z};
    for(let i=Math.floor((p.x-reach)/cell);i<=Math.floor((p.x+reach)/cell);i++){
      for(let j=Math.floor((p.z-reach)/cell);j<=Math.floor((p.z+reach)/cell);j++){
        const key=i+j*1024;
        let row=bins.get(key);
        if(!row)bins.set(key,row=[]);
        row.push(mark);
      }
    }
  }
}

// Use the road's analytic frame to undo the arc offset. On a tight bend
// one metre of centreline can mean half a metre on the inside shoulder.
function station(x:number,z:number){
  if(!bins.size)indexRoute();
  const row=bins.get(Math.floor(x/cell)+Math.floor(z/cell)*1024);
  if(!row)return Infinity;
  let s=Infinity,min=reach*reach;
  for(let i=0;i<row.length;i++){
    const p=row[i],dx=x-p.x,dz=z-p.z,d=dx*dx+dz*dz;
    if(d<min){min=d;s=p.s;}
  }
  if(!Number.isFinite(s))return s;
  for(let j=0;j<2;j++){
    const n=Math.round(s),a=ridge.frame(n),dx=x-a.p.x,dz=z-a.p.z;
    const along=dx*a.r.z-dz*a.r.x,lateral=dx*a.r.x+dz*a.r.z;
    s=clamp(n+clamp(along/Math.max(.15,Math.cos(a.slope)-lateral*a.curve),-5,5),-apron,end);
  }
  return s;
}

const band=(s:number,lo:number,hi:number,ease:number)=>smooth((s-lo)/ease+1)*smooth((hi-s)/ease+1);
export function bench(s:number,side:number){
  const landing=side<0?band(s,5770,end,45):band(s,5970,end,30);
  return Math.max(band(s,-200,130,44),landing,
    side<0?Math.max(band(s,600,1170,50),band(s,4950,5100,32)):0);
}

export type Foot={s:number;d:number;side:number;height:number};
export function project(x:number,z:number,foot:Foot){
  const s=station(x,z);
  foot.s=s;
  if(!Number.isFinite(s)){foot.d=Infinity;return;}
  const n=Math.min(end-1,Math.floor(s)),a=ridge.frame(n),b=ridge.frame(n+1),f=s-n;
  const dx=x-a.p.x-(b.p.x-a.p.x)*f,dz=z-a.p.z-(b.p.z-a.p.z)*f;
  foot.d=Math.sqrt(dx*dx+dz*dz);
  foot.side=dx*a.r.x+dz*a.r.z<0?-1:1;
  foot.height=a.p.y+(b.p.y-a.p.y)*f-.14;
}

// Leave a level pad for the village, start, shrine and summit. On the
// exposed cuts use a gravel toe, broken face and softer upper shoulder.
function bank(x:number,z:number,{s,d,side,height}:Foot){
  if(d<5.75)return height;
  if(d>=60)return hillside(x,z);
  const pad=bench(s,side),u=Math.max(0,d-6.21-pad*20);
  if(u>=34)return hillside(x,z);
  const fall=smooth((d-5.75)/1.5);
  const gravel=fall*(noise(x*.32,z*.32)*.037+noise(x*.15,z*.15)*.045-.043);
  if(!u)return height+gravel;
  const slope=pitch(s,side),inland=smooth((slope-.23)/1.2);
  const ribs=noise(s*.057,side*3.6+u*.039),talus=noise(s*.15,side*9+u*.14);
  const toe=.72+inland*(.67+ribs*.78+talus*.32);
  const rise=u*.29+Math.max(0,u-toe)*.93-Math.max(0,u-13)*.67-Math.max(0,u-22)*.42;
  const blocks=(.35-Math.abs(ribs))*(1.6+inland*3)+talus*(.36+inland*.88);
  const skin=noise(x*.48,z*.48)*.27+noise(x*.23,z*.23)*.35;
  const roughness=(blocks+skin)*(.46+inland*.52)*smooth(u/4.5);
  const crown=height+gravel+slope*rise+roughness;
  if(u<=11)return crown;
  return crown+(hillside(x,z)-crown)*smooth((u-11)/23);
}

// The first bend and the exposed run to Sunrise Point each overlook a
// hanging valley. Follow the road closely at the lip, then open the hollow
// into a broad fan towards the east, clear of the neighbouring traverse.
function lookout(x:number,z:number,y:number,foot:Foot){
  const high=z< -2950;
  if(high?x< -1400||x> -230||z< -3610:x< -103||x>454||z< -680||z>50)return y;
  const at=high?5830:336,centre=ridge.frame(at);
  const dx=x-centre.p.x,dz=z-centre.p.z;
  const across=dx*centre.r.x+dz*centre.r.z,along=dx*centre.r.z-dz*centre.r.x;
  const gap=foot.d,far=smooth((gap-25)/34);
  let d=across,s=at+along,plane=centre.p.y-.14+(high?.006:.049)*along;
  if(far<1){
    if(foot.side<0||Math.abs(foot.s-at)>280){
      if(far===0)return y;
    }else{
      d=gap+(d-gap)*far;
      s=foot.s+(s-foot.s)*far;
      plane=foot.height+(plane-foot.height)*far;
    }
  }
  if(d<=6.5)return y;
  const spread=Math.max(0,d-25);
  const cut=high?band(s,5690,5940+spread*2.7,30+spread*.61)
    :band(s,216,416+spread*1.1,37+spread*.83);
  if(!cut)return y;
  const room=foot.side<0||Math.abs(foot.s-at)>280?far:1;
  const width=130+smooth((along+92)/424)*452;
  const extent=high?band(x,-1300,-310,80)*band(z,-3550,-3090,130)*smooth((width-across)/(.59*width))
    :band(x,-40,396,50)*band(z,-611,-13,61);
  const q=(d-6.5)*smooth((d-6.5)/1.2);
  const rock=noise(x*.038,z*.045)*.31+noise(x*.092,z*.08)*.13;
  const fall=(1.58+rock)*q/(1+1.58*q/(high?380:68));
  return y+Math.min(0,plane-fall-y)*cut*room*extent;
}

export function sample(x:number,z:number,foot:Foot){
  project(x,z,foot);
  return cleft(x,z,lookout(x,z,bank(x,z,foot),foot));
}

/** World-space elevation in metres, available before terrain preparation. */
export function ground(x:number,z:number):number{
  return sample(x,z,{s:0,d:0,side:0,height:0});
}
