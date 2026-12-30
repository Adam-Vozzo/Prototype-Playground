import * as T from 'three';
import { dreams } from './dreams';
import type { Flock } from './flock';
import { Fold } from './fold';
import { mesh } from './shapes';
import { furniture } from './furniture';

const skyShader = `
  varying vec3 dir;
  uniform float t,channel;
  uniform vec3 dusk,noon;
  float hash(vec2 p){ return fract(sin(dot(p,vec2(71.4,89.7)))*4371.34); }
  void main(){
    vec3 n=normalize(dir);
    vec2 p=vec2(atan(n.x,-n.z),asin(n.y));
    float h=.5+.5*sin(3.*n.y+.6*sin(p.x*3.+t*.25));
    vec3 col=mix(noon,dusk,h);
    if(channel==3.){
      col+=.087*step(.45,fract(p.y*13.+.3*sin(5.*p.x)));}
    if(channel==4.){
      col+=.15*pow(abs(sin(p.y*9.+n.x*3.+t*.32)),12.);
    }
    vec2 cell=p*vec2(29.,28.);
    float r=hash(floor(cell));
    vec2 dotP=abs(fract(cell)-.5);
    float a=min(dotP.x*6.+dotP.y,dotP.y*6.+dotP.x);
    if(r>.81)col+=1.-smoothstep(.02,.18+.1*sin(t*2.+41.*r),a);
    if(channel==7.)col+=vec3(.19,.05,.27)*step(.85,fract((p.y+p.x*.25)*28.-t*.4));
    gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
  }`;

const carpet = `
  varying vec2 p;
  varying vec3 pos;
  uniform float t,channel,extent,radius,fracture,echoAge;
  uniform vec2 leader,tv,rival,echo;
  uniform vec3 fogTint;
  uniform bool live;
  float stripe(float d,float w){float aa=clamp(fwidth(d)*.55,.008,.18);return 1.-smoothstep(w-aa,w+aa,abs(d));}
  float line(float x,float pitch,float w){return stripe((fract(x/pitch+.5)-.5)*pitch,w);}
  vec3 dye(float a){return .58+.42*cos(a+vec3(0.,-2.094,2.094));}
  void main(){
    float x=p.x,z=p.y;
    float side=abs(x);
    float edge=min(extent-side,27.-abs(z));
    float d=distance(pos,cameraPosition);
    if(!gl_FrontFacing && d<9.5)discard;
    vec3 ink=vec3(.082,.037,.196);
    vec3 col=ink;
    float tile=mod(floor(x)+floor(z),2.);
    if(channel==3.){
      // Endless ruled stationery, carbon ink and tractor-feed holes.
      col=mix(vec3(1.,.873,.63),vec3(.55,.942,.86),step(0.,x)*.9);
      col=mix(col,vec3(.12,.47,.68),.58*line(z,1.33,.023));
      col=mix(col,vec3(.91,.13,.2),stripe(side-5.,.065));
      col=mix(col,ink,stripe(length(vec2(side-6.,mod(z,2.)-1.)),.21));
      float entry=abs(mod(z,4.)-2.);
      if(side>8. && side<19. && fract(x*.74)>.28 && entry<1.1+sin(x*11.)*.42) col*=.45;
      float check=length(vec2(abs(x)-2.3,mod(z+3.,6.)-3.));
      col=mix(col,vec3(.92,.18,.2),stripe(check-1.,.067));
      if(check<.85)col=mix(col,vec3(.92,.18,.2),stripe(abs(x)-2.3-abs(mod(z+3.,6.)-3.)*.7+.21,.093));
    }
    if(channel==4.){
      col=mix(vec3(.02,.533,.81),vec3(.07,.815,.87),.38+.28*tile+.3*sin(15.*floor(z)+floor(x)*73.));
      col=mix(col,vec3(.77,1.,.98),.8*max(line(x,1.,.025),line(z,1.,.025)));
      if(line(x,6.,.15)>.5)col=vec3(.035,.21,.42);
      if(line(x+3.,6.,.098)>.5)col=mix(vec3(1.,.24,.23),vec3(1.),tile);
      float ripple=sin(x*1.7+cos(z*2.+t))+sin(z*1.94+sin(x*2.1-t)+t*.83);
      col+=.24*pow(abs(ripple)*.5,6.);
    }
    if(channel==5.){
      float lane=floor(x*1.5);
      col=dye(lane*.43+t*.42)*(.67+.2*step(.5,fract(z*.5)));
      col=mix(col,vec3(1.),.45*line(x,2./3.,.024));
      if(abs(side-4.5)<1.4){
        col=mix(vec3(.24,.04,.46),vec3(1.,.97,.27),line(z-.74*abs(side-4.5)+t*5.,2.25,.39));
      }
      col+=.25*line(z+t*2.,4.,.066);
      if(side<.13)col=vec3(1.);
    }
    if(channel==6.){
      vec2 q=cos(p*1.07);
      float tuft=q.x*q.y;
      col=mix(vec3(.37,.16,.55),vec3(.996,.48,.62),.53+.47*tuft);
      col+=.045*sin(x*51.)*sin(z*57.);
      if(abs(tuft)<.046 && fract((x+z)*3.)<.55)col=vec3(1.,.84,.60);
      if(tuft<-.947) col=vec3(1.,.73,.23);
      if(tuft>.968) col=vec3(1.,.92,.81);
    }
    if(channel==7.){
      vec2 q=p+.39*vec2(cos(z*.83+t),sin(x*.42-t*.65));
      float board=mod(floor(q.x*.63)+floor(q.y*.63),2.);
      col=mix(ink,vec3(.86,.84,.97),board);
      float wave=abs(side-5.5-1.42*sin(z*.38+t*.73));
      if(wave<1.12)col=dye(floor(wave*6.)+t*.7+fracture*6.);
      if(side<1.8)col=mix(vec3(.24,.09,.41),vec3(.64,.075,.48),board);
      // Old channels bleed through the static as the tube winds up.
      if(fracture>.22 && fracture<.47) {
        col=mix(col,vec3(.03,.86,1.),.32);
        col+=.42*max(line(x,1.,.022),line(z,1.,.022));
      }else if(fracture>=.47 && fracture<.72) {
        col=mix(col,dye(floor(x*1.5)+t*.3),.44);
        col+=.4*line(z-.69*abs(x)+t*3.,2.6,.115);
      }else if(fracture>=.72){
        col=mix(col,vec3(.99,.46,.68),.32);
        col+=.37*line(x+z,3.,.075);
      }
    }
    if(edge<.24)col=vec3(1.,.946,.417);
    else if(edge<.53)col=ink;
    vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
    float sun=dot(n,normalize(vec3(-.38,.8,.42)));
    col*=.8+.22*sun;
    float rd=length(p-leader);
    float td=length(p-tv);
    col=mix(col,ink,.45*(1.-smoothstep(1.68,3.65,td)));
    if(live)col=mix(col,vec3(.786,1.,.1),stripe(td-3.22,.085));
    if(radius>.0){
      col=mix(col,vec3(.99,1.,.24),stripe(rd-radius,.082));
      col+=.3*vec3(.55,1.,.98)*stripe(rd-radius*fract(t*1.27),.054);
    }
    if(channel==7.)col=mix(col,vec3(1.,.13,.95),stripe(length(p-rival)-2.9,.1));
    if(echoAge<.44)col+=.7*stripe(length(p-echo)-echoAge*8.,.073);
    col=mix(col,fogTint,smoothstep(13.,56.,d)*.84);
    gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
  }`;

