import type { MeshStandardMaterial, Texture } from 'three';
import type { casting } from './casting';

type Point = [number, number, number];
type Elevation = 'gallery' | 'sign' | 'piers' | 'core' | 'control';

// Align each opening to the *clear* span between piers. A continuous window
// stops at the jambs, including the return around a sheared service building.
export function fenestration(forms: ReturnType<typeof casting>) {
  return function glazing(
    x: number,
    y: number,
    d: number,
    w: number,
    len: number,
    rows: number,
    ax = 0,
    front = true,
    type: Elevation = 'gallery',
  ) {
    const { trim, rock, panes } = forms.at(d);
    const side = x < 0 ? -1 : 1;
    const tower = type === 'sign' || type === 'piers';
    const painted = 0x3a5053,
      seal = 0x1b272a,
      zinc = 0x849693;
    const close = type === 'control';
    const inset = close ? 0.082 : 0.147;
    const casing = rock;

    function elevation(a: number, z: number, b: number, far: number, top: number, h: number) {
      const span = Math.hypot(b - a, far - z);
      if (span < 0.64 || top - h < -129) return;
      const tx = (b - a) / span,
        tz = (far - z) / span;
      const p = (u: number, v: number, r: number): Point => [a + tx * u - tz * r, top + v, z + tz * u + tx * r];
      const ring = (i: number, depth: number) => [
        p(i, -h + i, depth),
        p(span - i, -h + i, depth),
        p(span - i, -i, depth),
        p(i, -i, depth),
      ];
      // A mitred precast surround, bevel, reveal and gasket. Join all four
      // corners with the very same vertices. Stay within the camera setback.
      let edge = ring(0, 0);
      function returnTo(i: number, depth: number, batch: typeof trim, colour: number, shade = 1) {
        const next = ring(i, depth);
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4;
          batch.face(edge[j], edge[k], next[k], next[j], colour, 1, shade);
        }
        edge = next;
      }
      // The low workrooms are within reach. A slim anodised return, a
      // separate stop and a neoprene bead meet the glass inside the frame.
      if (close) {
        returnTo(0, 0.034, trim, seal);
        returnTo(0.009, 0.044, trim, painted);
        returnTo(0.011, 0.075, trim, 0x657573);
        returnTo(0.017, inset, trim, 0xd0ccbb);
        returnTo(0.044, inset, trim, 0xa8aba0);
        returnTo(0.049, 0.076, trim, 0xc3bcaa);
        returnTo(0.05, 0.046, trim, painted, 0.66);
        returnTo(0.075, 0.046, trim, zinc);
        returnTo(0.084, 0.029, trim, painted);
        returnTo(0.093, 0.02, trim, seal);
      } else {
        returnTo(0, inset - 0.02, casing, 0xe2ded0);
        returnTo(0.022, inset, casing, 0xe2ded0);
        returnTo(0.105, inset, casing, 0xe2ded0);
        returnTo(0.125, 0.058, casing, 0xb6b6a9, 0.45);
        returnTo(0.17, 0.034, trim, painted, 0.62);
        returnTo(0.19, 0.02, trim, seal);
      }
      const tone = Math.sin(a * 13.18 + top * 3.3 + z * 0.68);
      const tint = tone > 0.78 ? 0x758c91 : tone < -0.33 ? 0x4f6d75 : 0x637f87;
      panes.face(edge[0], edge[1], edge[2], edge[3], tint, 1, 1, undefined, [0, 0, 1, 0, 1, 1, 0, 1]);

      // A folded sill protects the lower seal. The back of the flashing
      // beds in the reveal, the front clears the chamfer of the stone.
      const apron = (start: number, end: number, a: number, b: number, colour: number) => {
        const outer = close ? 0.001 : 0.105,
          limit = span - outer;
        trim.face(
          p(outer, start - h, a),
          p(limit, start - h, a),
          p(limit, end - h, b),
          p(outer, end - h, b),
          colour,
        );
      };
      if (close) {
        // A shallow folded sill. Closed end returns keep the metal skin
        // continuous when seen lengthwise from the street.
        apron(-0.026, -0.026, 0, 0.131, painted);
        apron(-0.026, 0.007, 0.131, 0.131, 0x9a9e91);
        apron(0.007, 0.014, 0.131, 0.124, 0xcac5b5);
        apron(0.014, 0.027, 0.124, 0.076, 0xb4b4a4);
        for (const sign of [-1, 1]) {
          const u = sign < 0 ? 0.001 : span - 0.001;
          const a = p(u, -h - 0.026, 0),
            b = p(u, -h - 0.026, 0.131);
          const c = p(u, -h + 0.007, 0.131),
            m = p(u, -h + 0.014, 0.124);
          const f = p(u, -h + 0.027, 0.076),
            g = p(u, -h + 0.027, 0);
          if (sign < 0) {
            trim.face(a, b, c, m, zinc);
            trim.face(a, m, f, g, zinc);
          } else {
            trim.face(b, a, m, c, zinc);
            trim.face(m, a, g, f, zinc);
          }
        }
      }
      if (tower) {
        apron(0.053, 0.053, inset - 0.004, inset + 0.019, painted);
        apron(0.053, 0.106, inset + 0.019, inset + 0.019, zinc);
        apron(0.106, 0.141, inset + 0.019, 0.043, zinc);
        for (const sign of [-1, 1]) {
          const u = sign < 0 ? 0.105 : span - 0.105;
          const at = (v: number, r: number) => p(u, v - h, r);
          const a = at(0.053, inset - 0.004),
            b = at(0.053, inset + 0.019);
          const c = at(0.106, inset + 0.019),
            d = at(0.141, 0.043);
          if (sign < 0) trim.face(a, b, c, d, painted);
          else trim.face(b, a, d, c, painted);
        }
      }

      // The dividers stand forward of the glass but behind the inner reveal.
      // The upper light and the lower sashes look into a single room.
      const bar = (l: number, r: number, bottom: number, t: number, horizontal: boolean) => {
        const f = horizontal ? 0.079 : 0.072;
        trim.face(p(l, bottom, f), p(r, bottom, f), p(r, t, f), p(l, t, f), horizontal ? zinc : painted);
        for (const s of [-1, 1]) {
          const u = s < 0 ? l : r,
            v = s < 0 ? bottom : t;
          const near = s < 0 ? 0.02 : f,
            back = s < 0 ? f : 0.02;
          if (horizontal) trim.face(p(l, v, near), p(r, v, near), p(r, v, back), p(l, v, back), painted);
          else trim.face(p(u, bottom, near), p(u, bottom, back), p(u, t, back), p(u, t, near), seal);
        }
      };
      if (close) {
        // Pressed glazing bars. Use a narrow raised cap in front of the
        // deeper pressure plate, with the rubber bead visible either side.
        const mullion = (pos: number, height: number, start: number, end: number, vertical: boolean) => {
          // Close the tee at the actual profile of its neighbour. Flat
          // ends leave a gap above the seal when viewed down the jamb.
          const point = (u: number, w: number, r: number) => {
            const toFrame = r > 0.046 ? 0.048 : r > 0.029 ? 0.067 : 0.081;
            if (vertical) return p(pos + w, u === start ? -h + toFrame : -toFrame, r);
            const towards = u === start ? 1 : -1;
            const rail = r > 0.064 ? 0.012 : r > 0.035 ? 0.017 : r > 0.02 ? 0.024 : 0.029;
            const x = u < 0.12 ? toFrame : u > span - 0.12 ? span - toFrame : u + towards * rail;
            return p(x, height + w, r);
          };
          const profile: [number, number, number][] = [
            [-0.029, 0.02, seal],
            [-0.024, 0.035, painted],
            [-0.017, 0.035, zinc],
            [-0.017, 0.064, 0xc1bda9],
            [-0.012, 0.069, 0x929d99],
            [0.012, 0.069, 0xbdb7a9],
            [0.017, 0.064, painted],
            [0.017, 0.035, painted],
            [0.024, 0.035, seal],
            [0.029, 0.02, seal],
          ];
          for (let i = 1; i < profile.length; i++) {
            const [w0, z0, c] = profile[i - 1],
              [w1, z1] = profile[i];
            const a = point(start, w0, z0),
              b = point(end, w0, z0),
              r = point(end, w1, z1),
              l = point(start, w1, z1);
            if (vertical) trim.face(a, l, r, b, c);
            else trim.face(a, b, r, l, c);
          }
        };
        const bays = Math.max(1, Math.round((span - 0.15) / 1.31));
        const pitch = (span - 0.15) / bays;
        const head = -0.429;
        for (let bay = 0; bay < bays; bay++) {
          const u = 0.075 + pitch * bay;
          if (bay > 0) mullion(u, 0, -h, 0, true);
          mullion(0, head, u, u + pitch, false);
        }
        return;
      }
      const lightCount = Math.max(1, Math.round((span - 0.38) / 1.27));
      for (let i = 1; i < lightCount; i++) {
        const u = 0.19 + ((span - 0.38) * i) / lightCount;
        bar(u - 0.027, u + 0.027, -h + 0.107, -0.107, false);
      }
      if (h > 1.48) bar(0.107, span - 0.107, -0.59, -0.55, true);
    }

    // Repeated modules share a pitch within a single run, with enough
    // exposed concrete left for the solid dividers between control rooms.
    function frontage(l: number, r: number, t: number, h: number) {
      const n = Math.max(1, Math.round((r - l) / 4.6));
      for (let i = 0; i < n; i++) {
        const width = (r - l) / n;
        elevation(l + i * width + 0.08, -d, l + (i + 1) * width - 0.08, -d, t, h);
      }
    }
    function flank(sign: number, from: number, to: number, t: number, h: number) {
      const n = Math.max(1, Math.round((to - from) / 4.6));
      const u = (dist: number) => x + sign * w * 0.5 + ax * dist;
      for (let i = 0; i < n; i++) {
        const joint = type === 'sign' ? 0 : 0.08;
        const start = from + ((to - from) * i) / n + joint;
        const end = from + ((to - from) * (i + 1)) / n - joint;
        const a = sign > 0 ? start : end,
          b = sign > 0 ? end : start;
        elevation(u(a), -d - a, u(b), -d - b, t, h);
      }
    }
    if (type === 'sign') {
      // The front gallery fits exactly between the two cantilevered slabs.
      const mid = x - side * 0.42;
      frontage(mid - w / 2 + 0.72, mid + w / 2 - 0.72, y - 0.11, 1.63);
      for (let i = 0; i < 3; i++) {
        const a = len * (0.19 + i * 0.21);
        flank(-side, a + 0.48, a + 0.21 * len, y, 2.33);
        flank(-side, a + 0.48, a + 0.21 * len, y + 0.76 * w - 0.23, 1.12);
      }
      return;
    }
    for (let row = 0; row < rows; row++) {
      const t = y - row * 3.85,
        h = type === 'control' ? 1.62 : type === 'core' ? 2.72 : 1.96;
      if (front) {
        if (type === 'piers') {
          // The two outer bays house downpipes.
          for (const j of [1, 2]) {
            const mid = x + side * w * ((j + 0.5) * 0.18 - 0.39);
            frontage(mid - w * 0.09 + 0.275, mid + w * 0.09 - 0.275, t, h);
          }
        } else {
          const margin = type === 'control' ? 0.12 : 0.72;
          const core = type === 'core' ? 4.03 : w / 2 - margin;
          frontage(x - (side < 0 ? core : w / 2 - margin), x + (side > 0 ? core : w / 2 - margin), t, h);
        }
      }
      for (const sign of [-1, 1]) {
        if ((tower || type === 'core') && sign === side) continue;
        const margin = type === 'control' ? 0.12 : 0.72;
        flank(sign, margin, len - margin, t, h);
      }
    }
  };
}

