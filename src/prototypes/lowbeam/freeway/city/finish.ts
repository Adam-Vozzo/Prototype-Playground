import * as T from 'three'
import { cityMaterial, environment, output } from '../../harbour/surfaces.ts'
import { nightGLSL } from '../view.ts'
import { blades } from './fronts.ts'
import { RAKE, SCREEN, SHUTTER, SLOPE } from './blocks.ts'

const front=/* glsl */`
  attribute vec4 base, span, tone;
  varying vec3 pigment, eye;
  varying vec4 room;
  void main(){
    float c=cos(base.w), s=sin(base.w);
    mat2 rotate=mat2(c,s,-s,c);
    vec3 p=position*span.xyz;
    p.xz=rotate*p.xz;
    p.y+=span.y*.5;
    if (span.w==${SLOPE}.) p.y+=position.x*tone.a;
    if (span.w==${RAKE}. && position.y>0.) p.y+=abs(tone.a)*.5+position.x*tone.a;
    p+=base.xyz;
    eye=cameraPosition-p;
    vec2 n=rotate*normal.xz;
    float diffuse=.69+.24*dot(n,vec2(.46,.81))+.47*normal.y;
    float style=span.w;
    float extent=abs(normal.z)>.5?span.x:span.z;
    float level=style==3.?5.8:style==4.?3.78:style==0.?3.61:3.18;
    float bay=style==1.?3.95:style==3.?6.2:style==5.?2.85:3.32;
    vec2 bays=max(vec2(1.),floor(vec2(extent/bay,span.y/level)+.5));
    vec2 seed=floor(mod(base.xz*vec2(.73,.49)+normal.xz*vec2(6.,13.)+normal.z*8.,vec2(24.,48.)));
    room=vec4((uv*bays+seed)/vec2(24.,48.),style,tone.a);
    if (style==${SLOPE}. || style==${RAKE}. || style==-2.) room.z=-1.;
    if (style==${SCREEN}. || style==${SHUTTER}.) room.xy=uv*vec2(extent,span.y);
    if (style>=12.) {
      room.xy=(uv*vec2(46.,190.)+vec2(1.+(style-12.)*48.,577.))/vec2(384.,768.);
      room.z=extent>1.5?6.:-1.;
    }else if (style>=6.) {
      room.xy=(uv*vec2(23.5,5.5)+vec2(.25,.25+(style-6.)*6.))/vec2(24.,48.);
      room.z=extent>1.5?6.:-1.;
    }
    if (abs(normal.y)>.5) room.z=(style>=0. || style==-2.)&&normal.y>.5?-2.:-1.;
    float shade=mix(style>=0.?.43:.81,1.,uv.y);
    if (abs(normal.y)>.5 || dot(tone.rgb,vec3(1.))>.7) shade=1.;
    pigment=tone.rgb*diffuse*shade;
    // Light follows the fascia only. Roof membrane and soffit are dull.
    if (abs(normal.y)>.5 && max(max(tone.r,tone.g),tone.b)>.16 &&
        (style==${SLOPE}. || max(span.x,span.z)>8.)) {
      pigment=vec3(.024,.038,.055)*diffuse;
      room.z=normal.y>.5?-2.:-1.;
    }
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`

