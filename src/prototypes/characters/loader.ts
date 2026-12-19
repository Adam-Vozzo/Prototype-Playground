import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import lumi from './Lumi.glb?url';
import vesper from './Vesper.glb?url';
import { garmentShadows } from './shadows';
import { blinkShader, loadBlinkAtlas } from './blink';

function toon(
  source: T.MeshStandardMaterial,
  night: boolean,
  onHead: boolean,
  shadows: ReturnType<typeof garmentShadows>,
  eyes: { blink: T.Uniform<number>; blinkAtlas: T.Uniform<T.Texture> },
) {
  const face = onHead && !!source.map;
  return new T.ShaderMaterial({
    uniforms: {
      pigment: { value: source.color.clone() },
      paint: { value: source.map },
      portrait: { value: false },
      night: { value: night },
      hair: { value: night && onHead && !source.map },
      onHead: { value: onHead },
      ...shadows.uniforms,
      ...(face && eyes),
    },
    defines: face ? { PAINTED: 1, FACE: 1 } : source.map ? { PAINTED: 1 } : {},
    vertexShader: `
      varying vec2 st;
      varying vec3 N;
      varying vec3 local;
      varying vec3 shadowUV;
      uniform mat4 toLight;
      attribute float _cloth_ao;
      varying float ambientCover;
      void main(){
        st=uv;
        ambientCover=_cloth_ao;
        N=normalMatrix*normal;
        local=position;
        shadowUV=(toLight*modelMatrix*vec4(position,1.)).xyz*.5+.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 N;
      varying vec3 local;
      uniform vec3 pigment;
      uniform sampler2D paint;
      uniform bool night,portrait,hair;
      uniform bool onHead;
      varying float ambientCover;
      varying vec3 shadowUV;
      uniform sampler2D shadowMapDepth;
      #ifdef FACE
        uniform float blink;
        ${blinkShader}
      #endif

      // Compare against the back of each garment. That keeps the light-facing
      // surface clear while its hem casts a shadow on the layer underneath.
      float shadeUnderCloth(){
        vec2 delta=(night?3.8:.9)/vec2(textureSize(shadowMapDepth,0));
        float covered=0.;
        for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){
          float d=texture2D(shadowMapDepth,shadowUV.xy+vec2(x,y)*delta).r;
          covered+=smoothstep(.0006,.002,shadowUV.z-d);
        }
        return covered/9.;
      }
      void main(){
        vec3 c=pigment;
        #ifdef FACE
          c*=facePaint(paint,st,blink);
        #elif defined(PAINTED)
          c*=texture2D(paint,st).rgb;
        #endif
        vec3 n=normalize(N);
        float key=dot(n,normalize(vec3(-.58,.84,.65)));
        float level=smoothstep(-.17,-.11,key);
        if(night){
          c*=mix(vec3(.43,.58,.63),vec3(1.,.965,.95),smoothstep(-.62,.76,key));
          // The portrait is lit below the fringe, the figure from above.
          vec3 p=local-vec3(0.,5.239,0.);
          if(hair){
            float top=p.y+.081*p.x-.032*p.z-.021*n.y-.017*key;
            float shade=portrait?smoothstep(-.094,.317,top):smoothstep(.193,.444,p.x-.057*p.z-.077*key);
            shade=max(shade,smoothstep(.060,.377,p.x-.257*p.z));
            if(portrait){
              shade*=1.-.846*smoothstep(.414,.643,-p.x);
              shade*=1.-.63*smoothstep(.623,.668,p.y)*smoothstep(.035,.079,p.z);
              shade=max(shade,.55*smoothstep(.27,.42,p.x));
              shade*=1.-.39*max(0.,-n.y)*smoothstep(.29,.47,p.z);
              // Light skims the edges of the individual points in the fringe.
              float fringe=smoothstep(.24,.42,p.z)*(1.-smoothstep(.14,.35,p.y));
              shade*=1.-fringe*(.11+.57*smoothstep(.03,.46,-n.x));
            }
            float sweep=clamp(key-.68*n.x,0.,1.);
            float folds=.492*max(0.,-n.y)*smoothstep(.26,.44,p.z);
            c*=mix(vec3(.636,.627,.631),vec3(.89,.923,.97),sweep)-folds;
            c=mix(c,vec3(.081,.131,.128)*(.44+.30*sweep+.46*n.z),shade);
            c*=.81+.19*smoothstep(.08,.50,n.z);
            if(portrait){
              float rim=1.-smoothstep(.02,.46,n.z);
              c+=vec3(.19,.104,.084)*rim*smoothstep(.22,.48,-p.x);
            }
          }
          #ifdef FACE
            float t=portrait?smoothstep(-.328,-.032,p.y+.51*p.x):smoothstep(.127,.237,.775*p.x-.612*p.y);
            t=max(t,smoothstep(.33,.403,abs(p.x)-.084*p.y));
            float rim=smoothstep(.196,.371,-p.y+.073*p.x);
            c*=mix(vec3(1.018,1.033,1.025),vec3(.155,.301,.288),t);
            c*=1.-(portrait?.32:.92)*rim;
            if(portrait){
              float eye=1.-smoothstep(.014,.073,length(vec2(abs(p.x)-.161,p.y-.013)));
              c.r*=1.+.8*eye*(1.-blink);
            }
            c+=vec3(.004,.008,.009)*(1.-smoothstep(.08,.18,c.r));
            if(!portrait){
              float reflection=1.-smoothstep(.017,.073,length(p.xy-vec2(-.158,.015)));
              c+=vec3(.105,.045,.012)*reflection*(1.-blink);
            }
          #endif
          c+=vec3(.013,.027,.028)*pow(1.-max(0.,n.z),3.);
        }else{
          c*=mix(vec3(.735,.594,.689),vec3(1.),level)*(.946+.054*max(key,0.));
        }
        if(!onHead){
          float cover=shadeUnderCloth();
          if(night){
            // Soft contact around belts, pouches and folds, with a cool fill.
            float cavity=clamp(ambientCover*1.35,0.,1.);
            float skin=smoothstep(.18,.56,pigment.r);
            float shade=mix(1.-.39*cover,.94,skin);
            c*=shade*(1.-mix(.64,.19,skin)*cavity);
            // The skirt, belt cells and pouches catch a second pool of light.
            float bounce=(1.-smoothstep(.43,.65,abs(local.x)))*
              (1.-smoothstep(.43,.94,abs(local.y-3.56)));
            bounce*=portrait?1.:.43;
            float fill=1.-smoothstep(2.6,3.,local.y)+smoothstep(4.39,4.74,local.y);
            c*=mix(vec3(.79,.8,.8)+.19*fill,vec3(1.19,1.32,1.26),bounce);
            c+=vec3(.0027,.0052,.0049)*(1.-cavity);
            c+=vec3(.0034,.008,.007)*bounce;
            // Reflected light on the turned cuffs and exposed knuckles.
            float outer=smoothstep(.56,.84,abs(local.x));
            float cuff=1.-smoothstep(.07,.35,abs(local.y-3.37));
            float leather=1.-smoothstep(3.,3.19,local.y);
            float sideLight=outer*max(0.,n.z-.53*n.x)*(1.-cavity);
            c+=sideLight*(vec3(.006,.015,.015)*cuff+vec3(.041,.051,.044)*leather);
            c*=mix(vec3(1.),vec3(.61,.78,.78),skin*(1.-outer)*leather);
          }else{
            vec3 tint=mix(vec3(.51,.53,.54),vec3(.62,.48,.60),smoothstep(.45,.9,c.b));
            c*=mix(vec3(1.),tint,cover*smoothstep(1.8,2.65,local.y));
          }
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        if(night){
          float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          gl_FragColor.rgb+=(grain-.5)*.031;
        }
      }`,
  });
}

