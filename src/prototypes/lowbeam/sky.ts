import * as T from 'three';

export function layerStar(scene:T.Scene,grain:T.Texture) {
 const shader=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{clock:{value:0},grain:{value:grain}},
  vertexShader:/* glsl */`
    varying vec3 dir;
    void main(){
       dir=position;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       gl_Position.z=gl_Position.w*.999998;
    }`,
  fragmentShader:/* glsl */`
   varying vec3 dir;
   uniform float clock;
   uniform sampler2D grain;
   void main(){
    vec3 d=normalize(dir);
    float h=max(.01,d.y);
    vec2 st=d.xz/(h+.17);
    vec2 drift=vec2(clock*.00067,clock*.00004);
    float clouds=texture2D(grain,st*.053+drift).g*.62+texture2D(grain,st*.12-drift).g*.23+texture2D(grain,st*.28+drift).g*.15;
    float body=smoothstep(.32,.7,clouds);
    vec3 c=mix(vec3(.018,.028,.051),vec3(.0025,.0049,.013),smoothstep(-.016,.52,h));
    c+=vec3(.021,.022,.023)*pow(1.-h,4.)*body;
    c*=.72+.53*clouds;
    float hot=pow(max(0.,dot(normalize(vec3(.8,.08,-.9)),d)),4.);
    c+=vec3(.044,.014,.003)*hot*(1.-smoothstep(.0,.41,h));
    vec3 moon=normalize(vec3(-.43,.27,-1.));
    float l=length(moon-d);
    c+=vec3(.58,.74,1.)*(.0007/(l*l+.002)+1.6*(1.-smoothstep(.014,.015,l)))*(1.-body*.89);
    c=mix(vec3(.009,.014,.023),c,smoothstep(-.035,.098,d.y));
    gl_FragColor=vec4(c,1.);
   }`
 });
 const geo=new T.SphereGeometry(1200,26,14);
 const mesh=new T.Mesh(geo,shader);mesh.frustumCulled=false;mesh.renderOrder=-1000;scene.add(mesh);
 return {update(cam:T.Camera,time:number){mesh.position.copy(cam.position);shader.uniforms.clock.value=time;},
  dispose(){mesh.removeFromParent();shader.dispose();geo.dispose();}};
}
