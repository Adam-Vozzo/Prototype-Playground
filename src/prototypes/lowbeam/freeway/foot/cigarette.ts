import * as T from 'three';
import {clamp,smooth} from '../../route.ts';
import type {Walker} from '../../on-foot/path.ts';
import {burnTime} from './counter.ts';
import {gesture} from './gesture.ts';
import {coal,grip,travel} from './smoke-grip.ts';

const vertexShader=/* glsl */`
attribute vec3 dye;
attribute vec2 finish;
uniform float tip;
varying vec3 pos,n,eye,base;
varying float part;
void main(){
  pos=position;part=finish.x;
  // Keep the filter stationary and carry the complete ash cap as one piece.
  if(part>1.5)pos.z-=(${coal}.-tip)*clamp((pos.z-10.)/(${coal}.-11.),0.,1.);
  vec4 p=modelViewMatrix*vec4(pos,1.);
  n=normalMatrix*normal;eye=-p.xyz;base=dye;
  gl_Position=projectionMatrix*p;
}`;

const fragmentShader=/* glsl */`
uniform sampler2D grain;
uniform vec3 key,fill;
uniform float tip,heat;
varying vec3 pos,n,eye,base;
varying float part;
void main(){
  vec3 N=normalize(n),V=normalize(eye),L=normalize(vec3(.48,.8,.25));
  vec3 c=base;
  vec2 plane=pos.xy+pos.z*vec2(.33,-.22);
  float grit=texture2D(grain,.035*plane).r-.5;
  float lit=max(0.,dot(N,L));
  vec3 light=key*(.25+.76*lit)+fill*(.32+.3*N.y);
  float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec3 rgb;
  if(part>1.5){
    float h=pos.z;
    float speck=texture2D(grain,plane*.118).b;
    vec3 paper=vec3(.87,.839,.77)*(.96+.22*grit+.035*cos(h*8.4));
    if(h<10.){
      paper=vec3(.68,.294,.088)*(.93+.88*grit+.51*step(.72,speck));
      if(h<-15.8||abs(h-6.)<.56||abs(h-8.)<.32)paper=vec3(.97,.855,.66);
    }
    float shadow=.33+.67*smoothstep(5.,18.,abs(h));
    float d=h-tip+2.37*grit+.75*(speck-.5);
    paper=mix(paper,vec3(.20,.076,.018),smoothstep(-3.5,-.7,d));
    paper=mix(paper,vec3(.023,.012,.01),smoothstep(-1.,.1,d));
    vec3 ash=vec3(.37,.368,.345)*clamp(.7+1.62*grit+.36*cos(2.17*h+speck*6.),.07,1.4);
    paper=mix(paper,ash,smoothstep(1.,3.4,d));
    float hot=exp2(-.93*d*d)+.44*step(.59,speck)*smoothstep(.5,2.,d)*(1.-smoothstep(3.,6.,d));
    rgb=paper*(light+.059)*shadow+vec3(5.4,.46,.031)*hot*heat*(.26+1.01*speck);
  }else{
    float knit=sin((pos.x+pos.y)*3.67)*sin((pos.x-pos.y)*2.36);
    c*=.93+.58*grit+.14*knit*(1.-smoothstep(.17,1.6,length(fwidth(plane))*.104));
    // Shadow between the two pads, and a warm reflection on the near
    // knuckles as the coal comes closer at the end of the break.
    float contact=1.-.66*(1.-smoothstep(4.,12.,length(pos.xy)))*(1.-smoothstep(8.,19.,abs(pos.z)));
    vec3 toTip=vec3(-pos.xy,tip-pos.z);
    float warm=heat*400./(540.+dot(toTip,toTip));
    vec3 reflected=reflect(-V,N);
    float seam=exp2(-49.*pow(abs(reflected.y-.61),2.));
    float sheen=max(0.,dot(reflected,normalize(vec3(-.71,.57,.413))));
    float ramp=smoothstep(-.72,.94,dot(N,L));
    rgb=c*(light*(.56+.47*ramp)+.075);
    rgb+=(.012+.165*rim)*(fill*.54+key*(.13+.90*seam));
    rgb+=key*(.019*seam+.087*pow(sheen,9.));
    if(part<.5&&pos.z>0.){
      // Narrow piping beside the two extended fingers and a double row
      // of stitches securing the reinforcement behind the knuckles.
      float edge=min(abs(abs(pos.x)-19.),abs(abs(pos.x)-7.));
      float roll=smoothstep(-62.,-44.,pos.y)*(1.-smoothstep(-3.,9.,pos.y));
      float band=pos.y+72.+.006*(pos.x+12.)*(pos.x+12.);
      float stitch=1.-smoothstep(.49,.92,abs(band+3.));
      float pad=smoothstep(5.,14.,pos.z)*(1.-smoothstep(27.,35.,abs(pos.x+12.)));
      float thread=stitch*pad*smoothstep(-.58,.27,cos(1.21*pos.x));
      float binding=roll*exp2(-1.23*edge*edge);
      float fold=exp2(-.55*band*band)*pad;
      rgb*=1.-.46*binding-.55*fold;
      rgb+=light*vec3(.29,.234,.153)*thread;
      rgb+=light*vec3(.056)*roll*exp2(-2.5*(edge-1.4)*(edge-1.4));
      vec2 holes=vec2(mod(pos.x+14.,5.)-2.5,mod(pos.y+1.,5.)-2.5);
      rgb*=1.-.76*pad*(1.-smoothstep(.46,1.27,length(holes)))*smoothstep(-102.,-91.,pos.y)*(1.-smoothstep(-91.,-82.,pos.y));
    }
    if(part<.5&&pos.z<0.){
      float curve=pos.y+96.+.27*(pos.x+14.)+.005*pos.x*pos.x;
      float palm=smoothstep(17.,21.,-pos.z)*(1.-smoothstep(20.,30.,abs(pos.x+22.)));
      rgb*=1.-.48*palm*exp2(-curve*curve);
      rgb+=light*vec3(.29,.24,.15)*palm*(1.-smoothstep(.48,.95,abs(curve+2.)))*smoothstep(-.62,.2,cos(1.37*pos.x));
    }
    rgb*=contact;
    rgb+=vec3(.087,.012,.003)*warm;
  }
  gl_FragColor=vec4(rgb,1.);
}`;

