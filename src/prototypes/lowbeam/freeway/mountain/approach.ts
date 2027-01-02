import * as T from 'three';
import { Yard } from '../waysides/joinery.ts';
import { headLight } from '../../road.ts';
import { tyreFootGLSL } from '../../cars/tyre-foot.ts';
import { nightGLSL,type FreewayView } from '../view.ts';
import { models } from '../../chassis.ts';
import { pass } from '../layout/pass.ts';
import { spur } from '../spur.ts';
import { enamel } from './panels.ts';
import { paved,sources,summitRail } from './ramp.ts';
import { steam } from '../waysides/steam.ts';
import { teaRoom } from './tea-room.ts';

const vary=/* glsl */`
varying vec3 world,plot,face;
varying vec2 label;
varying vec4 coat;
`;
const vertexShader=vary+/* glsl */`
attribute vec3 survey;
attribute vec4 ink;
void main(){
  world=position;plot=survey;face=normal;coat=ink;
  label=vec2(uv.x/2048.,1.-uv.y/1360.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader=vary+headLight+tyreFootGLSL+nightGLSL+/* glsl */`
uniform sampler2D printSheet,noise;
uniform highp sampler2DArray chippings;
uniform vec3 across;
uniform vec4 lamp[5],car,axis;
uniform vec3 filterRGB[5];
uniform float rain;
uniform int count;
float band(float u,float radius){
  float aa=max(.004,.54*fwidth(u));
  return 1.-smoothstep(radius-aa,radius+aa,abs(u));
}
void main(){
  vec3 v=normalize(cameraPosition-world);
  vec3 n=normalize(gl_FrontFacing?face:-face);
  float k=floor(coat.a+.5);
  vec3 c=coat.rgb;
  bool ground=k==20.||k==21.;
  vec2 q=plot.xz;
  vec2 uv=ground?q:vec2(plot.x+plot.z,plot.y);
  vec3 fine=texture2D(noise,uv*1.5).rgb-.5;
  vec3 low=texture2D(noise,uv*.083).rgb-.5;
  vec3 optic=beam(world);
  vec3 lit=vec3(0.);
  float rough=.54,metal=0.,contact=1.,line=0.;
  if(ground){
    // Continue the car park's stone across the joint. Standing water fills
    // the recesses first, with less pooling in the two swept wheel tracks.
    float highDetail=1.-smoothstep(14.,48.,distance(world,cameraPosition));
    vec4 flake=(texture(chippings,vec3(q/.64+.1*low.gb,0.))-vec4(.5,.5,.47,.522))*highDetail;
    float track=1.-smoothstep(.17,.47,abs(abs(abs(q.y)-2.25)-.75+low.z*.17));
    float damp=clamp(rain+.34*low.y+.38*fine.z-.094*track-.14*flake.a-.055,0.,1.);
    float pool=smoothstep(.69,.86,damp);
    rough=clamp(.808-.29*damp-.31*pool+.113*flake.a-.076*track,.16,.94);
    vec3 side=normalize(cross(n,across));
    vec2 bump=.34*flake.rg+.19*fine.xz;
    n=normalize(n+(bump.x*across+bump.y*side)*(1.-.82*pool));
    float binder=clamp(.931+.88*fine.x+.47*low.x+(2.*flake.b+1.1*flake.a)*(1.-.65*pool),.15,2.);
    c*=binder*(1.-.41*damp-.13*track);
    c*=mix(.88,1.14,k==20.?1.-smoothstep(1.,28.,q.x):.2);
    if(k==20.){
      float widen=3.2*(1.-smoothstep(3.,27.,q.x));
      float edge=abs(q.y)-4.38-widen;
      float yellow=band(q.y,.083);
      line=band(edge,.084);
      c=mix(c,vec3(.77,.33,.018),yellow);
      float joint=band(mod(q.x+4.,24.)-9.,.05);
      c*=1.-joint*.46;
      // Saw cuts and sealant around the steel fingers at both abutments.
      float abut=min(abs(q.x),abs(80.-q.x));
      c*=1.-.67*band(abut,.224);
      line*=smoothstep(.14,.23,abut);
      contact=.5+.5*smoothstep(0.,.8,.66-edge);
      line=max(line*.96,0.);
    }else{
      float stall=band(abs(q.x)-3.36,.072)*band(q.y+9.2,1.64);
      line=max(stall,band(abs(q.y+9.2)-1.58,.069)*band(q.x,3.42));
      line=max(line,band(q.y+16.8,.08));
      contact=.4+.6*smoothstep(0.,1.2,q.y+19.56);
      c*=1.-.4*band(mod(q.x+2.,5.)-2.5,.018);
    }
    float skin=abs(fine.x)+abs(low.z)+max(0.,flake.a*2.);
    c=mix(c,vec3(.61,.64,.59),line*(1.-.37*skin));
    vec2 p=vec2(q.y-car.y,q.x-car.x);
    vec2 body=mat2(axis.x,-axis.y,axis.y,axis.x)*p;
    vec2 delta=abs(body)-car.zw;
    float shadow=length(max(delta,0.))+min(max(delta.x,delta.y),0.);
    contact*=tyreFoot(body,car.z)*mix(.048,1.,smoothstep(-.26,.53,shadow));
    float brake=exp(-3.*abs(abs(body.x)-.67)-.88*abs(body.y+car.w+.52));
    lit+=vec3(.25,.004,.001)*brake*(.53+2.*axis.z);
  }else if(k<0.){
    vec3 ink=texture2D(printSheet,label).rgb;
    lit=ink*c*step(-2.5,k)*(1.-step(-1.5,k));
    c=ink*.68;rough=.41;
  }else{
    if(k==1.){
      float saw=sin(232.*plot.y+low.r*18.);
      c*=.8+.52*fine.g+.18*saw+.15*low.z;
      rough=.49+.11*saw;
    }else if(k==2.||k==7.){
      metal=k==2.?.76:.26;
      rough=k==2.?.32+.17*(fine.r+low.x):.093;
      c*=.8+.27*fine.x;
    }else if(k==4.){
      c*=.76+fine.x*.32+low.y*.3+.21*texture2D(noise,uv*vec2(.57,.018)).g;
      rough=.82;
    }else if(k==8.)lit=c*4.;
    else if(k==23.)lit=c*(.83+.23*low.x+.18*fine.y);
    else if(k==24.)rough=.22;
    else if(k==22.)lit=c*(.17+optic.r*2.3);
    contact=.46+.54*smoothstep(0.,.31,abs(plot.y));
  }
  float nv=clamp(dot(n,v),0.,1.);
  vec3 base=mix(vec3(.043),c,metal);
  vec3 f=base+(1.-base)*pow(1.-nv,5.);
  vec3 ray=reflect(-v,n);
  vec3 sky=mix(vec3(.021,.027,.039),vec3(.075,.097,.162),.52+.47*ray.y);
  vec3 diffuse=vec3(.038,.054,.085)*(.6+.38*n.y)+optic*(.37+.58*max(0.,dot(n,-lampDir)));
  vec3 shine=sky*f*(1.-rough*.52);
  for(int i=0;i<count;i++){
    vec3 d=lamp[i].xyz-world;
    float d2=max(.001,dot(d,d));
    vec3 l=d*inversesqrt(d2);
    float nl=max(0.,dot(n,l));
    float fall=(.076+.924*max(0.,l.y))*(1.-smoothstep(90.,324.,d2));
    vec3 energy=filterRGB[i]*lamp[i].w*fall/(d2+1.);
    diffuse+=nl*energy;
    vec3 halfDir=normalize(v+l);
    float nh=max(0.,dot(halfDir,n));
    float a=max(.003,pow(rough,4.));
    float b=nh*nh*(a-1.)+1.;
    float spec=a/(3.14159*b*b);
    shine+=f*nl*energy*min(18.,spec)/max(.36,3.4*nv);
  }
  // Low warm return from the shop counter onto vertical faces and the
  // underside of the copper flashing. Sunken goods stay out of the beam.
  if(count==5&&plot.z< -17.){
    float recess=1.-smoothstep(4.2,7.4,abs(plot.x));
    float block=smoothstep(18.,19.7,-plot.z);
    diffuse+=vec3(1.,.482,.238)*recess*(.071+.26*block)*(.55+.35*max(-n.y,0.));
    contact*=.68+.32*smoothstep(.0,.17,abs(plot.y-.994)+max(0.,plot.z+19.7));
  }
  vec3 rgb=(lit+max(c,vec3(0.))*diffuse*(1.-metal*.8)+shine)*contact;
  gl_FragColor=vec4(freewayFog(rgb,world),1.);
}`;

export function approach(scene:T.Scene,grain:T.Texture,stock:T.DataArrayTexture){
  const sheet=enamel();
  const origin=pass.at(0);
  // Follow the actual spout, the two cups and the gaps under the urn lids.
  const vapour=steam(grain,[
    [-.745,1.249,-.213,.287,.594,.257],[-.745,1.249,-.213,.215,.482,.162],
    [-.123,1.095,-.141,.133,.236,.141],[.03,1.095,-.135,.173,.255,.154],
    [-1.887,1.396,-2.14,.371,.525,.145],[-.485,1.396,-2.1,.32,.59,.117]
  ]);
  const hot=vapour.mount(),frame=pass.frame(spur.stop);
  hot.name='Nami / tea steam';hot.matrixAutoUpdate=false;
  hot.matrix.makeBasis(frame.f,frame.u,frame.r).setPosition(pass.at(spur.stop,-19.69,0));
  scene.add(hot);
  const shared={chippings:{value:stock},printSheet:{value:sheet},noise:{value:grain},lampPos:{value:new T.Vector3()},
    lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},high:{value:0},rain:{value:0}};
  const ends=[false,true].map(top=>{
    const at=top?spur.stop:0;
    const yard=new Yard();
    paved(yard,top);
    if(top){summitRail(yard);teaRoom(yard);}
    const far=yard.indices.length;
    yard.fine=true;
    paved(yard,top);
    if(top){summitRail(yard);teaRoom(yard);}
    const start=yard.buffers(far).make();
    const p=start.getAttribute('position'),v=new T.Vector3();
    start.setAttribute('survey',p.clone());
    for(let i=0;i<p.count;i++){
      pass.at(at+p.getX(i),p.getZ(i),p.getY(i),v);
      p.setXYZ(i,v.x,v.y,v.z);
    }
    start.computeVertexNormals();start.computeBoundingSphere();
    const lamps=sources(top).map(([s,y,x,c,power])=>({position:pass.at(at+s,x,y),power,color:new T.Color(c)}));
    const u={...shared,across:{value:pass.tangent(at)},car:{value:new T.Vector4()},axis:{value:new T.Vector4()},
      lamp:{value:Array.from({length:5},(_,i)=>{
        const l=lamps[i],p=l?.position;
        return l?new T.Vector4(p.x,p.y,p.z,l.power*.61):new T.Vector4();
      })},filterRGB:{value:Array.from({length:5},(_,i)=>lamps[i]?.color??new T.Color())},
      count:{value:lamps.length}};
    const material=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,side:T.DoubleSide,toneMapped:false});
    const mesh=new T.Mesh(start,material);
    mesh.name=top?'Nami / summit tea house':'Nami / access viaduct';
    scene.add(mesh);mesh.visible=false;
    return {mesh,lamps,at,far,top,u,mid:pass.at(top?at:40),near:yard.indices.length-far};
  });
  return {origin,lamps:ends.flatMap(e=>e.lamps),update(view:FreewayView,camera:T.PerspectiveCamera){
    const d=view.drive,road=d.road,f=road.frame(d.s),car=models[d.car];
    const aim=road.tangent(d.s,shared.lampDir.value).applyAxisAngle(f.u,d.yaw);
    shared.lampSide.value.crossVectors(aim,f.u).normalize();
    road.at(d.s,d.x,.614,shared.lampPos.value).addScaledVector(aim,car.nose-.21);
    shared.high.value=Math.min(1,Math.max(0,(d.speed-20)/32));
    shared.rain.value=view.wet;
    hot.visible=camera.position.distanceToSquared(ends[1].mid)<52**2;
    vapour.clock.value=view.seconds*view.motion;
    for(const {mesh,at,mid,near,far,u,top} of ends){
      const dist=mid.distanceToSquared(camera.position);
      mesh.visible=dist<(top?600:890)**2;
      if(!mesh.visible)continue;
      const detail=dist<(92+47*view.quality)**2;
      mesh.geometry.setDrawRange(detail?far:0,detail?near:far);
      const crossing=!top&&view.link.id===spur.from;
      const yaw=d.yaw-(crossing?Math.PI/2:0);
      const s=crossing?spur.edge-d.x:view.link===pass?view.s-at:-250;
      u.car.value.set(s,crossing?view.s-spur.station:d.x,car.half,car.nose);
      u.axis.value.set(Math.cos(yaw),Math.sin(yaw),d.brake,0);
    }
  },dispose(){
    hot.removeFromParent();vapour.dispose();
    for(const {mesh} of ends){
      mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();
    }
    sheet.dispose();
  }};
}