// Interior mapping through sealed glazing. Reconstruct each room's physical
// width and height from its UVs and intersect the eye ray in the pane frame.
// The lines of the ceiling move behind the mullions as the player runs by.
export function roomGlass(glass: MeshStandardMaterial, grain: Texture) {
  glass.envMapIntensity = 1.32;
  glass.metalness = 0.58;
  glass.roughness = 0.096;
  glass.onBeforeCompile = (shader) => {
    shader.uniforms.etch = { value: grain };
    const vary = 'varying vec2 pane; varying vec3 intoRoom; flat varying vec4 household;\n';
    shader.vertexShader =
      vary +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      pane=uv;
      // Each pane is four indexed vertices. Both triangles end at
      // the lintel. Curved galleries share a single floor treatment.
      float bay=abs(normal.x*normal.z)<.0001?float(gl_VertexID/4):0.;
      float key=bay+floor(position.y*10.+.5)*.172;
      household=fract((key+11.27)*vec4(.618034,.29537,.75488,.45678));
      household=fract(household*(household.wxyz+3.851));
      vec3 ray=position-cameraPosition;
      intoRoom=vec3(dot(ray.xz,vec2(normal.z,-normal.x)),ray.y,-dot(ray,normal));
    `,
      );
    shader.fragmentShader =
      `uniform sampler2D etch;
      // Resolve narrow lines at their projected size while retaining some
      // softness from the second sheet of glass on nearby rooms.
      float roomEdge(float position, float edge){
        float radius = clamp(fwidth(position)*.64, .003, .12);
        return smoothstep(edge-radius,edge+radius,position);
      }
      ` +
      vary +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec2 size=max(vec2(.1),fwidth(intoRoom.xy)/max(vec2(.000001),fwidth(pane)));
      // The sill of a ribbon window is typically a metre above the
      // floor. Project the whole storey, including the wall behind its jambs.
      float below=clamp(2.49-size.y,.0,1.16);
      vec2 offset=vec2(.18,below);
      vec3 bounds=vec3(size.x+.36,size.y+below+.23,2.82+1.8*household.w);
      vec3 origin=vec3(pane*size+offset,0.);
      vec3 ray=normalize(intoRoom);
      vec3 dist=abs(step(vec3(0.),ray)*bounds-origin)/max(abs(ray),vec3(.00001));
      float t=min(min(dist.x,dist.y),dist.z);
      vec3 hit=origin+ray*t;
      vec3 q=hit/bounds;
      vec3 edge=min(q,1.-q);
      float ceiling=step(dist.y,t)*step(.5,q.y);
      float back=step(dist.z,t);
      float lobby=step(2.52,size.y)*(1.-step(2.5,size.x));
      float warm=smoothstep(.22,.79,household.y);
      float lit=max(lobby,step(.58,household.z));
      vec3 lamp=mix(vec3(.84,.93,1.),vec3(1.,.69,.36),warm);
      vec3 paint=mix(vec3(.04,.066,.077),vec3(.124,.104,.076),warm);
      vec3 colour=paint*(.37+.43*household.w+lit*.71)*(.53+.58*q.y);
      // Shelving, a low cabinet and a framed print on the far wall.
      float left=step(.5,household.w);
      float u=mix(q.x,1.-q.x,left);
      float shelf=back*(1.-lobby)*step(.48,household.x)*(1.-roomEdge(u,.337))*(1.-roomEdge(q.y,.76));
      vec2 cubby=vec2(u,q.y)*vec2((2.+step(.64,household.w))/.337,5./.76);
      vec2 line=abs(fract(cubby+.5)-.5);
      float divider=1.-min(roomEdge(line.x,.034),roomEdge(line.y,.039));
      // A few muted book spines grouped by shelf, leaving most bays open.
      vec2 contents=fract(cubby);
      float spine=floor(contents.x*13.+.29*sin(cubby.x*38.));
      float group=fract(dot(floor(cubby),vec2(.311,.743))+household.y);
      float jacket=fract(spine*.368+group);
      float stopAt=.88-.62*group;
      float books=step(.22,group)*(1.-roomEdge(contents.x,stopAt))*(1.-roomEdge(contents.y,.51+.29*jacket));
      books*=1.-smoothstep(.04,.26,fwidth(cubby.x));
      vec3 volumes=mix(vec3(.113,.055,.037),vec3(.058,.102,.108),jacket);
      vec3 wood=mix(vec3(.081,.054,.03),vec3(.207,.147,.085),lit);
      vec3 joinery=mix(colour*.24,volumes*(.72+.38*lit),books);
      colour=mix(colour,mix(joinery,wood,divider),shelf);
      float counter=(1.-lobby)*back*roomEdge(u,.41)*(1.-roomEdge(u,.92))*(1.-roomEdge(q.y,.271));
      float panel=roomEdge(abs(fract((u-.41)*7.84+.5)-.5),.013);
      colour=mix(colour,mix(wood*(.41+.39*panel),paint*1.46,roomEdge(q.y,.248)),counter);
      vec2 printUV=(vec2(u,q.y)-vec2(.663,.557))*bounds.xy/vec2(.39+.28*household.y,.32+.09*household.z);
      float frame=max(abs(printUV.x),abs(printUV.y));
      float ridge=printUV.y-.132*sin(printUV.x*5.3+household.w*7.);
      vec3 ink=mix(vec3(.04,.081,.085),lamp*.153,roomEdge(ridge,.0));
      ink=mix(vec3(.028,.044,.054),ink,roomEdge(printUV.y+.19*printUV.x,-.23));
      ink=mix(lamp*.17,ink,1.-roomEdge(frame,.78));
      ink=mix(vec3(.036,.031,.024),ink,1.-roomEdge(frame,.922));
      colour=mix(colour,ink,back*(1.-lobby)*step(.44,household.z)*(1.-roomEdge(frame,1.)));
      // A lift door on the far side of the lobby.
      float lift=abs(q.x-.5);
      float door=back*lobby*(1.-roomEdge(lift,.351))*(1.-roomEdge(q.y,.84));
      colour=mix(colour,mix(vec3(.022,.027,.033),lamp*(.055+.061*q.y),
        roomEdge(lift,.008)*(1.-roomEdge(lift,.318))*(1.-roomEdge(q.y,.806))),door);
      float skirting=(1.-ceiling)*roomEdge(q.y,.001)*(1.-roomEdge(q.y,.06));
      colour*=1.-.36*skirting;
      colour*=.5+.5*smoothstep(0.,.052,dot(edge.xy,edge.yz)+edge.x*edge.z);
      // Downlights and continuous overhead strips in the foyers.
      float strip=abs(abs(q.z-.48)-.217);
      float spot=length((q.xz-vec2(.51,.48))*bounds.xz);
      float aa=clamp(fwidth(strip)*.7,.003,.1);
      float wash=(1.-smoothstep(.017-aa,.017+aa,strip))*smoothstep(.09,.14,edge.x);
      float fixture=mix(1.-smoothstep(.125,.168,spot),wash,max(lobby,step(.72,household.w)));
      colour+=lamp*lit*(ceiling*.69*fixture+.043*q.y*q.y/(1.+spot*spot*4.));

      // Intersect a second plane just inside the reveal. Curtains and
      // roller shades move behind the sash as the player passes the window.
      vec2 cloth=origin.xy-offset+.115*ray.xy/max(.01,ray.z);
      float inside=roomEdge(t*ray.z,.115)*(1.-lobby);
      float drop=cloth.y-size.y*(.14+.65*household.z);
      float aaY=clamp(fwidth(drop),.002,.08);
      vec3 linen=mix(vec3(.148,.162,.143),vec3(.277,.198,.119),household.y);
      float roller=inside*step(household.x,.32)*smoothstep(-aaY,aaY,drop);
      float slats=clamp(.8+.29*cos(drop*122.),.61,1.);
      slats=mix(slats,.84,smoothstep(.009,.042,aaY));
      float roll=1.-smoothstep(.023-aaY,.023+aaY,drop);
      colour=mix(colour,linen*(.67+.42*cloth.y/size.y-.37*roll)*slats,roller*.94);
      float sweep=mix(cloth.x,size.x-cloth.x,left);
      float width=min(sweep-size.x*(.062+.405*household.w),size.x*(.93-.21*household.y)-sweep);
      float aaX=clamp(fwidth(sweep),.002,.094);
      float shade=inside*step(.43,household.x)*(1.-smoothstep(-aaX,aaX,width));
      float drape=sweep*32.+.45*cos(sweep*9.-1.13*cloth.y);
      float fold=(cos(drape)-.38*cos(drape*2.))*(1.-smoothstep(.03,.14,aaX));
      float seam=1.-smoothstep(.011,.03,abs(width));
      colour=mix(colour,linen*(.75+.22*fold-.21*seam)*(.77+.33*cloth.y/size.y),shade*.94);
      vec2 border=min(pane,1.-pane)*size;
      float dirt=texture2D(etch,origin.xy*.38).a-.5;
      float age=1.-smoothstep(0.,.26,min(border.x,border.y));
      colour*=.90+.18*dirt-.32*age;
      totalEmissiveRadiance+=colour*smoothstep(.15,.66,ray.z);
      diffuseColor.rgb*=.185+.24*age+.11*dirt;
    `,
      );
  };
}
