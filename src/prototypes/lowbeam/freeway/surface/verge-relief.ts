// Metres on the formwork. Normal offsets are in the two directions of
// the projection, separate from the pigment and the width of a highlight.
export const vergeRelief=/* glsl */`
struct Finish {
  vec3 paint;
  vec2 slope;
  float roughness;
  float gloss;
  float occlusion;
};
float lot(vec2 a){
  vec3 p=fract(a.xyx*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
// Signed shoulder of a recess. Fade it before opposite bevels would
// coincide in one pixel. The colour of the gap uses the filtered strip.
float rebate(float d,float halfGap,float width,float pixel){
  float r=(abs(d)-halfGap)/width;
  return sign(d)*max(0.,1.-abs(r))*(1.-smoothstep(width*.45,width*2.,pixel));
}

void precast(inout Finish f,float s,float y,float seat,vec2 px,
             vec3 dust,vec3 run,vec4 grit,float film,float detail){
  float seam=cell(s,5.98),stroke=strip(seam,.012,px.x);
  float pour=lot(vec2(floor(s/5.98),sign(localData.x)*7.));
  float sand=grit.b-.5,voids=1.-smoothstep(.07,.31,grit.a);
  float toe=1.-smoothstep(.036,.33,abs(y-.17));
  float spray=(1.-smoothstep(.09,.47,y+.087*(dust.g-.5)))*smoothstep(-.11,.021,y);
  float shelf=smoothstep(.607,.667,y);
  // Dark runoff below each hold-down, salt below the sealed contraction
  // joint. The two widths follow the mounting hardware and water path.
  float ledge=strip(y-.641,.02,px.y+.046);
  float roadSide=1.-smoothstep(.153,.188,fitting.x);
  float behind=strip(seat,.135,.079+px.x)*roadSide;
  float ribbon=strip(abs(seat+.013*(dust.b-.5))-.108,.026,.028+px.x);
  float runoff=smoothstep(.29,.87,run.g+.13*run.b)*(.28+.39*toe+.23*behind);
  float weep=(.52*behind+.47*ribbon*roadSide)*(.19+.81*run.r)*smoothstep(-.15,.5,y);
  float salt=strip(abs(seam)-.029,.012,px.x+.019)*(.4+.9*run.g);
  f.paint*=.84+.24*pour+.55*(dust.g-.5)+.139*(dust.r-.5)+.45*sand;
  f.paint*=mix(vec3(1.),vec3(.64,.51,.37),runoff);
  f.paint*=1.-.43*weep-.28*spray-.114*voids;
  f.paint+=vec3(.073,.066,.05)*salt;
  f.occlusion*=.52+.48*smoothstep(-.012,.168,y);
  float fixture=cell(fitting.y-1.,3.)*2.59;
  float shadow=strip(fixture,.129,.057+px.x)*strip(y-.508,.114,.073)*roadSide;
  float wick=strip(fixture+.039*(run.g-.5),.063,.047+px.x)*strip(y-.347,.117,.11)*roadSide;
  f.occlusion*=max(.09,1.-.43*ledge-.77*stroke-.5*behind*shelf-.74*shadow);
  f.paint*=1.-vec3(.21,.31,.43)*wick*(.48+run.r);
  f.slope=grit.rg*(.146+.19*voids)+vec2(run.b-.5,dust.b-.5)*.045;
  f.slope.x-=.49*rebate(seam,.015,.013,px.x);
  f.roughness=.78+.21*(dust.g-.5)-film*(.28+.22*toe+.24*shelf+.19*runoff);
  f.gloss=.082+.17*film*(.4+toe*.52+.65*shelf);
  if(detail>0.){
    // Filled tie cones and occasional open sockets. The rim has a
    // rounded return and a run of iron oxide starting at the bottom.
    vec2 uv=vec2(cell(s-1.38,2.99),y-.411);
    float radius=length(uv);
    float pixel=max(px.x,px.y);
    float hole=strip(radius,.033,pixel);
    float plug=strip(radius,.022,pixel)*step(.38,pour);
    float ring=strip(radius-.038,.004,pixel);
    float rust=strip(uv.x+.016*(run.g-.5),.016,px.x+.009)*
               strip(uv.y+.112,.08,.06)*(.46+.62*run.g);
    f.occlusion*=1.-detail*(.8*hole-.43*plug-.26*ring);
    f.paint*=vec3(1.)-detail*rust*vec3(.14,.31,.43);
    f.slope-=uv/max(radius,.002)*.62*rebate(radius,.032,.012,pixel);
    // Traffic polishes the battered change of slope above the gutter.
    float rub=strip(y-.209+.014*(run.g-.5),.01+.009*dust.g,.007+px.y);
    float glaze=rub*smoothstep(.37,.74,dust.g+.28*sand)*detail;
    f.paint*=1.+glaze*(.64+.31*run.r);
    f.roughness-=.19*glaze;
    // A gasketed service cover in every fifth casting, with a pair of
    // recessed lift points. Keep it flush with the sloping face.
    vec2 box=vec2(cell(s-2.12,29.9),y-.397);
    if(roadSide>.5 && abs(box.x)<.33 && abs(box.y)<.164){
      vec2 r=abs(box)-vec2(.226,.107);
      float d=max(r.x,r.y);
      float panel=strip(max(0.,d),.014,pixel);
      float seal=strip(d-.008,.005,pixel);
      float fastener=strip(length(abs(box)-vec2(.198,.084)),.012,pixel);
      float socket=strip(abs(box.x)-.094,.041,px.x)*strip(box.y,.016,px.y);
      float iron=panel*detail;
      float hatch=strip(cell(box.x+box.y,.035),.003,pixel)+strip(cell(box.x-box.y,.035),.003,pixel);
      f.paint=mix(f.paint,vec3(.161,.17,.17)*(.68+.45*dust.r+.17*sand+.28*hatch),iron);
      f.slope+=detail*.42*vec2(rebate(box.x,.226,.013,px.x),rebate(box.y,.107,.013,px.y));
      f.occlusion*=1.-detail*(.8*seal+.49*fastener+.87*socket);
      f.roughness=mix(f.roughness,.43-.15*film-.056*hatch,iron);
      f.gloss=mix(f.gloss,.52,iron);
    }
  }
}

float hexagon(vec2 p){
  vec2 q=abs(p);
  return max(q.y*1.1547,q.x+q.y*.57735);
}
// The radial coordinate is carried by the same vertices as the six
// flats. A polished shoulder and a centre punch break the stamped cap.
void boltCap(inout Finish f,vec2 p,float steel,float px,vec4 grit,vec3 dust,float film){
  float r=hexagon(p);
  float edge=smoothstep(.78,1.,r)*(1.-smoothstep(.061,.34,px));
  float mark=strip(length(p),.13,px);
  float witness=strip(abs(p.x)-.29,.045,px)*strip(p.y-.33,.133,px);
  f.paint=vec3(.913,1.,1.044)*(.124+steel*.54)*(.92+.46*(grit.b-.5)+.27*dust.g);
  f.slope=p*(.075+.42*edge-.27*mark)+.036*grit.rg;
  f.occlusion=1.-.68*mark-.43*witness;
  f.roughness=.32-.096*film+.108*(dust.g-.5);
  f.gloss=.91+edge*.41;
}

void rolledSteel(inout Finish f,float stock,float s,float y,vec2 px,vec3 dp,
                 vec3 dust,vec3 run,vec4 grit,float film,float detail){
  float z=fitting.z;
  float facing=1.-smoothstep(.007,.026,px.y);
  float speck=.74*(grit.b-.5)+.26*(dust.r-.5);
  float oxidation=smoothstep(.58,.82,run.g+.27*speck);
  f.paint*=.76+.42*(dust.g-.5)+.58*speck;
  f.paint*=mix(vec3(1.),vec3(.78,.67,.56),oxidation);
  f.roughness=.43+.155*oxidation+.27*speck-.165*film;
  f.gloss=.78-.24*oxidation+.29*film;
  f.slope=vec2(.049,.084)*grit.rg+vec2(.041,.061)*(run.rb-.5);
  if(stock==markerCaseStock){
    // Removable end of the delineator. Two screws hold the gasketed
    // lid below the lip of the cast sun shield.
    vec2 p=vec2(z,y-.547);
    vec2 q=vec2(z,abs(p.y)-.04);
    float w=max(px.y,dp.z);
    float frame=strip(max(abs(p.x)-.048,abs(p.y)-.054),.003,w);
    float nut=strip(hexagon(q),.011,w);
    float slot=strip(q.x+.45*q.y,.002,w)*nut;
    float ridge=strip(length(q)-.013,.0027,w);
    f.paint*=1.-.55*frame+.49*ridge;
    f.paint+=nut*vec3(.176,.188,.175)*(1.-.93*slot);
    f.occlusion*=.38+.62*smoothstep(.0,.058,.622-y);
    f.slope+=q*38.*nut;
    f.roughness-=.125*nut;
  }else if(stock==rainCapStock){
    // Independent sheet laps bear on the concrete joints. Keep the
    // screw rows off the rolled beam above the other carriageway.
    float lap=cell(s,5.98);
    vec2 hole=vec2(cell(s,.756),abs(fitting.x-.315)-.127);
    float r=length(hole);
    float screw=strip(r,.014,max(px.x,dp.x));
    float slot=strip(hole.x,.003,px.x)*screw;
    float seam=strip(lap,.006,px.x)+.41*strip(lap-.038,.011,px.x);
    f.occlusion*=1.-.58*seam-.42*screw-.48*slot;
    f.slope.x-=.32*rebate(lap,.007,.008,px.x);
    f.slope-=hole/max(.001,r)*.42*rebate(r,.015,.005,max(px.x,dp.x));
    f.roughness+=.12*screw;
  }else if(stock==beamStock || stock==saddleStock){
    // Crown and valley of the two rolled beads. The rain collects on
    // upward returns. Salt and the washer leaves break the zinc flash.
    float lip=strip(y-.743,.0065,px.y)+strip(y-.845,.0065,px.y);
    float line=strip(y-.787,.011,px.y+.006)+strip(y-.972,.005,px.y+.007);
    float cuff=strip(y-1.037,.006,px.y)+strip(y-.68,.005,px.y);
    f.occlusion*=1.-.37*line;
    f.gloss+=.33*lip+.26*cuff;
    f.paint*=1.+.26*(lip+cuff);
    f.roughness-=.066*lip;
    f.slope.y+=.27*(rebate(y-.743,.005,.006,px.y)+rebate(y-.845,.005,.006,px.y));
    if(stock==beamStock){
      float seat=cell(fitting.y,2.)*2.71;
      float shade=strip(seat,.17,.075+px.x)*smoothstep(.678,.704,y);
      // The joint is behind the saddle even where the bay spacing
      // differs from the concrete pour below it.
      float join=strip(seat,.0065,px.x);
      f.occlusion*=1.-.44*shade-.53*join;
      f.slope.x-=.21*rebate(seat,.008,.007,px.x);
      float rub=strip(y-.846+.007*(dust.g-.5),.0024,px.y+.001);
      float scuff=rub*smoothstep(.49,.72,dust.g+.17*speck)*detail;
      f.roughness-=.14*scuff;
      f.paint=mix(f.paint,vec3(.504,.523,.529),scuff);
    }else{
      float d=length(vec2(abs(z)-.102,abs(y-.795)-.054));
      d=min(d,min(length(vec2(z,y-1.006)),length(vec2(z,y-.785))));
      float pixel=max(px.y,dp.z);
      float seat=strip(d,.033,pixel),rim=strip(d-.028,.0045,pixel);
      float shoulder=strip(abs(z)-.158,.006,px.y);
      f.occlusion*=1.-.56*seat+.69*rim-.32*shoulder;
      float ox=strip(abs(z)-.105,.017,dp.z+.013)*strip(y-.71,.049,px.y+.042);
      f.paint*=1.-vec3(.17,.34,.51)*ox*(.62+.71*run.r);
      f.roughness+=.18*ox-.13*rim;
      f.slope.x+=.22*rebate(z,.158,.007,px.y);
    }
  }else if(stock==channelStock){
    // Galvanised tension strip around the wire edge. Each screw has a
    // recessed washer and the folded channel takes the clamping load.
    float seam=strip(abs(z)-.053,.003,dp.z);
    float h=cell(y-1.196,.302);
    float joint=strip(h,.038,px.y)*step(1.145,y)*step(y,2.447);
    float pixel=max(px.y,dp.z);
    vec2 base=vec2(z,h);
    vec2 offset=vec2(-dot(relative,tube.xyz),-relative.y)/max(.15,length(relative));
    vec2 head=base+.014*offset;
    float washer=strip(length(base),.024,pixel)*joint;
    float ridge=strip(length(base)-.021,.0035,pixel)*joint;
    float screw=strip(hexagon(head),.014,pixel)*joint;
    float side=strip(hexagon(base),.014,pixel)*joint;
    float rust=strip(z+.011*(run.b-.5),.012,.009+dp.z)*strip(h+.069,.043,px.y+.031);
    f.paint*=1.+.17*joint-.56*seam-.68*washer+.69*ridge+1.08*screw-.24*side;
    f.paint*=1.-vec3(.16,.31,.43)*rust*(.7+.4*dust.g);
    f.slope+=screw*head*21.+ridge*base*13.;
    f.roughness-=.12*screw;
    f.gloss+=.34*ridge;
    f.slope.x+=.21*rebate(z,.052,.009,dp.z);
    f.slope.y+=.38*rebate(h,.038,.009,px.y)*joint;
    f.occlusion*=1.-.54*strip(y-1.096,.052,.1)-.4*strip(y-2.469,.052,.085);
  }else if(stock==acousticStock){
    // Small stamped vents stop at the edge of each folded cassette.
    float slot=cell(y-1.097-.115,.209);
    float rr=cell(slot,.022);
    float side=cell(s,.164);
    float perf=strip(side,.063,px.x)*strip(slot,.062,px.y);
    float cut=strip(rr,.005,px.y);
    float mask=mix(.45,cut,facing)*perf;
    f.occlusion*=1.-.71*mask-.29*strip(slot+.077,.019,px.y);
    f.slope.y-=.32*perf*rebate(rr,.006,.004,px.y);
    f.gloss*=1.-.74*mask;
  }
  f.paint*=1.+.14*detail*(run.r-.5);
}
// A recessed iron grid, including a dark return seen through the slots.
// Use a short depth offset so the shadow moves across a bar at a low eye.
void gutter(inout Finish f,vec2 uv,vec2 px,vec2 gaze,vec4 grit,float film){
  float along=cell(uv.x-4.5,9.),across=uv.y+.136;
  float frame=strip(along,.558,px.x)*strip(across,.096,px.y);
  float rim=strip(along,.542,px.x)*strip(across,.09,px.y);
  float well=strip(along,.494,px.x)*strip(across,.074,px.y);
  vec2 fix=abs(vec2(along,across))-vec2(.521,.048);
  float pixel=max(px.x,px.y);
  float screw=strip(hexagon(fix),.01,pixel);
  float collar=strip(length(fix)-.012,.003,pixel);
  float slat=cell(along,.071);
  float bar=max(strip(slat,.012,px.x),strip(across,.007,px.y));
  vec2 lower=vec2(along,across)-.017*gaze;
  float side=max(strip(cell(lower.x,.071),.012,px.x),strip(lower.y,.007,px.y));
  float reveal=well*(1.-bar);
  float iron=rim-well*(1.-bar);
  float lip=strip(abs(across)-.077,.004,px.y)*rim;
  float bead=strip(abs(slat)-.011,.003,px.x)*well;
  float dirt=1.-smoothstep(.013,.053,abs(across-.085)+.015*(grit.b-.5));
  float joint=strip(abs(cell(uv.x,1.5)),.006,px.x)*(1.-frame);
  f.paint*=.72+.63*(grit.b-.5)-.22*dirt;
  f.paint=mix(f.paint,vec3(.028,.032,.034)+vec3(.091,.087,.076)*side*well,frame);
  f.paint=mix(f.paint,vec3(.139,.148,.148)*(.88+.55*grit.b+.62*lip+.72*bead+.47*screw),iron);
  f.paint*=1.-vec3(.08,.23,.31)*smoothstep(.59,.85,grit.b)*rim;
  f.slope=grit.rg*(.15-.113*iron);
  f.slope.x+=well*.61*rebate(slat,.011,.004,px.x);
  f.slope.x-=rim*.53*rebate(along,.498,.006,px.x);
  f.slope.y+=.57*(well*rebate(across,.007,.004,px.y)-rim*rebate(across,.075,.006,px.y));
  f.occlusion*=(1.-.72*collar-.68*reveal-.49*joint)*smoothstep(.0,.062,-uv.y);
  f.roughness=.69-.27*iron-.29*film+.22*(grit.b-.5)+.12*dirt;
  f.gloss=(.18+.48*iron+.24*film+.36*bead)*(1.-.92*reveal);
}
`;
