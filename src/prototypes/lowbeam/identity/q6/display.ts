import * as T from 'three';
import {hingeState} from '../flip.ts';
import {createQ6,LCD} from './index.ts';

// The phone is a small independent product shot in the existing context.
// Only its transparent region gets multisampling. A stationary handset
// reuses the last resolve, even while traffic continues behind the menu.
export function displayPhone(renderer:T.WebGLRenderer,host:HTMLElement){
 const controller=new AbortController(),{signal}=controller;
 const model=createQ6(false),scene=new T.Scene(),eye=new T.PerspectiveCamera(25,1,20,620);
 const film=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2);
 scene.add(model.root);eye.position.z=310;
 const picture=new T.WebGLRenderTarget(1,1,{samples:4,depthBuffer:true,stencilBuffer:false});
 picture.texture.name='Kogane · instrument hold';
 const region=new T.Vector2(),step=new T.Vector2();
 const copy=new T.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:false,uniforms:{picture:{value:picture.texture},region:{value:region},unit:{value:step}},
  vertexShader:`
    varying vec2 v;uniform vec2 region;
    void main(){
      v=uv;
      gl_Position=vec4(2.*(region.x+uv.x*region.y)-1.,2.*uv.y-1.,0.,1.);
    }`,
  fragmentShader:`
    varying vec2 v;uniform sampler2D picture;uniform vec2 unit;
    void main(){
      vec4 image=texture2D(picture,v);
      float shadow=0.;
      if(image.a<.999){
       vec2 s=v+unit*vec2(7.,11.);
       for(int i=0;i<8;i++){
        float n=float(i)*2.39996;
        shadow+=texture2D(picture,s+unit*vec2(cos(n),sin(n))*(3.+float(i)*1.8)).a;
       }
      }
      float a=image.a+.042*shadow*(1.-image.a);
      if(a<.001)discard;
      gl_FragColor=vec4(image.rgb/max(.0001,a),a);
      #include <colorspace_fragment>
    }`
 });
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),copy);
 quad.frustumCulled=false;film.add(quad);
 const oldColour=new T.Color(),q=new T.Vector3(),toLens=new T.Vector3();
 const pixels=new T.Matrix4(),proj=new T.Matrix4(),plane=new T.Matrix4(),surface=new T.Matrix4();
 let installed:HTMLElement|undefined,lid:HTMLElement,pad:HTMLElement,back:HTMLElement;
 let width=0,left=0,top=0,portW=0,portH=0,lcdH=0,startX=0,cache='',invalid=true;
 let hot=-1,down=-1,press=-1,hitAt=-1000,upAt=-1000,redraw=true,animating=false;
 const observer=new ResizeObserver(()=>{invalid=true;redraw=true;});
 observer.observe(host);
 const stop=()=>{
  down=-1;hot=-1;upAt=performance.now();redraw=true;
 };
 function which(e:Event){return Number((e.target as Element)?.closest<HTMLElement>('[data-contact]')?.dataset.contact)||-1;}
 host.addEventListener('pointerover',e=>{const id=which(e);if(id!==hot){hot=id;redraw=true;}},{signal});
 host.addEventListener('pointerleave',stop,{signal});
 host.addEventListener('pointerdown',e=>{
  if((down=which(e))<0)return;
  press=down;hitAt=performance.now();redraw=true;
 },{capture:true,signal});
 host.addEventListener('pointerup',()=>{if(down>0){down=-1;upAt=performance.now();redraw=true;}},{signal});
 host.addEventListener('pointercancel',stop,{signal});
 host.addEventListener('lb-contact',()=>{redraw=true;},{signal});
 function fit(phone:HTMLElement){
  if(installed!==phone){
   if(installed)observer.unobserve(installed);
   observer.observe(phone);installed=phone;
   lid=phone.querySelector<HTMLElement>('.lb-lid')!;
   pad=phone.querySelector<HTMLElement>('.lb-hand')!;
   back=phone.querySelector<HTMLElement>('.lb-exterior')!;
   hot=press=down=-1;cache='';
  }
  const box=phone.getBoundingClientRect(),frame=host.getBoundingClientRect();
  portW=frame.width;portH=frame.height;
  width=box.width;left=box.left-frame.left;top=box.top-frame.top;
  lcdH=parseFloat(getComputedStyle(lid).height);
  invalid=false;
  if(width<1||portW<1||portH<1)return;
  const k=width/50,f=k*eye.position.z;
  const cx=left+width*.5,cy=top+width*1.04;
  // Crop only horizontally, retaining room for the tip during the swing.
  startX=Math.max(0,Math.floor(left-width*.63));
  const wide=Math.min(portW-startX,Math.ceil(left+width*2.04)-startX);
  const ratio=Math.min(2,Math.max(1,renderer.domElement.height/portH),Math.sqrt(1850000/(wide*portH)));
  picture.setSize(Math.max(2,Math.round(wide*ratio)),Math.max(2,Math.round(portH*ratio)));
  region.set(startX/portW,wide/portW);step.set(1/wide,1/portH);
  eye.fov=2*Math.atan(portH/(2*f))*180/Math.PI;
  eye.setViewOffset(portW,portH,startX+portW*.5-cx,portH*.5-cy,wide,portH);
  // The same pinhole projection expressed in CSS pixels. The carrier div
  // has no perspective of its own. Its local origin is the glass top left.
  pixels.makeScale(k,-k,k);
  pixels.elements[11]=-k/f;
  pixels.premultiply(proj.makeTranslation(width/2,width*1.04,0));
 }
 function project(el:HTMLElement,part:T.Mesh,x:number,y:number,z:number,rear=false){
   const s=50/width;
   plane.makeScale(s,rear?s:-s,rear?-s:s).setPosition(x,y,z);
   surface.multiplyMatrices(pixels,part.matrixWorld).multiply(plane);
   // Keep all depth in the WebGL assembly. Flatten the final projected
   // hit plane so it cannot intersect other controls or browser overlays.
   const a=surface.elements;
   a[2]=a[6]=a[14]=0;a[8]=a[9]=a[11]=0;a[10]=1;
   const css='matrix3d('+a.join(',')+')';
   if(rear)el.style.setProperty('--q6-face',css);
   el.style.transform=css;
 }
 function pose(open:number,drop:number,depth:number){
   const compact=portH<592||portW<=portH;
   const aim=Math.min(1,Math.max(0,open)),middle=4*aim*(1-aim);
   const fit=Math.min(.906,(portH-top-4)/(width*2.13));
   const scale=fit+(1-fit)*aim-.108*middle;
   const foldedY=(portH-top)*.5-.755*width*fit;
   const roomForCar=(installed?.dataset.app==='tune'||installed?.dataset.app==='home')&&portW<=portH;
   const liftedY=roomForCar?1.78*width:Math.min(1.78*width,portH/2-top+.883*width);
   const hinge=foldedY+(liftedY-foldedY)*aim+drop*(portH+width);
   model.root.position.set(-1.5*middle,(width*1.04-hinge)*50/width,-31*middle-5*(1-aim));
   model.root.scale.setScalar(scale);
   model.root.rotation.set(.035-aim*(compact?.122:.164)-.1*middle,
    .29+middle*.153-aim*(compact?.206:.078),
    .126+middle*.037-aim*(compact?.09:.052),'ZYX');
   model.pose(open);model.press(hot,press,depth);model.root.updateMatrixWorld(true);
   const face=model.face.matrixWorld;
   const normal=q.setFromMatrixColumn(face,2);
   const front=normal.dot(toLens.setFromMatrixPosition(face).sub(eye.position))<0;
   lid.style.visibility=front?'visible':'hidden';
   back.style.visibility=front?'hidden':'visible';
   pad.style.visibility=front?'visible':'hidden';
   project(lid,model.face,-LCD.width/2,LCD.middle+lcdH*25/width,LCD.z);
   project(pad,model.hand,-25,0,-.18);
   project(back,model.face,-25,0,-12.73,true);
 }
 function draw(now:number){
  const phone=host.querySelector<HTMLElement>('.lb-ui:not([hidden]) .lb-handset');
  if(!phone||host.classList.contains('lb-shooting')){
   if(installed){observer.unobserve(installed);installed=undefined;picture.setSize(1,1);cache='';}
   redraw=animating=false;
   return;
  }
  const movement=hingeState(phone,now);
  if(!phone.isConnected){redraw=true;return;}
  if(phone!==installed||invalid)fit(phone);
  if(width<1||portH<1)return;
  const since=now-hitAt;
  const depth=press<0?0:Math.min(1,Math.max(0,since/38),down>0?1:Math.max(0,1-(now-Math.max(upAt,hitAt+74))/94));
  if(down<0&&since>170&&depth<=0)press=-1;
  animating=movement.active||(press>0&&(down<0||depth<1));
  redraw=false;
  const stamp=[width,portW,portH,left,top,lcdH,movement.open,movement.drop,hot,press,depth].join('/');
  const auto=renderer.autoClear;
  renderer.autoClear=false;
  if(stamp!==cache){
    pose(movement.open,movement.drop,depth);
    cache=stamp;
    const saved=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    renderer.getClearColor(oldColour);
    renderer.setRenderTarget(picture);
    renderer.setClearColor(0,0);
    renderer.clear();renderer.render(scene,eye);
    renderer.setRenderTarget(saved);renderer.setClearColor(oldColour,alpha);
  }
  renderer.render(film,flat);
  renderer.autoClear=auto;
 }
 function dispose(){
   if(signal.aborted)return;
   controller.abort();observer.disconnect();model.dispose();picture.dispose();quad.geometry.dispose();copy.dispose();
 }
 return {draw,dispose,get active(){return animating||redraw;}};
}
