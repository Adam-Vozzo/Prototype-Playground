import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { spaSize } from './world';
import { reflectedLight } from './optics';
import type { Game } from './game';

export function baths(scene: T.Scene, oak: T.Texture, clock: { value: number }, sun: { value: number }) {
  const { w, h } = spaSize;
  const positions = { value: Array.from({ length: 4 }, () => new T.Vector2()) },
    count = { value: 0 };
  // Timber risers, a U bench and two broad treads down into the footwell.
  const boards: T.BoxGeometry[] = [];
  function box(x: number, y: number, width: number, height: number, z: number) {
    const depth = z + 17;
    boards.push(new T.BoxGeometry(width, height, depth).translate(x, y, z - depth / 2));
  }
  box(0, 0, w, h, -15);
  for (const side of [-1, 1]) {
    box(side * (w / 2 - 2), 0, 4, h, 2.35);
    box(0, side * (h / 2 - 2), w - 8, 4, 2.35);
    for (let i = 0; i < 4; i++) box(side * (w / 2 - 8 - i * 8), -2, 7.35, h - 12, -5.3);
  }
  for (let i = 0; i < 4; i++) box(0, h / 2 - 8 - i * 8, w - 73, 7.35, -5.3);
  for (let i = 0; i < 4; i++) box(0, -h / 2 + 8 + i * 8, w - 73, 7.35, i < 2 ? -4.5 : -9);
  // Raised timber backrests along the far bench.
  for (const side of [-1, 1])
    for (let j = 0; j < 4; j++) box(side * 49, h / 2 - 9 - j * 4.2, 40, 3.65, 1.8 - j * 1.45);
  const shell = mergeGeometries(boards);
  boards.forEach((b) => b.dispose());
  const plane = new T.PlaneGeometry(w - 8, h - 8);
  const vertexShader = `
 varying vec3 q;
 void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`;
  const common = `
 varying vec3 q;
 uniform float clock,sun,ready;
 uniform vec2 halfSpan;
 ${reflectedLight}
 vec2 swell(vec2 p){
  return vec2(sin(p.x*.16+clock*1.83)+cos(p.y*.23-clock),sin(dot(p,vec2(.11,.14))-clock*1.7));
 }`;
  const groups: T.Group[] = [];
  function create() {
    const group = new T.Group();
    const uniforms = {
      oak: { value: oak },
      clock,
      sun,
      ready: { value: 1 },
      halfSpan: { value: new T.Vector2(w / 2, h / 2) },
    };
    const cedar = new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader:
        common +
        `
  uniform sampler2D oak;
  void main(){
    vec2 p=q.xy;
    vec2 edge=halfSpan-abs(p);
    float d=min(edge.x,edge.y);
    float depth=clamp(-q.z/15.,0.,1.);
    vec2 n=swell(p);
    vec2 uv=p+depth*.64*n;
    if(edge.x<36.)uv=uv.yx;
    vec3 wood=texture2D(oak,uv/260.).rgb;
    float joint=abs(fract((uv.y+1.)/10.)-.5);
    float bottom=step(.98,depth);
    vec3 col=pow(wood,vec3(1.06,1.26,1.44))*vec3(1.45,1.32,1.);
    col*=1.-.52*bottom*smoothstep(.42,.5,joint);
    float groove=abs(fract((min(edge.x,edge.y)-4.)/8.)-.5);
    col*=1.-.65*(1.-bottom)*smoothstep(.38,.49,groove);
    col*=.84+.16*cos(floor((bottom>.5?uv.y:d)/9.)*35.);
    col*=1.-.7*step(35.5,d)*(1.-bottom);
    if(q.z<-6.&&q.z>-14.)col*=.64;
    col*=.43+.57*smoothstep(0.,8.,d-4.);
    col*=1.-bottom*.69*(1.-smoothstep(0.,11.,d-36.));
    col=mix(col,col*vec3(.28,.71,.83)+vec3(.008,.115,.155),depth*.86);
    float caustic=reflectionField(p*3.2+n*2.,clock,.38);
    col+=vec3(.75,1.,.83)*caustic*(.11+.32*depth);
    col*=.52+.48*sun;
    if(d<4.01)col=vec3(.25,.135,.057)*(.7+wood.r)+vec3(.54,.36,.14)*exp(-abs(d-1.)*1.8);
    if(q.z<2.&&d<4.1)col*=.33;
    if(q.z>-3.&&d>4.2){
      col=wood*vec3(.9,.75,.66)*(.35+.65*sun);
      col*=.7+.3*smoothstep(.0,.22,abs(fract((q.y+1.)/4.2)-.5));
    }
    float line=exp(-abs(d-36.)*.29)*bottom;
    col+=ready*vec3(.06,.33,.31)*line;
    vec2 led=abs(abs(q.xy)-vec2(51.,38.));
    float lamp=length(vec2(max(0.,led.x-12.),led.y));
    col+=ready*vec3(1.,.72,.35)*(.72*exp(-lamp*.28)+1.5*exp(-lamp*1.55));
    gl_FragColor=vec4(col,1.);
  }`,
    });
    const water = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader,
      fragmentShader:
        common +
        `
  void main(){
   vec2 p=q.xy;
   vec2 n=swell(p);
   vec2 edge=halfSpan-abs(p)-4.;
   float d=min(edge.x,edge.y);
   float gloss=pow(max(0.,cos(dot(n,vec2(.72,.93))+.06*p.x-.032*p.y)),19.);
   float jet=0.;
   for(int i=0;i<4;i++){
    vec2 source=vec2(i<2?-74.:74.,mod(float(i),2.)*71.-35.);
    float r=length(p-source+n*.67);
    float phase=fract(clock*.63+float(i)*.31);
    jet+=exp(-r*.075)*(.4+.6*cos(r*1.07-clock*5.))+exp(-abs(r-phase*27.)*1.4)*(1.-phase);
   }
   float edgeLight=exp(-abs(d-1.2+n.x*.28)*1.8);
   float highlight=gloss*.2+edgeLight*.52+ready*jet*.45;
   vec3 water=mix(vec3(.025,.16,.16),vec3(.015,.45,.49),ready);
   gl_FragColor=vec4(mix(water,vec3(.87,1.,.96),min(1.,highlight*1.8)),min(.95,.2+highlight));
  }`,
    });
    const surface = new T.Mesh(plane, water);
    surface.position.z = -2;
    group.add(new T.Mesh(shell, cedar), surface);
    scene.add(group);
    groups.push(group);
    return group;
  }
  return {
    positions,
    count,
    update(game: Game) {
      let i = 0;
      for (const s of game.sites) {
        if (
          s.kind !== 'cache' ||
          Math.abs(s.x - game.bot.x) > 465 ||
          Math.abs(s.y - game.bot.y) > game.h / 2 + 140
        )
          continue;
        if (i >= positions.value.length) break;
        positions.value[i].set(s.x, s.y);
        const g = groups[i++] ?? create();
        g.position.set(s.x, -s.y, 0);
        for (const child of g.children)
          (child as T.Mesh<T.BufferGeometry, T.ShaderMaterial>).material.uniforms.ready.value =
            game.claimed.has(s.id) ? 0 : 1;
      }
      count.value = i;
      groups.forEach((g, k) => (g.visible = k < i));
    },
    dispose() {
      for (const g of groups)
        for (const m of g.children) (m as T.Mesh<T.BufferGeometry, T.ShaderMaterial>).material.dispose();
      shell.dispose();
      plane.dispose();
    },
  };
}
