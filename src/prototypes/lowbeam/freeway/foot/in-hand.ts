import * as T from 'three';
import {clamp,smooth} from '../../route.ts';
import {glove,Press,tin} from '../../on-foot/tin.ts';
import {packaging} from '../../on-foot/labels.ts';
import type {Walker} from '../../on-foot/path.ts';
import type {Deck} from './deck.ts';
import {steam} from '../waysides/steam.ts';
import {plaza} from '../../parking-area/plan.ts';
import {gesture} from './gesture.ts';
import {cigarette} from './cigarette.ts';

// A small yunomi. The drinking lip is unglazed at the rim. Tea sits below
// the lip, with a meniscus where it meets the inside of the cup.
function cup(){
  const body=new Press();
  function lathe(profile:number[][],part:number,colour:number){
    body.add(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),48),part,colour);
  }
  lathe([[0,.004],[.021,.004],[.021,.001],[.025,.001],[.025,.006],[.026,.006]],6,0x957357);
  lathe([[.025,.006],[.029,.008],[.032,.018],[.0334,.036],[.0336,.069],
    [.035,.092],[.037,.106],[.0368,.111],[.035,.112],[.0335,.111],[.033,.104],
    [.032,.093],[.029,.03],[0,.011]],5,0x417378);
  lathe([[.0326,.098],[.0313,.0966],[.028,.096],[0,.096]],7,0x532408);
  for(const h of [.071,.079,.082]){
    const r=.0338+(h-.071)*.063;
    body.add(new T.TorusGeometry(r,.00063,6,48).rotateX(Math.PI/2).translate(0,h,0),5,0xabc4ae);
  }
  return body.finish();
}

const vertexShader=/* glsl */`
attribute vec3 dye;
uniform float tilt;
attribute vec2 finish;
varying vec3 n,local,eye,pigment;
varying vec2 art;
varying float kind;
void main(){
  local=position;
  vec3 up=normal;
  if(finish.x>6.5){
    // Rotate the cup under the surface. The meniscus meets the lip
    // on the near side and recedes down the opposite wall.
    local.y+=tilt*position.z-max(0.,.0326*tilt-.012);
    up.z-=tilt*up.y;
  }
  vec4 point=modelViewMatrix*vec4(local,1.);
  eye=-point.xyz;n=normalMatrix*up;
  art=uv;kind=finish.x;pigment=dye;
  gl_Position=projectionMatrix*point;
}`;
const fragmentShader=/* glsl */`
uniform sampler2D paper,noise;
uniform vec3 key,fill;
uniform float time;
varying vec3 n,local,eye,pigment;
varying vec2 art;
varying float kind;
float streak(float d, float k){return exp2(-d*d*k);}
void main(){
  vec3 N=normalize(n),V=normalize(eye);
  vec3 light=normalize(vec3(-.55,.72,.28));
  float k=floor(kind+.5);
  vec3 c=pigment;
  vec2 uv=local.xy+vec2(.37,-.24)*local.z;
  vec3 fibre=texture2D(noise,uv*31.).rgb-.5;
  float occlusion=1.,rough=.48,metal=0.;
  bool sleeve=k==3.||k==4.;
  if(k==1.){
    c=texture2D(paper,art).rgb;
    rough=.235;metal=.26;
    c*=.78+.22*smoothstep(.0,.004,min(local.y-.008,.114-local.y));
  }else if(k==2.){
    rough=.246;metal=.86;
    c*=.51+.42*max(0.,N.y);
  }else if(sleeve){
    float knit=sin((local.x+local.y)*3670.)*sin((local.x-local.y)*2360.);
    c*=.83+fibre.y*.48+.139*knit*(1.-smoothstep(.17,1.6,length(fwidth(uv))*1040.));
    rough=k==3.?.865:.62;
    if(k==4.){
      // Thumb reinforcement stitched through the leather, following its
      // surface even at the extreme viewing angle during a sip.
      float run=local.y-.045-.39*local.x;
      float panel=smoothstep(.045,.051,local.z)*(1.-smoothstep(.017,.026,local.x));
      float line=1.-smoothstep(.00034,.00089,abs(run-.0061));
      c+=vec3(.19,.15,.096)*panel*line*smoothstep(-.66,.12,cos(1667.*local.x));
      c*=1.-.38*panel*streak(run-.0048,1.6e6);
      c*=.78+.22*smoothstep(.048,.075,local.x)+.14*smoothstep(.058,.076,local.y);
    }
    N=normalize(N+.22*fibre);
    occlusion=.48+.52*smoothstep(.034,.045,length(local.xz));
  }else if(k==5.){
    float turning=sin(local.y*1280.+2.*fibre.r);
    rough=.185+.096*fibre.b;
    c*=1.+.42*fibre.r+.083*turning;
    c=mix(c,vec3(.78,.72,.55),smoothstep(.106,.112,local.y+.001*fibre.g));
    N=normalize(N+fibre*.079+vec3(0.,turning*.049,0.));
  }else if(k==7.){
    float r=length(local.xz);
    c*=1.57-.79*smoothstep(.022,.032,r);
    N=normalize(N+vec3(.017*cos(local.x*123.+time*6.),0.,.011*sin(local.z*247.-time*4.)));
    rough=.07;
  }
  if(!sleeve){
    // Palm and index finger occlusion on the vessel.
    occlusion*=.47+.53*smoothstep(.054,.089,local.y-.017*local.x/.033);
    occlusion*=1.-.61*streak(local.x-.013,2240.)*streak(local.y-.038,2292.)*smoothstep(.009,.02,local.z);
  }
  float nv=max(0.,dot(N,V));
  vec3 r=reflect(-V,N);
  float face=max(0.,dot(N,light));
  vec3 direct=key*(.29+.65*face)+fill*(.29+.28*N.y);
  vec3 sky=mix(vec3(.017,.021,.035),fill*.62,.5+.5*r.y);
  float width=116./(rough+.13);
  sky+=key*(3.4*streak(r.x+.27*r.y+.44,width*.47)*smoothstep(-.32,.42,r.y)
    +1.34*streak(r.y-.34,width)*smoothstep(-.5,.32,r.x));
  sky+=fill*2.7*streak(r.x-.74,width*.67);
  vec3 f=mix(vec3(sleeve?.021:.046),c,metal);
  f+=(1.-f)*pow(clamp(1.-nv,0.,1.),5.);
  vec3 rgb=(1.-metal)*c*direct+sky*f*(1.-.92*rough);
  gl_FragColor=vec4(max(vec3(0.),rgb)*occlusion,1.);
}`;

