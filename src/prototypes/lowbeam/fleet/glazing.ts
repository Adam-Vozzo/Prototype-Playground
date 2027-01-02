import { shapes } from './dimensions';

const openings=shapes.map(s=>`vec4(${s.w-.1},${s.height},${s.brow},${s.crown})`);

// Near windows remain in the opaque fleet draw. Trace one transmitted ray
// through the laminate, then depth-test the cabin in metres. The same headrest
// appears through adjacent panes, including the narrow estate quarter lights.
export const glazing=/* glsl */ `
  const vec4 opening[${openings.length}]=vec4[${openings.length}](${openings.join(',')});
  struct Interior {float depth; vec3 colour;};

  // Slab intersection with a rolled edge on the cushion. Local z is the
  // depth through the frame. Side views see its thickness and the seam.
  void pad(vec3 origin,vec3 ray,vec3 halfSize,float radius,vec3 cloth,inout Interior hit){
    vec3 inv=mix(vec3(-1.),vec3(1.),step(vec3(0.),ray))/max(abs(ray),vec3(.0001));
    vec3 a=(-halfSize-origin)*inv,b=(halfSize-origin)*inv;
    vec3 lo=min(a,b),hi=max(a,b);
    float t=max(max(lo.x,lo.y),lo.z);
    float exitT=min(hit.depth,min(min(hi.x,hi.y),hi.z));
    if(t<=0.||t>=exitT)return;
    // Refine the slab hit on the rolled cushion edge. A changing tangent
    // lets a glancing ray cross from a flat face onto the curved corner.
    vec3 core=halfSize-radius;
    vec3 q=origin+t*ray;
    vec3 bevel=q-clamp(q,-core,core);
    for(int i=0;i<3;i++){
      float dist=length(bevel);
      if(dist<radius+.00016)break;
      float approach=-dot(bevel,ray);
      if(approach<=0.)return;
      t+=(dist-radius)*dist/approach;
      if(t>=exitT)return;
      q=origin+t*ray;
      bevel=q-clamp(q,-core,core);
    }
    if(length(bevel)>radius+.001)return;
    vec3 norm=normalize(bevel);
    float rim=sq(1.-sat(-dot(norm,ray)));
    float light=.42+.38*max(norm.y,0.)+.34*abs(norm.x)+.74*rim;
    float stitch=ridge(abs(q.x)-halfSize.x*.74,.005)*abs(norm.z);
    light+=stitch*.27+.25*ridge(norm.y-.71,.21);
    hit.colour=cloth*light;
    hit.depth=t;
  }
  void seat(vec3 p,vec3 ray,vec3 cloth,inout Interior hit){
    vec3 back=p+vec3(0.,.365,0.);
    back.z-=p.y*.181;
    pad(back,ray-vec3(0.,0.,ray.y*.181),vec3(.228,.269,.078),.062,cloth,hit);
    pad(p,ray,vec3(.126,.072,.062),.048,cloth*1.12,hit);
    pad(p+vec3(0.,.082,0.),ray,vec3(.074,.039,.013),.009,cloth*.8,hit);
  }
  void silhouette(vec3 p,vec3 ray,vec3 radii,inout Interior hit){
    vec3 q=p/radii,d=ray/radii;
    float inv=1./dot(d,d);
    float t=-dot(q,d)*inv;
    vec3 close=q+d*t;
    float edge=1.-dot(close,close);
    if(edge<0.)return;
    float dist=t-sqrt(edge*inv);
    if(dist>0.&&dist<hit.depth){
      hit.depth=dist;
      hit.colour=vec3(.0026,.0037,.0058)*(1.+.84*sq(1.-edge));
    }
  }
  vec3 cabin(vec3 p,vec3 ray,vec3 rest,vec3 light,bool parked) {
    int model=int(vModel.y+.5);
    vec4 frame=opening[model];
    float belt=fit[model].w;
    if(rest.x<.01)return vec3(.004,.007,.009); // courier partition
    // Far glass admits the cool city behind the car. Clip the view to
    // the opening behind the seats, including its sill and B post.
    float tx=(frame.x-sign(ray.x)*p.x)/max(.001,abs(ray.x));
    float tz=abs((ray.z>0.?frame.w+.21:frame.z-.22)-p.z)/max(.001,abs(ray.z));
    float farPane=max(.03,min(tx,tz));
    vec3 end=p+ray*farPane;
    float window=smoothstep(belt,belt+.07,end.y)*(1.-smoothstep(frame.y-.14,frame.y-.076,end.y));
    if(tx<tz) {
      float post=model==0?.475:model==4?-.60:.11;
      if(model!=5)window*=smoothstep(.04,.07,abs(end.z-post));
      if(model==3)window*=smoothstep(.04,.07,abs(end.z-1.06));
      if(model==4)window*=1.-smoothstep(-.71,-.62,end.z);
    } else if(model>=4&&ray.z>0.)window=0.;
    vec3 cabinLight=vec3(.55,.69,.81)+min(light,vec3(.56))*.23;
    vec3 dark=vec3(.006,.007,.009)*cabinLight;
    vec3 street=min(vec3(.16),sky(ray,.21))*.36+vec3(.011,.018,.024);
    if(parked)street+=bayLines(p,ray,.114)*.24;
    Interior hit=Interior(farPane+.16,mix(dark,street,window));
    vec3 cloth=vec3(.018,.019,.022)*cabinLight;
    if(model<4) {
      vec3 bench=p-vec3(0.,rest.y-.303,rest.z+.98);
      pad(bench,ray,vec3(.665,.21,.115),.084,cloth*.75,hit);
      vec3 rear=vec3(0.,rest.y-.069,rest.z+1.011);
      pad(p-rear-vec3(rest.x,0.,0.),ray,vec3(.13,.076,.06),.039,cloth,hit);
      pad(p-rear+vec3(rest.x,0.,0.),ray,vec3(.13,.076,.06),.039,cloth,hit);
    }
    seat(p-rest,ray,cloth,hit);
    seat(p-rest*vec3(-1.,1.,1.),ray,cloth,hit);
    if(!parked){
      vec3 driver=p-rest+vec3(.018,-.051,.179);
      silhouette(driver,ray,vec3(.092,.119,.104),hit);
      silhouette(driver+vec3(0.,.132,-.008),ray,vec3(.065,.094,.071),hit);
      silhouette(driver+vec3(0.,.308,-.015),ray,vec3(.211,.161,.119),hit);
    }
    // Dash roll, driver's binnacle, inclined steering rim and centre pad.
    vec3 dash=vec3(0.,belt-.106,rest.z-.893);
    pad(p-dash,ray,vec3(frame.x-.026,.106,.225),.061,cloth*.84,hit);
    pad(p-dash-vec3(rest.x,.092,.143),ray,vec3(.177,.079,.132),.063,cloth*.70,hit);
    vec3 wheel=p-vec3(rest.x,belt-.027,rest.z-.554);
    float denom=ray.z+.37*ray.y;
    if(abs(denom)>.004) {
      float t=-(wheel.z+.37*wheel.y)/denom;
      vec2 q=(wheel.xy+t*ray.xy)*vec2(1.,1.065);
      float r=length(q);
      if(t>.0&&t<hit.depth&&r<.184) {
        float rim=ridge(r-.165,.019);
        float spokes=1.-smoothstep(.014,.026,min(abs(q.y+.025),abs(q.x)+max(0.,q.y)));
        float padMask=1.-smoothstep(.063,.081,r);
        hit.colour=mix(hit.colour,cloth*(.26+.64*rim),max(rim,max(spokes,padMask)));
        if(max(rim,max(spokes,padMask))>.5)hit.depth=t;
      }
    }
    pad(p-vec3(0.,frame.y-.164,frame.z+.044),ray,vec3(.122,.039,.027),.019,cloth*.54,hit);
    pad(p-vec3(0.,frame.y-.104,frame.z+.04),ray,vec3(.011,.049,.012),.006,cloth*.64,hit);
    return hit.colour;
  }

  vec3 windowGlass(vec3 p,vec3 n,vec3 eye,vec3 rest,vec2 uv,float sheen,vec3 light,vec3 reflection) {
    vec3 r=reflect(-eye,n);
    if(sheen>1.25) {
      vec3 mirror=sky(r,.13);
      if(vState.y<0.)mirror+=bayLines(p,r,.09);
      return .68*mirror+reflection;
    }
    float nv=sat(dot(eye,n));
    // A parallel sheet displaces the ray and preserves its direction.
    vec3 through=refract(-eye,n,.665);
    vec3 start=p+through*(.005/max(.5,-dot(through,n)));
    vec3 inside=cabin(start,-eye,rest,light,vState.y<0.);
    vec2 border=min(uv,1.-uv)*vec2(abs(n.z)>.44?1.43:.82,.49);
    float edge=min(border.x,border.y);
    float aa=max(.00035,fwidth(edge));
    float seal=1.-smoothstep(.006-aa,.012+aa,edge);
    float dots=length(fract(uv*vec2(204.,77.))-.5);
    float frit=(1.-smoothstep(.010,.029,edge))*(1.-smoothstep(.18,.37,dots));
    seal=max(seal,frit*(1.-smoothstep(.0011,.0037,aa)));
    float shade=(1.-smoothstep(.02,.24,uv.y))*smoothstep(.47,.72,-n.z);
    vec3 tint=vec3(.72,.87,.91)*(1.-vec3(.58,.32,.24)*shade);
    float transmit=(1.-fifth(1.-nv))*(1.-.79*seal);
    float wire=ridge(ribs(uv.y*14.),.061)*smoothstep(.57,.81,n.z);
    wire*=1.-smoothstep(.12,.64,fwidth(uv.y)*14.);
    vec3 laminate=sky(normalize(r+n*.008),.173)*.012*(1.-seal);
    return inside*tint*transmit+reflection*(.91-.46*seal)+laminate+wire*vec3(.006,.0028,.0011);
  }
`;