// A cool thread leaves the side of the ember, bends with the player's
// movement, then rolls into two thin translucent edges as it disperses.
// Expand in view space so an upward glance never exposes a flat ribbon.
const smokeVertex=/* glsl */`
uniform float tip;
varying vec2 st;
void main(){
  st=uv;
  vec4 p=modelViewMatrix*vec4(0.,2.2,tip+1.,1.);
  p.xy+=vec2((uv.x-.5)*.072,uv.y*.108);
  gl_Position=projectionMatrix*p;
}`;
const smokeFragment=/* glsl */`
varying vec2 st;
uniform sampler2D grain;
uniform float time,pace,heat,lift;
void main(){
  float v=st.y,u=st.x-.5;
  float t=1.35*time;
  float drift=(.104*sin(8.*v-1.41*t)+.067*sin(14.*v-2.78*t)-.1-.12*pace)*v;
  vec2 q=vec2(.17*u+.015*sin(t),.49*v-.124*t);
  float curl=texture2D(grain,q).g-.5;
  float fine=texture2D(grain,2.71*q).g-.5;
  float a=u-drift-(.21*curl+.063*fine)*v;
  float width=.009+.064*v;
  float thin=a/width;
  float roll=(a+.074*sin(17.*v-2.23*t)*v)/(1.76*width);
  float density=.76*exp2(-thin*thin)+.48*exp2(-roll*roll);
  float fade=smoothstep(0.,.047,v)*(1.-smoothstep(.21,1.,v))*(1.-smoothstep(.36,.5,abs(u)));
  float wisp=.24*lift*density*fade*(1.+.72*curl+.35*fine)*(.76+.24*heat);
  gl_FragColor=vec4(mix(vec3(.59,.276,.106),vec3(.34,.453,.574),smoothstep(.0,.065,v)),wisp);
}`;

// The exhale leaves the mouth after the hand starts to fall. Independent
// of the moving coal and drawn only during the release.
const breathVertex=/* glsl */`
uniform float release;
varying vec2 st;
void main(){
  st=uv;
  float depth=.083+.125*release;
  vec3 p=vec3((uv.x-.5)*(.067+.15*release)-.028*release,
    -.058+(.05+.136*release)*uv.y+.041*release,-depth);
  gl_Position=projectionMatrix*vec4(p,1.);
}`;
const breathFragment=/* glsl */`
uniform sampler2D grain;
uniform float release;
varying vec2 st;
void main(){
  vec2 q=vec2(st.x-.5,st.y);
  vec2 uv=.34*q+vec2(release*.032,-release*.31);
  vec3 eddy=texture2D(grain,uv).rgb-.5;
  float curl=texture2D(grain,2.1*uv+.15*eddy.gb).r;
  float v=q.y-.20-.23*release+.036*eddy.b;
  float u=q.x+(.085*eddy.r+.062*sin(10.*q.y-3.4*release))*(.5+release);
  float mist=exp2(-u*u/(.006+.065*q.y)-v*v*16.);
  float fade=smoothstep(.0,.135,release)*(1.-smoothstep(.32,1.,release));
  fade*=smoothstep(0.,.09,q.y)*(1.-smoothstep(.71,1.,q.y))*(1.-smoothstep(.29,.49,abs(q.x)));
  gl_FragColor=vec4(.23,.294,.365,.154*mist*fade*max(0.,.31+.96*curl+.8*eddy.g));
}`;

