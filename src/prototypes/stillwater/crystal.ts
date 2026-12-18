import * as T from 'three';

// A double-terminated quartz prism. Use the same planes for the visible faces
// and the exit intersections of rays travelling inside the stone.
export function quartz() {
  const planes: T.Vector4[] = [],
    vertices: number[] = [];
  const sides = 6;
  function corner(i: number, z: number) {
    const angle = (i * 2 * Math.PI) / sides;
    return new T.Vector3(13.6 * Math.cos(angle), 13.6 * Math.sin(angle), z);
  }
  function face(a: T.Vector3, b: T.Vector3, c: T.Vector3, d?: T.Vector3) {
    const plane = new T.Plane().setFromCoplanarPoints(a, b, c);
    planes.push(new T.Vector4(...plane.normal.toArray(), plane.constant));
    vertices.push(...a.toArray(), ...b.toArray(), ...c.toArray());
    if (d) vertices.push(...a.toArray(), ...c.toArray(), ...d.toArray());
  }
  for (let i = 0; i < sides; i++) {
    const a = corner(i, -11),
      b = corner(i + 1, -11),
      c = corner(i + 1, 11),
      d = corner(i, 11);
    face(a, b, c, d);
    face(d, c, new T.Vector3(1, -1, 29));
    face(b, a, new T.Vector3(-1, 1, -26));
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  const material = new T.ShaderMaterial({
    uniforms: { planes: { value: planes } },
    vertexShader: `
 varying vec3 localP,localN,ray;
 varying mat3 rotation;
 void main(){
 localP=position;
 localN=normal;
 rotation=mat3(modelMatrix);
 vec4 world=modelMatrix*vec4(position,1.);
 ray=(world.xyz-cameraPosition)*rotation;
 gl_Position=projectionMatrix*viewMatrix*world;
 }`,
    fragmentShader: `
 uniform vec4 planes[18];
 varying vec3 localP,localN,ray;
 varying mat3 rotation;
 // Bright roof lights, dark mullions and the gold reflector in the socket.
 vec3 environment(vec3 v, vec3 p){
 vec2 uv=v.xy/(.14+abs(v.z));
 float windowLight=smoothstep(.04,.17,v.z);
 vec3 color=mix(vec3(.12,.055,.019),vec3(.75,.92,1.),windowLight);
 if(v.z<-.04){
 float r=length(p.xy+v.xy*(p.z+29.)/max(.3,-v.z));
 color=mix(vec3(.045,.067,.066),vec3(1.55,.72,.12),smoothstep(-.24,.26,sin(min(r,72.)*.28)));
 }
 float bar=abs(sin(uv.x*3.+uv.y*1.4));
 color*=.18+.82*smoothstep(.06,.26,bar);
 color+=vec3(4.2,3.8,3.)*(1.-smoothstep(.04,.14,abs(uv.x+.42*uv.y-.38)));
 color+=vec3(1.1,1.6,2.)*(1.-smoothstep(.08,.38,abs(uv.y+.72)));
 return color;
 }
 void main(){
 vec3 v=normalize(ray),n=normalize(localN);
 vec3 p=localP;
 float edge=30.;
 for(int i=0;i<18;i++){
 vec4 f=planes[i];
 if(dot(n,f.xyz)<.999)edge=min(edge,-dot(f,vec4(p,1.)));
 }
 float fresnel=.05+.95*pow(1.-clamp(dot(-v,n),0.,1.),5.);
 vec3 light=environment(rotation*reflect(v,n),rotation*p)*fresnel;
 vec3 throughput=vec3(1.-fresnel);
 v=refract(v,n,1./1.54);
 for(int bounce=0;bounce<4;bounce++){
 float travel=1000.;
 vec3 normalExit=vec3(0.);
 for(int i=0;i<18;i++){
 vec4 f=planes[i];
 float approach=dot(f.xyz,v);
 if(approach>.0001){
 float distanceToFace=-dot(f,vec4(p,1.))/approach;
 if(distanceToFace<travel){travel=distanceToFace;normalExit=f.xyz;}
 }
 }
 p+=v*travel;
 throughput*=exp(-vec3(.003,.017,.044)*travel);
 vec3 outRay=refract(v,-normalExit,1.54);
 if(dot(outRay,outRay)>.1){
 vec3 transmission=environment(rotation*outRay,rotation*p);
 vec3 violet=refract(v,-normalExit,1.565);
 if(dot(violet,violet)>.1)transmission.b=environment(rotation*violet,rotation*p).b;
 light+=throughput*transmission*.94;
 throughput*=.06;
 }
 v=reflect(v,normalExit);
 }
 light+=throughput*vec3(2.8,1.62,.6);
 float bevel=1.-smoothstep(.0,clamp(fwidth(edge),.28,.84),edge);
 float sheen=pow(abs(dot(rotation*n,normalize(vec3(-.43,.68,.57)))),5.);
 light+=vec3(1.28,1.34,1.41)*bevel*(.22+2.6*sheen);
 light+=vec3(.07,.11,.14)*pow(1.-abs(dot(normalize(ray),n)),2.);
 gl_FragColor=vec4(light,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  return { geometry, material };
}
