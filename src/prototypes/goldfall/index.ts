import * as T from 'three';
import { Hand, ScanFace, Moon, Pause, Play, RotateCcw, Sun, Sunset } from 'lucide';
import { useStyles } from '../../lib/dom';
import { icon, setIcon } from '../../lib/icon';
import { orbitGestures } from '../../lib/orbitGestures';
import type { MountFn } from '../../types';
import css from './style.css?inline';
import { seatForRanni, chibi } from './stargazer';
import { realistic } from './realistic';
import { shrine } from './shrine';

export const mount: MountFn = (root, { signal }) => {
  useStyles(css, signal);
  const stage = document.createElement('section');
  stage.className = 'gf-stage';
  stage.innerHTML = `
    <header><div>The Lands Between</div><h1>Goldfall</h1></header>
    <footer><nav aria-label="Ranni style" class="gf-style"><button>Realistic</button><button>Chibi</button></nav><nav aria-label="Time of day"></nav>
    <div class="gf-tools"><button title="Portrait view" aria-label="Portrait view" aria-pressed="false"></button><button title="Hand detail" aria-label="Hand detail" aria-pressed="false"></button><button aria-label="Pause motion"></button><button title="Reset view" aria-label="Reset view"></button></div>
    </footer>`;
  root.append(stage);
  const renderer = new T.WebGLRenderer({ antialias: false });
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    'aria-label',
    'Ranni sits beneath a golden tree. Drag or use arrow keys to orbit. Right-drag or use two fingers to pan. Pinch, scroll or use plus and minus to zoom. Home resets the view.',
  );
  stage.prepend(canvas);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-6, 6, 6, -6, 0.1, 80);
  const animate = shrine(scene);
  const seat = seatForRanni(scene);
  const styles = Array.from(stage.querySelectorAll<HTMLButtonElement>('.gf-style button'));
  let dirty = true;
  const variants = [realistic, chibi].map((build) => {
    const model = new T.Group();
    seat.add(model);
    const rig = build(model, () => {
      dirty = true;
    });
    return { model, ...(typeof rig === 'function' ? { animate: rig, dispose: undefined } : rig) };
  });
  let active = 0;
  function choose(index: number) {
    active = index;
    styles.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
      variants[i].model.visible = i === index;
    });
    dirty = true;
  }
  styles.forEach((button, i) => (button.onclick = () => choose(i)));
  const sky = new T.HemisphereLight(0xffefdd, 0x594973, 0.48);
  const sun = new T.DirectionalLight(0xffeba4, 2.2);
  sun.position.set(-5, 8, 1);
  const rim = new T.DirectionalLight(0x8de5ff, 3.5);
  rim.position.set(4, 4, -6);
  const crown = new T.PointLight(0xffcf49, 19, 5);
  crown.position.set(0, 3.8, -0.75);
  scene.add(sky, sun, rim, crown);
  // Resolve four geometry samples into each pixel before quantising. This keeps
  // thin gold wires and moving leaves from flickering as they cross the grid.
  const target = new T.WebGLRenderTarget(1, 1, {
    magFilter: T.NearestFilter,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
  });
  const screen = new T.Scene();
  const quadCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const uniforms = {
    source: { value: target.texture },
    size: { value: new T.Vector2() },
    mist: { value: new T.Color() },
    phase: { value: 0 },
  };
  const shader = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 uv0;
      void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      varying vec2 uv0;
      uniform sampler2D source;
      uniform vec2 size;
      uniform vec3 mist;
      uniform float phase;
      float noise(vec2 p){return fract(sin(dot(p,vec2(41.37,19.83)))*3758.42);}
      float bayer(vec2 p){
        vec2 q=mod(floor(p),2.);
        return 2.*abs(q.x-q.y)+q.y;
      }
      void main(){
        vec2 p=gl_FragCoord.xy;
        vec2 v=(uv0-.5)*size/size.y;
        float d=(4.*bayer(p)+bayer(p*.5)+.5)/16.-.5;
        vec4 sample0=textureLod(source,uv0,1.13);
        float cloud=exp(-dot(v,v)*24.);
        vec3 bg=vec3(.0004,.001,.0024)+mist*cloud;
        // A brass orrery behind the dome. Markings stay on the output pixel grid.
        vec2 dial=v-vec2(0.,.018);
        float r=length(dial);
        float a=atan(dial.y,dial.x);
        float theta=a+phase*.042;
        float ticks=abs(fract(theta*22.9183+.5)-.5);
        float mark=step(ticks,.075)*step(abs(r-.357),.006+.008*pow(abs(cos(theta*12.)),12.));
        float ring=1.-smoothstep(.0003,.0019,abs(r-.347));
        ring+=.62*(1.-smoothstep(.0004,.0018,abs(r-.369)));
        float arc=smoothstep(.24,.31,abs(dial.x))*(1.-smoothstep(.16,.33,abs(dial.y)));
        float jewel=length(vec2(abs(dial.x)-.385,dial.y));
        float rays=abs(abs(dial.x)-.385)*2.+abs(dial.y);
        bg+=vec3(.32,.178,.051)*arc*(.29*ring+.34*mark+exp(-jewel*70.)+.86*step(rays,.019));
        float star=noise(floor(p));
        if(star>.998)bg+=vec3(.33,.28,.18)*pow(star,1800.)*(.59+.38*sin(phase*1.5+p.x));
        vec3 color=bg*(1.-sample0.a)+sample0.rgb;
        vec3 bloom=vec3(0.);
        for(int i=0;i<24;++i){
          float a=float(i)*2.4;
          vec2 stepUV=vec2(cos(a),sin(a))*(1.+float(i)*.68)/size;
          vec3 s=textureLod(source,uv0+stepUV,2.+float(i)*.13).rgb;
          bloom+=s*s*smoothstep(.35,.95,s.r)*(.06-float(i)*.002);
        }
        color+=max(color-.39,0.)*3.6;
        color+=bloom*4.;
        color=pow(color,vec3(.4545));
        color+=vec3(.022,.027,.034)*(1.-color);
        color-=.051*smoothstep(.08,.25,color)*(1.-smoothstep(.34,.62,color));
        color=mix(color, color*vec3(.98,1.,1.06),sample0.a);
        float levels=mix(92.,16.,smoothstep(.02,.36,sample0.a));
        gl_FragColor=vec4(floor(color*levels+d+.5)/levels,1.);
      }`,
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader));
  renderer.setClearColor(0, 0);

  const modes = [
    { name: 'Dawn', symbol: Sun, mist: 0x10263a, sky: 0xfff7de, sun: 0xffedd0, power: 1.8 },
    { name: 'Dusk', symbol: Sunset, mist: 0x412327, sky: 0xffb585, sun: 0xff985e, power: 2 },
    { name: 'Night', symbol: Moon, mist: 0x13243e, sky: 0x6595db, sun: 0x8abaff, power: 0.87 },
  ];

  choose(0);
  const nav = stage.querySelector('nav[aria-label="Time of day"]')!;
  const buttons = modes.map(({ name, symbol }, i) => {
    const button = document.createElement('button');
    button.append(icon(symbol, 16), name);
    nav.append(button);
    button.onclick = () => select(i);
    return button;
  });
  function select(i: number) {
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    const mode = modes[i];
    uniforms.mist.value.set(mode.mist);
    sky.color.set(mode.sky);
    sun.color.set(mode.sun);
    sun.intensity = mode.power;
    dirty = true;
  }
  select(0);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches,
    time = 0,
    yaw = 0,
    pitch = 0.155,
    zoom = 1,
    orbit = true;
  const [portrait, hands, pause, reset] = stage.querySelectorAll<HTMLButtonElement>('.gf-tools button');
  reset.append(icon(RotateCcw));
  portrait.append(icon(ScanFace));
  hands.append(icon(Hand));
  let handView = false;
  const pan = new T.Vector2();
  function focusDetail(onHands: boolean) {
    clearGesture();
    pan.set(0, 0);
    if (handView === onHands && zoom >= 3) {
      reset.click();
      return;
    }
    handView = onHands;
    orbit = false;
    yaw = -0.15;
    pitch = onHands ? 0.14 : 0.075;
    zoom = onHands ? 10 : 4.65;
    dirty = true;
  }
  portrait.onclick = () => focusDetail(false);
  hands.onclick = () => focusDetail(true);
  function playback() {
    setIcon(pause, paused ? Play : Pause);
    pause.title = paused ? 'Play motion' : 'Pause motion';
    pause.setAttribute('aria-label', pause.title);
  }
  playback();
  pause.onclick = () => {
    paused = !paused;
    playback();
  };
  reduced.addEventListener(
    'change',
    () => {
      paused = reduced.matches;
      playback();
    },
    { signal },
  );
  reset.onclick = () => {
    clearGesture();
    pan.set(0, 0);
    handView = false;
    yaw = 0;
    pitch = 0.155;
    zoom = 1;
    orbit = true;
    dirty = true;
  };
  function adjust(dx: number, dy: number, scale = 1) {
    yaw += dx;
    pitch = T.MathUtils.clamp(pitch + dy, 0.07, 1.08);
    const nextZoom = T.MathUtils.clamp(zoom * scale, 0.65, handView ? 12 : 6.5);
    pan.multiplyScalar(nextZoom / zoom);
    zoom = nextZoom;
    if (zoom < 3) handView = false;
    dirty = true;
    orbit = false;
  }
  // Offset the orthographic window in screen space, independent of yaw.
  function move(dx: number, dy: number) {
    pan.x = T.MathUtils.clamp(pan.x + dx / stage.clientWidth, -zoom, zoom);
    pan.y = T.MathUtils.clamp(pan.y + dy / stage.clientHeight, -zoom, zoom);
    adjust(0, 0);
  }
  const clearGesture = orbitGestures(canvas, signal, {
    rotate: (dx, dy) => adjust(-dx * 0.009, dy * 0.006),
    pan: move,
    zoom: (factor) => adjust(0, 0, factor),
  });
  canvas.onkeydown = (e) => {
    if (e.key === 'Home') {
      e.preventDefault();
      reset.click();
      return;
    }
    const keys: Record<string, number[]> = {
      ArrowLeft: [-0.14, 0],
      ArrowRight: [0.14, 0],
      ArrowUp: [0, 0.1],
      ArrowDown: [0, -0.1],
      '+': [0, 0, 1.1],
      '=': [0, 0, 1.1],
      '-': [0, 0, 0.9],
    };
    const a = keys[e.key];
    if (a) {
      e.preventDefault();
      if (e.shiftKey && e.key.startsWith('Arrow')) move(a[0] * 300, -a[1] * 420);
      else adjust(a[0], a[1], a[2]);
    }
  };
  let aspect = 1;
  let detailed = false;
  function resizeCanvas() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    aspect = w / h;
    // Keep enough horizontal pixels to read the engraving on portrait screens.
    const scale = detailed
      ? Math.min(1, 720 / h, 1240 / w)
      : Math.min(0.68, Math.max(305 / h, Math.min(215 / w, 460 / h)), 900 / w);
    const width = Math.round(w * scale),
      height = Math.round(h * scale);
    renderer.setSize(width, height, false);
    target.setSize(width * 2, height * 2);
    uniforms.size.value.set(width, height);
    dirty = true;
  }
  const resize = new ResizeObserver(resizeCanvas);
  resize.observe(stage);
  let last = performance.now();
  const targetPoint = new T.Vector3();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    if (paused && !dirty) return;
    dirty = false;
    if (!paused) time += dt;
    if (orbit) yaw = 0.53 * Math.sin(time * 0.17);
    stage.classList.toggle('gf-zoom', zoom > 1.05);
    portrait.setAttribute('aria-pressed', String(!handView && zoom >= 3));
    hands.setAttribute('aria-pressed', String(handView));
    const half = Math.max(6.92, 4.28 / aspect, stage.clientHeight < 650 ? 7.55 : 0) / zoom;
    camera.top = half * (1 + 2 * pan.y);
    camera.bottom = half * (-1 + 2 * pan.y);
    camera.left = half * aspect * (-1 - 2 * pan.x);
    camera.right = half * aspect * (1 - 2 * pan.x);
    camera.updateProjectionMatrix();
    if (detailed !== zoom > 1.7) {
      detailed = zoom > 1.7;
      resizeCanvas();
    }
    const focus = T.MathUtils.smoothstep(zoom, 1, 3.15);
    const center =
      3.08 -
      1.12 * T.MathUtils.smoothstep(zoom, 1, 2.4) +
      (handView ? -0.34 : 0.78) * T.MathUtils.smoothstep(zoom, 3, 6.5);
    // Orbit the hands in front of the lap, accounting for the seat's yaw.
    const reach = handView ? 0.69 * T.MathUtils.smoothstep(zoom, 3, 6.5) : 0;
    targetPoint.set(
      seat.position.x * focus + reach * Math.sin(seat.rotation.y),
      center,
      seat.position.z * focus + reach * Math.cos(seat.rotation.y),
    );
    camera.position.setFromSphericalCoords(21, Math.PI / 2 - pitch, yaw);
    camera.position.add(targetPoint);
    camera.lookAt(targetPoint);
    uniforms.phase.value = time;
    animate(time);
    variants[active].animate(time);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, quadCamera);
  });
  return () => {
    renderer.setAnimationLoop(null);
    resize.disconnect();
    for (const world of [screen, scene])
      world.traverse((obj) => {
        if (obj instanceof T.InstancedMesh) obj.dispose();
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          obj.material.dispose();
        }
      });
    for (const rig of variants) rig.dispose?.();
    target.dispose();
    renderer.dispose();
    stage.remove();
  };
};
