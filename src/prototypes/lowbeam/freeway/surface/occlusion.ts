import * as T from 'three';
import type { Drive } from '../../drive.ts';
import { smooth } from '../../route.ts';
import type { Emitter } from './plan.ts';
import type { FleetCar } from '../../fleet/index.ts';
import { castTraffic } from './casters.ts';

// Four downward views from the actual fittings. The receiver on the road
// uses distance along the light's axis in metres. Two colour channels keep
// the distance linear under filtering, including on unorm-only renderers.
const extent=2.25;
export const roadShadow=/* glsl */`
uniform sampler2D lampAtlas;
uniform vec4 shadowLamp[4];
uniform vec2 lampPixel;
uniform int lampCount;
float blocked(vec2 uv,float h){
  vec2 shell=texture2D(lampAtlas,uv).rg;
  vec2 vehicle=texture2D(lampAtlas,uv+vec2(.5,0.)).rg;
  const vec2 units=vec2(16.,16./255.);
  float depth=min(dot(shell,units),dot(vehicle,units));
  return smoothstep(.026,.108,h-depth);
}
float roadVisibility(vec3 point,vec3 up){
  float weight=.021,obscured=0.;
  for(int i=0;i<lampCount;i++){
    vec4 src=shadowLamp[i];
    vec3 v=src.xyz-point;
    if(v.y<.32||v.y>13.||src.w<.001)continue;
    vec2 q=vec2(-v.x,v.z)/(${extent.toFixed(3)}*v.y);
    float side=max(abs(q.x),abs(q.y));
    if(side>.999)continue;
    float d=1./sqrt(1.+dot(v,v));
    float light=src.w*d*d*d*max(0.,dot(up,v));
    light*=1.-smoothstep(.76,.973,side);
    vec2 uv=(vec2(float(i%2),float(i/2))+.5+.5*q)*vec2(.25,.5);
    // Area light. Stagger a small cross at a fixed physical radius around
    // the centre sample. Maintain the size of the penumbra across qualities.
    vec2 r=max(lampPixel,vec2(.00175,.0035)/v.y);
    float mask=2.*blocked(uv,v.y);
    vec2 a=r*vec2(1.12,.38),b=r*vec2(-.38,1.12);
    mask+=blocked(uv+a,v.y)+blocked(uv-a,v.y);
    mask+=blocked(uv+b,v.y)+blocked(uv-b,v.y);
    obscured+=light*mask;
    weight+=light;
  }
  return 1.-.147*obscured/weight;
}
`;

