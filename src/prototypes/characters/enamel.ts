import * as T from 'three';

// Warm, posterized fill. A narrow grazing band inks the turn of the form.
export function enamel(source:T.MeshStandardMaterial) {
  const paint = new T.MeshBasicMaterial({
    color: source.color, vertexColors: source.vertexColors, map: source.map, side: source.side,
  });
  paint.onBeforeCompile = shader => {
    shader.vertexShader='varying vec3 enamelNormal;\n'+shader.vertexShader.replace('#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )','#if 1').replace('#include <project_vertex>', `
      #include <project_vertex>
      enamelNormal = normalMatrix * objectNormal;`);
    shader.fragmentShader='varying vec3 enamelNormal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 n = normalize(enamelNormal);
      float lambert = dot(n,normalize(vec3(-.5,.78,.6)));
      float value = .83 + .19*smoothstep(-.13,-.04,lambert) + .11*lambert;
      float edge = abs(n.z);
      float grazing = smoothstep(.015,.17,edge);
      outgoingLight *= mix(vec3(.16,.09,.13), mix(vec3(value,.92*value,.96*value),vec3(value),smoothstep(.0,.7,lambert)),grazing);
      #include <opaque_fragment>`);
  };
  return paint;
}

// Ink real depth discontinuities in camera space. The printed background and
// grain never enter the model, the topology pass or the neutral clay study.
export function printPass() {
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const target = new T.WebGLRenderTarget(1, 1, { samples: 4, depthTexture: depth, colorSpace: T.SRGBColorSpace });
  const uniforms = {
    colorPage: {value:target.texture}, distancePage: {value:depth},
    clip: {value:new T.Vector3()}, texel: {value:new T.Vector2()}, weight:{value:1}, pixelSpan:{value:1},
  };
  const surface = new T.ShaderMaterial({
    depthTest:false, depthWrite:false, uniforms,
    vertexShader: `
      varying vec2 point;
      void main() { point=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `
      varying vec2 point;
      uniform sampler2D colorPage, distancePage;
      uniform vec2 texel;
      uniform vec3 clip;
      uniform float weight, pixelSpan;
      float noiseAt(vec2 p) {
        vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      vec3 wash(vec2 uv) {
        float t=1.0-uv.y-.415*uv.x+.212;
        vec3 ink=mix(vec3(.035,.030,.027),vec3(.29,.265,.245),smoothstep(.045,.30,t));
        ink=mix(ink,vec3(.665,.537,.503),smoothstep(.31,.48,t));
        ink=mix(ink,vec3(.998,.754,.782),smoothstep(.45,.67,t));
        return mix(ink,vec3(1.,.963,1.),smoothstep(.62,.81,t));
      }
      float sampleDepth(vec2 dp) {
        float z=texture2D(distancePage,point+dp).r;
        return clip.z>0. ? clip.x*clip.y/mix(clip.y,clip.x,z) : mix(clip.x,clip.y,z);
      }
      void main() {
        vec2 uv=point;
        float center=sampleDepth(vec2(0.));
        float s=0.;
        for (int i=0;i<8;i++) {
          float a=float(i)*.785398;
          vec2 offset=vec2(cos(a),sin(a))*texel*weight;
          float z=sampleDepth(offset);
          float change=abs(z-center)*200.;
          s+=smoothstep(3.+pixelSpan*2.,9.+pixelSpan*6.,change);
        }
        vec4 fg=texture2D(colorPage,uv);
        vec3 paper=wash(uv);
        vec3 art=sRGBTransferOETF(vec4(fg.rgb/max(.02,fg.a),1.)).rgb;
        art*=vec3(.955,.945,.94);
        float grain=noiseAt(gl_FragCoord.xy)-.5;
        float shadow=smoothstep(.5,3.5,s);
        vec3 color=mix(paper,art,fg.a);
        color=mix(color,vec3(.055,.023,.035),shadow*(.8-.1*grain));
        float mid=1.-abs(dot(color,vec3(.299,.587,.114))*2.-1.);
        float textureAmount=(.047+.144*mid)*clamp(weight,.65,1.);
        color+=textureAmount*(grain+.40*(noiseAt(floor(gl_FragCoord.xy*.55))-.5));
        gl_FragColor=vec4(color,1.);
      }`,
  });
  const plate=new T.Mesh(new T.PlaneGeometry(2,2),surface);
  plate.frustumCulled=false;
  return {
    plate,
    begin(renderer:T.WebGLRenderer, width:number, height:number, span:number, camera:T.OrthographicCamera | T.PerspectiveCamera) {
      uniforms.clip.value.set(camera.near,camera.far,Number(camera instanceof T.PerspectiveCamera));
      const w=Math.round(width*renderer.getPixelRatio()), h=Math.round(height*renderer.getPixelRatio());
      target.setSize(w,h);
      uniforms.texel.value.set(1/w,1/h);
      uniforms.weight.value=T.MathUtils.clamp(h/(span*200)*1.83,.86,2.85);
      uniforms.pixelSpan.value=span*200/h;
      renderer.setRenderTarget(target);
    },
    dispose() {target.dispose();surface.dispose();plate.geometry.dispose();},
  };
}
