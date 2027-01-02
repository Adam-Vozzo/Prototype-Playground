export const pools=/* glsl */`
float fifth(float x){float y=x*x;return x*y*y;}
vec3 fresnel(vec3 f0,float cosine){
  return f0+(1.-f0)*fifth(1.-clamp(cosine,0.,1.));
}

// GGX with height-correlated Smith masking. The lamp strengths include
// diffuse 1/pi. Widen the lobe by the emitter's apparent angular radius
// so looking along a wet nosing doesn't turn a long light into a firefly.
vec3 specular(Finish m,vec3 v,vec3 l,float angle){
  vec3 h=unit(v+l);
  float nv=max(dot(m.n,v),.025),nl=max(dot(m.n,l),0.),nh=clamp(dot(m.n,h),.0,1.);
  float a=min(1.,m.rough*m.rough+angle);
  float d=1.+(a*a-1.)*nh*nh;
  float g=.5/max(.006,mix(2.*nl*nv,nl+nv,a));
  vec3 s=fresnel(m.f0,dot(v,h))*(nl*g*a*a/(d*d));
  return s/(1.+.063*max(s.r,max(s.g,s.b)));
}

vec3 lamp(Finish m,vec3 v,vec3 q,vec3 flux,float halfBar,float radius,float detail){
  vec3 l=unit(q);
  float d2=dot(q,q);
  float aim=.14+.86*smoothstep(-.12,.47,l.y);
  vec3 diffuse=m.base*max(0.,dot(m.n,l));
  vec3 shine=vec3(.0);
  if(detail>.0&&dot(m.n,l)>-.15){
    if(halfBar>.0){
      // Nearest point on the luminous tube to the reflected viewing ray.
      vec3 r=reflect(-v,m.n);
      float t=(r.x*dot(q,r)-q.x)/max(.001,1.-r.x*r.x);
      l=unit(q+vec3(clamp(t,-halfBar,halfBar),.0,.0));
    }
    shine=detail*specular(m,v,l,.016+radius*inversesqrt(.06+d2));
  }
  return (diffuse+shine)*flux*aim/(d2+max(.04,radius*radius*3.6));
}

// Project the preintegrated irradiance onto a receiver's orientation.
// q is the vector to a fixed emitter. Height is above the reflecting
// surface, so the two landings and the lower slab use different datums.
vec3 bounce(vec3 n,vec3 q,float height,vec3 watt,vec3 floorColour){
  float h=max(.0,height-q.y);
  vec2 query=vec2(length(q.xz)*.25,h/3.)/height;
  vec4 f=textureLod(surface,vec3((.5+31.*clamp(query,0.,1.))/256.,1.),.0);
  f*=f;
  float facing=dot(unit(vec3(q.x,.0,q.z)),n);
  float lateral=mix(f.a,facing>.0?f.g:f.b,abs(facing));
  float cosine=max(-n.y,.0)*f.r+(1.-abs(n.y))*lateral;
  return floorColour*watt*(cosine/(height*height));
}

// Pools, shadow and contact all use the same plan. The centre of each
// table differs from that of the lamp above it, hence the skewed shadow.
float contact(float h,float stair){
  float ao=1.;
  if(loft>.5){
    float along=abs(p.z-5.7);
    float fromPost=along<3.5065?abs(along-1.893):abs(fract(along/5.12+.5)-.5)*5.12;
    float joint=length(vec3(h-2.48,p.y-7.55,fromPost));
    float edge=length(vec2(h-2.52,p.y-7.55));
    ao=p.y<7.49?.66+.34*smoothstep(.0,.55,p.y):
      (.46+.54*smoothstep(.07,.63,joint))*(.53+.47*smoothstep(.0,.35,edge));
  }else if(p.z> -29.){
    vec2 d=vec2(h-(h<19.?6.03:33.61),abs(p.z+18.64));
    float mount=min(length(d)-.16,length(d-vec2(.0,2.056))-.057);
    ao=.43+.57*smoothstep(.0,.28,length(vec2(max(.0,mount),p.y-.16)));
  }else if(p.y>=.199){
    ao=.68+.32*smoothstep(.0,.26,p.y-.16);
  }else{
    float shop=boxDistance(vec2(h,p.z+38.04),vec2(9.81,1.536));
    // A flight on an open crosshead. Only the plinths and barrier feet
    // touch the ground. The shadow softens as the treads rise.
    float span=abs(p.z+32.19);
    float column=boxDistance(vec2(p.x+8.755,span),vec2(.412,.41));
    float port=boxDistance(vec2(h-1.69,span),vec2(.45,.48));
    float stile=p.x< -4.39?
      clamp(floor(.5+(p.x+12.81)/1.684),.0,4.)*1.684-12.81:
      clamp(floor(.5+(p.x+2.706)/1.672),.0,3.)*1.672-2.706;
    float centre=min(abs(abs(p.x+4.39)-1.684),abs(p.x-2.31));
    float gate=min(length(vec2(p.x-stile,span-1.34)),length(vec2(centre,span)))-.075;
    float stairFoot=mix(9.,min(gate,min(column,port)),stair);
    float gap=boxDistance(vec2(p.x+8.755,span),vec2(6.49,1.14));
    float shade=stair*(1.-smoothstep(.0,.23+.092*max(.0,p.x+15.35),gap));
    float post=boxDistance(vec2(h-clamp(15.+6.*floor((h-12.)/6.),15.,33.),p.z+32.34),vec2(.119));
    if(p.x< -12.&&p.x> -18.&&stair>.5)post=9.;
    float island=length(vec2(h-(h<22.?14.4:29.7),p.z+(p.x< -12.&&p.x> -17.?31.26-.40*stair:31.26)))-.147;
    float wall=boxDistance(vec2(h-24.,p.z+39.07),vec2(8.91,.718));
    float endSeat=boxDistance(vec2(h-36.21,p.z+34.17),vec2(.27,.94));
    float bins=boxDistance(vec2(h-36.16,p.z+32.047),vec2(.27,.904));
    float foot=min(min(min(post,island),min(wall,stairFoot)),min(shop,bins));
    ao=(.28+.72*smoothstep(.0,.39,foot))*(.67+.33*smoothstep(.0,.91,min(wall,shop)));
    ao*=(1.-.44*shade)*(.51+.49*smoothstep(.0,.37,endSeat));
    float bay=clamp(floor((h-15.4)/5.6),.0,2.);
    vec2 table=vec2(h-18.2-5.6*bay,p.z+35.25);
    vec2 shadow=table*.77+.23*vec2(-.2+.4*bay,.01);
    float leaf=boxDistance(shadow,vec2(.93,.467));
    float bench=boxDistance(vec2(table.x,abs(table.y)-.946),vec2(1.05,.176));
    float leg=boxDistance(abs(table)-vec2(.54,.0),vec2(.072,.86));
    ao*=(.38+.62*smoothstep(.0,.21,leaf))*(.59+.41*smoothstep(.0,.127,bench));
    ao*=.37+.63*smoothstep(.0,.23,leg);
  }
  return ao;
}

// Diffuse return and specular reflection are separate. The underside of a
// canopy blocks the sky. Chrome also picks up the narrow, cooler horizon
// through the open sides, along with the warm reflected pavement below it.
vec3 surroundings(Finish m,vec3 v,float cover,vec3 indirect,float detail){
  float up=.5+.5*m.n.y;
  vec3 sky=mix(vec3(.034,.039,.059),vec3(.146,.183,.255),up)*(1.-.66*cover);
  vec3 diffuse=m.base*(sky+indirect);
  if(detail<=.0)return diffuse;
  vec3 r=reflect(-v,m.n);
  vec3 deck=mix(vec3(.031,.043,.064),vec3(.152,.106,.069),cover);
  vec3 top=mix(vec3(.104,.158,.258),vec3(.121,.084,.047),cover);
  float spread=.04+.34*m.rough;
  vec3 env=mix(deck,top,smoothstep(-spread,spread,r.y));
  float banding=band(r.y-.043,.017,spread);
  env+=vec3(.182,.227,.29)*banding*(1.-.68*m.rough);
  float rim=fifth(1.-max(.0,dot(v,m.n)));
  vec3 f=m.f0+(max(vec3(1.-m.rough),m.f0)-m.f0)*rim;
  return diffuse+env*f*detail;
}

vec3 gallery(Finish m,vec3 v,float detail,out vec3 indirect){
  vec3 rgb=vec3(0.);
  float bay=clamp(floor((p.z-5.7)/5.12),-7.,6.);
  vec3 watts=vec3(5.83,3.58,1.85);
  float room=smoothstep(7.04,7.55,p.y)*(1.-smoothstep(10.87,11.1,p.y));
  indirect=vec3(.012,.061,.067)*band(p.y-7.09,.05,.75);
  if(room>.0){
    for(int j=0;j<2;j++){
      vec3 q=vec3(.0,10.428,5.7+(bay+float(j))*5.12)-p;
      vec3 flux=watts*(room*band(q.z,3.22,1.9));
      rgb+=lamp(m,v,q,flux,1.09,.284,detail);
      if(detail>.0)indirect+=bounce(m.n,q,2.878,flux,vec3(.42,.305,.187))*detail;
    }
  }
  // Road and parking lamps can reach the bridge soffit and stanchions,
  // but the solid deck prevents them from painting the gallery floor.
  if(p.y<7.5){
    float z=abs(p.z-5.7)-24.34;
    vec3 q=vec3((p.x<0.?-7.1:7.1)-p.x,7.26-p.y,sign(5.7-p.z)*(z+5.99));
    rgb+=lamp(m,v,q,vec3(9.1,11.4,14.7),.0,.46,detail);
    indirect+=vec3(.069,.079,.091)*band(z,.1,10.);
  }
  return rgb;
}

vec3 plaza(Finish m,vec3 v,float stair,float cover,float detail,out vec3 indirect){
  float h=abs(p.x),s=p.x<.0?-1.:1.;
  vec3 rgb=vec3(.0);
  indirect=vec3(.0);
  // The lamps on either side of the zebra differ in colour temperature.
  // Both affect the region between their poles, including the skirt.
  if(p.z< -15.){
    float access=(1.-smoothstep(-21.,-15.,p.z))*(1.-.79*cover);
    vec3 q=vec3(s*14.4,6.55,-28.82)-p;
    vec3 watts=vec3(17.2,11.05,5.3)*access;
    rgb+=lamp(m,v,q,watts,.0,.458,detail);
    if(detail>.0)indirect+=bounce(m.n,q,6.39,watts,vec3(.221,.179,.148))*detail;
    q=vec3(s*29.7,6.55,-28.82)-p;
    rgb+=lamp(m,v,q,vec3(7.08,12.04,17.1)*access,.0,.458,detail);
  }
  float outer=step(19.,h);
  vec3 q=vec3(s*mix(7.1,33.61,outer),7.26,-12.65)-p;
  rgb+=lamp(m,v,q,mix(vec3(11.4,14.1,17.9),vec3(17.33,10.42,4.5),outer),.0,.46,detail);
  if(p.z> -23.&&p.y<2.&&detail>.0){
    vec3 marker=vec3(s*mix(6.03,33.61,outer),.644,-18.64+sign(p.z+18.64)*2.056)-p;
    rgb+=lamp(m,v,marker,vec3(.107,.066,.032)*detail,.0,.103,detail);
    indirect+=vec3(.019,.011,.004)*detail/(.065+dot(marker,marker));
  }
  if(p.y<4.05&&p.z< -26.){
    float below=1.-smoothstep(3.64,3.91,p.y);
    if(h>11.){
      vec3 aisle=vec3(s*22.4,3.166,-32.73)-p;
      rgb+=lamp(m,v,aisle,vec3(1.95,1.208,.581)*below*smoothstep(11.,15.,h),.415,.211,detail);
      float first=clamp(floor((h-18.)/6.),.0,1.);
      for(int j=0;j<2;j++){
        vec3 local=vec3(s*(18.+6.*(first+float(j))),3.355,-35.24)-p;
        vec3 watts=vec3(7.26,4.27,2.07)*(below*band(local.x,3.82,2.18));
        rgb+=lamp(m,v,local,watts,.706,.251,detail);
        if(detail>.0)indirect+=bounce(m.n,local,3.195,watts,vec3(.449,.384,.303))*detail;
      }
    }else{
      vec3 local=vec3(clamp(p.x,-4.,4.),2.74,-36.2)-p;
      vec3 watts=vec3(5.14,3.33,1.85)*below*(1.-smoothstep(8.5,11.,h));
      rgb+=lamp(m,v,local,watts,.0,.528,detail);
      if(detail>.0)indirect+=bounce(m.n,local,2.58,watts,vec3(.414,.35,.248))*detail;
    }
  }
  if(stair>.5&&p.x<.0&&p.x> -17.&&abs(p.z+32.19)<3.76){
    float bay=clamp(floor(.5+(p.x+15.35)/1.884286),.0,7.);
    vec3 stepLight=vec3(-15.35+bay*1.884286,.51+bay*1.055714,-32.19)-p;
    float shield=band(stepLight.x,.62,.321)*band(stepLight.y,.49,.82);
    shield*=smoothstep(-.137,.025,p.y-.16-(p.x+15.35)*.56027);
    for(int j=0;j<2;j++){
      vec3 local=stepLight+vec3(.0,.0,(float(j)*2.-1.)*1.305);
      vec3 watts=vec3(.329,.183,.072)*shield;
      rgb+=lamp(m,v,local,watts,.12,.135,detail);
      indirect+=watts*(.177/(.27+dot(local,local)));
    }
    // Reflected light from the direction board and its steel frame.
    float signFace=boxDistance(vec2(p.x+4.39,p.y-3.108),vec2(1.358,.336));
    indirect+=vec3(.063,.167,.155)*band(p.z+30.85,.1,.61)/(1.+signFace*signFace*9.);
  }
  return rgb;
}
`;
