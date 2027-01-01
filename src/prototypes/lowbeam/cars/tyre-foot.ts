import { models } from '../chassis.ts'
import { runningGear } from './wheel-angles.ts'

// Both road shaders already know the collision half-width. Bake the matching
// half-tracks and fore/aft centres into the shader once at module load.
const hubs=runningGear.map(({body,halfTrack})=>
  `vec4(${halfTrack[0]},${-body.frontZ},${halfTrack[1]},${-body.rearZ})`)
const hatch=(models[2].half+models[0].half)*.5
const mid=(models[0].half+models[1].half)*.5

// Coordinates are metres across and FORWARD relative to the car. Leave a
// rounded contact core inside each broad chassis shadow, applied after lamp
// spill so neither white apron paint nor brake lights can shine through it.
export const tyreFootGLSL=/* glsl */`
float tyreFoot(vec2 atCar,float halfWidth){
  if(abs(atCar.y)>1.72 || abs(atCar.x)>1.27) return 1.;
  bool compactCar=halfWidth<${hatch.toFixed(4)};
  vec4 hubs=compactCar?${hubs[2]}:halfWidth>${mid.toFixed(4)}?${hubs[1]}:${hubs[0]};
  vec2 delta=abs(vec2(abs(atCar.x),atCar.y)-(atCar.y>0.?hubs.xy:hubs.zw));
  vec2 d=delta-vec2(compactCar?.099:.119,.073);
  float edge=max(max(d.x,d.y),.7071*(d.x+d.y+.035));
  return (.064+.936*smoothstep(-.034,.058,edge))*(.36+.64*smoothstep(.015,.195,edge));
}
`
