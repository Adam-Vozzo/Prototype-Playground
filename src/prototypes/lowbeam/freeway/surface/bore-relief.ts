export const boreRelief=/* glsl */`
// The hose is wound in a continuous spiral. The radius advances by
// one turn across the branch cut, so the seam meets at the same pitch.
void hose(inout Finish f,vec2 uv,float pixel,vec3 dirt){
  float r=max(.001,length(uv));
  float turn=atan(uv.y,uv.x)*.15915494;
  float groove=cell(r-.021*turn,.021);
  float gap=strip(groove,.0026,pixel);
  float focus=1.-smoothstep(.003,.017,pixel);
  float crossWeave=strip(cell(uv.x-uv.y,.004),.001,pixel);
  f.slope=(uv/r)*groove*(-28.*focus);
  f.paint*=.67+.26*dirt.r+.17*crossWeave;
  f.occlusion=.92-.74*gap-.36*strip(uv.x,.031,pixel+.013);
  f.roughness=.53+.29*gap;
  f.gloss=.17;
}

void lacquer(inout Finish f,vec2 p,float pixel,vec3 dirt,vec4 grit){
  // Folded door returns, a clean lip from handling, stains and missing
  // paint below the latch. The telephone and red locker share the sill.
  bool call=p.x>.319;
  float x=call?abs(p.x-.528)-.19:abs(p.x+.201)-.509;
  float y=call?abs(p.y-1.96)-.73:p.y<1.592?abs(p.y-1.393)-.175:abs(p.y-2.148)-.55;
  float d=max(x,y);
  float rim=strip(d+.012,.008,pixel);
  float chip=rim*smoothstep(.58,.86,dirt.r+.31*(grit.a-.5));
  float button=length(p-vec2(.527,1.963));
  float touch=strip(button,.123,pixel+.022)+strip(p.x-.204,.087,pixel+.027)*strip(p.y-2.019,.17,pixel+.03);
  float seat=call?min(button-.116,length(p-vec2(.527,2.306))-.103):length(p-vec2(-.324,2.063))-.3;
  float below=call?(p.y>2.145?2.306:1.963):2.063;
  float shade=1.-smoothstep(-pixel,.019+pixel+.037*smoothstep(.0,.13,below-p.y),seat);
  f.paint=mix(f.paint,vec3(.27,.278,.26),chip);
  f.paint*=1.+.13*rim+.16*touch-.16*(1.-smoothstep(1.21,1.58,p.y));
  f.roughness=.31+.19*(dirt.g-.5)+.23*chip-.089*touch;
  f.gloss=.54+.27*touch-.18*chip;
  f.slope*=.61;
  f.slope+=.19*rim*vec2(x>y?sign(p.x+.201):0.,y>x?sign(p.y-2.148):0.);
  f.occlusion*=1.-.43*shade-.62*strip(p.y-2.713,.056,pixel+.079);
}

vec3 courseColour(){
  return district>1.5?vec3(.048,.305,.175):district>.5?vec3(.736,.196,.048):vec3(.029,.328,.368);
}
// Concrete shuttering spans the vault. Tie recesses and the charcoal
// deposit along the extract trunk belong to the lining, above the tile.
void ceiling(inout Finish f,float s,float x,float y,vec2 px,vec3 dust,vec3 runs,vec4 grit){
  float axial=cell(s,5.98);
  float board=cell(x-.18,.986);
  float joint=strip(axial,.017,px.x);
  float edge=strip(board,.009,px.y);
  float hole=strip(length(vec2(cell(s+.181,1.495),board-.152)),.026,max(px.x,px.y));
  float leak=strip(axial-.064*(dust.g-.5),.096,px.x+.12)*smoothstep(.39,.78,runs.g+.22*dust.r);
  float soot=1.-smoothstep(.55,1.96,x+.36*(dust.g-.5));
  float runner=strip(x-3.58,.286,.17+px.y);
  float rib=strip(cell(fitting.y,6.)*1.97,.126,.089+px.x);
  f.paint*=.93+.47*(dust.g-.5)+.32*(grit.b-.5)-.28*soot-.39*leak;
  f.paint*=1.+.53*smoothstep(4.3,5.9,y);
  f.occlusion*=max(.12,1.-.48*joint-.32*edge-.54*hole-.53*runner-.51*rib);
  f.slope=.135*grit.rg-.24*vec2(rebate(axial,.021,.013,px.x),rebate(board,.01,.008,px.y));
  f.roughness=.78-.39*leak;
  f.gloss=.083+.153*leak;
}

// Firing variation is constant per piece, not per pixel. Chips break
// the rounded tile lip but the whole bed of grout stays matte.
void ceramics(inout Finish f,vec2 wall,vec2 px,vec3 dust,vec3 run,vec4 grit){
  float h=wall.y;
  vec2 size=vec2(.47,.236);
  vec2 grid=(wall-vec2(0.,.11))/size;
  vec2 piece=floor(grid);
  vec2 gap=(fract(grid+.5)-.5)*size;
  float nearTile=1.-smoothstep(.055,.235,max(px.x,px.y));
  float kiln=lot(piece)-.5;
  float colour=lot(floor(piece/vec2(6.,3.)))-.5;
  float nick=smoothstep(.59,.83,run.g+.36*(grit.a-.5)+.28*(dust.b-.5));
  vec2 width=vec2(.0039,.0032)+.006*nick;
  float grout=max(strip(gap.x,width.x,px.x),strip(gap.y,width.y,px.y));
  float rolled=max(strip(gap.x,width.x+.006,px.x),strip(gap.y,width.y+.006,px.y));
  float grime=1.-smoothstep(1.18,2.68,h+.12*(dust.g-.5));
  float stain=smoothstep(.31,.79,run.g+.15*grit.a)*(.16+.84*grime);
  float skirt=strip(h-1.175,.047,.169)+strip(h-3.827,.081,.19);
  float seam=strip(cell(wall.x,5.64),.013,px.x);
  // The enamel lines follow whole courses. Keep fractured edges and
  // the bedding visible through the colour change.
  float stripe=district>1.5 ? strip(h-1.644,.118,px.y)+strip(h-2.116,.118,px.y)
                            : strip(h-1.88,.354,px.y)+strip(h-2.588,.118,px.y);
  f.paint=mix(f.paint,courseColour(),U(stripe));
  f.paint*=.98+.18*kiln*nearTile+.082*colour+.23*(dust.g-.5)+.117*(grit.b-.5);
  f.paint*=1.-stain*vec3(.32,.39,.45)-grime*.19;
  f.paint=mix(f.paint,vec3(.125,.122,.108)*(1.-.41*stain),grout);
  f.occlusion*=1.-.52*skirt-.39*seam-.17*grout;
  f.slope=vec2(kiln,lot(piece.yx+17.)-.5)*.052*nearTile+grit.rg*.043+.048*(dust.bg-.5);
  f.slope-=.31*vec2(rebate(gap.x,width.x+.002,.006,px.x),rebate(gap.y,width.y+.002,.006,px.y));
  f.roughness=.231+.093*kiln*nearTile+.078*(dust.g-.5)+.16*stain+.08*grime+.43*grout;
  f.gloss=(.69-.36*stain)*(1.-.91*grout-.18*(rolled-grout));
  // The vertical supports run at every sixth station. Draw the contact
  // only on swept wall stock, in phase with the actual ribs.
  float rib=cell(fitting.y,6.)*1.97;
  f.occlusion*=1.-.63*strip(rib,.092,.127+px.x);
}

// Individual LED banks sit behind the same two apertures as the simple
// distant fitting. At a grazing angle the lens converges to its mean.
vec3 diffuser(vec3 emission,vec2 uv,vec2 pixel,bool exterior){
  vec2 cellSize=exterior?vec2(.078,.066):vec2(.073,.129);
  vec2 q=uv/cellSize;
  vec2 part=fract(q+.5)-.5;
  vec2 px=pixel/cellSize;
  float focus=1.-smoothstep(.12,.48,max(px.x,px.y));
  float facet=strip(part.x,.373,px.x)*strip(part.y,.354,px.y);
  float diode=strip(length(part),.214,max(px.x,px.y));
  float gap=strip(cell(uv.y,exterior?.38:.746),.024,pixel.y);
  float energy=mix(1.,.017+facet*.81+diode*3.36,focus);
  return emission*energy*(1.-.91*gap*focus)*(exterior?11.7:5.3);
}
`;
