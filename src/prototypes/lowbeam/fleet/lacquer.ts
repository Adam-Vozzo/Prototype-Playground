import { surface } from './mesh';
import { shapes } from './dimensions';
import { plaza } from '../parking-area/plan';

const fit=shapes.map(s=>`vec4(${s.axles[0]},${s.axles[1]},${s.radius},${s.waist})`);

// Body-space measurements keep grain on the panel and the wet line on the
// sill. The player's paint and the fleet share the same signed bead normal.
export const lacquer=/* glsl */ `
  uniform samplerCube radiance;
  uniform mat3 probeFromView;
  uniform float probeGain;
  uniform float wet;
  uniform sampler2D beads;
  const vec4 fit[${fit.length}]=vec4[${fit.length}](${fit.join(',')});

  float fifth(float v){return sq(sq(v))*v;}
  vec3 schlick(vec3 f0,float cosine){return mix(f0,vec3(1.),fifth(1.-sat(cosine)));}
  vec3 sky(vec3 dir,float roughness){
    if(probeGain>0.) {
      vec3 d=probeFromView*(vToView*dir);
      return textureLod(radiance,d,5.*roughness*(2.-roughness)).rgb*probeGain;
    }
    // An unlit model inspector can supply a scene without a cube map.
    return vec3(.47,.69,1.)*(.038+.053*sat(dir.y)+.16*ridge(dir.y-.045,.13+roughness*.16));
  }

  // The global probe has no parallax at the parked car. Project the
  // brightest nearby lines onto the actual pavement and shelter planes.
  // Widen each line with the cone footprint while conserving its energy.
  vec3 bayLines(vec3 p,vec3 ray,float rough){
    if(abs(vBay.x)<.01)return vec3(0.);
    mat2 axes=mat2(vBay.zw,vec2(-vBay.w,vBay.z));
    vec2 from=vBay.xy+axes*p.xz,dir=axes*ray.xz;
    float cone=.005+sq(rough);
    if(ray.y<-.08) {
      float t=p.y/-ray.y;
      vec2 at=from+t*dir;
      float z=abs(at.x),lane=abs(at.y-(${plaza.row.toFixed(3)}));
      const float pitch=${plaza.step.toFixed(3)};
      float row=abs(mod(z-${plaza.first.toFixed(3)},pitch)-.5*pitch);
      float cap=max(0.,lane-${(plaza.stall*.5-.215).toFixed(3)});
      float line=length(vec2(cap,row))-(z<7.4?0.:.166);
      float blur=.061+t*cone/max(.36,-ray.y);
      float bays=smoothstep(6.1,6.4,z)*(1.-smoothstep(32.,32.4,z));
      return vec3(.147,.165,.192)*bays*ridge(line,blur)*(.061/blur);
    }
    if(dir.y>-.29)return vec3(0.);
    float t=(-31.767-from.y)/dir.y;
    float x=from.x+t*dir.x;
    if(vFascia.w>.5&&x> -21.&&x< -15.)t=(-33.732-from.y)/dir.y;
    float z=abs(from.x+t*dir.x);
    float roof=smoothstep(14.7,15.3,z)*(1.-smoothstep(32.7,33.3,z));
    float blur=.046+cone*t;
    float strip=ridge(p.y+t*ray.y-3.526,blur)*.046/blur;
    float tube=(-35.24-from.y)/dir.y;
    float bank=mod(from.x+tube*dir.x+3.,6.)-3.;
    float lamp=ridge(bank,.86+blur)*ridge(p.y+tube*ray.y-3.355,blur)*.056/blur;
    return roof*(vFascia.rgb*(2.1*strip)+vec3(3.3,2.32,1.48)*lamp);
  }

  struct Finish {
    vec3 f0;
    vec3 clearNormal;
    float rough;
    float coat;
    float clearRough;
    float metal;
  };

  Finish finishAt(int part,vec3 p,vec3 n,float gloss,inout vec3 base) {
    bool paint=part==${surface.enamel}||part==${surface.checker};
    bool metal=part==${surface.metal}||part==${surface.alloy}||part==${surface.wheel};
    bool glass=part==${surface.glass};
    bool lens=part==${surface.turn}||(part>=${surface.tail}&&part<=${surface.marker});
    // Unresolved normals on tight folds broaden the lobe instead of
    // making one pixel jump from a black panel to a bare lamp and back.
    vec3 span=fwidth(n);
    float spread=min(.12,.44*length(span));
    float face=sat(gloss);
    float rough=metal?mix(.53,.19,sat(gloss*.76)):mix(.83,.32,face);
    float coat=paint?sat(gloss*1.15):0.;
    float clearRough=.155;
    vec3 top=n;
    float metalness=metal?.76:paint?.39:0.;
    vec3 dielectric=vec3(mix(.011,.045,face));
    if(paint||glass||lens||part==${surface.plain}){
      // The three projections are blended over curved flanks. The fine
      // alpha is a separate flake distribution, not a droplet height.
      vec3 w=n*n;w*=w;w/=max(.001,w.x+w.y+w.z);
      vec3 tile=p*3.36;
      vec4 a=texture2D(beads,tile.zy), b=texture2D(beads,tile.xz), c=texture2D(beads,tile.xy);
      vec4 sampleN=(a*w.x+b*w.y+c*w.z);
      float grain=sampleN.a-.5;
      vec3 gradient=(vec3(0.,a.g-.5,a.r-.5)*w.x+vec3(b.r-.5,0.,b.g-.5)*w.y+
        vec3(c.r-.5,c.g-.5,0.)*w.z)*2.;
      vec3 bead=sampleN.xyz*2.-1.;
      float variance=max(0.,1.-dot(bead,bead));
      vec2 uv=vec2(p.x+p.z*.71,p.y+.26*p.x-.21*p.z);
      vec3 rind=vec3(texture2D(beads,uv*.18).a,texture2D(beads,uv.yx*.34).a,
        texture2D(beads,uv*.081).a)-.5;
      float water=wet*wet*(.39+.56*sat(n.y+.24));
      if(glass||paint||lens){
        vec3 slope=gradient*(glass?.49:.34)*water+rind*(paint?.014:.005);
        top=normalize(n+slope-n*dot(n,slope));
        clearRough=(glass?.126:.157)-.034*water+.029*rind.z+.031*grain;
        clearRough+=min(.116,water*(1.1*variance+.17*dot(gradient,gradient)));
      }
      if(glass||lens){
        rough=clearRough;
        dielectric=vec3(glass?.044:.05);
      } else {
        // Salt spray follows the lower sill and fans out behind each
        // wheel. Larger vertical wash marks survive beyond the bead mip.
        vec4 car=fit[int(vModel.y+.5)];
        float dz=p.z-(abs(p.z-car.x)<abs(p.z-car.y)?car.x:car.y);
        float wheel=length(vec2(dz,p.y-car.z));
        float spray=(1.-smoothstep(car.z+.04,car.z+.34,wheel))*abs(n.x);
        float grime=(1.-smoothstep(.17,.59+.11*spray,p.y))*.53+.39*spray;
        grime*=sat(.76+.63*rind.x+.51*rind.z+.41*grain);
        float wash=texture2D(beads,uv*vec2(.34,.029)).a-.5;
        base=mix(base,vec3(.14,.12,.092),grime*.22)*(1.+grain*.076+wash*grime*.26);
        if(paint){
          rough=.338-.087*face+.078*grain+.054*rind.y+.097*grime;
          clearRough+=.126*grime+.018*wash;
          coat*=1.-.53*grime;
          metalness*=1.+.31*grain;
        } else {
          rough+=.12*rind.z+.16*grain-.21*water;
          dielectric*=1.+water*.43;
          // Two mould rings, a lightly ribbed sidewall and transverse
          // cuts in the shoulder. Their phase follows the forged spokes.
          float r=wheel/car.z;
          if(gloss>.019&&gloss<.066&&r>.67&&r<1.004&&abs(p.x)>.49) {
            vec2 phase=vDetail.xy;
            vec2 rubber=mat2(phase,vec2(-phase.y,phase.x))*vec2(p.y-car.z,dz);
            float turn=atan(rubber.y,rubber.x)*.159155;
            float side=smoothstep(.757,.779,r)*(1.-smoothstep(.852,.884,r));
            float live=1.-smoothstep(2.4,11.,abs(vState.z));
            float mould=ridge(r-.891,.007)+ridge(r-.76,.005);
            mould*=1.-smoothstep(.004,.02,fwidth(r));
            float grooves=side*ribs(turn*172.+3.*r);
            float shoulder=smoothstep(.909,.964,r)*ribs(turn*56.-3.*r);
            float relief=.24*mould+live*(.41*grooves-1.66*sq(shoulder));
            base*=1.+relief;
            rough-=.43*relief;
            dielectric*=1.+.66*relief;
          }
        }
      }
    }
    vec3 f0=mix(dielectric,base,metalness);
    return Finish(f0,top,clamp(rough+spread,.104,.98),coat,clamp(clearRough+spread,.086,.75),metalness);
  }

  // GGX distribution, height-correlated Smith visibility and the light
  // cosine. Width includes the solid angle of the emitting face.
  float specularGGX(vec3 n,vec3 l,vec3 eye,vec3 h,float rough,float extent) {
    float nl=sat(dot(n,l)),nv=max(.026,dot(n,eye)),nh=sat(dot(n,h));
    float a2=sq(sq(rough))+extent;
    float d=1.+sq(nh)*(a2-1.);
    float smith=nl*sqrt(sq(nv)*(1.-a2)+a2)+nv*sqrt(sq(nl)*(1.-a2)+a2);
    return a2*nl/(6.2831853*sq(d)*max(.001,smith));
  }

  void fixture(vec3 delta,vec3 energy,float reach,vec3 n,vec3 eye,Finish f,vec2 halfSize,
               inout vec3 diffuse,inout vec3 shine) {
    float d2=max(dot(delta,delta),.8);
    vec3 l=delta*inversesqrt(d2);
    float falloff=reach>0.?sq(sat(1.-sq(d2/sq(reach)))):1.;
    vec3 power=energy*falloff/d2;
    // The nearest point of a rectangular fitting gives a real moving
    // strip at grazing angles. The diffuse pool uses the whole source.
    vec3 r=reflect(-eye,f.clearNormal);
    vec2 offset=r.xz*(delta.y/max(.054,r.y))-delta.xz;
    vec3 ray=delta;
    ray.xz+=clamp(offset,-halfSize,halfSize)*smoothstep(.02,.16,r.y);
    vec3 light=normalize(ray);
    vec3 h=normalize(light+eye);
    float hv=sat(dot(eye,h));
    float extent=.32*halfSize.x*halfSize.y/d2;
    vec3 spec=schlick(f.f0,hv)*specularGGX(n,light,eye,h,f.rough,extent);
    if(f.coat>0.){
      float clear=f.coat*mix(.04,1.,fifth(1.-hv));
      spec=spec*(1.-clear)+vec3(clear*specularGGX(f.clearNormal,light,eye,h,f.clearRough,extent));
    }
    // Preserve the lamp hue in the finite highlight. The most polished
    // metal can otherwise overwhelm the live optics in the film bloom.
    vec3 reflected=power*spec;
    shine+=reflected/(1.+.55*max(max(reflected.r,reflected.g),reflected.b));
    // Warm pavement returns a little of the downlight under the waist.
    float bounce=sat(l.y)*(.041-.029*n.y);
    diffuse+=power*(sat(dot(n,l))*.31831+vec3(.97,.86,.74)*bounce);
  }

  vec3 unroll(float packedLight) {
    return .5*mod(floor(packedLight/vec3(65536.,256.,1.)),256.);
  }
  void coachwork(int part,vec3 p,vec3 n,vec3 eye,float sheen,inout vec3 base,
                 out vec3 diffuse,out vec3 shine) {
    Finish f=finishAt(part,p,n,sheen,base);
    bool cover=part==${surface.glass}||part==${surface.turn}||
      (part>=${surface.tail}&&part<=${surface.marker});
    if(cover)n=f.clearNormal;
    vec3 nv=vToView*n;
    vec3 r=reflect(-eye,n);
    vec3 reflection=sky(normalize(mix(r,n,sq(sq(f.rough)))),f.rough);
    if(cover&&vState.y<0.)reflection+=bayLines(p,r,f.rough);
    vec3 fresnel=schlick(f.f0,dot(eye,n));
    shine=reflection*fresnel*(1.-.65*f.rough);
    if(f.coat>0.) {
      float clear=f.coat*mix(.04,1.,fifth(1.-sat(dot(f.clearNormal,eye))));
      vec3 reflected=reflect(-eye,f.clearNormal);
      vec3 seal=sky(reflected,f.clearRough);
      if(vState.y<0.)seal+=bayLines(p,reflected,f.clearRough);
      shine=mix(shine,seal,clear);
    }
    float up=sat(.5+.5*n.y);
    diffuse=vec3(.018,.023,.037)+vec3(.028,.049,.087)*up;
    diffuse+=sky(n,1.)*.39;
    #if NUM_HEMI_LIGHTS > 0
      diffuse+=getHemisphereLightIrradiance(hemisphereLights[0],nv)*.22;
    #endif
    #if NUM_DIR_LIGHTS > 0
      vec3 moon=directionalLights[0].direction*vToView;
      diffuse+=directionalLights[0].color*(.24*sat(dot(n,moon)));
      shine+=directionalLights[0].color*fresnel*pow(sat(dot(r,moon)),21.)*.35;
    #endif
    if(vKey.w>0.||vFill.w>0.) {
      // The parking fittings run across the lane, along the parked car.
      vec2 housing=vec2(.227,.532);
      fixture(vKey.xyz-p,unroll(vKey.w),26.,n,eye,f,housing,diffuse,shine);
      fixture(vFill.xyz-p,unroll(vFill.w),26.,n,eye,f,housing,diffuse,shine);
    } else {
      diffuse+=vec3(.095,.071,.049)*vState.x*(.33+.67*up);
      #if NUM_POINT_LIGHTS > 0
        for(int i=0;i<NUM_POINT_LIGHTS;i++) {
          vec3 delta=pointLights[i].position*vToView+vEye;
          float d2=dot(delta,delta);
          float reach=pointLights[i].distance;
          if((reach>0.&&d2>sq(reach))||dot(pointLights[i].color,vec3(1.))<.001)continue;
          if(delta.y>1.58) {
            vec2 housing=mix(vec2(.167,1.28),vec2(.465,.17),smoothstep(5.85,7.26,delta.y+p.y));
            fixture(delta,pointLights[i].color,reach,n,eye,f,housing,diffuse,shine);
          } else {
            // Low points are ground return or a nearby brake lamp. Never
            // turn them into an overhead reflection on the upper panels.
            float side=sat(dot(n,normalize(delta)));
            float falloff=reach>0.?sq(sat(1.-d2/sq(reach))):1.;
            diffuse+=pointLights[i].color*(.18*side*falloff/max(1.,d2));
          }
        }
      #endif
    }
    diffuse*=1.-f.metal;
  }
`;
