'use strict';
// One beach, viewed from a side elevation through to a perspective on
// the middle gun. x is the direction of advance, u is across the flats,
// and z is height. Only the projection changes during the camera move.
const deck=(()=>{
  const spread=lateralScale, ease=u=>u*u*(3-2*u),mix=(a,b,t)=>a+(b-a)*t;
  // Progress is the physical turn (0 = side, 1 = gun deck). Direct
  // manipulation stays linear. Only preset moves have an easing curve.
  let progress=0,target=0,start=0,travel=0,duration=0;
  function turn(value,animate=true){
    target=clamp(value,0,1);
    start=progress;travel=0;
    duration=animate&&!reduced?1.64*sqrt(abs(target-start)):0;
    if(!duration){progress=target;camera()}
  }
  function stepCamera(dt){
    if(progress!==target){
      travel+=dt;
      progress=reduced||travel>=duration?target:mix(start,target,ease(travel/duration))
    }
    camera()
  }
  const pose={};
  function camera(){
    const t=progress,lift=sin(t*PI);
    // The crane arcs back and upwards to reveal the full line of approach.
    // The last part of the swing settles at the shoulder of the center gun.
    const dolly=!t||reduced?0:ease(clamp(elapsed/3,0,1))*battleFraming();
    const a=(1-t)*PI/2;
    Object.assign(pose,{t,a,cs:cos(a),sn:sin(a),k:t/330,
      scale:mix(1,428/330,t)*(1-.154*lift+.018*t*dolly),tilt:mix(1/spread,.345+dolly*.014,t)+.092*lift,
      cx:360,cy:mix(266,237,t)-12*lift,px:360+70*t,py:0,
      horizon:mix(177,108,t)-18*lift})
  }
  camera();
  function point(x,u,z=0){
    const {cs,sn,k,px,py,cx,cy,scale,tilt}=pose;
    const f=x-px,v=u-py,d=f*cs-v*sn,w=1+k*d,s=scale/max(.035,w);
    return {x:cx+(f*sn+v*cs)*s,y:cy-(tilt*d+z)*s,d,s,w}
  }
  function project(x,y,z=0){return point(x,(y-266)*spread,z)}
  function pick(x,y){
    const {cs,sn,k,px,py,cx,cy,scale,tilt}=pose;
    const d=(cy-y)/max(.001,tilt*scale-(cy-y)*k);
    const dx=(x-cx)*(1+k*d)/scale;
    return {x:px+d*cs+dx*sn,y:266+(py-d*sn+dx*cs)/spread}
  }
  // The skyline is a distant panorama. Roll it past the much closer
  // moving patrol, its searchlight and the individually projected ramps.
  function distant(t){
    const {a,cs,sn,horizon}=pose,slide=round(212*a),rise=round(horizon-105);
    c.fillStyle='#030714';c.fillRect(-20,-20,760,450);
    c.globalAlpha=.094+.29*lightning;
    c.drawImage(bg,0,0,720,194,slide-351,-16,1100,horizon+39);
    c.globalAlpha=1;
    if(lightning>.01){
      c.save();c.beginPath();c.rect(-20,-20,760,horizon+57);c.clip();
      c.translate(0,-8);c.scale(1,(horizon+18)/189);storm(t);c.restore()
    }
    flats.draw(pose,lightning);
    c.save();c.translate(slide,rise);
    drift(t,24,11,.12+lightning*.49);
    for(let i=0;i<27;i++){
      const z=(i*3%7)/7,u=(150+i*151.1+t*(4+z*5))%1240-415;
      const v=6+(i*47.3)%79+sin(i+t*.72)*2,scale=.14+z*.3;
      ship(u,v,scale,'#101923','#040812',i%4===2)
    }
    c.restore();
    fleet.draw(pose,t);
    c.save();c.translate(slide,rise);
    for(let i=-6;i<14;i++){
      let x=-32+i*65+31*sin(i*9.14+3),y=106+abs(i*5)%9;
      const firelight=.34+.12*sin(t*6+i)+.11*cos(11*t+i*9);
      for(let j=0;j<10;j++){
        const u=(j*.1+t*.19)%1,h=(15+abs(i*5%25))*u;
        c.globalAlpha=(1-u)*.79;
        c.drawImage(dirtCloud,x-9-h,-h+y-11,17+h*.87,16+h*.64)
      }
      c.globalAlpha=1;
      lamp(x,y-3,74,41,'#fa4812',firelight*.87);
      lamp(x,y+8,45,14,'#ff8727',firelight*.72);
      for(let j=0;j<15;j++){
        let v=j-7,h=round((1-abs(v)/8)*N(t*9+i,j)*(4+abs(i*7%11)));
        rect(x+v,y-h,1,h,'#f65719');rect(x+v,y-h*.55,1,h*.55,'#ffdf81')
      }
      reflection(x,114,24,59,'#ff7d37',firelight)
    }
    for(let j=-6;j<11;j++){
      const t0=(1.36+j*.137+t*.037)%1,h=max(0,.24-t0,t0-.76);
      const x=11+79*j+21*sin(j*3.76),y=125+10*sin(j*11)-h*h*3600;
      if(y+rise<-25||x+slide<-30||x+slide>W+30)continue;
      c.globalAlpha=.69;
      const gate=clamp((.24-abs(t0-.5))*21,0,1);
      landingStack.draw(x,y,.26+.068*cos(j*4.9),clamp(round(a*6)/6+.17*((j+6)%3-1),-.4,PI/2),.18,gate,lightning,(j+6)%3);
      c.globalAlpha=1;
      if(!h)fleet.ranks(x,y,j,t,pose)
    }
    c.restore();
    drift(t,horizon-29,23,.16+.39*lightning);
    const patrol=project(529-17*sin(t*.14),300+8*sin(t*.15),144+5*sin(t*.67));
    const sx=round(patrol.x),sy=round(patrol.y),pool=project(443+78*sin(.55*t),261+31*sin(.51*t+.4));
    const lx=pool.x,ly=pool.y;
    ship(sx,sy,patrol.s,'#172333','#060912');
    c.save();c.translate(sx,sy+4);c.rotate(atan2(ly-sy,lx-sx)-PI/2);
    c.globalCompositeOperation='lighter';c.globalAlpha=.47;
    c.drawImage(shaft,-42,0,84,hypot(ly-sy,lx-sx));c.restore();
    lamp(sx,sy+4,30,14,'#a5dfff',.96);lamp(sx,sy+4,77,3,'#c1eaff',.88);
    rect(sx-3,sy+3,7,2,'#f0ffff');
    lamp(lx,ly,96,23,'#95d5ff',.37);reflection(lx,ly-4,67,56,'#8fcbf5',.56);
    return pool
  }

  function approach(d,id){
    const u=elapsed-d.at;
    if(u<0||u>d.duration+4.15)return;
    const fall=max(0,1-u/2),lift=clamp((u-2.6-d.duration)/1.55,0,1);
    const alt=fall*fall*298+lift*lift*324;
    const gate=clamp(min((u-1.92)*3.7,(d.duration+2.6-u)*3.3),0,1);
    const dx=d.x-51+alt*.10,dy=d.y-2+alt*.027*(id%3-1);
    const pt=project(dx,dy);
    const yaw=clamp(pose.a+(id%3-1)*.154+.04*sin(id*8+.9)+alt*.00073,-.45,PI/2);
    const flat=clamp(pose.tilt/pt.w,.19,.395);
    const s=pt.s*(.935+.205*pose.cs);
    const x=pt.x+50*sin(yaw)*s,y=pt.y-50*cos(yaw)*flat*s;
    const v=y-alt*pt.s;
    if(x<-160||x>880||v<-97)return;
    const w=clamp((alt+4)/23,.1,1);
    c.globalAlpha=.65*clamp(1-alt/280,0,1);
    oval(x,y,69*s,13*s,'#01030a');c.globalAlpha=1;
    if(gate>.03){
      const b=pt.x,by=pt.y;
      lamp(b,by+5,98*s,40*s,'#ff6212',gate*.68);
      const L=project(dx-102,dy-9),R=project(dx-102,dy+9);
      const g=c.createLinearGradient(b,by,(L.x+R.x)/2,(L.y+R.y)/2);
      g.addColorStop(0,'#ffad5098');g.addColorStop(1,'#ff692100');
      c.globalAlpha=gate;
      poly(g,b-14*s*cos(yaw),by-5*s-7*s*sin(yaw),b+14*s*cos(yaw),by+7*s*sin(yaw),R.x,R.y,L.x,L.y);
      c.globalAlpha=1;reflection(b,by,61*s,107*s,'#ffa348',.84*gate)
    }
    for(const sign of [-1,1]){
      const eu=(50*sign*cos(yaw)-7*sin(yaw))*s,ev=(7*cos(yaw)+50*sign*sin(yaw))*flat*s;
      const ex=x+eu,ey=v+ev;
      const f=sin(id*125+time*53+sign)*.15+.91;
      let dl=s*(9+28*w)*f;
      lamp(ex,ey+7,47*s,58*s,'#ff5a12',.85*w);
      c.globalAlpha=w*.85;
      poly('#ff631991',ex-9*s,ey-7,ex+9*s,ey-7,ex+5*s,ey+dl*.72,ex-3,ey+dl,ex-8,ey+dl*.56);
      poly('#ffde8e',ex-6*s,ey-7,ex+6*s,ey-7,ex,ey+dl*.54);c.globalAlpha=1;
      if(alt<58){
        lamp(ex,ey+alt*pt.s,55*s,16*s,'#ff7734',.47*f*w);
        reflection(ex,ey+alt*pt.s,37*s,55*s,'#fa752d',.5*w);
        for(let j=0;j<21;j++){
          const z=(time*1.9+j*.48)%1;
          c.globalAlpha=(1-z)*w*.8;
          rect(ex+sign*z*57*s,y+ev+sin(j*143)*10*s-11*z,5+sin(j*10)*4,1,'#c5d5d8')
        }
        c.globalAlpha=1
      }
    }
    landingStack.draw(x,v,s,yaw,flat,gate,lightning,id%3)
  }

  // The closest Gatling is a lengthwise sprite stack. Each slice is a
  // cross-section of the six bores, their coolant rings or the breech.
  // Projecting each slice at its own depth gives the barrel foreshortening.
  let rotary;
  function boreSheet(){
    const atlas=layer(96*16,96*6),ctx=atlas.getContext('2d');
    const pix=ctx.createImageData(atlas.width,atlas.height),data=pix.data;
    function paint(k,i,j,v,color){
      const index=((floor(k/16)*96+48+j)*atlas.width+k%16*96+48+i)*4;
      data[index]=color?color[0]:v*.86;
      data[index+1]=color?color[1]:v;
      data[index+2]=color?color[2]:v*1.17+3;
      data[index+3]=255
    }
    // Iterate only the occupied discs. The three heat levels share every
    // rotation, so a single normal calculation paints all three versions.
    const cold=[96,33,21],warm=[238,69,19],hot=[255,171,62];
    for(let k=0;k<24;k++)for(let axis=0;axis<7;axis++){
      const t=k*PI/72+axis*PI/3;
      const cx=axis===6?0:23*cos(t),cy=axis===6?0:23*sin(t);
      for(let i=ceil(cx-9);i<=cx+9;i++)for(let j=ceil(cy-9);j<=cy+9;j++){
        const dx=i-cx,dy=j-cy,r2=dx*dx+dy*dy;
        if(r2>81)continue;
        const b=atan2(dy,dx),l=cos(b+2.01);
        let v=l>.91?85:l>.51?44:l>.25?18:l>-.58?10:4;
        if(axis===6)v*=.55;
        if(l>.78&&l<.86)v=12;
        if(sin(b*3+atan2(j,i))>.4&&l>.5)v+=14;
        const wire=abs(sin(b*3-.2))<.25||r2<25;
        paint(k,i,j,v,wire&&cold);paint(k+24,i,j,v,wire&&warm);paint(k+48,i,j,v,wire&&hot)
      }
    }
    for(let i=-46;i<=46;i++)for(let j=-46;j<=46;j++){
      const radius=hypot(i,j),theta=atan2(j,i),ang=theta*12;
      const rib=cos(ang)>.22,slot=cos(ang)<-.72;
      const l=cos(theta+1.98),grain=N(i*.6,j*.61);
      const base=(l>.9?66:l>.54?43:l>-.14?24:9)*(rib?1.13:slot?.42:.81);
      const glint=abs(sin(ang))>.95&&l>0?16:0;
      for(let k=72;k<96;k++){
        let v=(base+glint)*(.78+.42*grain),color;
        const section=k-72,big=section>=12;
        const r=(big?43:35)+(rib?3:0)-(slot?1:0);
        if(radius>r)continue;
        switch(section%12){
          case 0:v=3;break;
          case 1:v*=2.05;break;
          case 2:v*=.88;break;
          case 3:if(rib)v=5;else v*=.63;break;
          case 4:if(!slot)color=[137,56,31];break;
          case 5:if(!slot)color=[235,81,29];break;
          case 6:if(!slot)color=[255,183,83];break;
          case 7:v=slot?5:14;break;
          case 8:if(!rib)v=6;else v*=1.54;break;
          case 9:v=l>.8?125:16;break;
          case 10:v*=.54;break;
          case 11:if(!slot)color=[41,24,24];break
        }
        if(radius<r-5)v*=.5;
        if(radius<r-9)v*=.33;
        paint(k,i,j,v,color)
      }
    }
    ctx.putImageData(pix,0,0);return atlas
  }
  // The original hand-pixelled hull is a pair of textures wrapped over
  // the curved shell. Each vertical meridian has a distinct depth. Draw
  // the three moving stacks between the inner skin and armored openings.
  const skin=layer(224,336),cheeks=layer(224,336);
  function wrap(texture){
    const shift=hang();
    if(!progress){c.drawImage(texture,0,round(shift));return}
    let left=-1;
    for(let x=0;x<=213;x++){
      const u=-47-.0085*(x-130)**2;
      const top=point(x,u,266+u/spread-shift),right=round(top.x);
      if(x&&right>0&&right>left&&left<W){
        c.drawImage(texture,x-1,0,1,336,left,round(top.y),right-left,round(336*top.s))
      }
      left=right
    }
  }
  function hull(guns){
    const pulse=mode==='fight'&&elapsed<2.45?sin(PI*elapsed/2.45):0;
    const keel=point(106,mooring,-73),back=point(116,mooring,108);
    if(keel.x>-205&&keel.y<H+120){
      c.save();c.translate(round(keel.x),round(keel.y));c.scale(keel.s,keel.s);
      oval(0,0,92,11,'#030610b3');oval(0,0,59,6,'#00030caa');
      for(let i=0;i<4;i++){
        const v=(i*.25+time*.46)%1;
        c.globalAlpha=(1-v)*.31;
        circle(0,0,40+v*97,5+v*12,'#87a6bb',1)
      }
      for(let i=0;i<136;i++){
        const v=(time*(.35+(i%7)*.068)+i*.384)%1;
        c.globalAlpha=(1-v)*(.45+.27*pulse);
        rect(Math.sign(sin(7*i))*(13+v*102),sin(i*52)*8-v*v*17,1+i%7,1,i%4?'#7990a2':'#d5edff')
      }
      lamp(0,-8,137,18,'#81beed',pulse*.37);c.restore()
    }
    if(back.x>-270){
      lamp(back.x,back.y-25,200,212,'#5681b2',.22+lightning*.24);
      lamp(back.x-60,back.y,67,157,'#72a0ba',.29+lightning*.43)
    }
    const visible=pose.t<.9999;
    if(visible){
      c=skin.getContext('2d');c.clearRect(0,0,224,336);c.drawImage(shell,0,0);
      for(let y of [104,140,188,225,265]){
        lamp(round(axis(y)-profile(y)*.5),y,7,27,'#e54310',.21+.08*sin(y+time*2)+pulse*.18)
      }
      for(let y of [77,271]){
        lamp(129,y,63,10,'#ff400d',.36+pulse*.33);
        lamp(145,y,19,3,'#ff8a21',.4+.12*sin(time*3))
      }
      c.save();c.globalCompositeOperation='lighter';
      c.globalAlpha=.04+lightning*.96;c.drawImage(edgeMasks[0],0,0);
      if(muzzleLight>.01){c.globalAlpha=muzzleLight*.93;c.drawImage(edgeMasks[1],0,0)}
      c.restore();
      const crest=elapsed*149-28;
      for(let y=crown;y<=319;y++){
        const x=shieldRim[y-crown],lit=mode==='fight'?max(0,1-abs(y-crest)/49):0;
        c.globalAlpha=clamp((damage*.95+lightning*.25+.036+.61*lit+.065*muzzleLight)*(.84+.16*sin(y+time*8)),0,1);
        rect(x,y,2,1,'#b9e6ff');rect(x+3,y,1,1,'#afd7ee')
      }
      c.globalAlpha=1;c=screen;wrap(skin)
    }
    for(let m of guns)barrel(m);
    if(visible){
      c=cheeks.getContext('2d');c.clearRect(0,0,224,336);c.drawImage(muzzleHoods,0,0);
      for(let [i,p] of pads.entries()){
        const y=p.y-12,ready=mountExtension(i);
        const on=p.light*(reduced?.23:1);
        for(const sign of [-1,1]){
          const h=y+sign*round(12+6*ready),front=round(rib[h][1]),rear=p.x-17;
          poly('#0a0e13',rear,h+sign*8,front-5,h+sign*6,front+2,h,p.x+6,h-sign*2,rear,h+sign*3);
          line(p.x+6,h-sign*2,front+2,h,sign<0?'#53585b':'#353a3e');
          line(rear,h+sign*3,p.x+6,h-sign*2,'#343b44');
          c.globalAlpha=clamp(.12+on*.8+lightning*.4,0,1);
          line(p.x+6,h-sign*2,front+2,h,lightning>.45?'#d1ebff':'#ff943b');c.globalAlpha=1
        }
        lamp(p.x+12,y,18,21,'#ff4713',p.heat*.35+on*.47);
        if(ready>0)lamp(p.x-15,y+9,23,5,'#ff4514',.2+on*.64);
        if(!numberedPads())turretMarks(p,i,p.x+9,y)
      }
      c=screen;wrap(cheeks)
    }
    if(keel.y<H+40&&keel.x>-90){
      c.save();c.beginPath();c.rect(0,keel.y-60,max(0,keel.x+191),87);c.clip();
      drift(time,keel.y-58,53,.26+lightning*.36+.4*pulse);c.restore()
    }
    if(pose.t>.56){
      const t=ease((pose.t-.56)/.44);
      c.drawImage(plates,0,round(15+133*(1-t)));
      lamp(123,364,166,73,'#ec5f21',pads[1].light*t*(reduced?.07:.32))
    }
    for(let m of guns)discharge(m)
  }

  function muzzle(i,g){
    const b=point(g.bx,g.bu,g.bz),p=point(g.x,g.u,g.z);
    return {...p,bx:b.x,by:b.y,base:b.s,i}
  }
  const collars=[[0,6],[13,29],[96,117],[185,209],[215,269]];
  function barrel(m){
    if(min(m.y,m.by)>H+88||max(m.y,m.by)<-85||max(m.x,m.bx)<-93)return;
    if(!rotary)rotary=boreSheet();
    const p=pads[m.i],h=p.heat,t=round(p.rotation*72/PI)%24;
    const angle=t+24*(h>.76?2:h>.18?1:0);
    const dx=m.bx-m.x,dy=m.by-m.y,n=clamp(ceil(hypot(dx,dy)),54,440);
    const hot=h>.74?6:h>.16?5:4;
    for(let j=0;j<=n;j++){
      const u=j/n,d=round(278*u);
      let slice=angle;
      for(const [start,end] of collars){
        if(d<start||d>end)continue;
        let l=d-start,r=end-d;
        const k=l===0||r<2?0:l===1||r===2?1:l===3?9:l<6?2:r<5?10:r===5?9:r<9?7:l<9?hot:2;
        const wide=start>176?12:0;
        slice=72+wide+(start===215&&l>11?(l%13<3?7:l%13===3?1:l<33?8:2):k);
        break
      }
      if((d>=35&&d<=41)||(d>=169&&d<=174))slice=72+(d===35||d===169?1:7);
      if(d>=269)slice=84+(d===269?1:7);
      let size=round((18+3*u)*mix(m.s,m.base,u)*(1-.18*pose.t)*(d>=215?1.25:1));
      let x=round(m.x+dx*u),y=round(m.y+dy*u);
      if(y<-size||y>H+size||x<-size||x>W+size)continue;
      c.drawImage(rotary,(slice%16)*96,floor(slice/16)*96,96,96,x-(size>>1),y-(size>>1),size,size)
    }
    // Open jacket vents and metal cheeks around the moving spindle.
    if(h>.08){
      lamp(m.x,m.y,25+39*pose.t,21+30*pose.t,'#ff4213',h*.38);
      beamGlow(m.x,m.y,m.bx,m.by,12+29*pose.t,'#fc4e12',h*.16)
    }
    if(lightning>.05)beamGlow(m.x-13,m.y-10,m.bx-24,m.by-41,53,'#b3ddff',lightning*.28);
  }
  const plates=layer();
  function plateArt(){
    let prev=c;c=plates.getContext('2d');
    const random=rng(36283);
    // Battered hydraulic shrouds at the two edges of the firing slit.
    for(const u of [-1,1]){
      c.save();
      if(u===1){c.translate(720,42);c.scale(-1,1)}
      const steel='#18212d',shadow='#04060a';
      poly(shadow,0,272,18,275,75,326,114,342,136,364,161,365,205,411,0,411);
      poly(steel,0,276,16,277,72,326,44,327,13,309,0,308);
      line(0,274,16,275,'#606f7e');line(16,275,73,325,'#687480');
      for(let j=0;j<13;j++){
        const x=j*4,y=280+j*3.43;
        line(x,y,x-9,y+9,'#03060b',3);line(x+2,y,x-5,y+8,'#30404d')
      }
      poly('#121925',0,311,69,330,104,342,116,355,80,356,36,339,0,338);
      line(0,311,72,331,'#435464');line(74,331,104,342,'#788995');
      for(let i=0;i<10;i++){
        rect(2+i*6,317+i*1.8,4,2,'#6a2518');
        rect(2+i*6,317+i*1.8,3,1,i%3?'#bd5029':'#ffd38a')
      }
      for(let j=0;j<3;j++){
        let y=347+j*19;
        poly(steel,0,y-4,46,y-2,98,y+12,106,y+17,44,y+4,0,y+2);
        line(0,y-4,46,y-2,'#526272');line(46,y-2,100,y+12,'#39424f')
      }
      poly('#0a0e15',70,343,117,347,167,372,197,405,104,405,79,376);
      poly('#222b34',71,343,112,346,172,377,128,375);
      line(71,343,112,346,'#797972');line(114,347,171,376,'#525e69');
      for(let j=0;j<4;j++){
        const x=100+j*11,y=358+j*5;
        line(x,y,x+13,y-1,j===3?'#a55c3a':'#05070c',3)
      }
      c.globalCompositeOperation='source-atop';
      for(let n=0;n<1700;n++){
        let x=random()*203,y=272+random()*135;
        rect(x,y,n%5?1:4,1,n%5===0?'#00010a7d':n%11===0?'#96989e62':'#69534855')
      }
      c.restore()
    }
    c=prev
  }
  plateArt();

  const order=[];
  function advance(light,m){
    // Draw a separate depth-sorted list so changing views never changes
    // target priority or simulation order.
    order.length=0;
    for(let e of units){
      const p=project(e.x,e.y);
      if(p.x<-65||p.x>785||p.y>H+150||e.hp<=0)continue;
      p.e=e;order.push(p)
    }
    order.sort((a,b)=>b.d-a.d);
    for(let obj of order){
      const {e,x,y,s}=obj;
      const yaw=pose.a+clamp((e.y-266)*.003-.031*(e.lane-e.y),-.53,.53);
      const lit=max(lightning,1-((x-light.x)/63)**2-((y-light.y)/23)**2);
      const size=s*(e.kind===1?.86:e.kind===3?1.22:1)*(.70+.196*pose.cs);
      let z=round(6*size);
      rect(x-z,y-1,z*2,2,'#03030bd4');
      if(mode==='fight'&&e.charge&&!e.fired){
        let f=e.charge/2.45;
        c.globalAlpha=.23+.7*f;
        trace(x,y-12*s,m.bx,m.by,'#f84437',1);
        c.globalAlpha=1;lamp(x,y-12*s,37*s,31*s,'#ff3b1a',.7*f)
      }
      stackedRanks.draw(e,x,y,size,yaw,lit);
      if(e.kind!==3&&floor(e.step*1.3)%4===0){
        rect(x+2*s,y-1,2*s,1,'#8da3b9ab');rect(x-4*s,y+1,3*s,1,'#9eafbe61')
      }
    }
  }
  // Project flight time along each bolt in reciprocal depth. The guns
  // above and below the camera rake the field from outside the frame.
  function trace(x,y,X,Y,k,width){
    c.strokeStyle=k;c.lineWidth=width;c.beginPath();
    c.moveTo(round(x),round(y));c.lineTo(round(X),round(Y));c.stroke()
  }
  function firelines(guns){
    c.save();c.globalCompositeOperation='lighter';
    const flash=reduced?.22:1;
    for(let s of shots){
      if(s.age<0)continue;
      const dest=project(s.x,s.y,1.5);
      const source=s.origin?point(s.origin.x,s.origin.u,s.origin.z):guns[s.mount];
      const ox=source.x+s.bore*pose.cs*source.s*.55;
      const oy=source.y+s.bore*source.s*(.89-.52*pose.cs);
      let a=s.age/s.life,b=max(0,a-s.length*(s.hot?1.42:1.04)/s.distance);
      const k=clamp(dest.w/source.w,.43,8);
      a=a*k/(1+a*(k-1));b=b*k/(1+b*(k-1));
      let dx=dest.x-ox,dy=dest.y-oy;
      let x=ox+dx*a,y=oy+dy*a,X=ox+dx*b,Y=oy+dy*b;
      let width=(s.hot?1.38:1.02)*(.88+.18*pose.t+pose.t*(1-a)*1.38);
      beamGlow(X,Y,x,y,11*width,'#fd3c0b',flash*(s.hot?.77:.44));
      trace(X,Y,x,y,'#ff280e58',width*2.65);
      trace(X,Y,x,y,'#ff440cc4',width*1.74);
      trace(X+(x-X)*.28,Y+(y-Y)*.28,x,y,'#ffd39c',width);
      trace(X+(x-X)*.78,Y+(y-Y)*.78,x,y,'#f5fcff',width*.8);
      lamp(x,y,22,14,'#ff650c',flash*.65);
      if(s.hot){
        // Below a hot round the light slides along the wet beach, growing
        // tighter as the round descends. Use the round's true flight time.
        const t=s.age/s.life,g=s.origin;
        if(g){
          const h=point(mix(g.x,s.x,t),mix(g.u,(s.y-266)*spread,t));
          const radius=min(117,(56-30*t)*h.s);
          lamp(h.x,h.y,radius*1.5,radius*.32,'#ff5514',flash*(.08+t*.36))
        }
      }
    }
    c.restore()
  }
  function debris(guns){
    const m=guns[1];
    let intensity=reduced?.27:1;
    for(let f of fx){
      if(f.age<0)continue;
      const a=f.age/f.life,b=1-a;
      if(f.type==='case'){
        const gun=pads[f.mount];
        const {x,y,s,w}=point(gun.x-10+f.vx*f.age*.24,mooring+11+f.age*99,266+mooring/spread-f.y);
        if(w<.05||x<0||x>W||y<0||y>H)continue;
        const r=clamp(s*.65,.95,3.3),dx=cos(19*a)*3*r,dy=sin(19*a)*2.5*r;
        lamp(x,y,5*r,5*r,'#fe5412',b*.58);
        trace(x,y,x+dx,y+dy,'#763426',r*1.8);
        trace(x+1,y-1,x+dx,y+dy-1,'#ef9a3a',r*.8);continue
      }
      if(f.origin){
        const o=f.origin,t=f.age;
        const {x,y,s,w}=point(o.x+f.vx*t*.39,o.u+f.vx*t*.53,o.z+((f.lane??f.y)-f.y)*.49);
        if(w<.07||x<-45||x>W+45||y<-45||y>H+45)continue;
        if(f.type==='steam'){
          const size=(1.2+a*2.6)*f.size*min(3.6,s);
          c.globalAlpha=.24*b;c.drawImage(steamCloud,x-size,y-size,2*size,2*size)
        }else{
          c.globalAlpha=.93*b;
          trace(x,y,x-f.vx*.009*s,y-f.vy*.006*s,f.k,clamp(s*.51,1,2))
        }
        c.globalAlpha=1;continue
      }
      if(f.type==='steam')continue;
      if(f.x<205){
        if(f.type==='ring'||f.type==='flash'||f.type==='bit'){
          const q=point(f.x,mooring,266+mooring/spread-f.y);
          if(f.type==='ring')circle(q.x,q.y,2+f.size*a*q.s,2+f.size*a*q.s*.75,f.k);
          else if(f.type==='flash')lamp(q.x,q.y,176,138,'#ff7132',b*intensity);
          else rect(q.x,q.y,q.s,q.s,f.k)
        }
        continue
      }
      const height=f.lane!=null?f.lane-f.y:0;
      let p=project(f.x,(f.lane??f.y)+((f.vx||0)*a*.075),height);
      const x=p.x,y=p.y,s=p.s;
      if(x<-100||x>820||y>H+115)continue;
      c.globalAlpha=min(1,b*2.5);
      switch(f.type){
        case 'strike':{
          let power=b*intensity*f.size;
          lamp(x,y,53*s,21*s,'#ff5511',power);
          lamp(x,y,20*s,13*s,'#ffcb65',power);
          rect(x-3*s,y,8*s,1.45*s,'#ff791d');
          rect(x-s,y-s,3*s,2*s,'#fff4b5');
          if(f.size>.9)reflection(x,y+2,24*s,37*s,'#ff8612',power);
          break
        }
        case 'mud':case 'shard':{
          const vx=(f.vx||0)*s,vy=f.vy*s;
          trace(x,y,x-vx*.005,y-vy*.018,f.k,f.chip?1.3:max(1,s));
          if(f.chip&&a<.25)rect(x,y,1.5*s,1.4*s,white);
          break
        }
        case 'body':{
          const v=cos(a*8)*4*s,u=sin(a*8)*4*s;
          trace(x-v,y-u,x+v,y+u,'#090e18',4*s);
          rect(x+v,y+u,2*s,s,fire);break
        }
        case 'silt':case 'cloud':{
          let w=f.size*s*(.61+1.6*a);
          c.globalAlpha=b*.91;
          c.drawImage(dirtCloud,x-w,y-w,w*2,w*2);break
        }
        case 'line':
          beamGlow(x,y,m.x,m.y,41,'#ff421c',intensity*b);
          trace(x,y,m.x,m.y,fire,5*b);trace(x,y,m.x,m.y,'#fff0bc',2*b);break;
        case 'ring':circle(x,y,f.size*a*s,f.size*a*s*.4,f.k);break;
        case 'flash':
          lamp(x,y,218*s,177*s,'#ff661e',b*intensity);
          lamp(x,y-7,88*s,78*s,'#fff4c4',b*intensity);
          break;
        case 'plume':
          for(let j=-4;j<=4;j++){
            let u=x+j*a*s*18;
            poly(j%3?'#231818':'#faa250',x-9*s,y,u,y-a*b*(221+74*sin(j*13))*s,x+9*s,y)
          }
          break;
        case 'bit':rect(x,y,s,s,f.k);break
      }
    }
    c.globalAlpha=1
  }
  function discharge(m){
    const p=pads[m.i],b=p.light*(reduced?.21:1),x=m.x,y=m.y;
    if(y<-135||y>H+135||x<-192||x>W+192)return;
    c.save();c.translate(x,y);const factor=clamp(m.s*.39+.13,.45,1);
    c.scale(factor,factor);c.translate(-x,-y);
    if(b>.001){
      const norm=66*b/max(1,hypot(x-m.bx,y-m.by)),u=x+(x-m.bx)*norm,v=y+(y-m.by)*norm;
      lamp(x,y,207,128,'#f9420d',b*.68);
      lamp(x,y,135,4,'#ffb24f',b*.64);lamp(x,y,69,55,'#ff8923',b);
      // Close rain catches the firing pulse a little beyond the hot core.
      c.save();c.globalAlpha=min(.85,b);
      for(let j=0;j<48;j++){
        const u=(time*3.87+j*.738)%1;
        const dx=131*sin(j*93.27)+29-58*u,dy=u*172-86;
        trace(x+dx,y+dy,x+dx-4,y+dy+10,j%4?'#ffae685b':'#ffdb8fc2',1)
      }
      c.restore();
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha=clamp(1.65*b,0,1);
      for(let j=0;j<13;j++){
        let angle=j*2.4+time*5,z=(22+19*sin(time*63+j*19))*b;
        let sx=x+12*sin(angle),sy=y-13*cos(angle);
        trace(sx,sy,sx+sin(angle)*z+z*.62,sy-cos(angle)*z-z*.2,'#ff5d11',j%3===0?2:1)
      }
      poly('#ff9b30',x-14,y-10,(u+x)*.5,(v+y)*.5,x+10,y-10,u,v,x+9,y+7,x-10,y+13);
      lamp(x+3,y,58,42,'#fff0bb',b);c.restore()
    }
    if(m.i===1&&batteryState==='Venting')for(let i=0;i<12;i++){
      const k=(1.65-cycle)*.6+i*.034,s=13+51*k;
      c.globalAlpha=clamp((1-k)*.38,0,1);
      c.drawImage(steamCloud,x-19-k*85+26*sin(i)-s,y-20-k*65+19*cos(i)-s,s*2,s*2)
    }
    if(batteryState==='Cooling'&&p.residual>.1){
      const age=time-endingAt;
      for(let i=0;i<10;i++){
        const k=(age-.055-.045*i)/.96;
        if(k<=0||k>=1)continue;
        const w=9+43*k,j=i+m.i*17;
        c.globalAlpha=p.residual*.33*sin(k*PI)*(1-k);
        c.drawImage(steamCloud,x-w+13*sin(j*23)-68*k,y-w-5+10*cos(j*8)-54*k,w*2,w*2)
      }
    }
    c.restore()
  }
  function priorityZone(){
    const p=pads[focus>=0?focus:active];
    if(mode!=='build'||!p||focus<0&&!p.focus)return;
    const r=types[0].range+(p.lv-1)*18;
    c.save();c.setLineDash([5,5]);c.strokeStyle='#ffd487bb';c.fillStyle='#ffcd6610';
    c.beginPath();
    for(let i=202;i<=325;i++){
      const pt=project(p.x+sqrt(r*r-((i-p.y)*1.42)**2),i);
      c.lineTo(pt.x,pt.y)
    }
    for(let j of [325,202]){const pt=project(240,j);c.lineTo(pt.x,pt.y)}
    c.closePath();c.fill();c.stroke();c.restore();
    const pt=focus>=0?mouse:p.focus;
    const {x,y,s}=project(pt.x,pt.y);
    circle(x,y,22*s,7*s,'#110907',3);
    circle(x,y,22*s,7*s,gold);
    rect(x-5,y,11,1,gold);rect(x,y-5,1,11,gold)
  }
  function numberedPads(){return max(progress,target)>.025}
  function render(dt){
    stepCamera(dt);
    c=screen;c.save();c.imageSmoothingEnabled=false;
    const framing=battleFraming();
    if(!reduced&&framing>0){
      const dx=round(panX*.68+shake(shock)),dy=round(panY+shake(shock)-kick*.16);
      const zoom=min(1,elapsed*1.8)*framing;
      c.translate(-8*zoom+dx,-8*zoom+dy);c.scale(1+16*zoom/W,1+16*zoom/H)
    }
    sfx.perspective(pose.t);
    const sweep=distant(time),guns=pads.map((p,i)=>muzzle(i,gunPose(i)));
    for(const scar of scars){
      if(!scar||time-scar.at>=6)continue;
      const {x,y,s}=project(scar.x,scar.y);
      if(x<-55||x>W+55||y>H+55)continue;
      c.globalAlpha=(1-(time-scar.at)/6)*.7;
      rect(x-scar.w*s*.5,y,scar.w*s,scar.h*s,'#06040b');
      if(scar.glint)rect(x+3*s,y+s,scar.glint*s,1,'#906d4d93')
    }
    c.globalAlpha=1;
    if(framing>0){
      c.save();c.globalAlpha=framing;c.translate(0,pose.horizon-164);skirmish(elapsed);c.restore()
    }
    const craft=[];
    for(let i=0;i<drops.length;i++){
      const d=drops[i];
      if(mode==='lost'&&!d.started)continue;
      if(elapsed>=d.at&&elapsed<=d.at+d.duration+4.15)craft.push({d,i,depth:project(d.x,d.y).d})
    }
    craft.sort((a,b)=>b.depth-a.depth);
    for(let q of craft)approach(q.d,q.i);
    drift(time,pose.horizon+46,32,.125+lightning*.34);
    advance(sweep,guns[1]);debris(guns);firelines(guns);hull(guns);
    if(lightning>0)lamp(370,148,500,359,'#99c4fe',lightning*.31);
    if(damage>0||mode==='lost')lamp(360,367,698,288,'#ff3922',mode==='lost'?.73:damage*.56);
    weather(time);exposure(time);
    priorityZone();
    c.restore()
  }
  return {
    get active(){return target>.5},get progress(){return progress},get target(){return target},
    turn,numberedPads,pick,project,render
  }
})();