// The outer structures use the same room lettering, lights and exposure as
// the instanced streets. UVs in the harbour kit are expressed in bays.
const authored=/* glsl */`
  #ifdef STAIRS
    attribute vec4 foot,axis;
  #endif
  attribute vec4 surface;
  attribute vec3 tint;
  varying vec3 pigment,eye;
  varying vec4 room;
  void main(){
    vec4 p=vec4(position,1.);
    #ifdef STAIRS
      p.xz=mat2(axis.xy,-axis.y,axis.x)*p.xz;
      p.y*=foot.w;
      p.xyz+=foot.xyz;
    #endif
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;
    #endif
    vec4 world=modelMatrix*p;
    eye=cameraPosition-world.xyz;
    pigment=tint;
    room=vec4(surface.xy/vec2(24.,48.),surface.zw);
    gl_Position=projectionMatrix*viewMatrix*world;
    if(surface.z>5.5)gl_Position.z-=3.e-7*gl_Position.w;
  }
`
const walls=/* glsl */`
  uniform highp sampler2DArray frontage;
  uniform sampler2D grain;
  varying vec3 pigment, eye;
  varying vec4 room;
  ${nightGLSL}
  void main(){
    float d=length(eye);
    if(d>925.){
      float screen=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(smoothstep(925.,1150.,d)>screen)discard;
    }
    vec3 p=cameraPosition-eye, col=pigment;
    if(room.z>=0.){
      vec4 wall=texture(frontage,room.xyz);
      col=pigment*wall.a+room.w*wall.rgb;
      if(room.z<4.5){
        vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
        vec3 v=normalize(eye);
        float pane=1.-smoothstep(.27,.53,wall.a);
        float rim=pow(1.-min(1.,abs(dot(v,n))),3.);
        vec3 ray=reflect(-v,n);
        float moon=pow(max(0.,dot(ray,vec3(-.384,.241,-.891))),58.);
        float sky=smoothstep(-.02,.37,ray.y);
        col+=pane*((.44+rim)*mix(vec3(.005,.009,.018),vec3(.014,.025,.042),sky)+moon*vec3(.048,.065,.085));
        float pool=.5+.5*sin(.22*p.x+.17*p.z);
        float bounce=max(0.,1.-abs(p.y-11.)*.039);
        col+=wall.a*vec3(.028,.012,.003)*bounce*bounce*pool*pool;
        if(d<240.){
          vec2 strip=vec2(p.x+p.z,p.y);
          float grime=texture2D(grain,strip*vec2(.028,.005)).g;
          col*=.806+grime*.34;
          // Neighbouring offices caught at a grazing angle in the glass.
          vec2 reflected=(strip*vec2(.011,.006)+ray.xz*.6);
          vec3 offices=texture(frontage,vec3(reflected,0.),1.).rgb;
          col+=offices*pane*(.083+.19*rim)*exp(-d*.006);
          vec2 bay=fract(room.xy*vec2(24.,48.));
          float fin=abs(bay.x-.5);
          col*=1.-.21*smoothstep(.4,.5,fin);
          col+=vec3(.006,.009,.013)*pane*smoothstep(.51,.84,bay.y)*(.51+.72*grime);
          // Trace one bay behind the glass. At oblique angles a partition
          // hides the back wall and the ceiling strip slides out of sight.
          // The same occupied rooms take over in the mip chain at distance.
          if (d<135. && abs(room.z-3.)>.5) {
            vec2 offset=-vec2(dot(v.xz,vec2(n.z,-n.x)),v.y)/max(.13,abs(dot(v,n)));
            vec2 gap=mix(bay,1.-bay,step(0.,offset));
            vec2 span=gap/max(vec2(.001),abs(offset));
            float travel=min(.84,min(span.x,span.y));
            vec2 wallUV=bay+travel*offset;
            float ceiling=step(span.y,span.x)*step(0.,offset.y);
            float back=smoothstep(.76,.84,travel);
            float light=smoothstep(.17,.53,wallUV.y);
            float shade=mix(.38+.22*ceiling,.68+.4*light,back);
            float tube=(1.-smoothstep(.036,.081,abs(travel-.52)))*
                       (1.-smoothstep(.26,.34,abs(wallUV.x-.5)))*ceiling;
            float near=pane*(1.-smoothstep(62.,135.,d));
            col+=wall.rgb*room.w*near*(shade-1.+tube*.88);
            float post=min(fin,.5-fin);
            float edge=1.-smoothstep(.011,.027,post);
            col=mix(col,pigment*.72,edge*near*.86);
          }
        }
      }
    }else if(room.z< -6.5){
      bool shutter=room.z< -7.5;
      float coordinate=shutter?room.y*6.4:room.x*5.7;
      float edge=fract(coordinate);
      float relief=smoothstep(.05,.27,edge)*(1.-smoothstep(.75,1.,edge));
      float close=1.-smoothstep(.28,.95,fwidth(coordinate));
      col*=mix(.76,.25+.78*relief,close);
      if(shutter) {
        float slot=abs(fract(room.x/1.26)-.5);
        float window=step(slot,.28)*step(abs(room.y-1.69),.117);
        col=mix(col,vec3(.006,.009,.015),window*close);
      }
    }else if(room.z< -2.5){
      vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
      vec2 stone=texture2D(grain,p.xz*.008+p.y*.004).rg;
      float turf=texture2D(grain,p.xz*.089+p.y*.049).g;
      col*=.49+.51*stone.r+.34*turf;
      col*=.64+.92*max(0.,dot(n,vec3(-.39,.37,-.85)));
      col+=vec3(.006,.01,.014)*smoothstep(.45,.98,stone.g)*n.y;
    }else if(room.z< -1.5){
      vec2 slab=abs(fract(p.xz/4.2)-.5);
      float seam=smoothstep(.43,.5,max(slab.x,slab.y));
      col*=.71+.36*texture2D(grain,p.xz*.012).g-.21*seam;
    }else if(d<165. && max(max(col.r,col.g),col.b)<.16){
      vec2 cell=vec2(p.x+p.z,p.y);
      vec2 weather=texture2D(grain,cell*vec2(.064,.012)).rg;
      col*=.73+weather.r*.37+weather.g*.16;
      float pool=.5+.5*sin(.19*cell.x);
      col+=vec3(.011,.004,.001)*pool*pool*max(0.,1.-abs(p.y-15.)*.04);
    }
    gl_FragColor=vec4(freewayFog(col,p),1.);
    ${output}
  }
`

