import * as T from 'three';
import { seaLevel } from '../view.ts';
import { toCity } from '../layout/pass.ts';
import { ridge } from '../../ridge/route.ts';

// The far shore is part of the same scene. At the closest bend its windows
// are a couple of pixels wide. One indexed silhouette and a single set of
// luminous points let the cedar ridges do the occlusion, even at the scope.
const tints=[0xffc17c,0xffe0a5,0xffab5e,0xabcce3,0xceded9,0x71caca];
const sodium=0xff9d43,halide=0xbde4ff,stop=0xff3818;
const sea=seaLevel-toCity.elements[13],pier=sea+3.8;
const pierNorth= -3138;
const approachX= -112,farX=480;
const grade=(t:number)=>pier+.16+24*Math.sin(Math.PI*t)**2;
const channel=(t:number)=>pierNorth+t*134;

function inletGeometry(){
  const windows:number[]=[],flux:number[]=[],movement:number[]=[];
  const vertices:number[]=[],indices:number[]=[],shade:number[]=[];
  const tint=new T.Color();
  let seed=8829;
  const pick=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const point=(x:number,y:number,z:number,c:number,power:number,d=0)=>{
    windows.push(x,y,z);movement.push(d);
    tint.setHex(c).multiplyScalar(power).toArray(flux,flux.length);
  };
  // The second point is a low, elliptical receiver. Keep it on the
  // apron. At this distance a street and one pool cover only a few pixels.
  const mast=(x:number,y:number,z:number,c:number,power:number,h=6)=>{
    point(x,y+h,z,c,power);
    point(x,y+.37,z,c,.186*power,2);
  };
  function block(x:number,z:number,w:number,d:number,base:number,y:number,c:number){
    const i=vertices.length/3;
    const a=x-w*.5,b=x+w*.5,e=z-d*.5,f=z+d*.5;
    for(const h of [base,y])for(const [u,v] of [[a,e],[b,e],[b,f],[a,f]]){
      vertices.push(u,h,v);
      tint.setHex(c).multiplyScalar(h===y?1:.31).toArray(shade,shade.length);
    }
    for(const k of [0,1,2,3]){
      const q=(k+1)%4;
      indices.push(i+k,i+q,i+4+q,i+4+q,i+4+k,i+k);
    }
    indices.push(i+4,i+5,i+6,i+4,i+6,i+7);
  }
  function street(west:number,east:number,north:number,south:number,works=false){
    block((east+west)/2,(south+north)/2,east-west,south-north,sea-12,pier-.086,0x34353a);
    const step=works?87:54,depth=works?61:42;
    for(let z=north+5;z<south-10;z+=depth){
      const lamp=pick()<.58?sodium:halide;
      for(let x=west+6;x<east-10;x+=25){
        if(pick()>.08)mast(x,pier,z,lamp,.62+pick()*1.94);
      }
      for(let x=west+13;x+step<=east+7;x+=step){
        const cx=x+step*(works?.382:.34+.12*pick()),cz=z+depth*(.466+.092*pick());
        if(z+depth>south||pick()<.081)continue;
        if(cx>approachX-15&&cx<farX+40&&Math.abs(cz-channel((cx-approachX)/(farX-approachX)))<depth*.65+7)continue;
        const high=works?false:pick()<.14;
        const height=works?7+7*pick():high?23+pick()*35:5+pick()*10;
        const side=works?.82:high?.38:.39+pick()*.31;
        const w=step*side,d=(.53+pick()*.19)*depth;
        const roof=pier+height;
        block(cx,cz,w,d,pier-1,roof,works?0x3a4856:pick()<.5?0x283a4f:0x423c39);
        const ink=tints[Math.floor(pick()*5.98)];
        const rate=works?.64:.31+pick()*.31;
        for(let v=pier+3;v<roof;v+=4.05){
          for(let j=1;j<d/3.85;j++){
            if(pick()>=rate)continue;
            point(cx-w*.5-.37,v,cz-d*.5+j*3.85,pick()<.23?0xffd991:ink,.096+.453*pick());
          }
        }
        // Warm bands facing the channel, office lights above the sheds.
        if(works||high||pick()>.68){
          const lit=tints[Math.floor(4*pick())];
          for(let i=0;i<2;i++){
            const y=roof-2.14-3.38*i;
            if(y<pier+1.3)break;
            const wall=cz< -3070?1:-1;
            for(let u=4.5;u<w-2;u+=4.25){
              if(pick()<.21)continue;
              point(cx-w*.5+u,y,cz+wall*(d*.5+.4),lit,.32+pick()*.381);
            }
          }
        }
        if(high){
          block(cx,cz,8,6,roof-.26,roof+4,0x292f39);
          point(cx,roof+6,cz,stop,1.47);
        }
        if(pick()<.77)mast(x-5,pier,cz,ink,.31+pick(),4.25);
      }
    }
    for(let x=west+4;x<east;x+=58){
      point(x,pier+4,south-2,0xffbe67,.82);
    }
  }
  // Finger piers leave water between the fish market and container port.
  street(-301,12,-3357,-2991);
  street(-128,74,-2991,-2864);
  street(-12,124,-2864,-2648);
  street(62,220,-2648,-2440);
  street(193,365,-2440,-2307,true);
  street(346,784,-3388,-2778,true);
  for(const z of [-3341,-3209,-3013,-2938]){
    const x=z===-2938?106:48;
    block(x,z,114,42,sea-4,pier-.15,0x3e4148);
    for(let i=0;i<5;i++)mast(x-46+21*i,pier,z-17,halide,.92+pick()*2.1,7);
    // Fishing boats at the outer fingers. Leave the fairway open.
    for(let i=0;i<4;i++){
      const a=x-35+24*i,b=z+29;
      if(pick()<.19||z===-3209&&i===3)continue;
      block(a,b,18.1,6.1,sea-.1,sea+2,0xb6b6ac);
      block(a-4,b,6.3,4.7,sea+1.8,sea+4.6,0x8299a0);
      point(a-3.96,sea+4.8,b,0xffd794,1.62);
      point(a-3.96,sea+4.8,b,0xffd794,.92,3);
    }
  }
  for(const z of [-2772,-2650,-2586,-2481]){
    block(508,z,234,35,sea-3,pier-.071,0x434348);
    for(let i=0;i<7;i++){
      const u=404+33*i;
      mast(u,pier,z+14,sodium,.93+.87*pick(),7);
      if(i<4)point(u,pier+7,z+14,sodium,1.42,3);
    }
  }
  for(const z of [-3354,-3298,-3226,-3135,-2880,-2814]){
    const x=354;
    for(const a of [-13,13])block(x,z+a,4.5,5,pier-1,pier+31,0x703f2f);
    block(x-13,z,84,7,pier+31,pier+34,0x935642);
    for(const v of [-39,-22,-8,9,16])point(x+v,pier+30,z,0xffba57,.88);
    point(x-54,pier+34,z,stop,1.51);
    mast(x-14,pier,z-8,0xffc483,5.25,23);
    point(x-14,pier+23,z-8,0xffc483,3.62,3);
  }
  // A lit shore road crosses the fairway, with the ends down inside the
  // quay surface. Traffic streams share the actual vertical alignment.
  for(let i=0;i<56;i++){
    const t=(i+.5)/56,x=approachX+t*(farX-approachX),z=channel(t),y=grade(t);
    // Join the two cross-sections exactly, including the crown.
    const a=vertices.length/3;
    for(const u of [i/56,(i+1)/56])for(const offset of [-7.5,7.5]){
      for(const h of [0,-2.6]){
        vertices.push(approachX+u*(farX-approachX),grade(u)+h,channel(u)+offset);
        tint.setHex(!h?0x9a785b:0x37303b).toArray(shade,shade.length);
      }
    }
    for(const k of [0,2,4,4,2,6,0,1,4,1,4,5,2,3,6,3,6,7])indices.push(a+k);
    if(i%4===1&&Math.abs(i-28)>4)block(x,z,6,8,sea-3,y-1.06,0x393e44);
    if(i%2){
      mast(x,y,z+5,0xffb452,1.63,6.25);
      if(x>124&&x<330)point(x,y+6.25,z+5,0xffb452,2.88,3);
      point(x,y+.3,z-6,0xffce8a,.65);
    }
  }
  for(const dir of [-1,1])for(let i=0;i<16;i++){
    const phase=(i+.88*pick())/16;
    for(const wheel of [-1,1]){
      point(phase,.9,3*dir+wheel*.83,dir===1?stop:0xffeee1,dir===1?1.7:2.4,dir*(.97+.004*i));
    }
  }
  for(const x of [172,256])for(let z=-3350;z< -2430;z+=136)
    if((z< -2550||x>194)&&Math.abs(z-channel((x-approachX)/(farX-approachX)))>26){
      const hue=x===172?stop:0x45f8bf;
      point(x,sea+3,z,hue,1.65);point(x,sea+3,z,hue,1.23,3);
    }
  const shell=new T.BufferGeometry(),lights=new T.BufferGeometry();
  shell.setIndex(indices);shell.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  shell.setAttribute('color',new T.Float32BufferAttribute(shade,3));
  lights.setAttribute('position',new T.Float32BufferAttribute(windows,3));
  lights.setAttribute('color',new T.Float32BufferAttribute(flux,3));
  lights.setAttribute('journey',new T.Float32BufferAttribute(movement,1));
  // Moving lamps use a normalised trip coordinate, not their initial XYZ.
  shell.computeBoundingSphere();lights.boundingSphere=shell.boundingSphere!.clone();
  lights.boundingSphere.radius+=55;
  return {shell,lights};
}

