import * as T from 'three';

// Vapour rises from the open stockpot to the lower lip of the extraction
// hood. A single soft layer only draws while the counter is at close range.
export function steam(grain:T.Texture){
  const clock={value:0};
  const geometry=new T.PlaneGeometry(.674,.786);
  const material=new T.ShaderMaterial({
    uniforms:{grain:{value:grain},clock},side:T.DoubleSide,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,forceSinglePass:true,toneMapped:false,
    vertexShader:/* glsl */`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
      }`,
    fragmentShader:/* glsl */`
      varying vec2 st;
      uniform float clock;
      uniform sampler2D grain;
      void main(){
        float v=st.y,u=st.x-.5;
        float eddy=.074*sin(6.*v-clock*1.77)+.045*cos(v*14.-clock*2.34);
        vec2 q=vec2(.16*u,.38*v-.125*clock);
        float noise=texture2D(grain,q).r*.6+texture2D(grain,2.5*q).g*.4;
        float fade=smoothstep(.01,.24,v)*(1.-smoothstep(.57,1.,v));
        float width=.156+.137*v;
        float a=(u-eddy*v+(noise-.5)*.174)/width;
        gl_FragColor=vec4(.95,.805,.684,.294*fade*exp(-a*a)*noise);
      }`,
  });
  return {
    clock,
    mount(){
      const mesh=new T.Mesh(geometry,material);
      mesh.position.set(1.522,1.653,-.957);
      mesh.name='Broth steam';mesh.rotation.y=-.176;
      return mesh;
    },
    dispose(){geometry.dispose();material.dispose();},
  };
}
