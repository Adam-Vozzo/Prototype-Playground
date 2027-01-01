import * as T from 'three';
import { models } from '../../chassis.ts';
import { headLight } from '../../road.ts';
import { allLinks } from '../layout/index.ts';
import { nightGLSL, type FreewayLayer } from '../view.ts';
import { sites, type Site } from './plan.ts';
import { signSheet } from './plates.ts';
import { install, stride, type Kit } from './steel.ts';

const vary=/* glsl */`
varying vec3 P,N,L;
varying vec4 paint;
varying vec2 st;
varying float style;
`;
const vertexShader=vary+/* glsl */`
attribute vec4 anchor,orient,extent,finish;
vec3 rotatePart(vec3 v){
  vec3 t=2.*cross(orient.xyz,v);
  return v+orient.w*t+cross(orient.xyz,t);
}
void main(){
  P=anchor.xyz+rotatePart(position*extent.xyz);
  N=rotatePart(normal);
  st=uv;
  style=anchor.w;
  paint=finish;
  float run=sqrt(max(0.,1.-finish.w*finish.w));
  L=vec3(sin(extent.w)*run,finish.w,cos(extent.w)*run);
  // Print on the actual folded panel. There is no overlay fighting the
  // return face when viewed through the cockpit's shorter near plane.
  if(style>.5&&style<2.5&&normal.z<.95){
    style=normal.z<-.95?-1.:0.;
    paint=vec4(.021,.032,.044,0.);
    L=vec3(0.,1.,0.);
  }
  // Only the upper aperture of the tray emits at full intensity.
  // The narrow edge facing traffic sees light through the gasket.
  if(style>2.5 && normal.y<.95) style=normal.z>.95?4.:0.;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(P,1.));
}
`;

const fragmentShader=vary+nightGLSL+headLight+/* glsl */`
uniform sampler2D labels,grain;
uniform float wet,reach;
vec3 floodLens(float d,float facing){
  vec2 grid=st*vec2(24.,2.);
  vec2 fp=fwidth(grid);
  vec2 local=abs(fract(grid)-.5)*2.;
  float detail=1.-smoothstep(.24,.93,max(fp.x,fp.y));
  float near=1.-smoothstep(8.,36.,d);
  float edge=min(st.y,1.-st.y);
  float bank=abs(fract(st.x*4.+.5)-.5);
  float joint=(1.-smoothstep(.028,.051,bank))*near;
  float baffle=1.-joint*.91;
  // The case screens the LEDs from traffic. Through the near edge
  // of the lens the driver sees a thin band of scattered light.
  if(style>3.5){
    float lip=smoothstep(.11,.81,st.y);
    float ripple=1.-.22*detail*smoothstep(.51,.92,local.x);
    float power=mix(1.31,.078+.364*lip,near);
    return vec3(.89,.973,1.)*power*baffle*ripple;
  }
  // Four banks of six paired prisms. Integrate subpixel cells into
  // one source as the driver approaches from the far end of the deck.
  vec2 rim=smoothstep(vec2(.73),vec2(.96),local);
  float prism=1.-max(rim.x,rim.y);
  float core=1.-smoothstep(.057,.456,dot(local,local));
  float aperture=smoothstep(.005,.086,edge)*baffle;
  float reflector=.173+.459*prism+.981*core;
  float power=mix(1.42,mix(.621,reflector,detail)*aperture,near);
  return vec3(1.,.964,.823)*power*(.73+.27*facing);
}
void main(){
  vec3 diff=cameraPosition-P;
  float d=length(diff);
  vec3 eye=diff/max(.0001,d);
  vec3 n=normalize(N);
  float facing=clamp(dot(n,eye),0.,1.);
  vec3 grit=texture2D(grain,P.xz*vec2(.41,.31)+P.y*vec2(.014,.086)).rgb;
  vec3 light=beam(P);
  vec3 rgb;
  if(style<.5){
    float lip=pow(1.-facing,3.);
    float up=.74+.31*n.y;
    float key=max(0.,dot(L,n));
    vec3 sky=vec3(.055,.071,.095)*max(.0,reflect(-eye,n).y);
    float gloss=max(.0,dot(reflect(-eye,n),L));
    float streak=.048*pow(gloss,18.)+.23*wet*pow(gloss,86.);
    rgb=paint.rgb*up*(.52+.79*key)*(.77+.18*grit.r+.21*grit.g)+.13*light;
    rgb+=(.23+wet*lip)*sky*(.54+grit.b*.64)+streak*(paint.rgb*2.5+.15);
    if(style<-.5){
      float seam=abs(fract(st.y*6.+.5)-.5);
      float thin=1.-smoothstep(.005,.029+fwidth(st.y),seam);
      float flange=1.-smoothstep(.046,.063,min(st.x,1.-st.x));
      vec2 seat=vec2(min(st.x,1.-st.x)-.038,(fract(st.y*6.)-.5)/12.);
      float pin=1.-smoothstep(.003,.007,length(seat));
      rgb*=1.+(.29*flange-.43*thin-.57*pin)*(1.-smoothstep(16.,70.,d));
    }
  } else if(style>2.5) {
    rgb=floodLens(d,facing);
  } else {
    vec3 ink=texture2D(labels,paint.xy+st*paint.zw,-.32).rgb;
    ink*=ink;
    float coating=.943+.083*grit.r+.041*grit.g;
    float retro=pow(facing,5.);
    vec3 lit=vec3(.23,.27,.30)+.245*retro+light*(1.52+2.1*retro);
    if(style<1.5){
      vec2 offset=vec2(abs(st.x-.5)-.294,st.y);
      float pool=1./(1.+dot(offset*offset,vec2(71.,6.4)));
      lit+=pool*vec3(.44,.42,.33);
    }
    rgb=ink*lit*coating;
    rgb+=vec3(.032,.049,.057)*wet*grit.b*pow(1.-facing,2.);
  }
  float fade=smoothstep(reach-95.,reach-15.,d);
  rgb=mix(freewayFog(rgb,P),vec3(.008568,.014444,.024158),fade);
  gl_FragColor=vec4(rgb,1.);
}
`;

