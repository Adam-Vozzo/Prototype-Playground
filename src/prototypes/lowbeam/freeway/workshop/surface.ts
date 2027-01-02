import { clearCoat } from './supplies.ts';

// The stock coordinate is fixed to each shutter slat and follows each
// grade. Work in metres, using the broad side of the dominant face.
export const surface=/* glsl */`
uniform sampler2D sheet,grain,wear;
vec2 plane(vec3 p,vec3 n){
  vec3 d=abs(n);
  if(d.y>max(d.x,d.z))return p.xz;
  if(d.z>d.x)return p.xy;
  return p.zy;
}

// Recover the surface gradient in the local frame. A scored line and a
// chipped lip deflect the normal. Staining, printing and oil do not.
vec3 gradient(float h,vec3 dx,vec3 dy,vec3 face){
  vec3 a=cross(dy,face),b=cross(face,dx);
  return (a*dFdx(h)+b*dFdy(h))/max(1.e-12,dot(a,dx));
}
Finish finishAt(float type,float dist,vec3 dx,vec3 dy,vec3 face,inout vec3 n){
  vec2 q=plane(stock,face);
  float near=1.-smoothstep(11.,48.,dist);
  float steel=type==2.||type==7.?1.:0.;
  float work=type==7.?1.:0.;
  bool fixedWall=type==4.;
  bool cloth=type==13.||type== -5.;
  bool box=type==14.;
  bool tyre=type==3.||type==15.;
  bool paper=type== -3.;
  vec3 base=type<0.?texture2D(sheet,st).rgb*(type== -4.?vec3(1.):coat.rgb):coat.rgb;
  vec3 dirt=texture2D(grain,q*vec2(.225,.137)).rgb;
  vec3 grit=texture2D(grain,q*1.67).rgb;
  vec3 mark=texture2D(wear,q*vec2(.862,1.07)+dirt.rb*.003).rgb;
  float scratch=mark.r*near*mix(.14,1.,max(0.,face.y));
  float film=mark.g*near;
  float trail=mark.b;
  float rough=mix(.405,.294,steel);
  float heightMap=mix(.000119,.000068,steel)*(grit.r+grit.b);
  float stain=.91+dirt.g*.16+grit.g*.062;
  // The four cut distances are stored at half-millimetre resolution.
  vec4 cut=profile*16.3835;
  float mm=min(min(cut.x,cut.y),min(cut.z,cut.w));
  if(dot(profile,vec4(1.))<=0.||profile.w<0.||type==${clearCoat.toFixed(1)})mm=1.;
  float bevel=fixedWall?.007:box?.002:.0031;
  float lip=1.-smoothstep(0.,bevel+.002,mm);
  float chip=smoothstep(.67,.884,.38*grit.b+.6*dirt.g+.32*mark.r+.19*lip);
  float wearBand=1.-smoothstep(.001,.014+.019*dirt.g,mm);
  if(fixedWall){
    vec3 salt=texture2D(grain,q*vec2(.79,.046)).rgb;
    float leach=.26*trail+.25*pow(max(0.,1.-salt.g),2.);
    float pores=smoothstep(.657,.935,.62*grit.b+.54*grit.g);
    float water=1.-smoothstep(.03,.94,p.y-.48*dirt.g-.12*salt.b);
    float ledge=1.-smoothstep(.01,.31,abs(3.535-p.y));
    float rust=(leach+.14*salt.g)*(.31+.99*ledge+.68*water);
    stain*=.516+.65*dirt.g+.285*grit.g+.136*salt.g;
    stain*=1.-.32*water-.32*pores-.18*ledge;
    base=mix(base,vec3(.192,.089,.038),clamp(rust,0.,.62));
    heightMap=.00079*(grit.b+.53*grit.g-.77*pores)+.0026*dirt.g+.00041*salt.g;
    if(abs(face.z)>.92&&abs(p.z)>4.23&&p.y<3.56){
      // Cast-in sockets and formwork seams under the patched whitewash.
      vec2 cell=mod(p.xy+vec2(0.,.063),vec2(1.25,1.22))-vec2(.625,.61);
      float aa=min(.03,fwidth(p.x)+fwidth(p.y));
      float join=1.-smoothstep(.001,.004+aa,.625-abs(cell.x));
      float hole=length(cell)+.002*(grit.b-.5);
      float plug=1.-smoothstep(.021,.025+aa,hole);
      float ring=1.-smoothstep(.001,.0036+aa,abs(hole-.022));
      float streak=(1.-smoothstep(.003,.021,abs(cell.x+.011*(grit.b-.5))))*trail;
      float keep=1.-smoothstep(.007,.026,aa);
      float run=streak*smoothstep(-.36,-.074,cell.y)*step(cell.y,-.019);
      stain*=1.-keep*(.28*join+.22*plug+.27*ring+.52*run);
      heightMap-=keep*(.0031*join+.0026*plug+.0019*ring);
    }
    rough=.784+.14*grit.b;
  }else if(type==${clearCoat.toFixed(1)}){
    rough=.189+.071*grit.g;
    steel=.18;
    base+=vec3(.092,.093,.088)*smoothstep(.82,.96,grit.r);
    heightMap=.000051*grit.g;
  }else if(cloth||box||paper){
    float weave=sin(q.x*1740.)*sin(q.y*1540.)*(1.-smoothstep(.001,.0026,fwidth(q.x)+fwidth(q.y)));
    stain*=.78+.22*dirt.g+.19*grit.r+weave*.08;
    if(cloth)stain*=1.-.48*film-.23*trail;
    if(box)stain*=1.-.37*trail-.19*chip;
    heightMap=.00015*grit.b+.00032*grit.g+.000039*weave;
    rough=.819;
  }else if(tyre){
    float talc=.22*grit.g+.15*grit.r+.129*dirt.g;
    base=base*(.64+talc)+vec3(.012,.011,.009)*talc;
    heightMap=.00021*grit.r+.00018*grit.g;
    rough=.68-.13*film;
    if(type==15.){
      // Local polar coordinates on the two rows of 660 mm tyres. The
      // diagonal sipes meet the two circumferential rain grooves.
      vec2 a=vec2(mod(p.x+12.5,.756)-.378,mod(p.y-.255,.812)-.406);
      float r=length(a);
      float phase=atan(a.y,a.x)*9.5493;
      float z=abs(p.z+4.355-.178);
      float winding=abs(fract(phase+z*6.2)-.5);
      float groove=1.-smoothstep(.0025,.0055,abs(z-.028));
      float shoulder=smoothstep(.029,.076,z)*(1.-smoothstep(.043,.119,winding));
      float tread=max(shoulder,groove)*smoothstep(.308,.321,r);
      float bead=1.-smoothstep(.0011,.0028,abs(r-.23));
      float letters=smoothstep(.276,.278,r)*(1.-smoothstep(.287,.29,r));
      float mould=letters*smoothstep(.29,.47,abs(fract(phase*2.)-.5));
      float visible=1.-smoothstep(.11,.71,fwidth(phase));
      heightMap+=(bead*.0011-tread*.0037+mould*.0008)*visible;
      base*=1.+(.23*bead-.59*tread+.27*mould)*visible;
      rough+=.13*tread*visible;
    }
  }else{
    // Finger grease on the drawer pulls and heat-blued tool steel.
    float dragged=texture2D(grain,q*vec2(.19,7.)).r;
    float oil=clamp(.68*film+.42*dirt.g+.33*grit.g-.24,0.,1.);
    float bench=step(.91,face.y)*work*near;
    float soaked=bench*smoothstep(.124,.387,film+.093*grit.r+.086*dirt.g);
    float bare=clamp(near*chip*(.911*wearBand+.42*scratch),0.,1.);
    float burnish=wearBand*near*(.155+.35*grit.g);
    float run=trail*(.082+.147*work)+.14*oil;
    base=mix(base,vec3(.317,.277,.23),bare);
    base*=1.-vec3(.71,.96,1.12)*run;
    base*=1.-vec3(.57,.615,.74)*soaked;
    base+=vec3(.18,.17,.153)*bench*scratch;
    base+=vec3(.081,.075,.065)*(scratch+burnish);
    steel=mix(steel,1.,bare);
    rough+=.176*(grit.g-.5)+.137*(dirt.g-.5)+.119*scratch-.084*burnish;
    rough+=steel*(.105*(dragged-.5)-.077*oil)-.172*soaked;
    heightMap+=steel*.000038*dragged-.00032*scratch-.00037*bare;
    if(type==5.){
      vec2 holes=p.xy*29.;
      float shrink=fwidth(holes.x)+fwidth(holes.y);
      float r=length(fract(holes)-.5);
      float punch=smoothstep(.092,.134,r);
      float rim=1.-smoothstep(.015,.046,abs(r-.138));
      float keep=1.-smoothstep(.23,.89,shrink);
      stain*=mix(.951,.054+.946*punch+.204*rim,keep);
      heightMap+=(.00064*rim-.0016*(1.-punch))*keep;
    }else if(type==6.){
      float rib=q.x*8.33;
      float groove=abs(fract(rib)-.5);
      float phase=smoothstep(.038,.196,groove)*(1.-smoothstep(.18,.63,fwidth(rib)));
      stain*=.62+.39*phase;
      heightMap+=.009*phase;
      rough=.48;
    }
  }
  // Smooth only the round stock. A drawer front keeps a flat working
  // face and a tiny radius at the four folded edges.
  vec3 groove=gradient(heightMap,dx,dy,face);
  vec3 edge=gradient(mm,dx,dy,face);
  float slope=length(groove);
  rough+=min(.115,.386*slope);
  n=unit(n-near*groove/(1.+2.36*slope)-near*unit(edge)*lip*.79);
  base*=stain;
  vec3 f0=mix(vec3(tyre?.029:paper||cloth?.018:.042),base,steel*.91);
  return Finish(base*(1.-.74*steel),f0,clamp(rough,.166,.934));
}
`;
