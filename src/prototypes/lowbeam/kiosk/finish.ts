import * as T from 'three'
import { plates } from './print.ts'
import { fanX, fanY } from './service.ts'
import { ATLAS_WIDTH, cross, sub, unit, type Face } from '../workshop/model.ts'

export function batch(faces:Face[],height:number,moving=0) {
  let nv=0,ni=0
  for(const f of faces) {
    nv+=f.a===f.d?3:4
    ni+=f.a===f.d?3:6
  }
  const g=new T.BufferGeometry()
  const points=new Float32Array(nv*5)
  const dye=new Uint8Array(nv*8)
  const tags=new Uint16Array(nv*4)
  const indices=nv<65536?new Uint16Array(ni):new Uint32Array(ni)
  let j=0,k=0
  for(const {a,b,c,d,finish,shape,x,y,w,h} of faces) {
    const [color,kind,power=0]=typeof finish==='number'?[finish,0]:finish
    const flat=unit(cross(sub(b,a),sub(c,a)))
    const start=j
    for(const p of a===d?[a,b,c]:[a,b,c,d]){
      const u=p===b||p===c?1:0,v=p===c||p===d&&a!==d?1:0
      const n=typeof shape==='string'?flat:shape[v]
      points[j*5]=p[0]
      points[j*5+1]=p[1]
      points[j*5+2]=p[2]
      points[j*5+3]=(x+.5+u*(w-1))/ATLAS_WIDTH
      points[j*5+4]=(y+.5+v*(h-1))/height
      dye[j*8]=Math.round(n[0]*127)+127
      dye[j*8+1]=Math.round(n[1]*127)+127
      dye[j*8+2]=Math.round(n[2]*127)+127
      dye[j*8+3]=color>>16
      dye[j*8+4]=color>>8
      dye[j*8+5]=color
      dye[j*8+6]=u
      dye[j*8+7]=1-v
      tags[j*4]=kind+(shape==='edge'?256:0)+moving*512
      tags[j*4+1]=Math.round(power*1024)
      if(kind>=100){
        // The tin cylinder travels up in U and around in V. The seam
        // runs down the back. Slight spins are built into the model.
        const side=(kind-100)%16
        tags[j*4+2]=Math.round((16-(side+4)%16-v)*65535/16)
        tags[j*4+3]=Math.round((2-Math.floor((kind-100)/16)+u*.99+.005)*65535/3)
      }else if(kind>=20){
        const [sx,sy,sw,sh]=plates[kind-20]
        tags[j*4+2]=Math.round((sx+1.6+u*(sw-3.2))*65535/1536)
        tags[j*4+3]=Math.round((sy+1.6+(1-v)*(sh-3.2))*65535/1536)
      }
      j++
    }
    indices[k++]=start
    indices[k++]=start+1
    indices[k++]=start+2
    if(a!==d){
      indices[k++]=start
      indices[k++]=start+2
      indices[k++]=start+3
    }
  }
  const floats=new T.InterleavedBuffer(points,5)
  const bytes=new T.InterleavedBuffer(dye,8)
  g.setAttribute('position',new T.InterleavedBufferAttribute(floats,3,0))
  g.setAttribute('lm',new T.InterleavedBufferAttribute(floats,2,3))
  g.setAttribute('normal',new T.InterleavedBufferAttribute(bytes,3,0))
  g.setAttribute('tint',new T.InterleavedBufferAttribute(bytes,3,3,true))
  g.setAttribute('uv',new T.InterleavedBufferAttribute(bytes,2,6))
  const marks=new T.InterleavedBuffer(tags,4)
  g.setAttribute('surface',new T.InterleavedBufferAttribute(marks,2,0))
  g.setAttribute('plate',new T.InterleavedBufferAttribute(marks,2,2,true))
  g.setIndex(new T.BufferAttribute(indices,1))
  g.computeBoundingSphere()
  return g
}

