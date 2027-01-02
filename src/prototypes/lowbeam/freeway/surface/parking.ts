import { workshop, stand } from '../visit.ts';

// Painted in road coordinates on the same surface as the tyres. The
// return deck has its own stationing and gets the same left-hand entry.
export const parkingPaint=/* glsl */`
vec2 parkingMarks(float x,float d,float width,float code,vec2 px,float chip){
  float z=abs(d);
  bool hall=code>9.5;
  bool park=code>9.125&&code<9.5;
  float offset=hall?${(-workshop.centre).toFixed(3)}:${(-stand.centre).toFixed(3)};
  float bank=1.-smoothstep(37.,109.,z);
  float path=x+mix(2.4,offset,bank);
  float away=abs(x+offset);
  float side=abs(path);
  float margin=width+x;
  float white=strip(margin-.433,.083+chip,px.x)*smoothstep(5.27,6.54,width);
  float yellow=0.;
  // The nose of the hatched island faces approaching traffic. Its outer
  // edge steers a driver clear of the opening jamb on the way in and out.
  float span=(hall?2.25:1.78)*(1.-smoothstep(32.,61.,z));
  float u=-x-4.86;
  float hatch=strip(cell(d+sign(d)*u*1.62,3.42),.32+chip,px.y+px.x);
  white+=smoothstep(.036,.2,span)*(strip(u,.086+chip,px.x)+
    strip(u-span,.083+chip,px.x+.11*px.y)+hatch*(1.-smoothstep(span-.12,span,u)));
  float guide=strip(path+2.02,.075+chip,px.x+.17*px.y);
  white+=guide*smoothstep(12.,17.,z)*(1.-smoothstep(76.,89.,z))
    *mix(1.,strip(cell(d,5.),1.37,px.y),smoothstep(44.,63.,z));
  // A pair of breakaway arrows follow the actual wheel paths.
  if(abs(z-64.)<3.8)white+=arrow(sign(d)*path,d-sign(d)*64.,px);
  if(abs(z-29.)<3.7){
    float v=d-sign(d)*29.;
    white+=strip(path,.117+chip,px.x)*strip(v+.63,2.05,px.y)
          +strip(side+.41*v-.88,.18+chip,px.x+.41*px.y)*strip(v-1.14,1.32,px.y);
  }
  // A long stencil reads as a P at a grazing angle. Interrupt the counter
  // at its two registration cuts and keep a broken frame around the glyph.
  if(abs(d+41.)<3.8&&side<1.65){
    vec2 q=vec2(path,(d+41.)*.48),aa=px*vec2(1.,.48);
    float rim=max(strip(abs(q.x)-1.10,.081+chip,aa.x)*strip(q.y,1.48,aa.y),
                  strip(abs(q.y)-1.45,.081+chip,aa.y)*strip(q.x,1.16,aa.x));
    float spine=bar(q+vec2(.437,0.),vec2(.165,1.026),aa);
    vec2 lobe=vec2(q.x-.13,(q.y-.395)*.89);
    lobe.x=max(0.,lobe.x);
    float bowl=strip(length(lobe)-.407,.152+chip,max(aa.x,aa.y));
    white+=max(spine,bowl*(1.-strip(q.x+.122,.045,aa.x))*smoothstep(-.48,-.37,q.x));
    yellow+=rim*smoothstep(.12,.21,abs(q.y));
  }
  if(z<21.){
    // The yellow transverse bar sits 1.2 m ahead of a parked coupe's nose.
    float outer=strip(away-1.57,.081+chip,px.x);
    white+=outer*strip(z-2.68,.75,px.y)
          +strip(away-1.10,.54,px.x)*strip(z-3.36,.076+chip,px.y);
    yellow+=bar(vec2(away,d-3.21),vec2(1.51,.166+chip),px);
    yellow+=bar(vec2(away-1.64,d),vec2(.231,.087),px);
    float blades=strip(cell(d+.79*away,1.03),.204+chip,px.y+.7*px.x);
    yellow+=blades*strip(away-1.96,.20,px.x)*strip(d,9.8,px.y);
    if(d< -5. && d> -17.)white+=strip(cell(d+.97*away,3.22),.185+chip,px.y+px.x)
                         *strip(away,.91,px.x)*strip(d+11.,4.67,px.y);
  }
  if(park){
    if(z<36.){
      float lane=abs(x+18.64);
      float end=strip(lane-2.87,.064+chip,px.x);
      float rows=strip(cell(z-6.4,3.2),.062+chip,px.y)*strip(lane,2.92,px.x);
      white+=rows*strip(z-19.2,12.94,px.y);
      white+=end*strip(cell(z-6.4,3.2),.32,px.y)*strip(z-19.2,12.94,px.y);
      // Broken centre line in the two-way aisle, and a walk from the
      // express space all the way to the apron in front of the shops.
      white+=strip(x+25.98,.049,px.x)*strip(cell(z,5.),1.36,px.y)*step(7.,z);
      float crossing=strip(cell(x-.35,.98),.245+chip,px.x)*strip(x+21.3,8.92,px.x);
      white+=crossing*strip(z-4.39,1.05,px.y);
      yellow+=strip(x+21.3,9.,px.x)*strip(abs(z-4.39)-1.23,.071,px.y);
      yellow+=strip(x+30.35,.121,px.x);
      if(abs(z-27.)<4.)white+=arrow(sign(d)*(x+28.04),d-sign(d)*27.,px);
      if(abs(z-12.)<4.)white+=arrow(-sign(d)*(x+23.7),-d+sign(d)*12.,px);
    }
    if(z>35.&&z<41.)white+=arrow(sign(d)*(x+20.),d-sign(d)*38.,px);
  }
  return vec2(U(white),U(yellow));
}
`;
