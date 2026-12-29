import * as T from 'three';

// Broad reflections of open sky, the warm concrete bank and the dark water
// below it. Three prefilters this probe at several material roughnesses.
export function skylight(scene: T.Scene) {
  const w = 256,
    h = 128,
    texels = new Uint8Array(w * h * 4);
  const sky = new T.Color(0x78bcff),
    horizon = new T.Color(0xfff9e7),
    ground = new T.Color(0x698489);
  const c = new T.Color();
  for (let i = 0; i < w * h; i++) {
    const y = Math.sin((((i / w) | 0) / h - 0.5) * Math.PI);
    const x = (i % w) / w;
    const profile = 0.025 + 0.17 * Math.pow(Math.sin(x * 52.3), 4);
    c.copy(horizon).lerp(y < 0 ? ground : sky, Math.min(1, Math.abs(y) * 1.67));
    if (y < profile && y > -0.46) c.multiplyScalar(0.28 + 0.24 * Math.sin(x * 102) ** 2);
    texels.set([c.r * 255, c.g * 255, c.b * 255, 255], i * 4);
  }
  const env = new T.DataTexture(texels, w, h);
  env.mapping = T.EquirectangularReflectionMapping;
  env.needsUpdate = true;
  scene.environment = env;
  scene.environmentIntensity = 0.19;
  return env;
}

// Keep the edge of the moving shadow map outside the near field. Fade
// shadows with view distance so advancing the light never reveals a seam.
export function shadowRange(scene: T.Scene) {
  const chunk = T.ShaderChunk.lights_fragment_begin.replace(
    'directionalLightShadow.shadowIntensity,',
    'directionalLightShadow.shadowIntensity * (1. - smoothstep(33.,51.,length(vViewPosition))),',
  );
  // A horizontal visor changes light-space depth across the filter.
  // Follow its slope per tap to avoid repeating teeth below thin copings.
  const pcf = T.ShaderChunk.shadowmap_pars_fragment.replace(
    /(vogelDiskSample\( \d, 5, phi \) \* radius), shadowCoord\.z/g,
    '$1, shadowCoord.z + ($1).y * .61',
  );
  const seen = new Set<T.Material>();
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh) || !o.receiveShadow) return;
    for (const m of [o.material].flat() as T.Material[]) {
      if (seen.has(m) || m instanceof T.ShaderMaterial) continue;
      seen.add(m);
      const compile = m.onBeforeCompile.bind(m),
        key = m.customProgramCacheKey();
      m.customProgramCacheKey = () => key + '-range';
      m.onBeforeCompile = (shader, renderer) => {
        compile(shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', pcf);
        shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', chunk);
        if (m instanceof T.MeshStandardMaterial && m.vertexColors) {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <emissivemap_fragment>',
            `
            #include <emissivemap_fragment>
            // The signal enamel returns a little orange even in deep shade.
            float signal=smoothstep(.57,.78,vColor.r)*(1.-smoothstep(.18,.31,vColor.g));
            totalEmissiveRadiance+=vColor.rgb*(.098*signal+max(0.,vColor.r-1.4)*.13);
          `,
          );
        }
      };
    }
  });
}

