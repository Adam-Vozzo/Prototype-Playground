import { CanvasTexture, Vector4 } from 'three'

// A fixed three-channel abrasion mask. Separate channels hold exposed metal,
// rubber transfer and the edges of the primer. The shader reveals them from
// an absolute state, so a replay can seek in either direction.
function transfer() {
  const sheet=document.createElement('canvas')
  sheet.width=1536
  sheet.height=256
  const g=sheet.getContext('2d')!
  g.fillStyle='#000'
  g.fillRect(0,0,1536,256)
  g.globalCompositeOperation='lighter'
  let seed=0x41535452
  const rand=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  // Each swathe contains a soft smear, several torn streaks and a scattering
  // of thin paint chips. The last swathe curls around each rear corner.
  const swipe=(x:number,y:number,length:number,height:number,rake:number)=>{
    g.save()
    g.translate(x,y)
    g.transform(1,rake,0,1,0,0)
    g.scale(length,height)
    for(let i=0;i<12;i++) {
      g.fillStyle=i%2?'#000900':'#000502'
      g.beginPath()
      g.ellipse(.42+.17*rand(),(rand()-.5)*.42,.18+.31*rand(),.13+.29*rand(),0,0,Math.PI*2)
      g.fill()
    }
    for(let i=0;i<34;i++) {
      const u=rand()*.69,v=(rand()-.5)*.99
      const h=.01+.15*rand()**3
      const w=.032+Math.min(1-u,.042+.56*rand())
      const wave=(rand()-.5)*.184
      g.fillStyle=i%4===0?'#080c52':i%3===0?'#0b4a00':'#002008'
      g.beginPath()
      g.moveTo(u,v)
      g.lineTo(u+.21*w,v-h*.73)
      g.lineTo(u+w,v+wave)
      g.lineTo(u+.55*w,v+h*.6)
      g.fill()
    }
    for(let j=0;j<9;j++) {
      const u=.75*rand(),v=(rand()-.5)*.72,k=.12+.43*rand()
      const curve=(rand()-.5)*.14
      for(let i=0;i<14;i++){
        const t=i/14
        if(rand()<.28)continue
        g.fillStyle=i%2?'#c71326':'#8b1236'
        // Pull each chip to a point in the direction of travel. A ragged
        // edge survives texture filtering better than rows of square marks.
        const xp=u+t*k,yp=v+curve*t+(rand()-.5)*.028
        const dx=k*(.077+.046*rand()),dy=.013+.031*rand()
        g.beginPath()
        g.moveTo(xp,yp)
        g.lineTo(xp+.21*dx,yp+dy)
        g.lineTo(xp+dx,yp+.23*dy)
        g.lineTo(xp+.52*dx,yp-.09*dy)
        g.fill()
      }
    }
    for(let j=0;j<72;j++){
      g.fillStyle=rand()<.4?'#481c62':'#005f08'
      g.fillRect(rand()*.94,(rand()-.5)*1.29,.002+.022*rand(),.012+.033*rand())
    }
    g.restore()
  }
  swipe(21,165,302,52,-.032)
  swipe(42,97,184,35,.053)
  swipe(294,126,645,40,-.026)
  swipe(516,178,439,31,.017)
  swipe(748,107,371,62,-.048)
  swipe(1042,138,462,55,-.077)
  swipe(1195,174,260,36,-.026)
  swipe(1301,99,215,41,.073)
  const map=new CanvasTexture(sheet)
  map.anisotropy=4
  return map
}

export function abrasion() {
  const mask=transfer()
  const levels=new Vector4(0,0,0,0)
  return {
    mask,levels,
    setWear(left:number,right:number,nose:number){
      levels.x=Math.min(1,Math.max(0,left))
      levels.y=Math.min(1,Math.max(0,right))
      levels.z=Math.min(1,Math.max(0,nose))
    },
    dispose:()=>mask.dispose(),
  }
}

