// The road already selects and fades nearby fixtures, including the
// opposite carriageway and the apron lamps. Use the same sources here.
export const highwayLight=/* glsl */`
uniform vec4 sources[8];
uniform vec3 tints[8];
uniform int count;
uniform float detail;

// Find the point on the lit segment closest to the reflected viewing
// ray. A three-metre tube gives a long return across glazed tile. The
// overhanging street lamp has a shorter, transverse glass aperture.
vec3 lampImage(vec3 n,vec3 reflected,vec3 span,float halfLength,
               float rough,float y,out float cosine){
  vec3 shine=vec3(0.);
  float aim=dot(span,reflected);
  float denom=1./max(.037,1.-aim*aim);
  float width=.023+.515*rough*rough;
  float pool=.004,amount=.002;
  for(int i=0;i<count;i++){
    vec3 d=(sources[i].xyz-cameraPosition)-(relative+eyeTail);
    float r=dot(d,d);
    float level=d.y+y;
    if(r>2116. || level<1.2 || level>13.2)continue;
    float power=sources[i].w*(1.-smoothstep(1156.,2116.,r));
    float inv=inversesqrt(max(.03,r));
    float incidence=dot(d,n)*inv;
    float w=power/(2.7+r);
    amount+=w*max(incidence,0.);
    pool+=w;
    if(incidence<-.17 || dot(reflected,d)<.32)continue;
    float pos=(aim*dot(d,reflected)-dot(d,span))*denom;
    vec3 v=d+span*clamp(pos,-halfLength,halfLength);
    vec3 L=v*inversesqrt(max(.01,dot(v,v)));
    float spread=width+.162*inv;
    vec3 miss=reflected-L;
    float lobe=1./(1.+dot(miss,miss)/(spread*spread));
    float glint=lobe*(lobe+.097);
    shine+=tints[i]*(glint*power*smoothstep(-.04,.154,incidence)/(1.+.0027*r));
  }
  cosine=amount/pool;
  return shine;
}

vec3 roadLight(Finish f,vec3 n,vec3 view,vec3 head,vec3 traffic,vec3 stain,vec3 up,vec3 across,
               float y,float inside,float dist,float film){
  vec3 reflected=reflect(-view,n);
  float vertical=dot(n,up);
  float facing=U(dot(n,view));
  float edge=1.-facing;
  float fresnel=edge*edge*(.39+.61*edge*edge);
  float skyView=U(.57+.42*vertical-.103*n.z);
  float height=smoothstep(.6,4.6,y);
  vec3 key=mix(light,above,height);
  vec3 ambient=mix(vec3(.037,.055,.094),vec3(.016,.019,.029),inside);
  float room=1.-inside*.83*smoothstep(4.42,6.27,y);
  room*=1.-.82*smoothstep(1.41,7.2,y)*(1.-inside);
  room*=.095+.905*smoothstep(-.16,.07,y);
  float slope=clamp(f.roughness,.105,.94);
  float nearField=1.-smoothstep(23.,detail>.5?53.:34.,dist);
  float cosine=.53;
  vec3 glint=vec3(0.);
  if(nearField>0. && count>0 && y>-.09){
    bool tunnel=inside>.052;
    glint=lampImage(n,reflected,tunnel?tube.xyz:across,tunnel?1.498:.478,slope,y,cosine)*nearField;
  }
  float direct=mix(.28+.46*skyView,.126+.81*cosine,nearField);
  // Indirect irradiance comes from the sampled lamp pool at road level,
  // shaded beneath the rail, and from the coloured course across the aisle.
  float ground=U(.56-.39*vertical)*(1.-.54*smoothstep(.72,4.8,y));
  vec3 reflectedRoad=light*(.098+.17*inside)*ground*vec3(.94,.909,.845);
  vec3 reflectedWall=above*stain*(.15+.13*ground)*inside;
  vec3 illumination=ambient*skyView+room*(key*direct+reflectedRoad)+reflectedWall;
  // The dipped beam lights the exposed rib more strongly than its
  // underside. Preserve a little diffuse light from the road in shadow.
  vec3 delta=(lampPos-cameraPosition)-(relative+eyeTail);
  vec3 bulb=delta*inversesqrt(max(.04,dot(delta,delta)));
  float lit=max(0.,dot(n,bulb));
  // Passing beams have independent origins. Keep their wash separate
  // so they cannot light the image of the driver's own headlamp.
  illumination+=head*(.296+.768*sqrt(lit)+.115*ground)+traffic*(.58+.21*ground);
  float miss=1.-min(1.,dot(reflected,bulb));
  float image=1./(1.+miss/(.0017+.12*slope*slope*slope));
  glint+=head*(.65*image*image*nearField*smoothstep(0.,.17,lit));
  // Broad sky, dark road, and the warmer horizon read separately in
  // galvanising. The specular lobe narrows where the water closes up.
  float elevation=dot(reflected,up);
  vec3 env=ambient*(.09+1.68*smoothstep(-.24,.55,elevation));
  env+=room*key*(.018+.16*smoothstep(-.23,.47,elevation));
  // The road-side horizon is interrupted by a bright strip of sky
  // above the deck. A thin oxide coat blurs that transition more than
  // a wet edge does. The covered road substitutes the lamp-lit lining.
  float rim=strip(elevation-.115,.048,.064+.41*slope);
  env+=rim*mix((ambient+.22*key)*2.35,(.11+.36*stain)*above,inside)*room;
  float sheen=max(0.,f.gloss)*(.78+.32*film);
  vec3 spec=env*(.49+fresnel*.92)+glint*(.31+1.33*fresnel)*(1.-.87*slope);
  vec3 rgb=f.paint*illumination+sheen*spec;
  return max(vec3(.00045),rgb*max(.055,f.occlusion));
}
`;
