import * as T from 'three';
import { bayWidth } from '../service-sites.ts';
import { plan } from '../surface/plan.ts';
import { key, type Rect } from './plates.ts';
import type { Site } from './plan.ts';

const zinc=0xa4afaf, iron=0x586267, seam=0x30383a, rim=0xc6ccc6;
const up=new T.Vector3(0,1,0), span=new T.Vector3(1,0,0);
const sides=[-1,1];
export const stride=16;
type Payload={base:number[],detail:number[]};
export type Kit={block:Float32Array,tube:Float32Array,trim:Float32Array,round:Float32Array};

// Local +z points back towards the approaching driver. The two surfaces of
// a folded box are distinct even in the mirror. Only its front takes art.
export function install(site:Site,rect:(name:string)=>Rect):Kit {
  const {link,s,kind,side}=site;
  const {p,r,u,f,curve}=link.frame(s), edge=link.half(s);
  const frame=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(r,u,f.negate()));
  const nearby=plan(link).lamps.filter(l=>Math.abs(l.s-s)<30);
  const pos=new T.Vector3(),aim=new T.Vector3(),q=new T.Quaternion(),color=new T.Color();
  const keyLight=new T.Vector3();
  const boxes:Payload={base:[],detail:[]}, pipes:Payload={base:[],detail:[]};
  function piece(stock:Payload,x:number,y:number,z:number,w:number,h:number,d:number,
                 coat:number|Rect,style:number,detail:boolean) {
    const a=detail?stock.detail:stock.base;
    pos.copy(p).addScaledVector(r,x).addScaledVector(u,y).addScaledVector(f,z);
    q.premultiply(frame);
    a.push(pos.x,pos.y,pos.z,style,q.x,q.y,q.z,q.w,w,h,d);
    if (typeof coat==='number') {
      color.setHex(coat);
      // Bake only the contribution of fixed poles. Wet glints, retroreflection
      // and the moving headlights still follow the player in the shader.
      let red=.058,green=.082,blue=.115,strongest=0;
      keyLight.set(0,1,0);
      for (const l of nearby) {
        const power=l.power*.27/(19+l.position.distanceToSquared(pos));
        red+=l.color.r*power;green+=l.color.g*power;blue+=l.color.b*power;
        if (power>strongest) { strongest=power;keyLight.copy(l.position).sub(pos); }
      }
      keyLight.normalize();
      a.push(Math.atan2(keyLight.x,keyLight.z),color.r*red,color.g*green,color.b*blue,keyLight.y);
    } else a.push(0,...coat);
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number|Rect,
               detail=false,yaw=0,style=0) {
    q.setFromAxisAngle(up,yaw);
    piece(boxes,x,y,z,w,h,d,color,style,detail);
  }
  function tube(x:number,y:number,X:number,Y:number,d:number,color:number,z=0,detail=false,end=z) {
    aim.set(X-x,Y-y,end-z);
    const h=aim.length();
    q.setFromUnitVectors(up,aim.normalize());
    piece(pipes,(x+X)/2,(y+Y)/2,(z+end)/2,d,h,d,color,0,detail);
  }
  // The lamp pivots about its long axis. Positive local z faces the
  // driver, so a negative pitch turns the prism tray towards the sign.
  function flood(x:number) {
    const axis=5.907,at=1.143,pitch=-.096;
    const c=Math.cos(pitch),s=Math.sin(pitch);
    function head(dx:number,y:number,z:number,w:number,h:number,d:number,
                  tint:number,trim=true,style=0) {
      q.setFromAxisAngle(span,pitch);
      piece(boxes,x+dx,axis+c*y-s*z,at+s*y+c*z,w,h,d,tint,style,trim);
    }
    // Strut from the foot of the upright to the cantilever. Leave a
    // reveal between the inclined strut and the folded cassette above.
    box(x,5.903,.672,.096,.085,1.032,iron);
    box(x,5.985,.284,.169,.226,.122,iron,true);
    tube(x,6.055,x,5.904,.054,zinc,.293,true,.879);
    box(x,5.887,.973,.181,.121,.274,zinc,true);
    head(0,-.003,0,1.098,.114,.244,0x707c81,false);
    head(0,.068,0,1.035,.037,.207,rim,false,3);
    head(0,.048,0,1.093,.033,.256,seam);
    head(0,.029,.126,1.094,.027,.023,zinc);
    head(0,-.029,.122,1.093,.021,.027,iron);
    head(0,.063,-.115,1.068,.044,.02,zinc);
    // Three light baffles divide the glass into four banks. The two
    // catches project over the near edge, clear of the active aperture.
    for (const j of [-1,0,1]) head(j*.25875,.074,0,.018,.039,.238,iron);
    for (const k of sides) {
      head(k*.544,.009,0,.066,.146,.275,zinc);
      head(k*.548,.011,0,.044,.109,.283,iron);
      head(k*.388,.014,.126,.047,.111,.037,rim);
      tube(x+k*.568,axis,x+k*.599,axis,.084,seam,at,true);
      tube(x+k*.594,axis,x+k*.612,axis,.051,rim,at,true);
    }
    for (const z of [-.089,-.03,.03,.089]) head(0,-.072,z,1.028,.036,.02,iron);
  }

  function foot(k:number,top:number,gantry:boolean) {
    const x=k*(edge+.62),diameter=gantry?.278:top>4?.137:.109;
    // The outboard column sits on a steel corbel fixed into the concrete
    // return at edge+.48, behind both the handrail and wire screen.
    box(k*(edge+.626),.524,0,.366,.202,gantry?.64:.363,iron);
    box(k*(edge+.517),.214,0,.11,.571,gantry?.53:.29,iron,true);
    tube(k*(edge+.496),.05,k*(edge+.748),.489,gantry?.157:.108,zinc,0,true);
    tube(x,.601,x,top,diameter,zinc);
    tube(x,.612,x,gantry?1.31:.9,diameter+.063,iron,0,true);
    tube(x,top-.05,x,top+.031,diameter+.035,rim,0,true);
    if (gantry) {
      for (const j of sides) {
        tube(x,.61,x,.687,.058,rim,.24*j,true);
        for (const y of [.059,.356]) tube(k*(edge+.561),y,k*(edge+.608),y,.054,zinc,j*.184,true);
      }
      tube(x,1.27,x,1.34,.353,rim,0,true);
    }
    return x;
  }

  if (kind==='fork') {
    const half=edge+.62,cantilever=bayWidth(link.id,s)>0;
    for (const y of [6.57,8.095]) tube(-half,y,half,y,.228,zinc);
    for (let i=0;i<10;i++) {
      const x=-half+i*half/5;
      tube(x,i%2?8.095:6.57,x+half/5,i%2?6.57:8.095,.096,iron,0,true);
    }
    for (const k of sides) {
      // A pull-off can occupy the full left shoulder below the board.
      // Carry that installation from a socketed post on the median.
      const tip=cantilever&&k<0;
      const x=tip?-half:foot(k,8.32,true),panel=k*2.605;
      if (tip) tube(x,6.57,x,8.095,.206,zinc);
      else if (cantilever) {
        tube(x,1.312,x,6.355,.38,iron);
        tube(x,5.885,x-2.18,6.57,.178,zinc);
        tube(x,6.565,x-2.18,8.095,.164,iron);
        for (const y of [1.43,5.835]) tube(x,y-.077,x,y+.077,.429,zinc,0,true);
      } else tube(x,5.855,x-1.16*k,6.562,.143,iron);
      for (const y of [6.57,8.095]) {
        tube(x,y-.207,x,y+.207,.354,iron);
        // A bolted splice collar takes the truss into the column.
        for (const d of sides) {
          tube(x,y+d*.179,x,y+d*.211,.382,zinc,0,true);
          box(x+k*.167,y+d*.087,.005,.079,.058,.065,rim,true);
        }
        box(x+k*.167,y,0,.047,.316,.109,iron,true);
        box(panel,y,.318,5.018,.102,.079,iron,true);
      }
      // The sign is a weather-sealed cassette. Side and bottom folds,
      // vertical straps and short lamp arms all bear on the same frame.
      box(panel,7.395,.42,5.044,2.514,.156,rect('exit'+link.next[k<0?0:1]),false,0,1);
      for (const j of sides) {
        box(panel+j*2.533,7.395,.42,.04,2.546,.172,rim,true);
        box(panel,7.395+j*1.267,.42,5.091,.036,.165,zinc,true);
        const rack=panel+j*1.48;
        box(rack,7.26,.216,.137,2.8,.27,zinc);
        flood(rack);
        for (const y of [6.57,8.095]) {
          box(rack,y,-.116,.226,.269,.065,iron,true);
          for (const side of sides) {
            box(rack,y+side*.115,.008,.091,.044,.27,zinc,true);
            box(rack,y+side*.097,-.151,.058,.056,.035,rim,true);
          }
        }
      }
      box(panel,7.395,.318,5.018,.087,.082,iron,true);
      box(k*.785,8.766,.215,.112,1.447,.264,zinc);
    }
    box(0,9.117,.42,2.564,.833,.15,rect(key(site)),false,0,2);
  } else {
    // A right-hand advance sign must stay within the 1.8 m median
    // including its outboard rail. Keep the same artwork proportion.
    const [w,h]=kind==='merge'?[1.28,1.69]:kind==='advance'?(side>0?[1.48,1.16]:[2.12,1.66]):
      kind==='place'?[2.37,1.164]:kind==='route'?[2.015,.75]:
      kind==='bend'?[1.2,.735]:[.584,.759];
    // A low eye in the near lane sees the outer edge across the top
    // rail. On an inside verge the same ray meets the rail sooner.
    const rise=T.MathUtils.clamp(165*side*curve,0,.48);
    const height=2.7+.58*w+rise+h*.5;
    const pole=foot(side,height+h*.37,false);
    const x=side*(edge+Math.max(.62,w*.5+.135));
    const yaw=-side*(kind==='bend'?.254:.143);
    const depth=.23+(x-pole)*Math.tan(-yaw);
    box(x,height,depth,w,h,.091,rect(key(site)),false,yaw,2);
    for (const j of sides) {
      const y=height+j*h*.277;
      box(x,y,depth-.072,w*.91,.071,.069,iron,true,yaw);
      box(pole,y,.083,.142,.092,.194,zinc,true);
    }
  }
  return {
    block:new Float32Array(boxes.base),tube:new Float32Array(pipes.base),
    trim:new Float32Array(boxes.detail),round:new Float32Array(pipes.detail),
  };
}
