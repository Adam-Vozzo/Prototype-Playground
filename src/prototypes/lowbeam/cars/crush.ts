import {Vector3,Vector4} from 'three'
import type {Finishes} from './finishes'
import type {Car} from '../chassis'
import {HEAD} from './front'
import {TAIL} from './fascia'
import {IBIS_HEAD,IBIS_TAIL} from './ibis-spec'
import {TOBI_HEAD,TOBI_TAIL} from './tobi-spec'

// Deform in the car's rest frame. Door cuts, the engine cover and their
// returns are built from the original vertices, so the two halves still
// match when closed. Never feed a distorted mesh back into a later hit.
const deform=/* glsl */`
uniform vec4 folds; // left, right, front and loss of overall condition
uniform vec3 scaleBody;
vec3 pressMetal(vec3 pos){
  vec3 p=pos*scaleBody;
  float side=p.x<0.?folds.x:folds.y;
  float x=abs(p.x),z=abs(p.z);
  float low=smoothstep(.11,.28,p.y)*(1.-smoothstep(.74,.98,p.y));
  float flank=smoothstep(.67,.84,x)*low;
  // The broad crease is deepest in the door and shallower over an arch.
  float door=1.-smoothstep(.21,1.02,abs(p.z-.12));
  float rib=p.y-.468-.033*p.z*sign(p.x);
  float valley=1.-smoothstep(.021,.208,abs(rib));
  float lip=1.-smoothstep(.011,.057,abs(rib-.143));
  float hinge=1.-smoothstep(.04,.45,abs(p.z+.758));
  float pull=side*flank*(.012+.054*door+.019*hinge)*(.34+.85*valley-.34*lip);
  float corner=smoothstep(1.48,2.19,z)*smoothstep(.12,.83,x)*low;
  float front=smoothstep(1.23,2.2,-p.z);
  float buckle=1.-smoothstep(.014,.177,abs(-p.z-1.777-.206*p.x));
  float bonnet=smoothstep(.42,.7,p.y)*(1.-smoothstep(.79,.99,p.y));
  float engine=folds.z*(1.-smoothstep(.46,.93,x));
  float crash=front*folds.z;
  float sill=1.-smoothstep(.23,.51,p.y);
  float twist=corner*side;
  vec3 v=vec3(-sign(p.x)*(pull+.037*twist+.021*crash*smoothstep(.44,.84,x)),
    bonnet*(.089*buckle*engine-.046*crash)+(.014-.07*sill)*twist-.042*crash*sill,
    crash*(.111+.021*p.x)-sign(p.z)*twist*(.094+.026*sill));
  // The lower valance starts to sag when the unibody is badly worn.
  v.y-=smoothstep(.57,1.,folds.w)*sill*smoothstep(1.84,2.18,z)*(.021+.022*x);
  return v/scaleBody;
}
`

// A fractured reflector retains its signal. Each facet loses transmission
// independently and its raised edges catch incident light. Keep reversing
// chambers and the central brake lamp legible after a heavy hit.
const shatter=/* glsl */`
  if(folds.w>.012){
    bool nearFront=lampLocal.z<0.;
    float hit=lampLocal.x<0.?folds.x:folds.y;
    float crush=max(nearFront?folds.z:.0,max(hit,.69*smoothstep(.55,1.,folds.w)));
    vec2 spot=nearFront?lampXY.xy:lampXY.zw;
    vec2 q=vec2(abs(lampLocal.x),lampLocal.y)-spot;
    q.x+=lampLocal.x<0.?-.062:.017;
    q.y+=lampLocal.x<0.?.026:-.021;
    float r=length(q);
    float width=.009+.157*crush*crush;
    float area=(1.-smoothstep(width*.64,width*1.32,r))*smoothstep(.17,.52,crush);
    float a=atan(q.y,q.x+.00001)+.46*sin(39.*r)+.074*sin(172.*r);
    float spokes=abs(sin(a*4.+.59*sin(3.*a)))*r;
    float cracks=1.-smoothstep(.001,.005,min(spokes,abs(r-.041-.011*sin(6.*a))));
    float cell=step(-.14,cos(2.*a+1.4*r)+sin(a*5.));
    float loss=area*(.46+.465*cell);
    totalEmissiveRadiance*=1.-loss;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.036,.041,.048),loss);
    totalEmissiveRadiance+=vec3(.28,.224,.195)*area*cracks;
    roughnessFactor+=area*.26;
  }
`

export function crush(finishes:Finishes,car:Car){
  const levels=new Vector4()
  const lamp=[HEAD,IBIS_HEAD,TOBI_HEAD][car],tail=[TAIL,IBIS_TAIL,TOBI_TAIL][car]
  const size=[new Vector3(1,1,1),new Vector3(.951,1,1.042),new Vector3(1.129,1.027,1.211)][car]
  const optics=new Vector4(lamp.x,lamp.y,tail.x,tail.y)
  for(const key of ['paint','trim','metal','black','plate','head','amber','tail','glass','stop','ember'] as const){
    const material=finishes.materials[key]
    const lens=key==='head'||key==='amber'||key==='tail'
    const compile=material.onBeforeCompile,program=material.customProgramCacheKey()+' / impact '+Number(lens)
    material.customProgramCacheKey=()=>program
    material.onBeforeCompile=(shader,renderer)=>{
      compile.call(material,shader,renderer)
      shader.uniforms.folds={value:levels}
      shader.uniforms.scaleBody={value:size}
      shader.vertexShader=deform+(lens?'varying vec3 lampLocal;\n':'')+shader.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>
        ${lens?'lampLocal=position;':''}
        if(folds.w>.001)transformed+=pressMetal(position);`)
      if(lens){
        shader.uniforms.lampXY={value:optics}
        shader.fragmentShader='uniform vec4 folds,lampXY;\nvarying vec3 lampLocal;\n'+shader.fragmentShader.replace(
          '#include <lights_physical_fragment>',shatter+'\n#include <lights_physical_fragment>')
      }
    }
  }
  const fold=(v:number)=>v*v*(2-v)
  return (left:number,right:number,nose:number)=>{
    finishes.setWear(left,right,nose)
    levels.set(fold(left),fold(right),fold(nose),Math.min(1,.46*(left+right)+nose*.82))
  }
}
