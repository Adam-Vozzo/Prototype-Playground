import * as THREE from 'three';

// Each section is a closed film with a thick rolling head and a trailing
// skirt. The head leaves first, stretching the skirt until it peels free.
const sections = 13;
const vertexShader = /* glsl */ `
uniform vec3 uPoint, uAxis, uSlide, uHalf, uCentre;
uniform float uAge, uSeed, uPower, uSize;
varying vec3 vWorld, vNormal, vFilm;
varying float vFade;

void main(){
  float id=position.z;
  float f=position.x; // trailing edge to leading edge
  float a=position.y;
  float seed=uSeed+id*4.73;
  float family=fract(id*.618+uSeed);
  float angle=id*2.39996+uSeed+.34*sin(seed);
  vec3 base=uAxis.yzx;
  vec3 radial=base*cos(angle)+cross(uAxis,base)*sin(angle);
  vec3 side=cross(uAxis,radial);
  float age=max(0.,uAge-.052*family);
  float stretch=smoothstep(.0,.12,age)*(1.-smoothstep(.17,.46,age));
  float t=max(0.,age-(1.-f)*(.044+.078*stretch));
  float pull=smoothstep(.26+.15*family,.75+.18*family,t);
  float release=smoothstep(.0,.13,t);
  float strength=.44+.56*uPower;
  float lift=.5+sin(seed*3.)*.5;
  vec3 velocity=(radial*(1.22+2.44*family)+uAxis*(1.55+2.41*lift)+side*.69)*strength;
  velocity+=uSlide*.16;
  velocity.y+=1.14*(1.-abs(uAxis.y))*strength;
  vec3 start=uPoint+uAxis*.19+radial*.22;
  vec3 flight=start+velocity*(t/(1.+.83*t));
  flight.y-=3.24*t*t;
  vec3 root=uCentre+radial*.19;
  vec3 centre=mix(root,flight,release*(1.-pull));
  centre+=side*(.23*sin(3.14159*pull)+.046*stretch*sin(5.*f+seed));

  // A twisted cross section keeps the film from reading as a flat ribbon.
  vec3 forward=normalize(velocity+vec3(0.,-3.2*t,0.)+.001);
  vec3 across=normalize(cross(forward,uAxis)+vec3(.0001));
  vec3 up=cross(forward,across);
  float roll=seed+age*(3.+3.*lift)+.92*f;
  vec3 X=across*cos(roll)+up*sin(roll);
  vec3 Y=cross(forward,X);
  float outline=pow(max(0.,4.*f*(1.-f)),.38);
  float phase=seed+age*9.+f*7.;
  float width=outline*(.66+.34*f+.21*sin(phase)+.11*sin(phase*2.+a*3.));
  float thick=outline*(.25+.18*f+.09*sin(phase*1.7));
  float r=uSize*(.065+.09*lift)*strength;
  float fray=smoothstep(.13,.34,age)*smoothstep(.42,.96,f);
  width*=1.+fray*.29*sin(5.*a+phase);
  vec3 film=X*width*cos(a)+Y*thick*sin(a);
  film+=Y*(.32*sin(phase)+.22*cos(a)*cos(a)*outline);
  film+=forward*((f-.5)*1.82+.26*cos(2.*a+seed)*outline);
  vec3 world=centre+film*r;
  vec3 limit=uHalf-.009;
  // Turn impacts at secondary surfaces into a shallow rolling wash.
  vec3 over=max(abs(world)-limit,vec3(0.));
  world-=sign(world)*over;
  world-=sign(world)*min(over*.14,vec3(.047));
  vWorld=world;
  vNormal=normalize(X*cos(a)*.43+Y*sin(a)+forward*(f-.5)*1.1);
  vFilm=vec3(f,cos(a),phase);
  vFade=(1.-.58*fray)*uPower*smoothstep(.0,.048,age)*(1.-smoothstep(.64,.98,pull));
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`;