export function sheet(scene: T.Scene, fold: Fold) {
  const dream = Math.min(7, fold.dream),
    level = dreams[fold.dream],
    extent = level.width!;
  const tint = (hex: number) => new T.Color(hex).convertLinearToSRGB();
  const u = {
    channel: { value: dream },
    t: { value: 0 },
    extent: { value: extent },
    fogTint: { value: tint(level.fog) },
    dusk: { value: tint([0x40968e, 0x1d95ef, 0x110834, 0x703d96, 0x0e0729][dream - 3]) },
    noon: { value: tint([0xffba68, 0xffb9bd, 0x7629ae, 0xffb68c, 0xf71185][dream - 3]) },
    leader: { value: new T.Vector2() },
    tv: { value: new T.Vector2() },
    rival: { value: new T.Vector2() },
    echo: { value: new T.Vector2() },
    echoAge: { value: 9 },
    radius: { value: 0 },
    live: { value: false },
    fracture: { value: 0 },
  };
  const sky = mesh(
    scene,
    new T.SphereGeometry(140, 42, 26),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 dir; void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: skyShader,
    }),
  );
  sky.renderOrder = -5;
  const grid = new T.PlaneGeometry(extent * 2 + 1, 55, Math.ceil(extent * 4), 128).rotateX(-Math.PI / 2);
  const vertices = grid.getAttribute('position'),
    original = vertices.clone();
  grid.setAttribute('rest', original);
  const floor = mesh(
    scene,
    grid,
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      vertexShader: `
    attribute vec3 rest; varying vec2 p; varying vec3 pos;
    void main(){p=rest.xz;pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: carpet,
    }),
  );
  floor.frustumCulled = false;
  const decorate = furniture(scene, fold),
    point = new T.Vector3();
  let echo: Flock['echo'] = null;
  return (game: Flock, camera: T.Camera, dt: number) => {
    sky.position.copy(camera.position);
    const { player, tv, rival } = game;
    u.t.value = fold.t;
    u.fracture.value = fold.flip;
    u.leader.value.set(player.x, player.z);
    u.tv.value.set(tv.x, tv.z);
    if (rival) u.rival.value.set(rival.x, rival.z);
    u.live.value = game.inRange;
    u.radius.value = game.radius;
    if (game.echo && game.echo !== echo) {
      echo = game.echo;
      u.echo.value.set(echo.x, echo.z);
      u.echoAge.value = 0;
    }
    u.echoAge.value += dt;
    for (let i = 0; i < vertices.count; i++) {
      fold.sample(original.getX(i), original.getZ(i), point);
      vertices.setXYZ(i, point.x, point.y, point.z);
    }
    vertices.needsUpdate = true;
    decorate(game, camera);
  };
}