function gripAngle(axis:T.Vector3,fingers:T.Vector3){
  axis.normalize();
  const side=new T.Vector3().crossVectors(fingers,axis).normalize();
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(side,new T.Vector3().crossVectors(axis,side),axis));
}

export function cigarette(scene:T.Scene,grain:T.Texture){
  const root=new T.Group();
  const key=new T.Color(),fill=new T.Color();
  const tip={value:coal},heat={value:1},time={value:0},pace={value:0},rise={value:1};
  const uniforms={key:{value:key},fill:{value:fill},grain:{value:grain},tip,heat,time,pace,lift:rise};
  const solid=new T.Mesh(grip(),new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,toneMapped:false}));
  const wisp=new T.Mesh(new T.PlaneGeometry(),new T.ShaderMaterial({vertexShader:smokeVertex,
    fragmentShader:smokeFragment,uniforms,transparent:true,depthWrite:false,toneMapped:false}));
  const release={value:0};
  const breath=new T.Mesh(wisp.geometry,new T.ShaderMaterial({vertexShader:breathVertex,fragmentShader:breathFragment,
    uniforms:{grain:{value:grain},release},transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));
  wisp.frustumCulled=breath.frustumCulled=false;
  solid.layers.set(4);wisp.layers.set(4);breath.layers.set(4);
  root.add(solid,wisp,breath);scene.add(root);
  root.name='Night stop / cigarette';
  root.scale.setScalar(.00049);
  const pose=gripAngle(new T.Vector3(-.088,.65,-.765),new T.Vector3(.65,.801,.194));
  const target=gripAngle(new T.Vector3(-.086,.34,-.935),new T.Vector3(.875,.49,-.12));
  const place=gesture();
  const angle=new T.Euler(),turn=new T.Quaternion();
  return {root,update(camera:T.PerspectiveCamera,player:Walker,age:number,motion:number,tea:boolean,light:number,puff:number,sip:number){
    const m=motion>.2?motion:0;
    const lift=m?smooth(age/.49)*smooth((burnTime-age)/.49):1;
    root.visible=lift>.001;
    if(!root.visible)return;
    camera.layers.enable(4);
    const draw=smooth((puff-.45)/.28)*(1-smooth((puff-1.12)/.34));
    release.value=clamp((puff-1.32)/1.1);
    breath.visible=!!m&&release.value>0&&release.value<1;
    rise.value=smooth((lift-.38)/.62)*(1-.81*draw);
    tip.value=coal-travel*clamp(age/burnTime);
    time.value=age*m;
    heat.value=(.78+.12*Math.sin(time.value*1.7)+.075*Math.sin(time.value*4.33)+.39*(1-smooth(age/2)))*smooth((burnTime-age)/2);
    heat.value*=1+2.26*draw;
    pace.value=m*clamp(player.speed/3);
    fill.setHex(tea?0x647c9c:0x7593b7);
    key.setHex(tea?0xffb883:0xbddaff).multiplyScalar(light);
    const distance=.422,span=Math.tan(T.MathUtils.degToRad(camera.fov)*.5)*distance;
    const swing=pace.value*Math.sin(player.stride*Math.PI);
    const x=-Math.min(.281,span*camera.aspect*.628)-.009*swing;
    const y=-.536*span-.196*(1-lift)-.007*pace.value+.004*swing+.002*m*Math.sin(age*1.76);
    const relax=smooth(sip/.52)*(1-smooth((sip-1.33)/.55));
    root.position.set(x,y-(m?.04:0)*relax,-distance);
    angle.set(-.065+.07*(1-lift),.031*swing,.025*m*Math.sin(1.15*age)+.18*(1-lift),'YXZ');
    turn.setFromEuler(angle).multiply(pose);
    place(root,camera,turn,target,puff,motion,false,true);
  },dispose(){
    root.removeFromParent();
    solid.geometry.dispose();solid.material.dispose();
    wisp.geometry.dispose();wisp.material.dispose();breath.material.dispose();
  }};
}
