import * as T from 'three';
import { profileNormals } from '../waysides/fitout.ts';
import { teaLight,teaGLSL } from './tea-light.ts';
import { workLight } from '../waysides/occlusion.ts';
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
import { telescope,lookout } from './lookout.ts';
import { seaRail } from './gallery.ts';
import { teaRoom } from './tea-room.ts';

const vary=/* glsl */`
varying vec3 world,plot,face,sight;
uniform mat3 basis;
varying vec2 label;
varying vec4 coat;
`;
const vertexShader=vary+/* glsl */`
attribute vec3 survey;
attribute vec4 ink;
void main(){
  world=position;plot=survey;face=basis*normal;coat=ink;
  sight=(modelViewMatrix*vec4(position,1.)).xyz;
  label=vec2(uv.x/2048.,1.-uv.y/1360.);
  gl_Position=projectionMatrix*vec4(sight,1.);
}`;
const fragmentShader=vary+headLight+tyreFootGLSL+nightGLSL+workLight+teaGLSL+/* glsl */`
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
  // Blocks share corners. The frame of each plane has to come from its
  // edges, not the average of its neighbours. Only ceramics, drawn metal
  // and other turned parts have a continuous normal across a course.
  vec3 v=normalize(cameraPosition-world);
  vec3 g=vec3(vec4(cross(dFdx(sight),dFdy(sight)),0.)*viewMatrix);
  vec3 n=g*inversesqrt(max(dot(g,g),1.e-24));
  if(dot(face,face)>.4)n=normalize(face)*(dot(face,n)<0.?-1.:1.);
  vec3 localN=n*basis;
  vec3 localV=v*basis;
  float k=floor(coat.a+.5);
  vec3 c=coat.rgb;
  bool ground=k==20.||k==21.;
  vec2 q=plot.xz;
  vec2 uv=ground||abs(localN.y)>.72?q:vec2(plot.x+plot.z,plot.y);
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
      line=max(line,band(q.x-11.,1.42)*band(mod(q.y+.45,.9)-.45,.221)*smoothstep(-12.4,-12.21,q.y));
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
    c=ink*mix(.76,.214,step(.001,max(lit.r,lit.g)));rough=.46;
  }else{
    if(k==1.){
      // The counter top is quartersawn along the run. The vertical
      // panelling is cut from several different lengths of stained cedar.
      bool plank=abs(localN.y)>.72;
      bool upright=!plank&&(plot.y<.8||plot.z< -21.9||abs(plot.x)>2.36);
      vec2 grainUV=upright?uv.yx:uv;
      float seam=floor((grainUV.y+.157)/.314);
      float shift=fract(sin(seam*216.383)*75.193);
      grainUV.x+=shift*2.;
      grainUV.y+=shift*.22+.022*low.g;
      vec3 fibre=texture2D(noise,grainUV*vec2(.055,1.215)).rgb-.5;
      vec2 pore=texture2D(noise,grainUV*vec2(.17,4.98)).gb-.5;
      float ring=.45*fibre.y+.57*fibre.x+.36*pore.y;
      c*=.841+ring+.19*low.z+.151*shift;
      rough=.451-.36*ring+.09*low.y;
      vec3 crossGrain=upright?basis[0]:(plank?basis[2]:basis[1]);
      n=normalize(n+crossGrain*(.12*fibre.z+.18*pore.x));
      if(plank&&abs(plot.y-.993)<.018){
        float joint=1.-smoothstep(.001,.004,abs(mod(plot.z+19.616,.226)-.113));
        c*=1.-.36*joint;
        rough=clamp(rough-.128+.16*joint,.21,.7);
      }
    }else if(k==2.||k==7.){
      metal=k==2.?.76:.26;
      rough=k==2.?.32+.17*(fine.r+low.x):.093;
      c*=.8+.27*fine.x;
    }else if(k==4.){
      c*=.76+fine.x*.32+low.y*.3+.21*texture2D(noise,uv*vec2(.57,.018)).g;
      rough=.82;
    }else if(k==8.)lit=c*4.;
    else if(k==23.){
      float a=abs(plot.x),y=plot.y-1.814;
      if(plot.z< -19.9){
        // Frosted shoji screens, shaded at the rails. A low work lamp
        // and a stack of canisters sit behind the translucent paper.
        float gap=abs(fract((a-2.602)/.59+.5)-.5);
        float edge=smoothstep(.0,.117,gap)*smoothstep(.0,.12,.86-abs(y));
        float bulb=1./(1.+(a-4.04)*(a-4.04)*2.372+y*y*1.81);
        float i=floor((a-.11)/.367);
        float bottle=abs(fract((a-.11)/.367)-.5);
        float h=(y+.515)-.091*cos(i*53.+plot.x);
        float jar=(1.-smoothstep(.244,.53,bottle))*(1.-smoothstep(-.061,.047,h));
        lit=c*(.246+1.12*bulb+.092*fine.y+.159*low.x)*(.57+.43*edge)*(1.-.61*jar);
      }else lit=c*(.91+.23*low.x+.18*fine.y);
      c*=.182;
    }
    else if(k==24.)rough=.22;
    else if(k==26.){
      // Hammered powder coat around the public viewer.
      vec2 peen=texture2D(noise,uv*4.618).rg-.5;
      metal=.39;
      rough=clamp(.355+.184*peen.x+.14*low.z,.25,.63);
      n=normalize(n+basis*vec3(peen.x,peen.y,fine.x)*.048);
      c*=.84+.28*peen.x+.24*low.x;
    }else if(k==27.){metal=.36;rough=.079;}
    else if(k==22.)lit=c*(.17+optic.r*2.3);
    contact=.46+.54*smoothstep(0.,.31,abs(plot.y));
  }
  vec3 room=plot+vec3(0.,0.,19.69),albedo=vec3(0.);
  float visibility=1.,openSide=1.;
  if(count==5 && room.z<1.4 && abs(room.x)<3.55 && room.y<2.43){
    float fade=(1.-smoothstep(3.1,3.53,abs(room.x)))*(1.-smoothstep(21.,43.,distance(world,cameraPosition)));
    if(fade>.001){
      windowFalloff(room+localN*.006+vec3(0.,0.,.712),localN,visibility,openSide,albedo);
      visibility=mix(1.,visibility,fade);openSide=mix(1.,openSide,fade);albedo*=fade;
    }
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
    bool under=count==5&&i==0&&room.z<1.86;
    if(under)d-=basis[0]*clamp(dot(d,basis[0]),-1.11,1.11);
    float d2=max(.001,dot(d,d));
    vec3 l=d*inversesqrt(d2);
    float nl=max(0.,dot(n,l));
    float fall=(.076+.924*max(0.,l.y))*(1.-smoothstep(90.,324.,d2));
    vec3 energy=filterRGB[i]*lamp[i].w*fall/(d2+1.);
    if(under)energy*=mix(visibility*.303,1.,smoothstep(.13,1.86,room.z));
    if(count==5&&!under)energy*=mix(.139+.21*openSide,1.,smoothstep(-.14,.44,room.z));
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
    float block=smoothstep(-.82,.2,-room.z);
    vec3 warm=vec3(1.,.535,.291);
    float lid=1.-smoothstep(1.1,1.66,abs(room.x+1.14));
    vec3 catchment=vec3(clamp(room.x,-2.1,-.171),1.932,-1.797)-room;
    float glint=dot(n,basis*catchment)*inversesqrt(max(.001,dot(catchment,catchment)));
    float down=smoothstep(0.,.18,catchment.y);
    float shelves=1.-smoothstep(1.17,1.41,abs(room.x-1.46));
    shelves*=smoothstep(.8,1.33,room.y)*smoothstep(.58,1.82,-room.z);
    vec3 strip=vec3(clamp(room.x,.238,2.674),2.362,-2.05)-room;
    float wash=clamp(dot(n,basis*strip)*inversesqrt(max(.001,dot(strip,strip))),0.,1.)*smoothstep(.0,.107,strip.y);
    diffuse+=warm*recess*((.055+.094*openSide)*(.68+.24*max(-n.y,0.))+.884*albedo);
    diffuse+=vec3(.39,.484,.509)*max(glint,0.)*lid*down/(.38+dot(catchment,catchment));
    diffuse+=vec3(.244,.216,.141)*wash*shelves/(.33+dot(strip,strip));
    vec3 cook=reflect(-localV,localN);
    float tube=abs(cook.x)<.999&&down>.01?smoothstep(.86,.995,dot(normalize(cook.yz),normalize(catchment.yz))):0.;
    shine+=vec3(.72,.77,.82)*tube*block*lid*down*f*(1.-rough);
    contact*=.55+.45*openSide;
    if(room.y<.99&&room.z<.11)contact*=.56+.44*smoothstep(.0,.26,.996-room.y);
    contact*=mix(1.,.67+.33*openSide,smoothstep(-.51,1.32,-room.z));
  }
  if(count==5&&plot.z>4.9){
    // The shielded lamps face inward. Find the nearest fitting on each
    // handrail, including the run over the slope and the two flat sections.
    vec3 p=plot-vec3(11.,0.,0.);
    float side=sign(p.x),stair=clamp(floor((p.z-8.)/1.288+.5),0.,4.);
    float rail=1.57;
    vec3 bulb=vec3(1.472, .511+.648*stair, 8.+1.288*stair);
    if(p.z>15.43){
      float z=p.z<20.?17.62667:22.40667;
      if(p.z>25.2||abs(p.x)>3.44){
        z=p.z<29.82?27.33333:32.33333;
        rail=6.2;
      }
      bulb=vec3(rail-.098,3.751,z);
    }
    vec3 mirror=reflect(-localV,localN);
    for(int j=0;j<2;j++){
      vec3 delta=bulb-p;
      float q=max(1.e-5,dot(delta,delta));
      vec3 l=delta*inversesqrt(q);
      float wash=(.13+.87*smoothstep(-.24,.41,l.y))*(1.-smoothstep(6.,20.,q));
      vec3 tint=vec3(1.,.553,.259)*(wash*1.22/(.37+q));
      diffuse+=tint*max(0.,dot(l,localN));
      shine+=tint*f*pow(max(0.,dot(l,mirror)),18.+74.*(1.-rough))*11.;
      bulb.x=-bulb.x;
    }
    // Cool reflected light on the cast body, a brass rim from the rail.
    vec2 foot=p.xz-vec2(${ -telescope.z-lookout.s },${telescope.x});
    float reach=length(foot);
    float upright=smoothstep(3.372,4.21,p.y)*(1.-smoothstep(.25,1.4,reach));
    diffuse+=vec3(.26,.335,.39)*upright*clamp(.55-.47*localN.z+.4*localN.y,.12,1.);
    shine+=f*upright*vec3(.32,.45,.49)*smoothstep(.78,.99,-mirror.z);
    shine+=f*upright*vec3(.96,.53,.239)*smoothstep(.26,.96,mirror.x)*.69;
    if(k==27.){
      vec3 lampRay=normalize(vec3(.47,.15,-.84));
      float band=exp(-112.*(mirror.y-.024)*(mirror.y-.024));
      float amber=pow(max(.0,dot(mirror,lampRay)),187.);
      float other=pow(max(.0,dot(mirror,vec3(-.663,.07,-.745))),149.);
      shine+=vec3(.264,.5,.52)*band*.13+vec3(1.,.699,.284)*amber*1.96+vec3(.286,.489,.67)*other*1.27;
      shine+=vec3(.114,.063,.248)*(.63+.37*sin(nv*38.))*smoothstep(.0,.43,1.-nv);
    }
    if(reach<.54&&p.y>3.43){
      float underYoke=1.-smoothstep(.0,.181,abs(p.y-4.481));
      float socket=1.-smoothstep(.0,.079,abs(p.y-3.47));
      contact*=1.-.45*underYoke-.35*socket;
      shine+=vec3(.61,.747,.82)*f*upright*pow(max(0.,dot(mirror,normalize(vec3(-.74,.41,-.56)))),29.);
    }
    float deck=smoothstep(2.9,3.38,p.y)*(1.-smoothstep(3.38,3.54,p.y));
    if(k==1.){
      float gap=abs(fract((p.z-24.)*(p.z>24.?4.7:45./9.56))-.5);
      float gloss=rain*(.53+.32*low.z+.18*low.x);
      shine+=sky*gloss*pow(1.-nv,2.)*.37;
      float edge=abs(abs(p.x)-rail);
      contact*=.66+.34*smoothstep(0.,.42,edge);
      contact*=1.-.19*deck*smoothstep(.414,.5,gap);
    }
    contact*=1.-deck*(1.-smoothstep(.22,.59,reach))*.74;
    float dotLight=length(p.xz-vec2(side*1.026,5.31));
    float amber=1.-smoothstep(.0,1.9,dotLight);
    diffuse+=vec3(1.,.644,.318)*(.51*amber*amber+.028)*(.69+.29*localN.y);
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
  const b=new T.Matrix3().setFromMatrix4(hot.matrix);
  const shared={basis:{value:b},shade:{value:null as T.DataTexture|null},chippings:{value:stock},printSheet:{value:sheet},noise:{value:grain},lampPos:{value:new T.Vector3()},
    lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},high:{value:0},rain:{value:0}};
  const ends=[false,true].map(top=>{
    const at=top?spur.stop:0;
    const yard=new Yard();
    paved(yard,top);
    if(top){summitRail(yard);seaRail(yard);teaRoom(yard);}
    const far=yard.indices.length;
    yard.fine=true;
    paved(yard,top);
    if(top){
      summitRail(yard);seaRail(yard);
      const first=yard.indices.length;
      const last=teaRoom(yard);
      shared.shade.value=teaLight(yard,first,last);
    }
    const start=yard.buffers(far).make();
    start.setAttribute('normal',profileNormals(yard));
    const p=start.getAttribute('position'),v=new T.Vector3();
    start.setAttribute('survey',p.clone());
    for(let i=0;i<p.count;i++){
      pass.at(at+p.getX(i),p.getZ(i),p.getY(i),v);
      p.setXYZ(i,v.x,v.y,v.z);
    }
    start.computeBoundingSphere();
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
    sheet.dispose();shared.shade.value?.dispose();
  }};
}
