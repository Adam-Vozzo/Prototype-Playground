// Two passes. RESOLVE walks the 30 slices and works out what each pixel sees and whether the sun reaches it.
// It only runs when the camera, the light or the scene changes. SHADE runs every frame and does colour,
// cloud shadow, water, lamps and weather from that cached result.

export const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp usampler2DArray;precision highp usampler2D;
uniform usampler2DArray V;uniform vec2 R,cam,par,L;
const float K=.0030;const ivec2 S=ivec2(720,540);
#define C (vec2(.5,.33)*R)
vec2 at(vec2 p,float z){return cam+C+(p-C)*(1.+(z-5.)*K)+par*(z-5.)/24.;}
uvec2 vox(vec2 w,int z){return texelFetch(V,ivec3(clamp(ivec2(floor(w)),ivec2(0),S-1),z),0).rg;}
float sunAt(vec2 w,float hit){for(float z=hit-1.;z>=0.;z-=1.)if(vox(w-L*(hit-z),int(z)).r>0u)return 0.;return 1.;}
`;

export const RESOLVE = `${HEAD}
uniform int from;out uvec4 o;
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
 uint front=0u;for(int z=0;z<from;z++)if(vox(at(p,float(z)),z).r>0u){front=1u;break;}
 uvec2 s=uvec2(0);float hit=-1.;vec2 w;
 for(int z=from;z<30;z++){w=at(p,float(z));s=vox(w,z);if(s.r>0u){hit=float(z);break;}}
 if(hit<0.){o=uvec4(0u,0u,255u,front);return;}
 float lit=sunAt(w,hit);
 // How boxed in this spot is: look a little toward the viewer, around it.
 float occ=0.;
 for(int i=0;i<8;i++){float a=float(i)*.785+.39,k=i%2==0?3.:7.,q=hit-(i%2==0?2.:6.);if(q<0.)continue;if(vox(w+vec2(cos(a),sin(a))*k*1.4,int(q)).r>0u)occ+=1.;}
 o=uvec4(s.r,s.g|(lit>.5?4u:0u)|(uint(min(3.,occ*.5))<<3),uint(hit),front);}`;

export const SHADE = `${HEAD}
uniform usampler2D G,Y;uniform sampler2D P,F,N;
uniform float t,water,cloud,gust,foggy,rain,dust,night,wet;uniform vec4 disc;uniform int focus,lamps;
uniform vec3 sky,haze,sun,pool,glow,edge;uniform vec4 lamp[16];uniform float lampP[16];out vec4 o;
float n(vec2 p){return texture(N,p/64.).r;}
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*p.y*7.);}
float bayer(vec2 p){ivec2 i=ivec2(p)&3;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i.y*4+i.x])+.5)/16.;}
bool sways(uvec4 g){return g.b<30u&&((g.r>>2)&3u)==1u&&(g.r>>4)>6u;}
vec3 lut(float z,int row){return texelFetch(P,ivec2(int(z),row),0).rgb;}
float farAt(vec2 p,int k){float f=.72-float(k)*.17;vec2 u=vec2(p.x+cam.x*f+par.x*(1.2+float(k)*.4)+180.*float(k),p.y+cam.y*f+(540.-R.y)*(1.-f)*.62+par.y);
 return texelFetch(F,ivec2(int(mod(u.x,1024.)),clamp(int(u.y),0,539)),0)[k]*255.;}
vec3 backdrop(vec2 p){
 float g=smoothstep(.0,.95,p.y/R.y+(n(p*vec2(.012,.05)+vec2(t*.1,0.))-.5)*.16);
 g=floor(g*9.+bayer(p))/9.;vec3 c=mix(sky,mix(sky,haze,.62),g);
 float cl=n(vec2(p.x*.011+t*.05+cam.x*.004,p.y*.035))+.35*n(vec2(p.x*.05+t*.09,p.y*.12));c+=(sun-c)*step(.86,cl)*.10*(1.-night*.6);
 float r=length(p-disc.xy);c=mix(c,sun,disc.w*(r<disc.z?.85:.28*max(0.,1.-floor((r-disc.z)/disc.z*3.+bayer(p))/4.)));
 for(int k=2;k>=0;k--){float f=farAt(p,k);if(f<.5)continue;float d=.24+float(k)*.24;vec3 q=mix(haze,sky,d);q*=f>2.5?1.05:f<1.5?.955:1.;
  float m=clamp((p.y/R.y-.42)*1.5,0.,1.)*foggy*.7;c=mix(q,mix(haze,sky,.55),floor(m*6.+bayer(p))/6.);}
 return c;}
