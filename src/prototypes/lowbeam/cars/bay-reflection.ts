import { roofLights } from '../freeway/surface/plan'
import { workshop } from '../freeway/visit'
import { plaza } from '../parking-area/plan'

// Bay 06 lives on the road, so the scene probe still sees the open harbour.
// Intersect the reflected ray with the local hall instead. +X along the
// road and +Z towards its windows, as in freeway/workshop/hall.ts.
export const bayCentre=(workshop.back+workshop.front)*.5
export const bayReflection=/* glsl */`
  // On the open rest stops the sky and lamp heads still come from the
  // road. Resolve the two nearer planes missing from that distant probe.
  // See parking-area/furniture-canopy.ts and parking-area/plan.ts.
  void carPark(vec3 p,vec3 ray,float blur,vec3 accent,inout vec3 base,inout vec3 coat) {
    float weight=(1.-smoothstep(34.,43.,abs(p.x)))*smoothstep(8.,15.,-p.z);
    if(weight<=0.)return;
    if(ray.y<-.014) {
      float t=p.y/max(.03,-ray.y);
      vec2 at=p.xz+t*ray.xz;
      float w=clamp((blur+.052)*t,.096,.89);
      vec2 bay=vec2(abs(at.x)-19.2,at.y+${-plaza.row});
      float stripe=abs(fract(bay.x/${plaza.step}+.5)-.5)*${plaza.step};
      float line=fixture(vec2(stripe,bay.y),vec2(.055,${plaza.stall/2}),w);
      line*=1.-smoothstep(12.9,13.2,abs(bay.x));
      float mark=smoothstep(-.014,.18,-ray.y)*weight;
      vec3 asphalt=vec3(.023,.029,.039)+vec3(.115,.119,.112)*line*(.109/(.084+w));
      base=mix(base,asphalt,.49*mark);
      coat=mix(coat,asphalt,.78*mark);
    } else if(ray.z<-.027&&p.z>-31.845) {
      float t=(p.z+31.845)/-ray.z;
      vec2 at=p.xy+ray.xy*t;
      float w=clamp(blur*t,.036,1.47);
      vec2 signAt=vec2(abs(at.x)-24.,at.y-4.665);
      float signFace=fixture(signAt,vec2(3.73,.625),w);
      float band=fixture(signAt+vec2(0.,1.139),vec2(12.,.031),w);
      float eave=fixture(signAt+vec2(0.,.91),vec2(12.,.192),w);
      float tube=fixture(signAt+vec2(1.6,1.499),vec2(.416,.055),w);
      vec3 light=accent*(signFace*.34+band*(.158/(.074+w)))+vec3(1.,.782,.51)*tube*(.416/(.071+w));
      float mask=weight*smoothstep(.046,.239,-ray.z);
      base+=mask*light*.237;
      coat=coat*(1.-.64*eave*mask)+mask*light*1.96;
    }
  }

  float hallWeight(vec3 p) {
    return (1.-smoothstep(${workshop.end-1.2},${workshop.end+.9},abs(p.x)))
      *(1.-smoothstep(4.12,4.62,abs(p.z)));
  }

  // The two tubes in a batten have 52 mm faces on 142 mm centres.
  // Let them merge on the pearl base but resolve separately in clear resin.
  vec3 hallReflection(vec3 p,vec3 ray,float blur,out vec3 base) {
    const float reach=${roofLights.reach}, spacing=${roofLights.pitch.toFixed(1)};
    const float inner=${(roofLights.inner-bayCentre).toFixed(3)};
    const float outer=${(roofLights.outer-bayCentre).toFixed(3)};
    float t=(${roofLights.height}-p.y)/max(.035,ray.y);
    vec2 ceiling=p.xz+t*ray.xz;
    float line=clamp(floor((ceiling.x+reach)/spacing+.5)*spacing-reach,-reach,reach);
    float warm=step((inner+outer)*.5,ceiling.y);
    vec2 d=ceiling-vec2(line,mix(outer,inner,warm));
    float w=clamp(blur*t,.016,.91);
    vec3 tube=mix(vec3(.651,.930,1.),vec3(1.,.871,.672),warm);
    float lens=fixture(vec2(d.x,abs(d.y)-.071),vec2(1.104,.026),w);
    float shade=fixture(d,vec2(1.19,.164),w*1.81);
    float y=smoothstep(.013,.173,ray.y);
    vec3 bar=tube*y*(lens*(.67/(w+.026))+shade*(.124/(.183+w)));
    vec3 bounce=tube*y*fixture(d,vec2(1.14,.201),.64+w)*(.34/(.37+w));

    // Ray to the first side wall. Narrow window mullions, the dark rail
    // and the actual work lights are enough to read the crown of a door.
    float z=ray.z>=0.?1.:-1.;
    float wall=(4.34-z*p.z)/max(.038,abs(ray.z));
    vec2 at=p.xy+ray.xy*wall;
    float width=clamp(blur*wall,.027,.83);
    float bay=abs(fract(at.x/spacing+.5)-.5)*spacing;
    float rib=smoothstep(.142-width,.157+width,bay);
    float opening=fixture(vec2(0.,at.y-2.361),vec2(1.,1.126),width)
      *step(.0,z)*smoothstep(4.6,5.2,abs(at.x));
    float divider=abs(fract((bay-.18)/1.16+.5)-.5)*1.16;
    float border=1.-smoothstep(.024,.048+width,divider);
    vec3 wallLight=mix(vec3(.027,.042,.061),vec3(.163,.168,.157),
      smoothstep(1.22-width,1.32+width,at.y));
    wallLight=mix(wallLight,vec3(.027,.056,.088)+vec3(.13,.176,.206)*border,opening);
    wallLight*=.28+.72*rib;
    float stripe=1.-smoothstep(.018,.056+width,abs(at.y-1.171));
    wallLight+=vec3(.165,.031,.009)*stripe*rib;
    float bench=fixture(at-vec2(7.5,2.102),vec2(1.775,.038),width);
    float locker=fixture(at-vec2(-2.5,2.402),vec2(1.64,.035),width);
    float bin=fixture(at-vec2(12.5,2.636),vec2(1.357,.04),width);
    vec3 task=mix(vec3(1.,.715,.422)*bench+vec3(.61,.882,1.)*bin,
      vec3(1.,.76,.524)*locker,step(0.,z))*(.373/(.065+width));
    float hit=fixture(at-vec2(0.,2.747),vec2(${workshop.end},2.747),width);
    vec3 room=mix(vec3(.029,.039,.054),wallLight,hit);

    // White concrete returns more light than the rafters. The drop to
    // black at grazing height is the skirting, not a painted body stripe.
    vec2 ground=p.xz+ray.xz*p.y/max(.032,-ray.y);
    float apron=fixture(ground,vec2(${workshop.end},4.46),.18);
    float crossing=abs(fract(ground.x*.2)-.5);
    float pool=1.-smoothstep(.0,.45,crossing);
    vec3 floorLight=vec3(.047,.055,.064)+vec3(.101,.112,.124)*pool;
    room=mix(room,floorLight,apron*(1.-smoothstep(-.17,-.017,ray.y)));
    // The ground coat resolves the large change from dark ceiling to
    // illuminated wall, never an individual drip or painted pinstripe.
    base=mix(vec3(.039,.049,.067),room,.272)+bounce;
    return room+bar+task*hit;
  }
`