// Screen-space contact shadows. The smaller depth jump on each axis gives
// a stable surface normal at silhouettes, including the edge of a missed roof.
export function daylight(
  gl: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  scene: T.Scene,
  sun: T.DirectionalLight,
) {
  const depth = new T.DepthTexture(1, 1);
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: 4,
    depthTexture: depth,
    type: gl.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  });
  // Capture the built skyline once per seed. Depth in this orthographic view
  // measures the height of the topmost roof, even far off screen.
  const atlas = new T.WebGLRenderTarget(1024, 3072, { depthTexture: new T.DepthTexture(1024, 3072) });
  const above = new T.OrthographicCamera(-112, 112, 400, -400, 1, 261);
  above.position.set(0, 100, -335);
  above.rotation.x = -Math.PI / 2;
  above.layers.set(1);
  const roofMaterial = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });
  let baked = false;
  const texel = new T.Vector2();
  // A quarter-size highlight buffer, thresholded in linear light. Restrict
  // the glow to the sea glints, lamps, clouds and other bright edges.
  const glow = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const gleam = new T.ShaderMaterial({
    uniforms: { frame: { value: target.texture }, texel: { value: texel } },
    vertexShader: 'varying vec2 v; void main(){ v=uv;gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D frame;
      uniform vec2 texel;
      void main(){
        vec3 wash=vec3(0.);
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
          vec3 c=texture2D(frame,v+vec2(float(x),float(y))*texel*2.).rgb;
          wash+=max(vec3(0.),c-.82);
        }
        gl_FragColor=vec4(wash/9.,1.);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const material = new T.ShaderMaterial({
    uniforms: {
      glow: { value: glow.texture },
      skyline: { value: atlas.depthTexture },
      lightDepth: { value: null as T.Texture | null },
      shadowMat: { value: sun.shadow.matrix },
      world: { value: camera.matrixWorld },
      colorMap: { value: target.texture },
      distanceMap: { value: depth },
      inv: { value: camera.projectionMatrixInverse },
      texel: { value: texel },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D distanceMap,colorMap;
      uniform vec2 texel;
      uniform mat4 inv,world,shadowMat;
      uniform highp sampler2DShadow lightDepth;
      uniform sampler2D skyline,glow;
      vec3 halo(){
        vec3 c=texture2D(glow,v).rgb;
        vec2 axis=vec2(1.,0.);
        for(int i=0;i<10;i++){
          c+=texture2D(glow,v+axis*texel*(3.+float(i)*1.9)).rgb;
          axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
        }
        return c/11.;
      }
      vec3 pos(vec2 p){
        vec4 q=inv*vec4(2.*p-1.,texture2D(distanceMap,p).r*2.-1.,1.);
        return q.xyz/q.w;
      }
      vec3 axis(vec3 p,vec2 stepSize){
        vec3 a=pos(v+stepSize)-p,b=p-pos(v-stepSize);
        return abs(a.z)<abs(b.z)?a:b;
      }
      float contacts(vec3 p){
        vec3 n=normalize(cross(axis(p,vec2(texel.x,0.)),axis(p,vec2(0.,texel.y))));
        vec2 delta=vec2(.71,.71);
        float radius=clamp(-p.z*.088,.42,3.35),sum=0.;
        vec2 uvRadius=min(vec2(.107),.52*radius/(-p.z*vec2(inv[0].x,inv[1].y)));
        for(int j=0;j<16;j++){
          float t=(float(j)+.5)/16.;
          vec3 q=pos(v+delta*uvRadius*(.035+.965*t*t))-p;
          float dist=length(q);
          float f=max(0.,dot(q,n)/max(.0001,dist)-.095);
          sum+=f*(1.-smoothstep(.05*radius,radius,dist));
          delta=mat2(-.73737,.67549,-.67549,-.73737)*delta;
        }
        return min(.68,sum*.167)*(1.-smoothstep(46.,110.,-p.z));
      }
      float enclosure(vec3 P){
        float sum=0.;
        vec2 a=vec2(1.,0.);
        for(int i=0;i<12;i++){
          float r=2.2+float(i)*1.34;
          vec2 uv=.5+(P.xz-vec2(0.,-335.)+r*a)/vec2(224.,-800.);
          float h=99.-texture2D(skyline,uv).r*260.;
          sum+=smoothstep(.04,1.56,(h-P.y)/r);
          a=mat2(-.73737,.67549,-.67549,-.73737)*a;
        }
        return sum/12.;
      }
      // Integrate warm mist only where the sun reaches the view ray.
      float scatter(vec3 direction,float lengthInAir){
        float dist=min(lengthInAir,39.);
        vec3 start=(shadowMat*world[3]).xyz;
        vec3 span=(shadowMat*vec4(direction*dist,0.)).xyz;
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        float lit=0.;
        for(int i=0;i<12;i++){
          vec3 q=start+span*((float(i)+jitter)/12.);
          float fade=smoothstep(.0,.14,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
          lit+=mix(.51,texture(lightDepth,q),fade);
        }
        float facing=max(0.,dot(direction,normalize(vec3(62.,68.,36.))));
        return lit*dist*(.000060+.00021*pow(facing,4.));
      }
      void main(){
        vec4 screen=texture2D(colorMap,v);
        vec3 p=pos(v),c=screen.rgb;
        if(-p.z<110.)c*=1.-contacts(p)*screen.a;
        vec3 ray=mat3(world)*p;
        float distance=length(ray);
        vec3 P=world[3].xyz+ray;
        float e=distance<146.?screen.a*enclosure(P)*(1.-smoothstep(85.,146.,distance)):0.;
        float lum=dot(c,vec3(.21,.715,.075));
        // Retain hard direct light, darken the lower courts and warm the reflected sky.
        c*=1.-e*mix(.94,.32,smoothstep(.13,.43,lum));
        c+=vec3(1.,.83,.61)*scatter(ray/distance,distance)+halo()*vec3(.16,.15,.135);
        c=mix(vec3(dot(c,vec3(.21,.715,.075))),c,1.08);
        c*=1.-.31*dot(v-.5,v-.5);
        gl_FragColor=vec4(max(vec3(0.),c+vec3(.014,.018,.019)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const output = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    resize() {
      const { width, height } = gl.domElement;
      target.setSize(width, height);
      glow.setSize(Math.ceil(width / 4), Math.ceil(height / 4));
      texel.set(1 / width, 1 / height);
    },
    render() {
      if (!baked) {
        baked = true;
        scene.traverse((o) => {
          if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial && !o.material.polygonOffset)
            o.layers.enable(1);
        });
        scene.overrideMaterial = roofMaterial;
        gl.setRenderTarget(atlas);
        gl.render(scene, above);
        scene.overrideMaterial = null;
      }
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      material.uniforms.lightDepth.value = sun.shadow.map!.depthTexture;
      quad.material = gleam;
      gl.setRenderTarget(glow);
      gl.render(quad, output);
      quad.material = material;
      gl.setRenderTarget(null);
      gl.render(quad, output);
    },
    dispose() {
      quad.geometry.dispose();
      material.dispose();
      target.dispose();
      atlas.dispose();
      roofMaterial.dispose();
      glow.dispose();
      gleam.dispose();
    },
  };
}