// Colour of whatever is at one pixel, and how deep it is (30 for the backdrop).
vec3 look(vec2 p,out float z,out float tone){
 ivec2 ip=clamp(ivec2(p),ivec2(0),ivec2(R)-1);ivec2 ig=ivec2(ip.x,int(R.y)-1-ip.y);
 uvec4 g=texelFetch(G,ig,0);
 vec2 wp=p+cam;
 float s=sin(t*1.3+wp.x*.045+wp.y*.02)+.6*sin(t*.53+wp.x*.013);int off=int(round(s*gust));
 if(off!=0){uvec4 e=texelFetch(G,clamp(ig+ivec2(off,0),ivec2(0),ivec2(R)-1),0);if(sways(e)||sways(g))g=e;}
 uvec4 y=texelFetch(Y,ip,0);float lit;
 if(y.b>0u&&(y.b<=g.b+1u)){z=float(y.b)-1.;vec2 w=at(p,min(z,29.));lit=z>29.?0.:sunAt(w,z);g=uvec4(y.r,y.g,y.b-1u,g.a);}
 else{z=float(g.b);lit=float((g.g>>2)&1u);}
 if(z>29.5&&g.r==0u){z=30.;tone=2.;return backdrop(p);}
 z=min(z,29.);
 vec2 w=at(p,z);
 float c=n(w*.016+vec2(t*.32,t*.05))+.22*n(w*.11);lit*=step(cloud,c);
 uint slot=(g.r>>2)&3u,q=g.r>>4,sh=g.g&3u,ao=(g.g>>3)&3u;tone=float(g.r&3u);
 if(ao>1u&&tone>1.5&&lit<.5)tone-=1.;
 int a=int(tone)-1,row=a*2+int(lit);
 row+=slot==0u?int(sh)*6:slot==1u?24+int(q)*6:slot==2u?120+int(q)*6:0;if(slot==3u)row=216+int(q);
 vec3 col=lut(z,row);
 if(ao>0u&&slot==0u&&lit<.5)col*=1.-float(ao)*.055;
 // Mist gathers low and far.
 float m=foggy*(.12+.88*smoothstep(4.,29.,z))*smoothstep(.42,1.02,w.y/540.+(n(w*.011+vec2(t*.16,-t*.03))-.5)*.6);
 if(slot!=3u)col=mix(col,mix(haze,sky,.25),floor(m*7.+bayer(p)*.9)/7.*.8);
 if(focus>=0&&int(z)/10!=focus)col=mix(col,haze,.62);
 return col;}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float z,tone;vec3 col=look(p,z,tone);
 // Water: a front face, and behind it a surface that mirrors what stands above it.
 if(water<539.){
  float zs=5.+((water-cam.y-C.y)/(p.y-C.y)-1.)/K; // the slice where this pixel's ray meets the surface
  float rip=floor((n(vec2(p.x*.05,p.y*.5+t*2.2))-.5)*5.);
  if(p.y>C.y&&zs<0.){vec2 q=p+vec2(rip*.5,0.);col=look(q,z,tone);float d=clamp((at(p,0.).y-water)/70.,0.,1.);col=mix(col,pool,.38+.42*floor(d*5.+bayer(p))/5.);if(at(p,0.).y-water<1.2)col=mix(pool,sky,.6);z=min(z,2.);}
  else if(p.y>C.y&&zs<30.&&z>zs){float zb,tb;float top=C.y+(water-cam.y-C.y)/(1.+(zs-5.)*K);float far=C.y+(water-cam.y-C.y)/(1.+24.*K);
   vec3 m=look(vec2(p.x+rip,far-(p.y-far)*3.2-2.),zb,tb);col=mix(m,pool,.42);
   float g=n(vec2(p.x*.09+t*.25,p.y*1.4))+.5*n(vec2(p.x*.31-t*.4,p.y*2.));if(g>1.0)col=mix(col,sky,.45);if(z-zs<1.4)col=mix(col,sky,.3);z=zs;}
 }
 // Lamps light what is near them and haze what is behind.
 for(int i=0;i<lamps;i++){vec4 l=lamp[i];vec2 d=p-l.xy;float dz=z-l.z;float r=length(vec3(d,dz*2.2))/l.w;if(r>=1.)continue;
  float a=(1.-r)*(1.-r)*lampP[i];float side=dz<-2.?.22:1.;a=floor(a*7.+bayer(p)*.8)/7.;
  col+=glow*a*side*(z>29.5?.16:tone>2.5?.85:tone<1.5?.2:.45);}
 // Rain in three depths, each hidden by anything nearer.
 if(rain>0.)for(int k=0;k<3;k++){float zr=float(k)*11.+1.;if(z<zr)continue;vec2 u=p+cam+par*(zr-5.)/24.;float cx=floor((u.x+u.y*.10)/2.);
  if(h(vec2(cx,float(k)+3.))>rain*.34)continue;float y=fract(u.y/420.-t*(.95-float(k)*.2)-h(vec2(cx,9.+float(k))));if(y>1.-.05+.011*float(k))col=mix(col,sky,.34-.08*float(k));}
 if(dust>0.)for(int k=0;k<3;k++){float zr=float(k)*9.+4.;if(z<zr)continue;vec2 u=p+cam*(1.-float(k)*.05)+vec2(t*(5.-float(k)),sin(t*.4+float(k))*4.-t*(k==1?-1.6:1.1));vec2 c=floor(u/34.);vec2 q=vec2(h(c+float(k)*7.),h(c+31.+float(k)))*30.+2.;
  vec2 e=floor(u-c*34.)-floor(q);if(e.x==0.&&e.y==0.&&h(c+77.)<dust)col=mix(col,sun,.55-.12*float(k));}
 if(focus>0){uint f=0u;ivec2 ig=ivec2(gl_FragCoord.xy);uint a=texelFetch(G,ig,0).a,b=texelFetch(G,min(ig+ivec2(1,0),ivec2(R)-1),0).a,c=texelFetch(G,min(ig+ivec2(0,1),ivec2(R)-1),0).a;if(a!=b||a!=c)col=edge;}
 o=vec4(col,1);}`;
