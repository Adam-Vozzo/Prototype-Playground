// x is still measured from the through road. The stopped car sits at
// x = -9.2 m. The arrows follow the service lane as it peels away.
export const servicePaint=/* glsl */`
float servicePath(float d){
  return mix(9.2,2.4,smoothstep(50.,145.,abs(d)));
}
float serviceOpening(float d){
  float z=abs(d);
  return smoothstep(38.,61.,z)*(1.-smoothstep(119.,143.,z));
}
float serviceEdge(float x,float d,vec2 px,float chip){
  float dash=strip(cell(d,6.),1.24,px.y);
  return strip(x+4.367,.083+chip,px.x)*mix(1.,dash,serviceOpening(d));
}
float bar(vec2 q,vec2 span,vec2 px){
  return strip(q.x,span.x,px.x)*strip(q.y,span.y,px.y);
}
// Flatten the canopy's winged badge into an ivory and ochre stencil.
// Stretch the print in the direction of travel for a grazing view.
vec2 owl(vec2 p,vec2 px){
  float x=abs(p.x),y=p.y,aa=max(px.x,px.y);
  float outer=max(max(y-.45-.375*x,x-.856-.096*y),max(-.867+.611*x-y,1.73*x-1.54-y));
  float inner=max(max(y-.233-.396*x,x-.726-.27*y),max(-.60+.50*x-y,1.24*x-.92-y));
  float wing=smoothstep(-aa,aa,inner)*(1.-smoothstep(-aa,aa,outer));
  float beak=max(y+.05+.67*x,-.417-y+1.78*x);
  float eye=max(max(.116-x,x-.734-.307*y),max(y-.074-.364*x,2.13*(x-.408)*(x-.408)-.321-y));
  float iris=length(vec2(x-.417,y+.017));
  float ivory=(1.-smoothstep(-aa,aa,eye))*smoothstep(.184-aa,.184+aa,iris);
  float gold=wing+strip(iris,.082,aa)+1.-smoothstep(-aa,aa,beak);
  return min(vec2(ivory,gold),vec2(1.))*(1.-smoothstep(.13,.33,aa));
}
float hours(vec2 p,vec2 px){
  vec2 a=p+vec2(.68,0.),c=p-vec2(.68,0.);
  float two=bar(a,vec2(.25,.068),px)
           +bar(vec2(a.x,abs(a.y)-.503),vec2(.25,.068),px)
           +bar(vec2(a.x-sign(a.y)*.193,abs(a.y)-.25),vec2(.064,.246),px);
  float four=bar(p,vec2(.249,.065),px)
            +bar(p-vec2(.183,0.),vec2(.065,.564),px)
            +bar(p-vec2(-.185,.279),vec2(.065,.28),px);
  float h=bar(c-vec2(-.184,0.),vec2(.068,.564),px)
         +bar(c-vec2(0.,.09),vec2(.184,.068),px)
         +bar(c-vec2(.184,-.237),vec2(.068,.328),px);
  return U(two+four+h)*(1.-smoothstep(.072,.19,max(px.x,px.y)));
}
// White lane paint, ochre stopping marks and the forecourt slab mask.
vec3 apronPaint(float x,float d,float width,vec2 px,float chip){
  float z=abs(d),u=-x-4.8,edge=width+x;
  float path=x+servicePath(d);
  float line=strip(edge-.433,.083+chip,px.x)*smoothstep(5.27,6.54,width);
  float bufferWidth=1.91*(1.-smoothstep(36.,67.,z));
  float separator=strip(u-.103,.08+chip,px.x)+strip(u-bufferWidth,.082+chip,px.x+.08*px.y);
  float slash=strip(cell(d+u*1.35,3.27),.288+chip,px.y+px.x);
  line+=U(separator+slash*(1.-smoothstep(bufferWidth-.1,bufferWidth,u)))*smoothstep(.02,.22,bufferWidth);
  float guide=strip(path+2.025,.073+chip,px.x+.12*px.y);
  line+=guide*(1.-smoothstep(86.,104.,z))*mix(1.,strip(cell(d,5.),1.37,px.y),smoothstep(47.,68.,z));
  if(abs(z-79.)<5.)line+=arrow(sign(d)*path,d-sign(d)*79.,px);

  float yellow=0.;
  if(z<25.){
    float side=abs(x+9.2);
    float corner=strip(side-1.536,.073+chip,px.x)*strip(z-2.846,.587,px.y);
    float tips=strip(side-1.061,.543,px.x)*strip(z-3.355,.079+chip,px.y);
    line+=U(corner+tips);
    yellow=bar(vec2(side,d-3.34),vec2(1.432,.144),px);
    yellow+=bar(vec2(side-1.54,d),vec2(.206,.097),px);
    if(abs(d+15.7)<4.1 && side<1.34){
      vec2 scale=vec2(1.,.51);
      vec2 badge=owl(vec2(x+9.2,d+14.13)*scale,px*scale);
      line+=badge.x;
      yellow+=badge.y+hours(vec2(x+9.2,d+17.52)*scale,px*scale);
    }
  }
  float slab=strip(x+11.023,4.03,px.x)*strip(d,27.12,px.y);
  return vec3(U(line),U(yellow),slab);
}

// The clipped plinths are set out in the same local metres as the kit.
// Their tight contact edge softens out into a wider ambient shadow.
float footing(vec2 q,vec2 extent,float bevel){
  vec2 edge=abs(q)-extent;
  float gap=max(max(edge.x,edge.y),.7071*(edge.x+edge.y+bevel));
  return .51*(1.-smoothstep(-.04,.16,gap))+.24*(1.-smoothstep(-.03,.65,gap));
}
vec3 forecourtLight(vec3 rgb,float x,float d,float water){
  if(x> -7.55) return rgb;
  float z=abs(d);
  if(z<12.){
    float pillar=min(abs(z-3.),abs(z-10.));
    float island=min(z,abs(z-7.34));
    float shade=footing(vec2(x+12.428,island),vec2(.6595,2.104),.258);
    shade=max(shade,footing(vec2(x+13.065,pillar),vec2(.298,.324),.078));
    shade=max(shade,footing(vec2(x+14.358,d),vec2(1.102,11.102),.144));
    if(abs(d+4.212)<1.04){
      vec2 dolly=abs(vec2(x+12.905,d+4.212));
      float wheel=length((dolly-.236)*vec2(.62,1.));
      shade=max(shade,.51*footing(dolly,vec2(.377),.088)+.42*(1.-smoothstep(.034,.126,wheel)));
    }
    rgb*=1.-shade;
  }
  if(abs(d+34.)<5.){
    // The approach sign is mounted at its own tangent, turned into view.
    vec2 base=vec2(d+34.,x+13.58);
    float c=cos(-1.318),s=sin(-1.318);
    vec2 q=mat2(c,s,-s,c)*base;
    vec2 radiance=vec2(max(abs(q.x)-1.1,0.),q.y);
    float pool=1.-smoothstep(.68,4.7,length(radiance));
    rgb+=vec3(.003,.023,.013)*pool*(.5+.61*water);
    rgb*=1.-footing(q,vec2(1.705,.7365),.32);
  }
  return rgb;
}

// The working side of Bay 06 faces the outer wall. The key cabinet and
// parts drawers are across the aisle, next to the through carriageway.
vec3 workshopTask(float x,float d){
  float cold=1.-smoothstep(1.,2.8,abs(d+12.52));
  float outer=min(min(abs(d+12.52),abs(d+7.5)),min(abs(d-7.49),abs(d-12.49)));
  float inner=min(abs(d+2.53),abs(d-2.52));
  float beamA=(1.-smoothstep(.32,1.96,abs(x+14.73)))*(1.-smoothstep(.63,2.33,outer));
  float beamB=(1.-smoothstep(.32,1.96,abs(x+6.62)))*(1.-smoothstep(.63,2.33,inner));
  return mix(vec3(.46,.28,.12),vec3(.24,.37,.48),cold)*(beamA+beamB);
}
`;
