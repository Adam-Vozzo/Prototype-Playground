// Distances, joint widths and streak lengths in the unbent plan are metres.
// A light may move in the reflected image but the aggregate underneath it
// and the water collected along the edge of a tile must stay put.
export const finishes=/* glsl */`
struct Finish{
  vec3 n,base,f0;
  float rough,ao;
};

float stoneBatch(vec2 cell){
  vec3 q=fract(cell.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float band(float x,float r,float blur){return 1.-smoothstep(r,r+blur,abs(x));}
float boxDistance(vec2 q,vec2 b){return length(max(vec2(0.),abs(q)-b));}

float shelter(float h,float stair){
  if(loft>.5)return (1.-smoothstep(1.73,2.88,h))*(1.-smoothstep(10.72,11.04,p.y));
  float shortBay=stair*smoothstep(-21.4,-20.7,p.x)*(1.-smoothstep(-15.3,-14.7,p.x));
  float lip=mix(-31.845,-33.81,shortBay);
  float roof=band(h-24.,8.54,1.14)*smoothstep(-40.1,-39.25,p.z)*(1.-smoothstep(lip-.54,lip+.54,p.z));
  roof*=1.-smoothstep(3.64,3.97,p.y);
  float shop=band(p.x,9.44,.82)*(1.-smoothstep(-36.69,-35.78,p.z));
  float bridge=stair*band(p.x,1.94,.83)*smoothstep(-34.09,-33.02,p.z);
  float flight=stair*band(p.x+8.755,6.27,.7)*band(p.z+32.19,.74,.68);
  flight*=smoothstep(.06,.52,(p.x+15.35)*.56027-p.y);
  return max(max(roof,shop),max(bridge,flight));
}

// A derivative frame keeps the small rolled lip on the edges of the
// actual stock. Skip inward seams on pipes, as well as joints between
// adjacent parts of the same long pour.
vec3 edgeNormal(vec3 dx,vec3 dy,vec2 sx,vec2 sy,vec2 edge,float radius){
  vec2 width=max(abs(sx)+abs(sy),vec2(.0001));
  vec2 w=vec2(radius)+.46*width;
  vec2 amount=(1.-smoothstep(vec2(0.),w,edge))*min(vec2(1.),radius/width);
  float dir=sign(sx.x*sy.y-sx.y*sy.x);
  vec3 u=unit(dx*sy.y-dy*sx.y),v=unit(dy*sx.x-dx*sy.x);
  return dir*(u*sign(label.x)*amount.x+v*sign(label.y)*amount.y);
}

Finish stock(float kind,vec3 geom,vec3 n,vec3 dx,vec3 dy,float cover,float close,float stair){
  float h=abs(p.x),up=max(n.y,0.);
  float foot=max(.0,p.y-(loft>.5?7.55:.16));
  float splash=1.-smoothstep(.0,.64,foot);
  vec3 base=colour.rgb,f0=vec3(.04);
  float rough=.53,ao=1.,metal=0.;
  bool stone=kind==4.,wood=kind==1.,steel=kind==2.,coat=kind==6.,glass=kind==7.;
  bool deck=stone&&up>.74&&(loft>.5?abs(p.y-7.55)<.024:
    p.z< -30.61&&p.z> -40.51&&abs(p.y-.159)<.005);
  float run=abs(p.z+32.19);
  bool tread=stair>.5&&run<1.123&&p.x> -15.35&&p.x< -2.16&&
    abs(p.y-.16-(p.x+15.35)*.56027)<.14;
  float worn=tread?band(run-.51,.22,.52):deck&&loft>.5?band(h-.73,.36,.98):0.;
  float rain=wet*(1.-.974*cover)*(.12+.13*splash+.75*up);

  // The light-coloured rails are zinc and stainless. Dark colours in
  // the same stock are coated structural steel, with a dielectric skin.
  if(steel){
    metal=smoothstep(.125,.535,dot(base,vec3(.28,.58,.14)))*.85;
    rough=.41-.127*metal;
    f0=mix(vec3(.055),vec3(.49,.52,.55)*(.58+.62*base),metal);
  }
  if(stone)rough=deck?.572-.091*worn:.784-.18*worn;
  if(wood)rough=.464;
  if(coat)rough=.382;
  if(kind==3.){rough=.822;f0=vec3(.026);}
  if(kind==5.){
    rough=.82;
    if(p.z< -38.3&&h>14.)base*=.61+.72*smoothstep(.71,1.34,p.y);
  }
  if(glass){rough=.115;f0=vec3(.058);base*=vec3(.35,.55,.62);}

  vec2 sx=dFdx(label),sy=dFdy(label);
  if(close>.0){
    // Project on the dominant face, preserving the vertical axis for
    // rain streaks. Explicit gradients filter even across a material cut.
    vec3 axis=abs(geom);
    vec3 u=axis.x>max(axis.y,axis.z)?vec3(0,0,1):vec3(1,0,0);
    vec3 v=axis.y>max(axis.x,axis.z)?vec3(0,0,1):vec3(0,1,0);
    vec2 q=vec2(dot(u,p),dot(v,p));
    vec2 qx=vec2(dot(u,dx),dot(v,dx)),qy=vec2(dot(u,dy),dot(v,dy));
    vec2 footprint=abs(qx)+abs(qy);
    vec2 edge=extent-abs(label);
    float joint=min(edge.x,edge.y);
    float size=stone?.008:wood?.0052:.0035;
    float rolledLip=smoothstep(.987,.999,dot(n,geom))*step(.001,min(extent.x,extent.y));
    if(deck)rolledLip=0.;
    vec3 lip=edgeNormal(dx,dy,sx,sy,edge,size)*rolledLip;
    float rim=band(joint,.001,size)*rolledLip;
    vec3 stain=textureGrad(grain,q*.28,qx*.28,qy*.28).rgb;
    bool alongZ=wood&&loft>.5&&h>2.25&&v.z>.0;
    vec2 scale=wood?(alongZ?vec2(3.47,.16):vec2(.16,3.47)):vec2(stone?1.46:2.35);
    vec2 pitch=loft>.5?vec2(.62,.64):vec2(.5);
    vec2 cell=q/pitch;
    vec2 offset=deck?fract(floor(cell)*vec2(.618,.718)):vec2(stain.g*.061);
    vec4 grit=textureGrad(surface,vec3(q*scale+offset,0.),qx*scale,qy*scale);
    vec2 slope=(grit.xy-.5)*(stone?.348:wood?.115:glass?.014:.078);
    float mottle=stain.g-.5,grainValue=grit.z-.5;
    float cut=1.-smoothstep(.08,.36,grit.w);
    float dry=1.-rain;
    vec3 tone=vec3(1.);
    float polish=.0;
    if(stone){
      tone*=1.+.51*mottle+.85*grainValue+.25*(stain.b-.5)-.49*cut;
      ao*=1.-.38*close*cut;
      polish=.27*mottle+.28*grainValue;
      if(deck){
        // A thin mortar bed and a rounded edge transition. The beds
        // hold dirt and drain through the joint even when the tile is wet.
        vec2 seam=(fract(cell+.5)-.5)*pitch;
        vec2 width=max(vec2(.001),footprint*.62);
        vec2 groove=1.-smoothstep(vec2(.001),vec2(.0055)+width,abs(seam));
        groove*=min(vec2(1.),.008/width);
        float grout=max(groove.x,groove.y);
        float lot=stoneBatch(floor(cell))-.5;
        float chip=grout*(.48+.52*stain.r);
        tone*=vec3(1.)+vec3(.22,.18,.135)*lot-.66*chip;
        slope-=sign(seam)*groove*.3;
        polish+=.28*grout+.12*lot;
        rain*=1.-.87*grout;
        ao*=1.-.34*grout*close;
      }
      float salt=splash*(1.-up)*smoothstep(.22,.57,stain.g);
      tone*=mix(vec3(1.),vec3(.64,.54,.42),salt);
    }else if(wood){
      // Long fibres follow the picnic boards and turn with the handrail.
      vec2 ds=alongZ?vec2(2.83,.092):vec2(.092,2.83);
      vec2 grainUV=ds*q+vec2(.028*mottle);
      float ring=textureGrad(grain,grainUV,qx*ds,qy*ds).g;
      float pore=alongZ?grainUV.x:grainUV.y;
      float fibre=sin(pore*283.+ring*4.)*(1.-smoothstep(.0017,.006,alongZ?footprint.x:footprint.y));
      tone*=vec3(.744,.702,.666)*(.94+1.17*(ring-.5)+.65*grainValue+.263*mottle+.092*fibre);
      polish=.26*(ring-.5)-.16*rim;
      if(abs(stockNormal.w)<.9&&up>.8){
        int channel=int(floor(abs(stockNormal.w)*4.+.5))-1;
        vec2 loc=vec2(p.x-sign(p.x)*(h<21.?18.2:23.8),p.z+35.25);
        vec3 tap=vec3(.5+loc*.5,1.);
        float shadow=.46*textureLod(surface,tap,.8)[channel]+.29*textureLod(surface,tap,1.9)[channel];
        ao*=1.-close*shadow;
      }
    }else{
      vec2 stretch=vec2(.97,.042);
      float runnels=textureGrad(grain,q*stretch,qx*stretch,qy*stretch).g;
      float drip=smoothstep(.507,.79,runnels)*(.47+.75*stain.g)*(1.-abs(geom.y));
      float weather=(1.-.8*cover)*(.32+.68*splash);
      float bare=smoothstep(.32,.82,rim)*smoothstep(.29,.67,stain.g);
      if(steel||coat){
        float rust=weather*drip*(.23+.77*splash);
        tone*=1.+.175*grainValue+.21*mottle-.22*drip*weather;
        tone*=mix(vec3(1.),vec3(.79,.54,.37),rust);
        base=mix(base,vec3(.325,.287,.213),close*bare*(.21+.24*splash)*(1.-metal));
        polish=.17*mottle+.125*grainValue+.21*rust-.075*bare;
      }else if(glass){
        polish=.096*drip+.065*mottle;
      }else tone*=1.+.32*grainValue+.34*mottle;
    }
    if(tread){
      // The nosing projects 16 mm. Its shadow sits just below the lip,
      // and a dirty joint follows the back of each pan. The middle of
      // each walking line has been polished by passing shoes.
      float rise=fract((p.y-.16)/.17595238+.0001);
      float depth=fract((p.x+15.35)/.314047619+.5);
      float heel=(1.-up)*band(rise,.04,.21)+up*smoothstep(.77,1.,depth);
      float lipShade=(1.-up)*band(rise-.77,.028,.141);
      ao*=1.-close*(.39*heel+.31*lipShade);
      tone*=1.-.19*heel-.28*smoothstep(.936,1.118,run)+.075*worn;
      polish+=.073*heel-.079*worn;
    }
    float pond=smoothstep(.27,.65,stain.g+.26*(stain.b-.5)-.11*cut);
    rain*=mix(1.,.36+.85*pond,close);
    rough+=close*polish;
    base*=mix(vec3(1.),max(tone,vec3(.12)),close);
    vec3 relief=u*slope.x+v*slope.y;
    relief=(relief-n*dot(relief,n))*(.31+.69*dry);
    n=unit(n+close*(relief+lip*.62));
  }
  rain=min(rain,1.);
  float coatWater=rain*(glass?.28:1.);
  rough=mix(rough,stone?.132:.103,coatWater);
  base*=1.-rain*(stone?.385:wood?.235:.062);
  f0=mix(f0,vec3(.028),coatWater*(1.-metal));
  base*=1.-.782*metal;
  return Finish(n,base,f0,clamp(rough,.103,.935),ao);
}
`;
