// A small ink drawing evaluated in the head's bind space. Both lash edges
// travel to the same curve as the upper lid drops. The iris slides behind
// that opening without scaling when the eye blinks.
export const eyes=/* glsl */`
uniform vec3 gaze;
float edge(float d,float a){return smoothstep(-a,a,d);}
vec3 eyeInk(vec3 base,vec2 point,vec3 view){
 float x=abs(point.x),y=point.y;
 vec2 q=vec2(x,y);
 float aa=max(.14,.53*length(fwidth(point)));
 float t=(x-12.0)/40.0, u=clamp(t,0.,1.);
 float warp=4.*u*(1.-u),height=mix(-4.1,4.4,t);
 float lid=height-3.68*warp;
 float ceiling=height+pow(warp,.82)*6.45;
 float close=height-.8-1.68*warp;
 float upper=mix(ceiling,close,gaze.z),lower=mix(lid,close,gaze.z);
 float corner=edge(min(t,1.-t)*40.,aa);
 float sd=min(y-lower,upper-y);
 vec3 cocoa=vec3(.021,.009,.016);
 vec3 white=mix(vec3(.91,.78,.63),vec3(.50,.36,.32),1.-edge(upper-y-3.9,aa));
 vec2 d=q-vec2(31.1+gaze.x*sign(point.x),1.25+gaze.y);
 float rad=length(d*vec2(1.,.89));
 vec3 iris=mix(vec3(.35,.246,.096),vec3(.053,.041,.022),smoothstep(-6.,2.,d.y));
 iris+=vec3(.20,.165,.081)*edge(d.x+1.,aa)*(1.-edge(d.y+2.,aa));
 iris=mix(iris,cocoa,edge(rad-7.21,aa));
 iris=mix(cocoa,iris,edge(length(d*vec2(1.,.82))-1.86,aa));
 vec3 globe=mix(iris,white,edge(rad-8.35,aa));
 vec2 shine=d+vec2(5.8*sign(point.x),.9)+view.xy*.85;
 globe=mix(globe,vec3(1.46,1.32,1.1),1.-edge(length(shine)-1.1,aa));
 globe+=vec3(.56,.48,.4)*(1.-edge(length(shine-vec2(9.1,-2.3))-.68,aa));
 float open=corner*edge(sd,aa)*smoothstep(0.,.16,1.-gaze.z);
 base=mix(base,globe,open);
 float line=1.-edge(abs(y-lower)-(.22+.52*u),aa);
 base=mix(base,cocoa,line*edge(t-.04,.035)*corner);
 // The comma on the outside turns slightly upwards. The pair of short
 // tapered hairs and the lower lid stay attached through a blink.
 float wing=clamp((x-50.)*.1,0.,1.);
 float high=upper+7.25*wing+1.3*wing*wing;
 float thickness=(.41+3.48*smoothstep(-.08,.72,t)+.91*warp)*(1.-wing);
 float kohl=1.-edge(abs(y-high-.47*thickness)-thickness*.71,aa);
 float alpha=edge(x-9.,aa)*(1.-edge(x-60.,aa))*kohl;
 for(int k=0;k<2;k++){
   float a=float(k);
   float s=(x-41.-7.*a)/(6.+a);
   float yy=mix(6.9+a*.96+4.8*s,1.+a*1.25+6.1*s,gaze.z);
   alpha=max(alpha,(1.-edge(abs(y-yy)-.79*(1.-s),aa))*edge(min(s,1.-s)*7.,aa));
   float h=(x-39.-6.*a)/4.;
   yy=mix(-.96+a*1.52,0.+a*1.7,gaze.z)-h*1.88;
   alpha=max(alpha,(1.-edge(abs(y-yy)-.49*(1.-h),aa))*edge(min(h,1.-h)*4.,aa));
 }
 return mix(base,vec3(.012,.006,.011),clamp(alpha,0.,1.));
}
`;
