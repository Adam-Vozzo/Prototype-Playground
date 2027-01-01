import { workshop } from '../visit.ts';

// The visible coat and the screen-space reflection must agree on the
// location of a puddle. Mark.x is the physical lateral coordinate of
// the second pour, or negative sheltered metres inside a covered run.
export const moistureGLSL=/* glsl */`
bool additionalSeal(float code) {
  return (code>6.5 && code<7.5) || code>8.5;
}
vec2 sealMetres(vec2 uv,vec4 mark) {
  return vec2(additionalSeal(mark.w)?mark.x:uv.x,uv.y);
}
float wheelPath(vec4 mark) {
  if (!additionalSeal(mark.w)) return .5*mark.y*smoothstep(2.92,4.36,mark.y);
  if (mark.w>7.5) return mix(mark.w>9.5?${(-workshop.centre).toFixed(3)}:9.2,2.4,smoothstep(37.,109.,abs(mark.z)));
  return mix(9.2,2.4,smoothstep(50.,145.,abs(mark.z)));
}

// Return distance from a tyre, the polished rut, standing water and
// local rain exposure. Wind-blown drops end close to the mouth. Tyres
// leave two damp lines further in and water persists in the gutters.
vec4 sealMoisture(float rain,vec4 mark,float x,vec4 fine,vec4 stone,vec4 polish,vec4 shift){
  float ax=abs(x);
  float wheel=abs(abs(ax-wheelPath(mark))-.79);
  float rut=1.-smoothstep(.067,.54,wheel+(polish.g-.5)*.31);
  float flow=mix(1.,.56,rut)*(.67+.42*shift.g+.27*polish.g);
  float water=clamp(rain*(.45+flow*.87)+.63*(stone.g-.5)+.46*(fine.g-.5)-.26,0.,1.);
  float exposure=1.;
  float depth=abs(mark.w)<3.5?-mark.x:0.;
  if (depth>0. || mark.w>9.5){
    float rough=(shift.r-.5)*.73+(stone.g-.5)*.35+(fine.r-.5)*.18;
    float edge=mark.y-ax;
    float reach=depth;
    if (mark.w>9.5) {
      // The shutter plane and side walls are shared with the vehicle
      // collision volume. Leave the uncovered driveway in direct rain.
      float end=${workshop.end.toFixed(3)}-abs(mark.z);
      edge=min(${workshop.front.toFixed(3)}-x,x-(${workshop.back.toFixed(3)}));
      reach=min(end*2.4,edge*9.);
    }
    float shelter=smoothstep(.1,15.,reach+rough*clamp(reach*.74,0.,7.));
    float runoff=1.-smoothstep(.12,.61,edge+.073*rough);
    float carried=1.-smoothstep(3.,92.,reach+rough*8.);
    float trace=rut*(.19+.57*carried);
    float residue=.026+.047*polish.g+max(.51*runoff,trace);
    exposure=mix(1.,residue,shelter);
    // The running strip sheds open rain, but under cover the same
    // path is where a tyre delivers its remaining water.
    water=mix(water,clamp(water+.27*rain*rut,0.,1.),shelter);
  }
  return vec4(wheel,rut,water*exposure,rain*exposure);
}
`;
