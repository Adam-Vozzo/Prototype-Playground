import {Frame,type V} from '../model.ts'

export type Motion=readonly [number,number]
export const fixed:Motion=[0,0], freighter:Motion=[1,0], aerial:Motion=[2,0]
export const mooring:Motion=[3,0],shuttle:Motion=[4,0]
// Match the original berth in quay.ts. Use its inverse for the reflection
// and for the fraction of the ship's heave carried by each mooring line.
export const berth=[19.954,0,41.365,Math.PI+.162] as const
const scanner=new Frame().at(...berth).point(-7.73,4.92,.82)
export const shipSpace=/* glsl */`
  vec2 ship(vec2 p){
    const float c=${Math.cos(berth[3])},s=${Math.sin(berth[3])};
    return (p-vec2(${berth[0]},${berth[2]}))*mat2(c,-s,s,c);
  }
`
export type Lamp={
  point:V,colour:number,energy:number,radius:number,
  trail:number,phase:number,motion:Motion,
}

/** Independent, uncharted geometry. Never added to the baker or Floor. */
export class Layout {
  readonly pieces:{frame:Frame,motion:Motion}[]=[]
  readonly lamps:Lamp[]=[]
  frame(motion:Motion=fixed){
    const frame=new Frame().part('quay',0)
    this.pieces.push({frame,motion})
    return frame
  }
  lamp(point:V,colour:number,energy:number,radius:number,trail=0,phase=0,motion:Motion=fixed){
    this.lamps.push({point,colour,energy,radius,trail,phase,motion})
  }
}

export const sodium=0xffb16a, ice=0xbce7ff, red=0xff3923, jade=0x56e5c7
export const steel=0x232d36, seam=0x111a20, iron=0x34404a

// A shallow bend and crest. Cross sections, supports and vehicles all use
// the same coordinates. The visible camber is below a pixel at this range.
export function road(x:number,rise=0,side=0):V{
  const slope=.45-.006*x
  const k=side/Math.hypot(1,slope)
  return [x-slope*k,26.1+1.4*Math.cos((x-5)*.02)-.00041*x*x+rise,124+x*(.45-.003*x)+k]
}

export const motionShader=shipSpace+/* glsl */`
  uniform float seconds;
  attribute vec2 motion;
  vec3 place(vec3 p){
    if(motion.x==4.&&motion.y==0.){
      p.x+=mod(28.7-seconds*5.5,88.)-46.;
    }else if(motion.y!=0.){
      float x=mod(motion.x+seconds*motion.y+160.,320.)-160.;
      vec2 f=normalize(vec2(1.,.45-.006*x));
      vec3 lane=vec3(x,26.1+1.4*cos((x-5.)*.02)-.00041*x*x,124.+x*(.45-.003*x));
      p.xz=mat2(f,vec2(-f.y,f.x))*p.xz;
      p+=lane;
    }else if(motion.x>.5){
      if(motion.x==2.){
        vec2 shaft=vec2(${scanner[0]},${scanner[2]});
        float a=seconds*2.17;
        p.xz=shaft+mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xz-shaft);
      }
      // Same heave as the original hull in the walking vertex pass.
      float heave=.056*sin(seconds*1.02)+.027*sin(seconds*1.83+p.x*.21);
      if(motion.x==3.){
        float x=ship(p.xz).x;
        heave*=clamp(x>0.?(17.39-x)/3.96:(15.63+x)/3.87,0.,1.);
      }
      p.y+=heave;
    }
    return p;
  }
`