export async function createModel(night: boolean) {
  const [{ scene: group, animations }, atlas] = await Promise.all([
    new GLTFLoader().loadAsync(night ? vesper : lumi),
    loadBlinkAtlas(night),
  ]);
  const head = group.getObjectByName('Gaze')!;
  const lids = group.getObjectByName('Eyelids')!;
  const eyes = { blink: new T.Uniform(0), blinkAtlas: new T.Uniform(atlas) };
  const mixer = new T.AnimationMixer(group);
  const idle = mixer.clipAction(T.AnimationClip.findByName(animations, 'Idle')!).play();
  const shadows = garmentShadows();
  const materials = new Set<T.MeshStandardMaterial>();
  group.traverse((m) => {
    if (!(m instanceof T.Mesh)) return;
    const source = m.material as T.MeshStandardMaterial;
    materials.add(source);
    m.material = toon(source, night, head.getObjectById(m.id) !== undefined, shadows, eyes);
    // Tiny headset parts produce long distracting stripes on the collar.
    if (!/^(Boom|Microphone)/.test(m.name)) m.layers.enable(3);
  });
  materials.forEach((m) => m.dispose());
  function animate(seconds: number, weight: number) {
    if (weight === 0 && !idle.time) return;
    idle.setEffectiveWeight(weight);
    if (weight === 0) mixer.setTime(0);
    else mixer.update(seconds);
    // glTF exports the Blender lid controller's vertical scale on the Y axis.
    eyes.blink.value = T.MathUtils.clamp(lids.scale.y - 1, 0, 1);
    shadows.invalidate();
  }
  function dispose() {
    mixer.stopAllAction();
    mixer.uncacheRoot(group);
    atlas.dispose();
    shadows.dispose();
  }
  return { group, head, shadows, animate, dispose };
}