type Walk={player:Walker;deck?:Deck};
function hand(scene:T.Scene,grain:T.Texture){
  const root=new T.Group(),paper=packaging();
  const key=new T.Color(),fill=new T.Color();
  const time={value:0},tilt={value:0};
  const paint=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{
    key:{value:key},fill:{value:fill},time,tilt,paper:{value:paper},noise:{value:grain}
  },toneMapped:false});
  const vapour=steam(grain,[[0,.098,.012,.127,.21,.114],[-.009,.098,-.01,.09,.128,.076]]);
  const parts=[glove(),tin(0,true),cup()].map(g=>new T.Mesh(g,paint));
  const curl=vapour.mount();
  for(const mesh of [...parts,curl]){
    // Only the walk camera sees a foreground object. Keep it out of the
    // lamp atlas, environment reflections, rear mirrors and photo mode.
    mesh.layers.set(4);root.add(mesh);
  }
  root.name='Night stop / drink';scene.add(root);
  const q=new T.Quaternion(),target=new T.Quaternion(),e=new T.Euler(),place=gesture();
  root.scale.setScalar(.49);
  return {root,update(camera:T.PerspectiveCamera,walk:Walk,clock:number,motion:number,light:number){
    const order=walk.deck!.counter!,player=walk.player;
    const tea=order.held==='tea';
    const age=clock-order.servedAt;
    const energy=clamp(player.speed/3)*motion;
    const lift=motion<=.2?1:smooth((age-(tea?.63:.34))/.41);
    root.visible=!player.aboard&&lift>.001;
    if(!root.visible)return;
    camera.layers.enable(4);
    parts[1].visible=!tea;parts[2].visible=curl.visible=tea;
    fill.setHex(tea?0x647c9c:0x7593b7);
    key.setHex(tea?0xffb883:0xbddaff).multiplyScalar(light);
    time.value=vapour.clock.value=clock*motion;
    const distance=.453,span=Math.tan(T.MathUtils.degToRad(camera.fov)*.5)*distance;
    const step=player.stride*Math.PI;
    const x=Math.min(.296,span*camera.aspect*.627)+.008*energy*Math.sin(step);
    const y=-span*.865-.208*(1-lift)+.005*energy*Math.cos(step*2)+.0016*motion*Math.sin(clock*2.44);
    const sip=order.elapsed('drink',clock),puff=order.elapsed('smoke',clock);
    const relax=smooth(puff/.58)*(1-smooth((puff-1.38)/.59));
    root.position.set(x,y-(motion>.2?.041:0)*relax,-distance);
    const swing=motion*(.023*energy*Math.cos(step)+.006*Math.cos(clock*1.08));
    const pitch=tea?clamp(-player.pitch*.56,-.26,.32):.053;
    e.set(pitch,-Math.atan2(x,distance)+swing,(tea?.023:.105)+swing-.18*(1-lift),'YXZ');
    q.setFromEuler(e);
    const drain=smooth((sip-.47)/.46)*(1-smooth((sip-1.09)/.44));
    target.setFromEuler(e.set(tea?.328+.256*drain:.43+.492*drain,-.09,-.045,'YXZ'));
    const raised=place(root,camera,q,target,sip,motion,tea);
    tilt.value=tea?raised*(.34+.317*drain):0;
    curl.scale.setScalar(1-.87*raised);
  },dispose(){
    root.removeFromParent();parts.forEach(part=>part.geometry.dispose());
    paint.dispose();paper.dispose();vapour.dispose();
  }};
}

export function refreshments(scene:T.Scene,grain:T.Texture){
  let tray:ReturnType<typeof hand>|undefined,left:ReturnType<typeof cigarette>|undefined;
  return {
    update(camera:T.PerspectiveCamera,walk:Walk|undefined,clock:number,motion:number){
      const order=walk?.deck?.counter;
      const smoking=order?.smoking(clock);
      if(!walk||!order||walk.deck?.viewer||walk.player.aboard||(!order.held&&!smoking)){
        if(tray)tray.root.visible=false;
        if(left)left.root.visible=false;
        return;
      }
      // One lighting estimate for both hands, mirrored on the other bank.
      const p=walk.player,x=p.x>plaza.median?2*plaza.median-p.x:p.x;
      const counter=1-smooth(order.house?(x+18.8)/5:(x+36)/9);
      const light=.33+.82*counter+(walk.deck?.plaza?.upper.has(p)?.58:0);
      if(order.held)(tray??=hand(scene,grain)).update(camera,walk,clock,motion,light);
      else if(tray)tray.root.visible=false;
      if(smoking)(left??=cigarette(scene,grain)).update(camera,p,clock-order.litAt!,motion,order.house,light,
        order.elapsed('smoke',clock),order.elapsed('drink',clock));
      else if(left)left.root.visible=false;
    },
    dispose(){tray?.dispose();left?.dispose();}
  };
}