function fragmentShader(roomGlsl:string) {
  return /* glsl */ `
uniform vec3 uHalf;
uniform vec2 uPanel;
varying vec3 vWorld, vNormal, vFilm;
varying float vFade;
${roomGlsl}
void main(){
  vec3 V=normalize(vWorld-cameraPosition);
  vec3 N=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
  vec3 smoothN=normalize(vNormal);
  N=normalize(N+.82*faceforward(smoothN,V,smoothN)+.13*sin(vWorld.zxy*32.+vFilm.z));
  N=faceforward(N,V,N);
  float rim=1.-clamp(-dot(V,N),0.,1.);
  vec3 R=reflect(V,N);
  vec3 light=roomColor(vWorld,R);
  vec3 transmitted=roomColor(vWorld,refract(V,N,.752));
  vec3 col=mix(transmitted*vec3(.72,.91,.96),light,.09+.8*pow(rim,4.));
  // A folded edge reflects the darker underside of the sheet.
  col/=1.+.68*col;
  col*=1.-.55*smoothstep(.18,.86,rim);
  // White air collects along torn edges in streaks following the flow.
  float froth=.5+.25*sin(13.*vFilm.y+vFilm.z*1.8)+.25*sin(39.*vFilm.y+vFilm.z*4.7);
  float edge=max(abs(vFilm.y),abs(vFilm.x*2.-1.));
  float foam=smoothstep(.71,1.19,edge+.41*froth);
  col=mix(col,vec3(1.45,1.53,1.55),foam*.84);
  col+=vec3(.81)*pow(max(R.y,0.),26.);
  gl_FragColor=vec4(col,vFade*(.68+.21*rim+.11*foam));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
}

export function waterBreakup(scene:THREE.Group, half:THREE.Vector3, size:number, roomGlsl:string) {
  const geometry=new THREE.BufferGeometry();
  const verts:number[]=[], indices:number[]=[];
  const rows=18, sides=12;
  for(let id=0;id<sections;id++) {
    for(let i=0;i<=rows;i++) {
      const row=verts.length/3;
      for(let j=0;j<sides;j++) {
        verts.push(i/rows,j*2*Math.PI/sides,id);
        if(i===rows)continue;
        const a=row+j, b=row+(j+1)%sides;
        indices.push(a,b,a+sides,b,b+sides,a+sides);
      }
    }
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geometry.setIndex(indices);
  const panel=new THREE.Vector2();
  const centre=new THREE.Vector3();
  const fragment=fragmentShader(roomGlsl);
  const batches=Array.from({length:2},()=>{
    const uniforms={
      uHalf:{value:half},uPanel:{value:panel},uCentre:{value:centre},uSize:{value:size},
      uPoint:{value:new THREE.Vector3()},uAxis:{value:new THREE.Vector3()},
      uSlide:{value:new THREE.Vector3()},uAge:{value:0},uPower:{value:0},uSeed:{value:0},
    };
    const material=new THREE.ShaderMaterial({
      uniforms,vertexShader,fragmentShader:fragment,transparent:true,depthWrite:false,
    });
    const mesh=new THREE.Mesh(geometry,material);
    mesh.visible=mesh.frustumCulled=false;
    mesh.renderOrder=3;
    scene.add(mesh);
    return {mesh,uniforms};
  });
  let next=0;
  return {
    burst(point:THREE.Vector3,normal:THREE.Vector3,tangent:THREE.Vector3,speed:number){
      const power=THREE.MathUtils.smoothstep(speed,1.2,4.2);
      if(power<.06)return;
      const {mesh,uniforms:u}=batches[next];
      next=(next+1)%batches.length;
      u.uPoint.value.copy(point);
      u.uAxis.value.copy(normal);
      u.uSlide.value.copy(tangent).clampLength(0,4);
      u.uPower.value=power;
      u.uSeed.value=Math.random()*6.283;
      u.uAge.value=0;
      mesh.visible=true;
    },
    update(dt:number,position:THREE.Vector3){
      centre.copy(position);
      panel.set(THREE.MathUtils.clamp(half.x*.5,.58,.95),.56);
      for(const {mesh,uniforms:u} of batches){
        if(mesh.visible && (u.uAge.value+=dt)>1.04)mesh.visible=false;
      }
    },
    clear(){for(const {mesh} of batches)mesh.visible=false;},
    dispose(){
      for(const {mesh} of batches){scene.remove(mesh);mesh.material.dispose();}
      geometry.dispose();
    },
  };
}