// Share two unit meshes. A batch is rebuilt only when the eye actually
// moves. Turning round or rendering rear glass uses the same selection.
function stock(source:T.BufferGeometry,size:number,material:T.ShaderMaterial,name:string) {
  const geo=new T.InstancedBufferGeometry();
  geo.setIndex(source.index);
  for (const attr of ['position','normal','uv']) geo.setAttribute(attr,source.getAttribute(attr));
  const data=new T.InstancedInterleavedBuffer(new Float32Array(size),stride);
  data.setUsage(T.DynamicDrawUsage);
  ['anchor','orient','extent','finish'].forEach((key,i)=>{
    geo.setAttribute(key,new T.InterleavedBufferAttribute(data,4,i*4));
  });
  const mesh=new T.Mesh(geo,material);
  mesh.name=name;mesh.frustumCulled=false;mesh.visible=false;
  let used=0;
  return {
    mesh,
    add(a:Float32Array) {
      data.array.set(a,used);used+=a.length;
    },
    commit() {
      mesh.visible=used>0;
      geo.instanceCount=used/stride;
      if (used) {
        data.clearUpdateRanges();data.addUpdateRange(0,used);
        data.needsUpdate=true;used=0;
      }
    },
  };
}

const cell=384;
const bin=(x:number,z:number)=>Math.floor(x/cell)+4096*Math.floor(z/cell);
type Sign={centre:T.Vector3,kit:Kit};
type Assets={sheet:HTMLCanvasElement,bins:Map<number,Sign[]>,size:number};