export const vertexShader=/* glsl */`
attribute vec3 tint;
attribute vec2 lm,surface,plate;
varying vec3 pos,n,base,eye;
varying vec2 finish,texel,coord,art;
uniform float progress,seconds,collected;
void main(){
  pos=position;
  n=(normal-127.)/127.;
  base=mix(pow((tint+.055)/1.055,vec3(2.4)),tint/12.92,lessThanEqual(tint,vec3(.04045)));
  finish=vec2(mod(surface.x,256.)+step(256.,mod(surface.x,512.))*.25,surface.y/1024.);
  float stock=mod(surface.x,256.);
  float cook=progress*(1.-collected);
  if(stock==13.){
    float a=seconds*(pos.x<1.?-4.11:2.37);
    vec2 pivot=vec2(pos.x<1.?${fanX[0]}:${fanX[1]},${fanY});
    mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
    pos.xy=pivot+spin*(pos.xy-pivot);
    n.xy=spin*n.xy;
  }
  if(stock==15.||stock==16.){
    float stroke=smoothstep(.0,.19,cook)*(1.-smoothstep(.19,.38,cook));
    float lift=.011*sin(seconds*1.336)+.072*stroke;
    pos.y+=lift*(stock==15.?1.:clamp((pos.y-1.039)/.33,0.,1.));
  }
  if(stock==10.){
    pos.z-=.009*smoothstep(.0,.064,cook)*(1.-smoothstep(.093,.17,cook));
  }
  texel=surface.x>=512.?vec2(-floor(surface.x/512.)):lm;
  art=plate;
  coord=uv;
  eye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)-pos;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
}`
const shared=/* glsl */`
varying vec3 pos,n,base,eye;
varying vec2 finish,texel,coord,art;
uniform sampler2D patina;
uniform float seconds,progress;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float peak(vec3 x){return max(x.x,max(x.y,x.z));}
vec3 air(vec3 light){
  float d=length(eye);
  return mix(light,vec3(.016,.023,.038),1.-exp(-d*(.0034+d*.0001)));
}
`
const output=/* glsl */`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export const fragmentShader=shared+/* glsl */`
uniform sampler2D lettering,tins,lamps;
uniform float collected;

