import * as T from 'three'
import { cityMaterial, environment, output } from '../../harbour/surfaces.ts'
import { nightGLSL } from '../view.ts'
import { blades, interiors, occupancy } from './fronts.ts'
import { CAST, DOCK, ENTRY, PLANT, PLATE, PLAZA, RAKE, SCREEN, SHUTTER, SLOPE, TERRACE, WALK } from './blocks.ts'
import { yard } from './shore.ts'

const front=/* glsl */`
  attribute vec4 base, span, tone;
  uniform vec4 market,dispatch;
  flat varying vec3 blockNormal;
  varying vec4 blade;
  varying vec2 measure;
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
    blockNormal=vec3(n.x,normal.y,n.y);
    float diffuse=.69+.24*dot(n,vec2(.46,.81))+.47*normal.y;
    float style=span.w;
    float extent=abs(normal.z)>.5?span.x:span.z;
    measure=vec2(extent*.5,span.y);
    if (style==${RAKE}.) measure.y+=abs(tone.a)*.5+position.x*tone.a;
    // Choose once per instance. Pass the offset to the nearest luminous
    // case only to receivers in its immediate block, never to the sign.
    vec4 lamp=base.z>(market.z+dispatch.z)*.5?market:dispatch;
    blade=vec4(0.);
    if(style<6. && abs(base.z-lamp.z)<34. && base.x<lamp.x-.12 && base.x>lamp.x-26.)
      blade=vec4(p-lamp.xyz,lamp.w);
    float level=style==3.?5.8:style==4.?3.78:style==0.?3.61:3.18;
    float bay=style==1.?3.95:style==3.?6.2:style==5.?2.85:3.32;
    vec2 bays=max(vec2(1.),floor(vec2(extent/bay,span.y/level)+.5));
    vec2 shift=vec2(normal.z*8.);
    if(style>=0. && style<5. && style!=3.) {
      shift=base.zx*vec2(.117,.229)+normal.zx*vec2(8.,7.);
      shift.y+=floor((base.y-(${yard}))/level+.5);
    }
    vec2 seed=floor(mod(base.xz*vec2(.73,.49)+normal.xz*vec2(6.,13.)+shift,vec2(24.,48.)));
    room=vec4((uv*bays+seed)/vec2(24.,48.),style,tone.a);
    if (style==${SLOPE}. || style==${RAKE}. || style==-2.) room.z=-1.;
    if (style==${SCREEN}. || style==${SHUTTER}. || style==${ENTRY}.)
      room.xy=uv*vec2(extent,span.y);
    if (style==${ENTRY}. && extent<1.5) room.z=-1.;
    if ((style==-1. || style==${RAKE}.) && extent>5. && span.y>3.4 && max(max(tone.r,tone.g),tone.b)<.16)
      room.xyz=vec3(uv.x*extent,p.y-base.y,${CAST}.);
    if (style>=12.) {
      room.xy=(uv*vec2(46.,166.)+vec2(1.+(style-12.)*48.,601.))/vec2(384.,768.);
      room.z=extent>1.5?6.:-1.;
    }else if (style==${PLATE}.) {
      room.xy=(uv*vec2(46.,22.)+vec2(1.+tone.a*48.,577.))/vec2(384.,768.);
      room.z=extent>.4?6.:-1.;
      room.w=tone.a<6.?.42:.27;
    }else if (style>=6.) {
      room.xy=(uv*vec2(23.5,5.5)+vec2(.25,.25+(style-6.)*6.))/vec2(24.,48.);
      room.z=extent>1.5?6.:-1.;
    }
    if (abs(normal.y)>.5) room.z=(style>=0. || style==-2.)&&normal.y>.5?-2.:-1.;
    if (style==${DOCK}. && normal.y>-.5) {
      float pitch=abs(tone.a);
      float count=floor(span.x/pitch+.5);
      room=vec4((position.x*span.x/pitch+count*.5),position.z*span.z*sign(tone.a),style,pitch);
    }
    if (style==${WALK}.) {
      room.xy=vec2((position.x+.5)*span.x-abs(tone.a),position.z*span.z*sign(tone.a)+1.51);
      room.z=normal.y>.5?style:-1.;
    }
    if (style==${PLAZA}. && normal.y>.5) {
      room.xyz=vec3(position.xz*span.xz,style);
      measure=.5*span.xz;
    }
    if (style==${TERRACE}.) {
      vec2 deck=position.xz*span.xz;
      bool front=abs(tone.a)>1.5;
      room.xy=(front?deck:deck.yx)*vec2(1.,-sign(tone.a));
      room.z=normal.y>.5?style:-1.;
      measure=.5*(front?span.xz:span.zx)-vec2(.6,.425);
    }
    if (style==${PLANT}.) {
      room.xy=uv-.5;
      room.z=(tone.a>0.?normal.y>.5:abs(normal.z)>.5)?style:-1.;
    }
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
  uniform sampler2D furnishing;
  uniform sampler2D grain;
  varying vec3 pigment, eye;
  varying vec4 room;
  #ifdef BLOCKS
    flat varying vec3 blockNormal;
    varying vec4 blade;
    varying vec2 measure;
  #endif
  ${nightGLSL}
  vec3 faceDirection(){
    #ifdef BLOCKS
      // A fin can project to a fraction of a pixel. Its normal is known
      // even when helper fragments straddle the edge of the crown.
      return blockNormal;
    #else
      vec3 axis=cross(dFdx(eye),dFdy(eye));
      float area=dot(axis,axis);
      if(area>1.e-18 && area<1.e24) return axis*inversesqrt(area);
      return vec3(0.,1.,0.);
    #endif
  }
  void main(){
    float d=length(eye);
    if(d>925.){
      float screen=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(smoothstep(925.,1150.,d)>screen)discard;
    }
    vec3 p=cameraPosition-eye, col=pigment;
    float kind=floor(room.z+.5);
    if(room.z>=0.){
      vec4 wall=texture(frontage,room.xyz);
      col=pigment*wall.a+room.w*wall.rgb;
      if(room.z<4.5){
        vec3 n=faceDirection(),v=eye/max(d,.001);
        float pane=1.-smoothstep(.27,.53,wall.a);
        float grazing=1.-min(1.,abs(dot(v,n)));
        float rim=grazing*grazing*grazing;
        vec3 ray=reflect(-v,n);
        float moon=pow(clamp(dot(ray,vec3(-.384,.241,-.891)),0.,1.),58.);
        float sky=smoothstep(-.02,.37,ray.y);
        col+=pane*((.44+rim)*mix(vec3(.005,.009,.018),vec3(.014,.025,.042),sky)+moon*vec3(.048,.065,.085));
        float pool=.5+.5*sin(.22*p.x+.17*p.z);
        float bounce=max(0.,1.-abs(p.y-11.)*.039);
        col+=wall.a*vec3(.028,.012,.003)*bounce*bounce*pool*pool;
        if(d<240.){
          vec2 tangent=vec2(n.z,-n.x);
          vec2 strip=vec2(dot(p.xz,tangent),p.y);
          float grime=texture2D(grain,strip*vec2(.028,.005)).g;
          float glass=.806+grime*.34;
          col*=glass;
          // Reflect at a virtual opposite wall, in facade axes. A turn
          // changes the visible bays without tilting their storey lines.
          float across=30./max(.34,abs(dot(ray,n)));
          vec2 reflected=(strip+vec2(dot(ray.xz,tangent),ray.y)*across)/vec2(87.,175.);
          vec3 offices=texture(frontage,vec3(reflected,0.),1.14).rgb;
          col+=offices*pane*(.071+.15*rim)*(1.-smoothstep(74.,240.,d));
          vec2 cell=room.xy*vec2(24.,48.),bay=fract(cell);
          float fin=abs(bay.x-.5);
          float joint=1.-.21*smoothstep(.4,.5,fin);
          col*=joint;
          col+=vec3(.006,.009,.013)*pane*smoothstep(.51,.84,bay.y)*(.51+.72*grime);
          // Trace one bay behind the glass. At oblique angles a partition
          // hides the back wall and the ceiling strip slides out of sight.
          // The same occupied rooms take over in the mip chain at distance.
          if (d<135. && abs(room.z-3.)>.5) {
            vec2 offset=-vec2(dot(v.xz,tangent),v.y)/max(.13,abs(dot(v,n)));
            vec2 gap=mix(bay,1.-bay,step(0.,offset));
            vec2 span=gap/max(vec2(.001),abs(offset));
            float travel=min(.84,min(span.x,span.y));
            vec2 wallUV=bay+travel*offset;
            float ceiling=step(span.y,span.x)*step(0.,offset.y);
            float back=smoothstep(.76,.84,travel);
            float light=smoothstep(.17,.53,wallUV.y);
            float shade=mix(.44+.23*ceiling,.66+.48*light,back);
            float tube=(1.-smoothstep(.036,.081,abs(travel-.52)))*
                       (1.-smoothstep(.26,.34,abs(wallUV.x-.5)))*ceiling;
            float near=pane*(1.-smoothstep(62.,135.,d));
            // The interior planes have different parallax. Once a side
            // wall intercepts the ray it hides everything beyond it.
            vec2 pixel=fwidth(cell);
            if(near>.005 && wall.g>.002){
              bool home=room.z>.5 && room.z<2.5;
              float variant=floor(8.*fract(52.982*fract(dot(floor(cell),vec2(.06711,.005837)))));
              vec2 tile=vec2(variant,home?2.:0.)*64.+3.;
              float lod=log2(clamp(max(pixel.x,pixel.y)*64.,1.,8.));
              if(back>0.){
                float rear=textureLod(furnishing,(tile+vec2(0.,64.)+58.*wallUV)/vec2(512.,256.),lod).r;
                shade*=mix(1.,.23+1.54*rear,back);
              }
              shade+=tube*(home?.1:1.12);
              if(travel>.29){
                vec2 uv=bay+.29*offset;
                float front=textureLod(furnishing,(tile+58.*uv)/vec2(512.,256.),lod).r;
                shade=mix(shade,shade*(.09+1.81*front)+max(0.,front-.6)*2.6,smoothstep(.29,.34,travel));
              }
              // Occlude only the transmitted part of the room light.
              // A dark desk cannot subtract from the glass reflection.
              col+=wall.rgb*room.w*glass*joint*near*(shade-1.);
            }
            float post=min(fin,.5-fin);
            float edge=1.-smoothstep(.006,.016+pixel.x*.46,post);
            col=mix(col,pigment*.65,edge*near*.78);
            float blind=(1.-smoothstep(.025,.057,abs(fract(bay.y*14.)-.5)));
            col*=1.-.24*blind*smoothstep(.221,.264,wall.a)*near*(1.-smoothstep(.023,.061,pixel.y));
          }
        }
      }
    #ifdef BLOCKS
    }else if(kind==${DOCK}.){
      // Both slab tops and the riser use the shutter centres. The rubber
      // buffers interrupt the light at the outer edge of the loading lip.
      float u=abs(fract(room.x)-.5)*room.w;
      float level=p.y-(${yard});
      float apron=1.-step(.11,level);
      float v=room.y+mix(.58,1.51,apron);
      float lip=step(1.158,level);
      float distanceToTrack=.5*room.w-u;
      float guide=smoothstep(.35,.81,distanceToTrack);
      float shade=mix(.32,1.,smoothstep(.05,.39,abs(v-1.39)));
      float cone=exp(-.21*u*u)*(.33+.67*guide)*(1.-.84*smoothstep(2.,3.28,v));
      float wear=texture2D(grain,p.xz*vec2(.077,.114)).g;
      float stripe=1.-smoothstep(.065,.12,abs(distanceToTrack-.72));
      col*=mix(.66,1.,guide)*(.61+.62*wear);
      col+=vec3(.093,.042,.009)*stripe*apron*smoothstep(1.54,1.91,v);
      col+=vec3(.165,.071,.018)*cone*(.14+.6*lip+.46*apron)*(.67+.51*wear);
      col*=mix(1.,shade,apron);
      float buffer=1.-smoothstep(.24,.55,abs(distanceToTrack-1.09));
      col*=1.-.57*buffer*(1.-smoothstep(.06,.35,abs(v-1.41)));
      col*=mix(1.,.44+.56*smoothstep(.21,.49,v),lip);
      col*=mix(1.,.48+.52*smoothstep(.14,.52,level),1.-apron);
    }else if(kind==${WALK}.){
      float u=max(0.,abs(room.x)-.72),v=room.y;
      float grainy=.58+.69*texture2D(grain,p.xz*.079).g;
      vec2 tile=abs(fract(room.xy/vec2(1.52,.94))-.5);
      col*=grainy-.27*smoothstep(.47,.5,max(tile.x,tile.y));
      float key=exp(-.28*u*u-.22*(v-2.4)*(v-2.4));
      col+=vec3(.12,.057,.017)*grainy*key*(1.-smoothstep(2.58,3.3,v));
      col*=.31+.69*smoothstep(.07,1.27,v);
    }else if(kind==${PLAZA}.){
      vec2 margin=measure-abs(room.xy);
      float edge=min(margin.x,margin.y);
      vec2 inside=margin-vec2(room.w,5.2);
      bool side=inside.x<inside.y;
      float along=side?room.y:room.x;
      vec2 tile=abs(fract(room.xy/vec2(1.28,.82))-.5);
      float seam=smoothstep(.448,.5,max(tile.x,tile.y));
      float fleck=texture2D(grain,p.xz*.054).g;
      float curb=1.-smoothstep(.17,.22,edge);
      float drain=1.-smoothstep(.048,.095,abs(edge-.37));
      col*=.69+.53*fleck-.28*seam+.48*curb-.63*drain;
      float inset=min(inside.x,inside.y);
      float landing=exp(-.095*along*along-.181*(inset-.52)*(inset-.52));
      col+=vec3(.165,.083,.029)*landing*(.58+.67*fleck-.33*seam);
      // Four feet per side. The low points of the V sit one and three
      // structural bays either side of the door, 1.13 m inside the wall.
      float pitch=((side?measure.y-5.2:measure.x-room.w)-2.)*.25;
      float foot=abs(abs(along)-2.*pitch)-pitch;
      vec2 gap=max(vec2(0.),abs(vec2(foot,inset-1.13))-vec2(.925,1.12));
      col*=1.-.64*exp(-3.1*dot(gap,gap));
      vec2 pin=vec2(abs(along)-2.16,inset-1.91);
      col*=1.-.57*exp(-8.*dot(pin,pin));
      col*=1.-.5*smoothstep(1.6,3.6,inset);
    }else if(kind==${TERRACE}.){
      // Use the local plan of the return wall, ventilator and bench.
      // The entry light stays at the landing on all four orientations.
      vec2 tile=abs(fract(room.xy/vec2(1.72,1.34))-.5);
      col*=.62+.36*texture2D(grain,p.xz*.044).g-.23*smoothstep(.46,.5,max(tile.x,tile.y));
      float u=abs(room.x)-measure.x*.47, rear=measure.y-room.y;
      vec2 fan=max(vec2(0.),abs(vec2(u,room.y-.12))-vec2(3.05,.545));
      vec2 seat=max(vec2(0.),abs(vec2(u,room.y+.89))-vec2(2.24,.305));
      float near=1.-smoothstep(85.,139.,d);
      col*=.54+.46*smoothstep(.0,.86,measure.y-abs(room.y));
      col*=1.-near*(.59*exp(-4.*dot(fan,fan))+.41*exp(-7.*dot(seat,seat)));
      col+=vec3(.097,.042,.013)*near*exp(-.45*(room.x*room.x+(rear-.61)*(rear-.61)));
    }else if(kind==${ENTRY}.){
      float u=abs(room.x-measure.x),v=room.y/measure.y;
      float door=(1.-smoothstep(.97,1.4,u))*smoothstep(.02,.31,v);
      float recess=smoothstep(.02,.16,min(u,abs(u-1.1)));
      // A second doorway sits 1.6 m inside the vestibule. The etched
      // band and the physical pull handles stay on the outer glass.
      vec2 sight=vec2(dot(eye.xz,vec2(blockNormal.z,-blockNormal.x)),eye.y);
      vec2 inner=room.xy-vec2(measure.x,0.)-1.6*sight/max(1.,abs(dot(eye,blockNormal)));
      float reveal=(1.-smoothstep(.57,.62,abs(inner.x+.29)))*(1.-smoothstep(2.1,2.16,inner.y));
      float band=1.-smoothstep(.019,.039,abs(room.y-1.36));
      col=vec3(.022,.043,.06)*(.51+.68*v);
      col+=vec3(.26,.133,.05)*(.12+.69*door)*recess*(1.-.63*reveal);
      col+=vec3(.57,.31,.11)*smoothstep(.85,.93,v)*recess;
      col=mix(col,vec3(.23,.24,.23),band*door*.57);
    }else if(kind==${PLANT}.){
      // Recess the circular fan well into the lid of a packaged unit.
      vec2 q=room.xy*vec2(room.w<0.?1.35:1.,1.);
      float r=length(q),near=1.-smoothstep(45.,125.,d);
      float throat=1.-smoothstep(.331,.366,r);
      float rim=1.-smoothstep(.012,.036,abs(r-.372));
      float grille=1.-smoothstep(.11,.28,abs(fract(q.y*19.)-.5));
      col*=.79+.29*rim-throat*(.61-grille*.27*near);
      col+=vec3(.018,.022,.024)*(1.-smoothstep(.077,.102,r))*near;
    }else if(kind==${CAST}.){
      // Formwork is measured along the face. Water tracks run down the
      // pour joints and the bottom lift darkens at the waterline.
      vec2 grid=room.xy/vec2(3.62,1.82);
      vec2 seam=abs(fract(grid+.5)-.5);
      vec2 weather=texture2D(grain,room.xy*vec2(.062,.009)).rg;
      float lift=1.-smoothstep(.002,.021,min(seam.x,seam.y));
      float drip=(1.-smoothstep(.0,.13,seam.x))*weather.g;
      vec2 tie=(abs(fract(grid)-.5)-vec2(.39,.32))*vec2(2.,1.);
      float recess=1.-smoothstep(.012,.033,length(tie));
      float near=1.-smoothstep(44.,168.,d);
      col*=.63+.29*weather.x+.36*weather.y-near*(.25*lift+.38*recess+.44*drip);
      col*=.39+.61*smoothstep(.36,1.63,room.y+.15*weather.y);
      col*=.66+.34*smoothstep(.04,.39,measure.y-room.y);
    #endif
    }else if(room.z< -6.5){
      bool shutter=room.z< -7.5;
      float coordinate=shutter?room.y*6.4:room.x*5.7;
      float edge=fract(coordinate);
      float relief=smoothstep(.05,.27,edge)*(1.-smoothstep(.75,1.,edge));
      float close=1.-smoothstep(.28,.95,fwidth(coordinate));
      col*=mix(.76,.25+.78*relief,close);
      #ifdef BLOCKS
        if(shutter) {
          float u=abs(room.x-measure.x),y=room.y;
          float inset=measure.x-u,drop=measure.y-y;
          float panel=1.-smoothstep(.0,.15,min(min(y,drop),inset));
          float slot=abs(fract(room.x/(2.*measure.x)*floor(2.*measure.x/1.18))-.5);
          float window=(1.-smoothstep(.23,.27,slot))*(1.-smoothstep(.094,.127,abs(y-1.69)));
          // The tube is 1.63 m out from the door. Its footprint spreads
          // down the slats, with a dark line directly under the head box.
          float x=max(0.,u-.68);
          float cone=exp(-x*x/(1.45+drop*.75))/(1.+.32*drop*drop);
          float metal=.52+.63*relief*close+.25*(1.-close);
          col+=vec3(.32,.131,.032)*cone*metal;
          col+=vec3(.044,.019,.006)*exp(-y*3.)*cone;
          col*=.28+.72*smoothstep(.01,.33,min(inset,drop));
          col*=1.-.57*panel;
          col=mix(col,vec3(.005,.011,.019)+cone*vec3(.041,.03,.016),window*close);
        }
      #else
        if(shutter){
          float slot=abs(fract(room.x/1.26)-.5);
          float window=step(slot,.28)*step(abs(room.y-1.69),.117);
          col=mix(col,vec3(.006,.009,.015),window*close);
        }
      #endif
    }else if(room.z< -2.5){
      vec3 n=faceDirection();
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
    #ifdef BLOCKS
      if(blade.w!=0. && d<176.) {
        vec3 gap=abs(blade.xyz);
        gap.x=max(0.,gap.x-abs(blade.w)*.25);
        gap.y=max(0.,gap.y-abs(blade.w)+.91);
        float falloff=exp(-dot(gap*gap,vec3(.36,.35,.127)));
        vec3 light=blade.w<0.?vec3(.019,.142,.114):vec3(.211,.089,.02);
        col+=light*falloff*(1.-smoothstep(94.,176.,d))*(room.z>=0.?.32:.94);
      }
    #endif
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
  float variation(vec2 id){
    vec3 a=fract(id.xyx*vec3(.1051,.1432,.1139));
    a+=dot(a,a.yzx+19.19);
    return fract((a.x+a.y)*a.z);
  }
  void main(){
    float d=length(cameraPosition-p);
    // Road width stays continuous through each junction. The minor lanes
    // carry neither a centre line nor a crossing at every corner.
    vec2 block=floor(p.xz/52.), delta=mod(p.xz,52.)-26.;
    vec2 major=step(vec2(.67),vec2(variation(vec2(block.x,35.)),variation(vec2(-17.,block.y))));
    vec2 widths=2.67+major*1.55;
    vec2 edge=abs(delta)-widths;
    // Each tower occupies a double block. End the displaced streets at
    // the preceding T junction, including their paint and kerb returns.
    if (p.x>-135. && p.x<190. && p.z>-30. && p.z<186.) {
      if ((block.x==-2. && abs(p.z-130.)<52.) || (block.x==2. && abs(p.z-26.)<52.)) edge.x=80.;
      if ((block.y==2. && abs(p.x+78.)<52.) || (block.y==0. && abs(p.x-130.)<52.)) edge.y=80.;
    }
    float road=min(edge.x,edge.y);
    float turn=step(edge.y,edge.x);
    float u=mix(p.z,p.x,turn), across=mix(edge.y,edge.x,turn);
    float lane=abs(mix(delta.x,delta.y,turn)), mainWay=mix(major.x,major.y,turn);
    float curb=1.-smoothstep(.034,.16,abs(road));
    float line=1.-smoothstep(.047,.13,abs(road+.47));
    float dash=(1.-smoothstep(.056,.128,lane))*step(.53,fract(u*.134));
    float crossing=(1.-smoothstep(.83,1.07,abs(across-2.38)))*step(.49,fract(lane*1.12));
    float paint=mainWay*step(road,0.)*((line+.74*dash)*step(4.,across)+crossing*step(1.,across)*step(road,-.61));
    float detail=1.-smoothstep(63.,241.,d);
    float grit=texture2D(grain,p.xz*.011).g;
    float cloud=texture2D(grain,p.xz*.0018).r;
    vec3 surface=vec3(.006,.008,.012)*(.53+.78*grit+.21*cloud);
    float walk=smoothstep(.0,.11,road)*(1.-smoothstep(1.28,1.62,road));
    surface+=vec3(.009,.009,.011)*(curb+walk*.35+paint*1.72)*detail;
    // Stagger the lights along the footway. Keep the darker areas between
    // pools intact and vary the spill across the last few wet metres.
    float key=variation(block);
    vec2 pole=vec2(key>.5?3.37:-3.37,(fract(key*17.31)-.5)*34.);
    vec2 offset=delta-(key>.75?pole.yx:pole);
    float spill=dot(offset,offset*vec2(1.15,.68));
    vec3 lamp=mix(vec3(.028,.015,.006),vec3(.012,.019,.024),smoothstep(.61,.87,key));
    surface+=lamp*(.08+.88*key)*(.58+.61*grit)*exp(-spill*.018);
    surface*=1.-.48*smoothstep(3.,12.,road);
    gl_FragColor=vec4(freewayFog(surface,p),1.);
    ${output}
  }
`

// Generate the existing harbour lettering and room atlas once during
// preparation. Each visit gets its own texture handle and immutable pixels.
export function frontage() {
  const kit=cityMaterial(environment(new T.Scene()))
  kit.material.dispose()
  occupancy(kit.map)
  blades(kit.map)
  return kit.map
}

export function finishes(source: T.DataArrayTexture, grain: T.Texture) {
  const map=source.clone(),furniture=interiors()
  const uniforms={frontage:{value:map},grain:{value:grain},furnishing:{value:furniture}}
  const shell=new T.ShaderMaterial({defines:{BLOCKS:1},uniforms:{...uniforms,
    market:{value:new T.Vector4()},dispatch:{value:new T.Vector4()}},vertexShader:front,fragmentShader:walls})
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
    furniture.dispose()
    map.dispose()
  }}
}
