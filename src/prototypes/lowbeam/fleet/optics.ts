import { surface } from './mesh';

// A lens is reflective even with its circuit open. Keep the housing, ridged
// cover and live filament separate so braking never recolours the indicator.
export const optics=/* glsl */ `
  vec3 lensColour(int part,vec3 tint,vec2 uv,vec3 n,vec3 eye,vec3 light,vec3 specular) {
    bool head=part==${surface.beam};
    bool amber=part==${surface.turn}||part==${surface.amber};
    bool parked=vState.y<0.;
    float brake=max(0.,vState.y);
    float facing=sat(dot(n,eye));
    vec2 q=uv*2.-1.;
    float rim=max(abs(q.x),abs(q.y));
    float aperture=1.-smoothstep(.79,1.,rim);
    float hot=ridge(q.x,1.13)*ridge(q.y,.72);
    float gain=.59+.41*facing;
    vec3 reflector=tint*light*(head?.21:.32)*(.38+.62*aperture);
    #ifdef CLOSE_TRAFFIC
      // Prisms disappear into the average brightness before they alias.
      float prism=ribs(uv.x*(head?28.:14.))+.56*ribs(uv.y*7.);
      gain*=1.+.36*prism;
      float relief=.23+.77*aperture;
      if(head) {
        // Pressed rectangular halogen reflector behind a fixed fluted
        // cover. Each bank of facets redirects a different slice of sky.
        vec2 bowl=q+vec2(-eye.x*.22,eye.y*.32)+vec2(.039*prism,0.);
        float wall=max(abs(bowl.x)*1.21,abs(bowl.y))+.17*abs(bowl.x*bowl.y);
        float dish=1.-smoothstep(.76,.97,wall);
        vec2 facets=bowl*vec2(9.,4.75);
        vec2 flutes=vec2(ribs(facets.x),ribs(facets.y));
        vec2 slope=bowl*vec2(.96,.68)-flutes*vec2(.118,.149);
        vec3 normal=normalize(n+vec3(slope.x,-slope.y,0.));
        vec3 chrome=sky(reflect(-eye,normal),.235);
        float d=length(bowl*vec2(2.12,1.));
        float collar=ridge(d-.24,.072);
        float bulb=ridge(d,.215);
        float flute=abs(flutes.x-.55*flutes.y);
        float lip=.288*ridge(wall-.824,.11)*abs(bowl.y)+.09*ridge(wall-.923,.056);
        vec3 silver=mix(light.bgr,light,.65);
        reflector=silver*(.031+lip+dish*(.073+.22*flute+.30*abs(slope.y))+.16*collar);
        reflector+=min(chrome,vec3(.47))*dish*(.27+.32*flute);
        reflector*=relief*(.87+.28*prism)*(1.-.72*bulb);
        // Retaining strips and the cut-off below the bulb stay in front
        // of the moving highlights reflected by the inner parabola.
        reflector+=silver*(.27*ridge(q.y+.84,.069)+.19*ridge(q.y-.77,.051)+.16*ridge(q.y-.08,.022));
        reflector+=silver*.43*ridge(d,.087);
        hot=mix(hot,.044*dish+.12*lip+1.56*bulb+.28*collar+.057*flute*dish,
          1.-smoothstep(9.,25.,length(vEye)));
      } else {
        vec2 facets=uv*vec2(19.,8.);
        float cell=ribs(facets.x)*ribs(facets.y);
        float returnLight=.16+.20*hot+.17*ridge(rim-.72,.17)+.53*cell;
        reflector=tint*light*returnLight*relief;
        reflector+=light*vec3(.24,.15,.085)*ridge(q.y+.84,.085)*relief;
        gain*=1.+.64*cell;
      }
    #endif
    vec3 emission=vec3(0.);
    if(!parked) {
      if(head) {
        float cone=.26+.74*smoothstep(.24,.94,-eye.z);
        float spill=mix(.073+.29*aperture,.41+1.48*aperture,smoothstep(6.,19.,length(vEye)));
        emission=tint*cone*(spill+10.2*hot);
      } else if(amber) {
        if(part==${surface.turn})emission=vec3(5.3,.92,.027)*vState.z*(.26+.48*aperture+.98*hot);
        else emission=tint*.12*(.34+hot);
      } else {
        float running=part==${surface.tail}?2.05:part==${surface.marker}?.41:0.;
        float stop=brake*(part==${surface.marker}?.53:5.53);
        emission=(tint*(running+stop)+vec3(.038,.055,.019)*hot*(min(running,1.)+brake))*
          (.31+.57*aperture+.78*hot);
      }
    }
    return reflector+specular*.81+emission*gain;
  }
`;
