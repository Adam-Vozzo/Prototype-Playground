// A narrow landscape menu can pull the inspection camera behind a wall or
// raise it above the battens. Keep the far side of the room, and raise the
// visible overhead assembly continuously before the camera reaches it.
// The mirror camera below the floor and the stationary light probe see the
// original structure. The lightmap and reflection coordinates never move.
export const cutaway=/* glsl */`
float headroom(){
  float up=max(0.,cameraPosition.y-2.319);
  return up*up/(up+.419);
}
bool behindEye(vec3 p){
  vec2 back=vec2(viewMatrix[0][2],viewMatrix[2][2]);
  return dot(back,cameraPosition.xz)>0. &&
    dot(p.xz,cameraPosition.xz)>6.65*length(cameraPosition.xz) && dot(p.xz,p.xz)>55.;
}
`