export function wearFragment(ibis:boolean) {
  return `
    float abraded=0.;
    float exposed=0.;
    float overspray=0.;
    float creaseDepth=0.;
    bool impacts=max(max(impactLevels.x,impactLevels.y),impactLevels.z)>.002;
    if (impacts) {
      float side=max(smoothstep(.69,.841,absCoat.x),
        smoothstep(1.75,2.13,pCoat.z)*smoothstep(.315,.789,absCoat.x));
      float nose=smoothstep(1.72,2.102,-pCoat.z);
      float rub=pCoat.x<0.?impactLevels.x:impactLevels.y;
      float health=smoothstep(.14,.965,dot(impactLevels.xyz,vec3(.46,.46,.82)));
      float corner=smoothstep(1.60,2.097,pCoat.z);
      float transfer=corner*(.19+.81*smoothstep(.16,.68,absCoat.x));
      float hit=clamp(max(max(side*rub,nose*impactLevels.z),transfer*(rub+.38*health))+
        .23*health*max(side,nose),0.,1.);
      float intensity=sqrt(hit);
      float reach=smoothstep(.092,.184,pCoat.y)*(1.-smoothstep(.596+.14*health,.766+.154*health,pCoat.y));
      float belt=(pCoat.z+2.23+corner*(.93-absCoat.x)*.63)/4.998;
      float across=.53+pCoat.x*.499;
      float high=1.-(.819-pCoat.y)/.778;
      vec2 scrapeUV=vec2(mix(belt,across,nose),high+.041*sign(pCoat.x)*(1.-nose));
      vec3 scuff=texture2D(bodyScuffs,clamp(scrapeUV,vec2(.002),vec2(.998))).rgb;
      // Several passes down a guardrail peel the paint right around the
      // corner. The damage grows from a narrow streak into a field of chips.
      vec2 torn=vec2(.059+abs(pCoat.x)*.68,.425+1.03*(pCoat.y-.41)-.153*pCoat.x);
      vec3 tear=texture2D(bodyScuffs,clamp(torn,vec2(.003),vec2(.997))).rgb;
      scuff=max(scuff,tear*corner*min(1.,hit+.18));
      float chips=clamp(scuff.b*2.67,0.,1.);
      overspray=smoothstep(.012,.35,scuff.g)*reach*intensity;
      exposed=smoothstep(.039,.346,scuff.r+scuff.b*.23)*reach*hit;
      abraded=max(max(exposed,overspray),chips*reach*hit);
      float pale=smoothstep(.24,.596,dot(diffuseColor.rgb,vec3(.299,.587,.114)));
      vec3 primer=mix(vec3(.259,.268,.247),vec3(.081,.091,.096),pale);
      vec3 steel=mix(vec3(.51,.551,.563),vec3(.152,.169,.179),pale);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.017,.018,.016),.98*overspray);
      diffuseColor.rgb=mix(diffuseColor.rgb,primer,.87*chips*reach*intensity);
      diffuseColor.rgb=mix(diffuseColor.rgb,steel,exposed);
      vinyl*=1.-abraded;
      // A shallow trough follows the contact line. Its slope bends reflected
      // lights without pulling the paint away from trim or opening seams.
      float beltY=.442+.017*sign(pCoat.x)*pCoat.z-.039*corner;
      float fold=1.-smoothstep(.011,.109,abs(pCoat.y-beltY));
      float dent=1.-smoothstep(.021,.479,abs(pCoat.z-.172));
      float stop=1.-smoothstep(.053,.261,abs(absCoat.x-.716));
      float rim=max(corner,nose)*stop;
      creaseDepth=-.029*hit*fold*(.174+.822*max(rim,dent));
      creaseDepth-=.0025*hit*(scuff.b+.49*scuff.r)*reach;
      diffuseColor.rgb*=1.-hit*fold*(.21+.43*rim);
      // Road film collects in the recess below the number plate. It stays
      // translucent over the paint and leaves the lettering untouched.
      float grimeBand=(1.-smoothstep(.26,.69,pCoat.y))*max(side,max(nose,corner));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.073,.049,.026),
        grimeBand*health*(.32+.54*tear.g));
    }
    // Higher-flow outlets darken the paint immediately above the lip.
    if (impactLevels.w>.0&&pCoat.z>1.91) {
      vec2 d=${ibis?'vec2(absCoat.x-.107,pCoat.y-.248)':'vec2(pCoat.x+.545,pCoat.y-.197)'};
      float heat=impactLevels.w*(1.-smoothstep(.062,.226,length(d*vec2(.81,1.))));
      diffuseColor.rgb*=1.-heat*vec3(.354,.376,.402);
      overspray=max(overspray,.41*heat);
    }
  `
}