function distanceMaterial(){
  return new T.ShaderMaterial({
    side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      varying float depth;
      void main(){
        vec4 local=vec4(position,1.);
        #ifdef USE_INSTANCING
          local=instanceMatrix*local;
        #endif
        vec4 eye=modelViewMatrix*local;
        depth=-eye.z;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying float depth;
      void main(){
        float d=clamp(depth*(255./16.),0.,255.);
        gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);
      }`
  });
}

const stops=new Set(['Freeway / Bay 06','Freeway / Overlook 07','Freeway / NIGHT OWL',
  'Freeway / Parking areas','Freeway / Waysides']);
const cell=4;
type Slot={light:Emitter;score:number};
export function lampShadows(scene:T.Scene,material:T.ShaderMaterial){
  const lamps=Array.from({length:cell},()=>new T.Vector4());
  const atlas=new T.WebGLRenderTarget(1,1,{
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,
    depthBuffer:true,stencilBuffer:false
  });
  atlas.texture.name='Local lamp depth';
  atlas.scissorTest=true;
  const stage=new T.Scene();
  stage.matrixWorldAutoUpdate=false;
  const writer=distanceMaterial();
  stage.overrideMaterial=writer;
  const eye=new T.PerspectiveCamera(2*Math.atan(extent)*180/Math.PI,1,.44,16);
  eye.rotation.x=-Math.PI/2;
  const oldColor=new T.Color(),anchor=new T.Vector3(),driver=new T.Vector3();
  const count={value:0},pitch=new T.Vector2();
  const uniforms={lampAtlas:{value:atlas.texture},lampPixel:{value:pitch},shadowLamp:{value:lamps},lampCount:count};
  Object.assign(material.uniforms,uniforms);
  const queue:Slot[]=[];
  // Cache the buildings and moving silhouettes in adjacent atlas halves.
  // Each fitting owns a tile for as long as it remains in the nearest four.
  // Reordering by brightness alone never invalidates a rendered depth view.
  const vehicles=new T.Scene();
  vehicles.matrixWorldAutoUpdate=false;
  vehicles.overrideMaterial=writer;
  const casters=castTraffic(writer);
  const tiles=Array.from({length:cell},()=>({
    light:undefined as Emitter|undefined,shell:-1,bodies:-1,rank:-1
  }));
  let bodies=0,shell=0,shutter=-1;
  const counts:number[]=[];
  function collect(active:T.Group,raised:number){
    let n=0,changed=false;
    const items=stage.children;
    function add(o:T.Object3D){
      const m=o as T.Mesh;
      if(!m.isMesh||(m.material as T.Material).transparent)return;
      const extent=m.geometry.drawRange.count;
      if(items[n]!==m||counts[n]!==extent)changed=true;
      items[n]=m;counts[n++]=extent;
    }
    for(const root of scene.children){
      if(root.visible&&stops.has(root.name)){
        root.updateWorldMatrix(false,true);
        root.traverseVisible(add);
      }
    }
    if(changed||items.length!==n||shutter!==raised)shell++;
    items.length=counts.length=n;
    shutter=raised;
    // Open doors and bonnets use their exact moving panels.
    const moving=vehicles.children;
    const old=moving.length;
    moving.length=1;
    moving[0]=casters.mesh;
    for(const part of active.children){
      if(!part.visible||(part.name!=='Workshop cabin'&&part.name!=='Engine compartment'))continue;
      part.updateWorldMatrix(false,true);
      const panel=part.getObjectByName(part.name==='Workshop cabin'?'Driver door':'Engine cover');
      panel?.traverseVisible(o=>{if((o as T.Mesh).isMesh)moving.push(o);});
    }
    if(old>1||moving.length>1)bodies++;
  }
  function draw(renderer:T.WebGLRenderer,view:T.PerspectiveCamera,d:Drive,quality:number,
      fixtures:readonly Emitter[],hero:T.Group,traffic:readonly FleetCar[]=[]){
    count.value=0;
    const trip=d.freeway!;
    const site=trip.nearby;
    if(!quality||!fixtures.length||!site||Math.abs(trip.s-site.s)>100)return;
    if(trip.servicing)return;
    const strength=1-smooth((Math.abs(trip.s-site.s)-60)/40);
    if(strength<=0)return;
    trip.link.at(trip.s,d.x,0,driver);
    anchor.copy(view.position).lerp(driver,.55);
    anchor.y=driver.y;
    let n=0;
    for(const light of fixtures){
      const d2=anchor.distanceToSquared(light.position);
      if(d2>30*30||light.position.y<anchor.y+1)continue;
      const slot=queue[n]??(queue[n]={light,score:0});
      slot.light=light;slot.score=light.power/(d2+8);
      n++;
    }
    queue.length=n;
    if(!n)return;
    queue.sort((a,b)=>b.score-a.score);
    const size=quality>1?768:512;
    if(atlas.width!==4*size){
      atlas.setSize(4*size,2*size);
      pitch.set(.25/size,.5/size);
      shell++;bodies++;
    }
    if(casters.update(scene,anchor,hero,d.car,traffic))bodies++;
    collect(hero,trip.visit?.shutter??0);
    const top=Math.min(cell,n),cutoff=queue[cell]?.score??0;
    for(const tile of tiles)tile.rank=-1;
    let used=0;
    for(let i=0;i<top;i++){
      const tile=tiles.find(t=>t.light===queue[i].light);
      if(tile){tile.rank=i;used|=1<<i;}
    }
    for(let i=0;i<top;i++){
      if(used&(1<<i))continue;
      const tile=tiles.find(t=>t.rank<0)!;
      tile.light=queue[i].light;
      tile.rank=i;tile.shell=tile.bodies=-1;
    }
    const previous=renderer.getRenderTarget(),clear=renderer.autoClear;
    const alpha=renderer.getClearAlpha();
    renderer.getClearColor(oldColor);
    let touched=false;
    function render(layer:T.Scene,i:number,offset:number){
      if(!touched){
        renderer.autoClear=false;
        renderer.setClearColor(0xffffff,1);
        touched=true;
      }
      atlas.viewport.set(((i%2)+offset)*size,(i>>1)*size,size,size);
      atlas.scissor.copy(atlas.viewport);
      renderer.setRenderTarget(atlas);
      renderer.clear(true,true,false);
      renderer.render(layer,eye);
    }
    try{
      for(let i=0;i<cell;i++){
        const t=tiles[i];
        lamps[i].w=0;
        if(t.rank<0)continue;
        const {light,score}=queue[t.rank];
        const p=light.position;
        const share=smooth((score-cutoff)/(score*.46));
        if(share<.001)continue;
        lamps[i].set(p.x,p.y,p.z,light.power*strength*share);
        count.value=i+1;
        eye.position.copy(p);
        if(t.shell!==shell){render(stage,i,0);t.shell=shell;}
        if(t.bodies!==bodies){render(vehicles,i,2);t.bodies=bodies;}
      }
    }finally{
      if(touched){
        renderer.autoClear=clear;
        renderer.setClearColor(oldColor,alpha);
        renderer.setRenderTarget(previous);
      }
    }
  }
  return {draw,dispose(){
    stage.children.length=vehicles.children.length=0;
    casters.dispose();atlas.dispose();writer.dispose();
  }};
}