// Closest point on an illuminated tube along the reflection ray. The
// baked visibility keeps glints off fittings buried inside the cabinets.
float strip(vec3 r,vec3 p,float w,float rough){
  vec3 to=p-pos;
  float slide=(dot(to,r)*r.x-to.x)/max(.001,1.-r.x*r.x);
  to.x+=clamp(slide,-w,w);
  float d=max(.02,length(to));
  float a=rough+.028/d;
  float b=max(0.,1.-dot(r,to/d));
  return sq(a*a/(a*a+2.*b))/(.28+d*1.4);
}
float grid(float t){
  float aa=max(.0001,fwidth(t));
  return (1.-smoothstep(.012-aa,.014+aa,abs(fract(t+.5)-.5)))*(1.-smoothstep(.09,.41,aa));
}
void main(){
  float kind=floor(finish.x+.01);
  vec3 N=normalize(n),V=normalize(eye);
  vec2 st=abs(N.y)>.73?pos.xz:vec2(abs(N.x)>.79?pos.z:pos.x,-pos.y);
  vec3 grit=texture2D(patina,st*vec2(.623,.582)).rgb;
  vec3 micro=texture2D(patina,st.yx*2.632+.54).rgb;
  vec2 edgeDist=min(coord,1.-coord);
  vec2 edgeAA=edgeDist/max(fwidth(coord),vec2(.00001));
  float lip=fract(finish.x)>.1?1.-smoothstep(.03,1.1,min(edgeAA.x,edgeAA.y)):0.;
  float damp=sat((.56-pos.y)*1.6);
  bool metal=kind==4.||kind==13.||kind==15.;
  bool sticker=kind>=20.&&kind<100.;
  bool tin=kind>=100.;
  bool moving=texel.x<0.;
  bool tray=texel.x< -1.5&&texel.x> -2.5;
  float rough=metal?.249:kind==3.?.318:kind==8.?.282:kind==12.?.172:.557;
  vec3 albedo=base;
  if(tin){
    albedo=texture2D(tins,art).rgb;
    rough=.198;
  }else if(sticker){
    albedo*=texture2D(lettering,art).rgb;
    rough=finish.y>0.?.237:.459;
  }
  vec3 lm=texture2D(lamps,texel).rgb;
  vec3 E=8.*lm*lm*lm*lm;
  if(moving){
    // The drawer travels 41 cm. Interpolate the return from the two
    // sides and the heat lamp over its travel. Contact stays with the bowl.
    float outwards=smoothstep(.51,.92,progress);
    bool shutter=texel.x> -1.5;
    float up=sat(N.y*.71+N.z*.31+.18);
    E=mix(vec3(.076,.057,.037),vec3(.363,.209,.103),outwards)+up*vec3(.284,.233,.154);
    if(shutter)E=vec3(.194,.125,.085)*(.83+.35*N.z);
    else if(texel.x< -2.5)E*=vec3(.74,.72,.69);
    if(tray&&pos.y<.851){
      vec2 delta=vec2(pos.x,pos.z-1.47);
      E*=mix(.048,1.,max(collected,smoothstep(.069,.114,length(delta))));
    }
  }
  float salt=smoothstep(.585,.876,grit.r*.74+micro.r*.26);
  float drip=smoothstep(.565,.903,grit.g)*(.5+micro.r);
  float grime=.045+.12*damp;
  if(kind==1.){
    albedo*=.69+.37*grit.r+.29*micro.g;
    albedo+=vec3(.34,.21,.12)*smoothstep(.75,.86,micro.r);
    rough=.35;
  }else if(kind==2.){
    albedo*=.32+.81*grit.r+.37*micro.r;
    rough=.66;
  }else if(kind==8.){
    float seam=max(grid(st.x*7.1),grid(st.y*7.1));
    albedo*=1.-.569*seam;
    rough+=seam*.33;
  }else if(kind==12.){
    float ripple=sin(pos.y*347.+pos.x*111.+pos.z*314.+seconds*2.5);
    albedo*=1.+ripple*.056;
  }
  if(kind==14.){
    vec2 q=vec2(st.x+st.y,st.x-st.y)*23.;
    float wire=max(grid(q.x),grid(q.y));
    // Backlit wired glass. Smear the shadow of a shelf and the hot-water
    // pipes across several panes, leaving the diamond mesh sharp.
    float pane=pos.y+(grit.g-.5)*.029;
    float shelf=smoothstep(-.053,.054,pane-2.011-.034*sin(pos.x*3.9));
    float pipe=smoothstep(.006,.143,min(abs(pos.x+1.016),abs(pos.x-.825)));
    float border=smoothstep(0.,.178,min(edgeDist.x,edgeDist.y));
    float source=.879+.277*cos(pos.x*5.1+pane*1.6);
    float room=pos.x>2.32?.745+.4*smoothstep(1.617,1.946,pane):(.43+.77*shelf)*(.36+.64*pipe);
    albedo*=(.754+.298*grit.g)*(1.-wire*.517)*room*(.679+.369*border)*source;
  }
  if(kind==3.||metal){
    float chip=lip*sat((micro.r-.372)*4.)+salt*.143;
    float oxide=drip*(.224+.33*damp)+sat(salt*3.-1.68)*damp*.69;
    if(!moving){
      albedo=mix(albedo,vec3(.216,.082,.026),oxide*.83);
      albedo=mix(albedo,vec3(.34,.309,.242),chip*.66);
    }
    if(metal)albedo*=.52+.166*micro.g;
    grime+=.104;
  }
  albedo*=1.+(.5-grit.g)*grime+(.5-micro.r)*.082-drip*grime-damp*.17;
  rough+=.106*(grit.r-.5)+.075*drip;
  if(kind==16.)E+=vec3(.231,.114,.047);
  vec3 color=albedo*E;
  float power=finish.y;
  if(power>0.){
    if(sticker){
      // Acrylic lightbox. Faces fall off near the return flange, and the
      // old tubes behind them are visible as wide bands through the ink.
      float lightEdge=smoothstep(.0,.079,min(edgeDist.x,edgeDist.y));
      float tubes=cos((kind==23.?coord.x:coord.y)*18.85);
      power*=(.718+.282*lightEdge)*(.973-.043*tubes-.26*drip);
      if(kind==29.){
        // The three curls in the little enamel display light in sequence.
        float curl=floor(clamp(coord.x*4.7-.889,0.,2.));
        float at=.03+curl*.183;
        float lit=smoothstep(at,at+.117,progress)*(1.-collected);
        float bowl=smoothstep(.576,.874,progress)*(1.-collected);
        power*=.207+1.331*mix(lit,bowl,smoothstep(.514,.581,coord.y));
      }
    }
    if(kind==10.)power*=.92+.073*sin(seconds*2.6)+.54*smoothstep(.046,.11,progress)*(1.-smoothstep(.14,.296,progress))*(1.-collected);
    if(kind==11.)power*=.17+13.*smoothstep(.746,.92,progress)*(1.-collected);
    color=albedo*power;
  }
  vec3 R=reflect(-V,N);
  float nv=sat(dot(N,V));
  float fresnel=.052+.9*pow(1.-nv,5.);
  float visibility=sat(peak(E)*5.+.026);
  bool behindGlass=pos.z<1.507&&pos.z>.828&&pos.y>.844&&pos.y<2.024;
  bool kitchen=behindGlass&&pos.x<-.92&&pos.x> -2.58;
  bool drinks=behindGlass&&pos.x>1.552&&pos.x<2.888&&pos.y>1.186;
  vec3 lamp=pos.x>1.01?vec3(.59,.91,1.):vec3(1.,.565,.263);
  vec3 anchor=vec3(pos.x>1.01?2.24:pos.x< -1.49?-2.716:-.26,2.524,2.43);
  float width=.896;
  if(kitchen){
    anchor=vec3(-1.746,1.995,1.301);
    width=.75;
  }else if(drinks){
    anchor=vec3(2.22,1.417+.265*floor((pos.y-1.186)/.265),1.458);
    width=.641;
  }else if(moving){
    anchor=vec3(0.,1.111,1.333);
    width=.261;
  }else if(pos.z<0.){
    anchor=vec3(2.837,2.382,-1.541);
    lamp=vec3(1.,.499,.206);
    width=.412;
  }
  float spec=strip(R,anchor,width,rough*.65);
  float metallic=metal?.526:tin?.22:.035;
  float gain=(.088+metallic+fresnel)*(.24+.76*visibility);
  float sky=smoothstep(-.12,.57,R.y);
  vec3 horizon=mix(vec3(.022,.019,.015),vec3(.071,.105,.162),sky);
  horizon+=vec3(.15,.092,.054)*(1.-smoothstep(.035,.087+rough*.16,abs(R.y-.042)));
  horizon*=moving?.32:(kitchen||drinks)?.34:1.;
  if(texel.x< -2.5)horizon*=.34;
  if(tray){
    float shadow=max(collected,smoothstep(.069,.119,length(vec2(pos.x,pos.z-1.47))));
    horizon*=.092+.908*shadow;
  }
  if(moving)spec*=texel.x< -2.5?.123:.031;
  if(drinks)spec*=.62;
  color+=gain*(horizon+lamp*spec*(.49+1.76*visibility));
  color+=lip*visibility*(metal?.073:.031)*vec3(1.,.81,.58);
  gl_FragColor=vec4(air(color),1.);
`+output

export const glassShader=shared+/* glsl */`
void main(){
  vec3 V=normalize(eye);
  vec2 st=vec2(pos.x,-pos.y);
  vec3 mist=texture2D(patina,st*1.087).rgb;
  vec3 beads=texture2D(patina,st*2.774+.53).rgb;
  float cooking=step(-2.59,pos.x)*step(pos.x,-.89);
  float cold=step(1.42,pos.x);
  vec2 border=min(coord,1.-coord);
  float rim=1.-smoothstep(.006,.146,min(border.x,border.y));
  float drops=mix(beads.b,mist.b,.524)*(.34+cooking*.37+cold*.15);
  float line=sin(pos.y*6.7+pos.x*3.+seconds*.51);
  float condensation=sat((.53-coord.y)*1.38+rim*.65+mist.r-.435+line*.074);
  condensation*=.027+cooking*.729+cold*.096;
  vec3 N=normalize(vec3((mist.rg-.5)*.019+vec2(dFdx(drops),-dFdy(drops))*.33,1.));
  vec3 R=reflect(-V,N);
  float fresnel=.084+.75*pow(1.-max(0.,dot(N,V)),4.);
  float bloom=1.-smoothstep(.016,.082,abs(R.y-.083+.037*R.x));
  vec3 sky=mix(vec3(.032,.042,.046),vec3(.088,.137,.205),smoothstep(.03,.31,R.y));
  float lamps=pow(max(0.,cos(18.*R.x+.59)),16.)*bloom;
  sky+=vec3(.92,.53,.267)*(lamps*.62+bloom*.09);
  float streak=1.-smoothstep(.0,.073,abs(R.y-.617+.12*R.x));
  sky+=vec3(.69,.51,.37)*streak*.4;
  vec3 warmth=mix(vec3(.45,.62,.68),vec3(.929,.532,.217),cooking);
  vec3 color=sky+warmth*(.314*condensation+.29*drops);
  float density=fresnel+condensation*.216+.091*rim+drops*.19;
  gl_FragColor=vec4(air(color),min(.762,density));
`+output
