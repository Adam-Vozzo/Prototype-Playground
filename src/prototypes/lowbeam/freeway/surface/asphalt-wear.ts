// The same cuts and wheel paths affect the coating, the exposed material
// and the film above it. Dimensions here and in the site plans are metres.
export const surfaceWear=/* glsl */`
uniform highp sampler2DArray chippings;
struct Wear {
  float tyre,oil;
  float infill,seal;
  float grit,shade;
  float iron,recess;
};

// Half a span per opportunity for a repair. Offset the two lanes so a
// cut cannot cross an expansion joint or meet its neighbour at the dash.
// X is the new wearing course. Y is mastic bleeding beyond the saw cut.
vec2 reinstatement(vec2 metre,float track,vec2 px,vec2 dx,vec2 dy,
                   float fray,vec4 fine,vec4 stone){
  float job=floor(metre.y/27.)+step(0.,metre.x)*17.;
  float seed=fract(job*.75487767);
  if(seed<.72)return vec2(0.);
  float phase=fract(job*.4382);
  vec2 size=vec2(.61+.92*fract(seed*11.7),2.24+4.61*phase);
  vec2 q=vec2(abs(metre.x)-track-(seed-.86)*4.1,cell(metre.y-13.5,27.)+6.*(fract(job*.237)-.5));
  float film=.019+.042*stone.g+.017*(fine.g-.5);
  q+=fray+.032*(fine.g-.5);
  float fill=bar(q,size,px);
  float seam=bar(q,size+film,px)-fill;
  // Stress cracks fork out from one corner. Use the spare channel of
  // the finger plate at a different physical scale, with its own mips.
  vec2 side=vec2(seed>.86?1.:-1.,phase>.53?1.:-1.);
  vec2 corner=.45*(q*side-size);
  if(max(abs(corner.x),abs(corner.y))<.49){
    vec2 scale=.45*side*vec2(sign(metre.x),1.);
    seam=max(seam,textureGrad(chippings,vec3(corner+.5,7.),dx*scale,dy*scale).r);
  }
  return vec2(fill,seam);
}
`;
