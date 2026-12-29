import * as T from 'three';

// All depth and colour taps stay on the same coarse pixel grid. Keep the
// immediate surroundings of a silhouette shaded without a cast shadow.
export function screen(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
  const scene = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const buffer = new T.WebGLRenderTarget(456, 256, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthTexture: new T.DepthTexture(456, 256),
  });
  const step = new T.Vector2();
  const material = new T.ShaderMaterial({
    uniforms: {
      photo: { value: buffer.texture },
      depth: { value: buffer.depthTexture },
      stepSize: { value: step },
      near: { value: camera.near },
      far: { value: camera.far },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {vUv=uv; gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D photo, depth;
      uniform vec2 stepSize;
      uniform float near,far;
      float range(vec2 at) {return near*far / (far-texture2D(depth,at).x*(far-near));}
      void main(){
        vec3 rgb=texture2D(photo,vUv).rgb;
        vec3 light=vec3(0.);
        float z=range(vUv), ao=0.;
        for(int i=0;i<8;i++){
          float a=float(i)*2.4;
          vec2 offset=vec2(cos(a),sin(a))*stepSize*(1.75+mod(float(i),3.)*1.3);
          float d=z-range(vUv+offset);
          // Soft halo around hot practicals and glimpses of sun only.
          vec3 hot=texture2D(photo,vUv+offset).rgb;
          float luma=dot(hot,vec3(.42,.49,.09));
          light+=min(hot,vec3(2.4))*smoothstep(.78,1.37,luma);
          ao+=smoothstep(.075,.48,d)*(1.-smoothstep(.52,1.7,d));
        }
        rgb*=1.-ao*.032;
        vec2 corner=vUv*2.-1.;
        rgb *= 1.-.082*dot(corner,corner);
        rgb += light*.019;
        // Subtle cool lift underfoot. Roll off the top stop so sunlit birch
        // bark and brass keep their colour and a blown highlight has a rim.
        float lum=dot(rgb,vec3(.24,.69,.07));
        rgb+=vec3(.005,.009,.016)*(1.-smoothstep(.01,.18,lum));
        vec3 shoulder=max(vec3(0.),rgb-.64);
        rgb=min(vec3(.64),rgb)+.36*shoulder/(.36+shoulder);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const plane = new T.PlaneGeometry(2, 2);
  scene.add(new T.Mesh(plane, material));
  return {
    resize(aspect: number) {
      const short = 256,
        even = (v: number) => Math.round(v / 2) * 2;
      const w = aspect >= 1 ? even(short * aspect) : short,
        h = aspect >= 1 ? short : even(short / aspect);
      renderer.setSize(w, h, false);
      buffer.setSize(w, h);
      step.set(1 / w, 1 / h);
    },
    draw(world: T.Scene) {
      renderer.setRenderTarget(buffer);
      renderer.render(world, camera);
      renderer.setRenderTarget(null);
      renderer.render(scene, lens);
    },
    dispose() {
      plane.dispose();
      material.dispose();
      buffer.dispose();
    },
  };
}
