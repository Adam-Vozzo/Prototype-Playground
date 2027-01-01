import * as T from 'three';

// The small product lights are reflected in the mould, not painted into
// the colour texture. The cooler strip is the quay and the warm one comes
// from the windscreen. Units are relative to the 50 mm width of the phone.
export function enamel(print:T.Texture){
 return new T.ShaderMaterial({
  name:'Q6 · coated ABS, polycarbonate and nickel',uniforms:{
   screen:{value:print},button:{value:-1},travel:{value:0},hot:{value:-1},fold:{value:0},glint:{value:0},
  },
  vertexShader:`
   attribute vec3 pigment;
   attribute vec4 stock;
   varying vec3 n,at,local,colour;
   varying vec4 coat;
   varying vec2 ink;
   uniform float travel,button,hot;
   void main(){
     local=position;
     float hit=1.-step(.1,abs(stock.w-button));
     local.z-=hit*travel*mix(.33,.47,step(9.5,stock.w));
     vec4 p=modelMatrix*vec4(local,1.);
     at=p.xyz;
     n=mat3(modelMatrix)*normal;
     coat=stock;
     colour=pigment*(1.+.33*(1.-step(.1,abs(stock.w-hot)))+.12*hit);
     ink=uv;
     gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   varying vec3 n,at,local,colour;
   varying vec4 coat;
   varying vec2 ink;
   uniform sampler2D screen;
   uniform float fold,glint;
   float grain(vec3 p){
     p=fract(p*.1031);
     p+=dot(p,p.yzx+33.33);
     return fract((p.x+p.y)*p.z);
   }
   float band(vec3 r,vec3 axis,vec3 span,float width,float height,float rough){
    vec3 x=normalize(cross(span,axis)),y=cross(axis,x);
    vec3 d=vec3(dot(r,x),dot(r,y),dot(r,axis));
    vec2 v=abs(d.xy)/max(.01,d.z);
    vec2 b=1.-smoothstep(vec2(width,height)-rough,vec2(width,height)+rough,v);
    return b.x*b.y*smoothstep(.01,.25,d.z);
   }
   void main(){
    vec3 N=normalize(n),V=normalize(cameraPosition-at);
    float rough=coat.x,glow=coat.z;
    vec3 c=colour;
    if(ink.x>=0.){
     vec4 m=texture2D(screen,ink);
     if(m.a<.38)discard;
     c*=m.rgb;
    }
    float f=max(.0,dot(V,N));
    float flake=grain(floor(local*15.));
    vec3 R=reflect(-V,N);
    float spread=.018+rough*rough*1.24;
    vec3 L=normalize(vec3(-.54,.77,.58));
    vec3 window=normalize(vec3(.81,.26,.44));
    vec3 down=normalize(vec3(-.26,-.95,.19));
    float top=band(R,L,vec3(.09,1.,-.13),.88,.134,spread);
    float kicker=band(R,window,vec3(.14,.98,.05),.093,.96,spread);
    float tube=band(R,normalize(vec3(-.88,.2,-.32)),vec3(.04,.97,.05),.16,1.1,spread);
    float gold=band(R,down,vec3(.37,1.,.2),.63,.116,spread);
    float horizon=smoothstep(.08,.6,R.y+.16);
    vec3 env=vec3(.025,.028,.046)+vec3(.23,.29,.39)*horizon;
    env+=vec3(.14,.13,.19)*pow(max(0.,dot(R,L)),9.);
    env+=(1.-.72*rough)*(top*vec3(3.7,3.4,2.95)+kicker*vec3(.9,1.71,2.11)+tube*vec3(3.3,1.24,.59)+gold*vec3(1.84,1.05,.42));
    float cameraFill=band(R,normalize(vec3(.25,.06,.97)),vec3(.47,.9,.03),.37,.69,spread);
    env+=vec3(.16,.155,.168)*cameraFill*(1.-rough);
    vec3 fres=mix(vec3(coat.y),vec3(.93),pow(1.-f,5.));
    float edge=1.-pow(rough,1.35);
    vec3 keyLight=vec3(1.0,.962,.895)*max(dot(N,L),0.);
    vec3 skyLight=vec3(.38,.48,.64)*max(dot(N,window),0.);
    vec3 reflected=vec3(.39,.18,.11)*max(dot(N,down),0.);
    vec3 light=vec3(.16,.155,.187)+keyLight+skyLight+reflected;
    light+=vec3(.16,.11,.085)*max(N.z,0.);
    float red=smoothstep(.03,.52,c.r-c.g);
    c*=1.+red*(flake-.5)*.055;
    float nearKey=(1.-step(.2,coat.w))*(1.-step(-.51,local.z))*smoothstep(-2.3,-1.2,local.z);
    float around=1.-.115*nearKey*smoothstep(.05,.84,fold);
    vec3 shade=light*c*around+fres*env*edge;
    shade+=c*glow;
    // A subdued, grazing glass reflection on the two sealed displays.
    shade+=max(0.,.22-rough)*.17*smoothstep(.5,.89,dot(R,L))*vec3(.81,.89,1.);
    shade+=glint*max(.0,glow-.67)*c*.35;
    shade=max(vec3(.0),shade);
    gl_FragColor=vec4(min(shade,vec3(1.)),1.);
    #include <colorspace_fragment>
   }`
 });
}