// A shared plan of 52 m city blocks ties the street lighting, intersections
// and foundation shadows to the same grid as the towers.
const ground=/* glsl */`
  uniform sampler2D grain;
  varying vec3 p;
  ${nightGLSL}
  void main(){
    float d=length(cameraPosition-p);
    vec2 cell=abs(mod(p.xz,52.)-26.);
    vec2 street=26.-cell;
    float path=min(cell.x,cell.y);
    float longAxis=cell.x<cell.y?street.y:street.x;
    float zebra=(1.-smoothstep(.75,1.,abs(longAxis-18.1)))*step(.46,fract(path*.85));
    float dash=step(.46,fract(longAxis*.154))*(1.-smoothstep(.08,.23,path));
    float lane=1.-smoothstep(.067,.22,abs(path-3.63));
    float curb=1.-smoothstep(.14,.44,abs(path-4.52));
    vec2 road=mod(p.xz-vec2(2.,4.),52.)-26.;
    float circle=dot(road,road);
    float k=texture2D(grain,p.xz*.009).g;
    vec3 light=mix(vec3(.092,.039,.011),vec3(.038,.069,.081),step(.56,k));
    float paint=(lane+dash+zebra*step(path,3.84))*(1.-smoothstep(126.,345.,d));
    vec3 surface=vec3(.007,.009,.013)*(.6+.8*k);
    surface+=light*(.46*exp(-circle*.007)+.41*exp(-circle*.071));
    surface+=vec3(.024,.025,.026)*(paint+curb*.46);
    surface*=1.-.73*smoothstep(6.,14.,path);
    gl_FragColor=vec4(freewayFog(surface,p),1.);
    ${output}
  }
`

// Generate the existing harbour lettering and room atlas once during
// preparation. Each visit gets its own texture handle and immutable pixels.
export function frontage() {
  const kit=cityMaterial(environment(new T.Scene()))
  kit.material.dispose()
  blades(kit.map)
  return kit.map
}

export function finishes(source: T.DataArrayTexture, grain: T.Texture) {
  const map=source.clone()
  const uniforms={frontage:{value:map},grain:{value:grain}}
  const shell=new T.ShaderMaterial({uniforms,vertexShader:front,fragmentShader:walls})
  const steel=new T.ShaderMaterial({uniforms,vertexShader:authored,fragmentShader:walls})
  const flights=new T.ShaderMaterial({uniforms,vertexShader:authored,fragmentShader:walls,defines:{STAIRS:1}})
  const apron=new T.ShaderMaterial({
    uniforms,fragmentShader:ground,
    vertexShader:`
      varying vec3 p;
      void main(){
        p=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
  })
  return {shell,steel,flights,apron,map,dispose(){
    shell.dispose()
    flights.dispose()
    steel.dispose()
    apron.dispose()
    map.dispose()
  }}
}