export function fishingPort(scene:T.Scene){
  const {shell,lights}=inletGeometry();
  const uniforms={eye:{value:new T.Vector3()},clock:{value:0},size:{value:1},fade:{value:0}};
  const view=new T.Vector4();
  const skyline=new T.Mesh(shell,new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,toneMapped:false,vertexColors:true,
    vertexShader:/* glsl */`
      varying vec3 light;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        float mist=exp(-.00074*length(v.xyz));
        light=mix(vec3(.008568,.014444,.024158),color*vec3(.67,.72,.82),mist);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:/* glsl */`
      varying vec3 light;
      void main(){gl_FragColor=vec4(light,1.);}`
  }));
  const night=new T.Points(lights,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,vertexColors:true,
    vertexShader:/* glsl */`
      varying vec3 light;
      varying vec2 kind;
      uniform vec3 eye;
      attribute float journey;
      uniform float clock,size,fade;
      void main(){
        vec3 p=position;
        float phase=1.;
        kind=vec2(0.);
        if(journey==3.){
          // Reflect each selected source about the *actual* datum of
          // the estuary. A small depth bias keeps the glints on the chop.
          float sea=${sea};
          float t=(p.y-sea)/max(1.,eye.y+p.y-2.*sea);
          p.xz=mix(p.xz,eye.xz,t);
          p.y=sea+.43;
          kind=vec2(2.,clock*2.58+position.x*.42+position.z*.12);
        }else if(journey==2.){
          kind.x=1.;
        }else if(journey!=0.){
          float f=fract(position.x+clock*journey*.028);
          float h=sin(f*3.14159265);
          p+=vec3(${approachX}.+${farX-approachX}.*f-p.x,${pier+.16}+24.*h*h,${pierNorth}.+134.*f);
          phase=smoothstep(0.,.08,min(f,1.-f));
        }
        vec4 v=modelViewMatrix*vec4(p,1.);
        float distanceM=length(v.xyz);
        float reach=clamp(size*projectionMatrix[1][1]/max(1.,-v.z),.42,4.);
        float radial=clamp(dot(color,vec3(.14,.74,.12)),.2,1.3);
        gl_PointSize=clamp(4.48+reach*(.82+radial),4.,14.);
        light=color*(fade*phase)*exp(-.00113*distanceM)*min(reach*2.73,4.53);
        if(kind.x>0.){
          gl_PointSize=clamp(reach*(kind.x>1.?10.:12.),5.,51.);
          light*=kind.x>1.?.38:.47;
        }else if(journey!=0.)light*=.6;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:/* glsl */`
      varying vec3 light;
      varying vec2 kind;
      void main(){
        vec2 q=gl_PointCoord-.5;
        if(kind.x>.5){
          if(kind.x>1.5){
            float rip=sin(q.y*87.+kind.y)+.51*sin(q.y*174.-kind.y*.47);
            q.x=5.*q.x+(.41+.42*abs(q.y))*rip;
            gl_FragColor=vec4(light*(.61+.42*rip)*exp(-16.*dot(q,q)),1.);
          }else{
            q.y*=3.;
            gl_FragColor=vec4(light*exp(-17.*dot(q,q)),1.);
          }
          return;
        }
        float r=dot(q,q);
        gl_FragColor=vec4(light*(1.335*exp(-58.*r)+.084*exp(-19.*r)),1.);
      }`
  }));
  night.onBeforeRender=renderer=>{uniforms.size.value=renderer.getCurrentViewport(view).w;};
  skyline.name='Nami / tidal basin';night.name='Nami / town lights';
  scene.add(skyline,night);
  const station=ridge.frame(6007).p;
  return {
    update(eye:T.Vector3,clock:number){
      const d=eye.distanceTo(station);
      night.visible=skyline.visible=d<1670;
      uniforms.fade.value=1-T.MathUtils.smoothstep(d,950,1650);
      uniforms.eye.value.copy(eye);
      uniforms.clock.value=clock;
    },
    dispose(){
      night.removeFromParent();skyline.removeFromParent();
      night.material.dispose();skyline.material.dispose();
      lights.dispose();shell.dispose();
    }
  };
}