function* build():Generator<void,Assets> {
  const records:Site[]=[];
  for (const link of allLinks) { records.push(...sites(link));yield; }
  const {sheet,rect}=yield* signSheet(records);
  const bins=new Map<number,Sign[]>();
  const counts=new Map<number,number>();
  let size=0,n=0;
  for (const site of records) {
    if (++n%24===0) yield;
    const centre=site.link.at(site.s,0,4);
    const id=bin(centre.x,centre.z);
    const kit=install(site,rect);
    const sign={centre,kit},list=bins.get(id);
    if (list) list.push(sign);else bins.set(id,[sign]);
    // Bound either buffer by the densest possible five-by-five selection.
    const length=Math.max(kit.block.length+kit.trim.length,kit.tube.length+kit.round.length);
    for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++) {
      const k=id+i+j*4096;
      const total=(counts.get(k)??0)+length;
      counts.set(k,total);size=Math.max(size,total);
    }
  }
  return {sheet,bins,size};
}

// Warm the survey, system glyphs and steelwork during loading. A scene
// takes sole ownership of the prepared data, including the canvas.
let staged:Assets|undefined;
let pending:Promise<void>|undefined;
async function warm() {
  const scheduler=(globalThis as {scheduler?:{yield?:()=>Promise<void>}}).scheduler;
  const work=build();
  let start=performance.now();
  for (;;) {
    const next=work.next();
    if (next.done) { staged=next.value;return; }
    if (performance.now()-start<5) continue;
    if (scheduler?.yield) await scheduler.yield();
    else await new Promise<void>(resolve=>setTimeout(resolve,0));
    start=performance.now();
  }
}
export async function prepareSigns():Promise<void> {
  if (staged||typeof document==='undefined') return;
  return pending??=warm().finally(()=>{ pending=undefined; });
}

function take() {
  if (staged) {
    const data=staged;staged=undefined;
    return data;
  }
  const work=build();
  let next=work.next();
  while (!next.done) next=work.next();
  return next.value;
}

export function createSigns(scene:T.Scene,grain:T.Texture):FreewayLayer {
  const {sheet,bins,size}=take();
  const texture=new T.CanvasTexture(sheet);
  texture.name='Port expressway / enamel and reflective film';
  texture.anisotropy=2;
  const u={
    labels:{value:texture},grain:{value:grain},wet:{value:0},reach:{value:0},
    lampPos:{value:new T.Vector3()},lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},
    high:{value:0},
  };
  const material=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,toneMapped:false});
  const boxes=stock(new T.BoxGeometry(),size,material,'Sign panels and brackets');
  const tubes=stock(new T.CylinderGeometry(.5,.5,1,10),size,material,'Sign columns and trusses');
  const group=new T.Group();
  group.name='Freeway / signs';group.add(boxes.mesh,tubes.mesh);scene.add(group);
  const last=new T.Vector3(Infinity,0,0),up=new T.Vector3();
  let previous=-1;
  return {
    update(view,camera) {
      const {link,s,quality,drive}=view;
      const f=link.tangent(s,u.lampDir.value);
      const right=u.lampSide.value.set(-f.z,0,f.x).normalize();
      up.crossVectors(right,f);
      f.applyAxisAngle(up,drive.yaw);
      right.crossVectors(f,up);
      const body=models[drive.car];
      link.at(s,drive.x,drive.car===2?.566:.64,u.lampPos.value).addScaledVector(f,body.nose-.35);
      u.high.value=T.MathUtils.smoothstep(drive.speed,21,48);
      u.wet.value=view.wet;
      const eye=camera.position;
      if (last.distanceToSquared(eye)<64&&previous===quality) return;
      last.copy(eye);previous=quality;
      const id=bin(eye.x,eye.z);
      const reach=u.reach.value=quality===0?500:quality===1?624:748;
      const detail=quality===0?93:quality===1?148:220;
      for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++) {
        const list=bins.get(id+i+4096*j);
        if (!list) continue;
        for (const {centre,kit} of list) {
          const d=eye.distanceToSquared(centre);
          if (d>reach*reach) continue;
          boxes.add(kit.block);tubes.add(kit.tube);
          if (d<detail*detail) { boxes.add(kit.trim);tubes.add(kit.round); }
        }
      }
      boxes.commit();tubes.commit();
    },
    dispose() {
      group.removeFromParent();group.clear();bins.clear();
      boxes.mesh.geometry.dispose();tubes.mesh.geometry.dispose();
      material.dispose();texture.dispose();sheet.width=sheet.height=1;
    },
  };
}
