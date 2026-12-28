'use strict';
// The lander's plan is sliced into 56 one-pixel decks. Both weather palettes
// use identical geometry. +z is the bow, projected down the screen at yaw 0.
const landingStack=(()=>{
  const S=136,D=120,L=56,poses=new Map();
  const paint=[
    ['#020409','#0b1019'],['#060a11','#141d2b'],['#0a101a','#1a2636'],
    ['#101722','#223043'],['#151f2d','#2d4055'],['#1e2a3a','#41566d'],
    ['#2d3e51','#617992'],['#465972','#92aec9'],['#7a91a5','#d8f6ff'],
    ['#301717','#482a2e'],['#713125','#a34e3c'],['#b25735','#e78f60'],
    ['#e04927','#ff6943'],['#ffbd78','#ffe5a7'],['#afdaec','#eeffff']
  ];
  // Indexed top-down textures share one byte per texel for both palettes.
  const materials=new Uint8Array(S*D*L);
  const color=paint.map(pair=>pair.map(k=>{
    const v=parseInt(k.slice(1),16);
    return new Uint32Array(new Uint8Array([v>>16,v>>8,v,255]).buffer)[0]
  }));
  color.unshift([0,0]);
  function build(){
    let deck=0,side=1;
    function box(x,z,w,d,i){
      const start=deck+(z+D/2)*S+S/2+(side<0?-x-w:x);
      for(let p=start;p<start+S*d;p+=S)materials.fill(i+1,p,p+w)
    }
    // Chamfer the corners in plan; preserve sufficient depth on the
    // leading lip for nearest sampling even at shallow camera angles.
    function plate(x,z,w,d,cut,i){
      box(x+cut,z,w-2*cut,d,i);
      for(let j=0;j<cut;j++){
        box(x+j,z+cut-j,1,d-2*(cut-j),i);
        box(x+w-1-j,z+cut-j,1,d-2*(cut-j),i)
      }
    }
    for(let h=0;h<L;h++){
      deck=h*S*D;
      if(h>=4&&h<=39){
        const inset=max(0,10-h,h-32);
        plate(-33+inset,-45,66-2*inset,94,8,h<11?0:h<32?1:3);
        // Central troop bay with an overhanging brow and inset shutter.
        plate(-21,14,42,37,3,h<7?2:h<31?0:3);
        if(h>30){
          const tip=54-max(0,h-33);
          plate(-25,-28,50,tip+28,5,h===32?6:h===33?1:h===39?5:4);
          if(h>=34&&h<=38)box(-18,tip-6,36,6,h<37?0:2);
          if(h===35){
            for(let u=-14;u<15;u+=5)box(u,tip-5,3,5,u<0?11:10)
          }
          if(h===39){
            box(-21,-21,42,62,2);box(-20,-20,40,60,4);
            box(-8,-17,16,55,3);box(-1,-13,2,49,2);
            for(let j=0;j<13;j++){
              const u=(j*17)%36-18,v=17+j*5%20;
              box(u,v,1+j%4,1,j%3?3:6)
            }
          }
        }
      }
      // Upper wheelhouse, armored slit windows, spine and a single dorsal mast.
      if(h>=40&&h<=49){
        let bevel=max(0,h-45)*2;
        plate(-22+bevel/2,-34,44-bevel,57-bevel,7,h===40?1:h===49?6:4);
        if(h>=43&&h<=46){
          plate(-20,-13,40,37-bevel,6,0);
          if(h===45)for(let i=-3;i<=3;i++)box(4*i-1,17-bevel,3,7,abs(i)===3?6:8)
        }
        if(h===49){
          box(-12,-24,24,32,4);box(-6,-21,12,28,3);
          for(let i=0;i<4;i++)box(-5,-19+i*6,10,3,1)
        }
      }
      if(h>=49){
        if(h<=51)plate(-8,-26,16,17,3,h===51?5:1);
        box(5,-20,2,6,h===55?12:3);
      }
      for(const s of [-1,1]){
        side=s;
        // A glazed return along each side of the armored wheelhouse.
        if(h>=43&&h<=46){
          box(19,-22,3,33,h===46?5:0);
          if(h===45)for(let z=-19;z<12;z+=6)box(20,z,2,4,z>0?8:6)
        }
        // Split landing shoes and telescoping suspension.
        if(h<=15){
          for(const z of [-30,34]){
            if(h<=3)plate(21,z-8,17,16,2,h===3?5:0);
            box(25,z-4,7,9,1);box(26,z-3,2,8,h>=4&&h<=8?6:2);
          }
        }
        // Sloping shoulder armor. The red unit stripe runs over the roof,
        // down the bow and around the sides of the forward hinges.
        if(h>=8&&h<=41){
          let a=max(0,h-33),b=max(0,13-h);
          let tip=50-a-b,base=h<13?1:h<32?2:h<40?4:5;
          plate(19,-42,19-floor(a/2),tip+42,5,base);
          if(h<34){
            box(20,22,4,tip-19,h===10||h===31?6:h<30?3:2);
            box(24,32,2,tip-30,0);
            box(26,35,6,tip-34,h<15?9:10);
            if(h===16||h===28)box(26,35,6,tip-33,1);
            if((h+3*s)%7===0)box(h%2?26:30,36,2,tip-34,5);
            if(h===28)box(20,43,3,11,13)
          }else{
            box(26,-36,5,tip+35,h===41?11:10);
            if(h===41){
              for(let z=-29;z<=28;z+=14)box(20,z,13,2,2);
              box(22,-33,2,68,6);
              for(let z=-12;z<29;z+=13)box(27+z%3,z,2,4,5)
            }
          }
        }
        // Dual thrust collars under the broad outriggers.
        if(h>=7&&h<=21){
          let rim=(h===7||h===13||h===17);
          plate(40,-6,20,26,4,rim?3:0);
          if(h===9){
            box(43,10,14,10,11);
            box(58,-2,3,18,11)
          }
          if(h>=16)plate(30,-34,19,58,5,h===21?4:1)
        }
        if(h>=13&&h<=38){
          let b=max(0,h-31,18-h);
          let tip=36-b,edge=63-floor(b/2);
          const band=h===19||h===29||h===33;
          plate(37,-45,edge-37,45+tip,6,band?0:h<19?1:h<30?2:4);
          // External nacelle strakes. Their tops catch the storm light.
          for(let j=0;j<4;j++){
            let z=-33+j*15;
            box(edge-1,z,2,10,h<32?1:h===38?6:3);
            if(h>21&&h<35)box(edge-1,z,2,2,h===31?6:4);
            if(h>=20&&h<28)box(edge-1,z+2,2,8,h===27?3:0);
            if(h===26)box(edge-3,z+3,4,6,j===1?13:11);
            if(h===25)box(edge-3,z+3,4,6,9);
            if(h===21)box(edge-1,z+4,2,4,3);
            if(h===35)box(edge-1,z+1,2,8,6)
          }
          // Wrapped identification stripe, raised hinge and aft heat sinks.
          if(h>=17&&h<=33){
            box(edge-1,23,2,5,h===19||h===29?1:h===33?11:10);
            if(h>=21&&h<=30){
              box(edge-2,-39,3,6,h%3?0:4);
              box(edge,21,2,2,h===30?6:2)
            }
          }
          if(h>=19&&h<=31){
            plate(39,17,21,tip-12,3,h===19?4:h<31?1:5);
            box(41,tip-8,17,12,h===29?5:0);
            if(h>21&&h<29)for(let j=0;j<4;j++)box(43+j*4,tip-4,2,8,h===28?6:3)
          }
          if(h===38){
            box(41,-35,15,57,5);box(42,-31,13,48,2);
            for(let j=0;j<8;j++)box(43,-29+j*6,11,3,4);
            box(39,-36,1,59,6);box(40,23,16,2,7);
            box(46,23,3,2,5);box(52,23,2,2,5);
            box(43,19,3,3,3);box(51,19,4,2,3)
          }
        }
        if(h>=39&&h<=42){
          plate(40,-42,17,13,3,h===42?6:2);
          if(h===42)box(44,-37,8,7,0)
        }
      }
    }
  }
  const width=184,height=144;
  const view=new Uint8Array(width*height);
  let pixels,rgba;
  // Every deck has the same centered transform. Inverse sample it once,
  // then stamp all the heights of that texel in bottom-to-top order. The
  // farther ground rows come first, so higher slices occlude lower ones.
  function pose(yaw,squash){
    if(!pixels){
      build();pixels=new ImageData(width,height*2);rgba=new Uint32Array(pixels.data.buffer)
    }
    const key=yaw+','+squash;
    if(poses.has(key)){
      const image=poses.get(key);
      poses.delete(key);poses.set(key,image);return image
    }
    const ca=cos(yaw),sa=sin(yaw),span=ceil(91*squash);
    view.fill(0);
    for(let y=-span;y<span;y++){
      const z=(y+.5)/squash;
      for(let x=-91;x<91;x++){
        const u=floor((x+.5)*ca+z*sa)+S/2;
        const v=floor(z*ca-(x+.5)*sa)+D/2;
        if(u<0||u>=S||v<0||v>=D)continue;
        let p=u+v*S,out=92+x+(98+y)*width;
        for(;p<materials.length;p+=S*D,out-=width){
          const texel=materials[p];
          if(texel)view[out]=texel
        }
      }
    }
    // Publish both weather exposures into a single cached sprite.
    for(let p=0;p<view.length;p++){
      const pair=color[view[p]];
      rgba[p]=pair[0];rgba[p+view.length]=pair[1]
    }
    const oldest=poses.size>=16?poses.keys().next().value:null;
    const image=oldest?poses.get(oldest):layer(width,height*2);
    if(oldest)poses.delete(oldest);
    image.getContext('2d').putImageData(pixels,0,0);
    poses.set(key,image);
    return image
  }
  function draw(x,y,scale,yaw,squash,gate,flash,variant=0){
    yaw=round(yaw*128)/128;squash=round(squash*128)/128;
    const ca=cos(yaw),sa=sin(yaw);
    c.save();c.translate(round(x),round(y));c.scale(scale,scale);c.imageSmoothingEnabled=false;
    const image=pose(yaw,squash);
    c.drawImage(image,0,0,width,height,-92,-98,width,height);
    if(flash>.015){
      c.save();c.globalAlpha*=flash;
      c.drawImage(image,0,height,width,height,-92,-98,width,height);c.restore()
    }
    // The bow shutter lives on a vertical plane. It rolls upward while
    // the loading ramp tips down, exposing the ranks in the hot hold.
    const X=-52*sa,Y=52*ca*squash,h=round(23*gate);
    // Distant craft fit in fewer than 45 pixels. Skip subpixel fittings.
    if(scale<.5){
      if(h){
        const half=5+11*max(0,ca);
        rect(X-half,Y-h-6,2*half,h,'#ff9945');
        rect(X-half+2,Y-h-6,2*half-4,h*.65,'#ffde9f');
        lamp(X,Y-10,64,46,'#ff6a1a',.58*gate)
      }
      c.restore();return
    }
    // The shutter wraps around the beveled sides of the bow. At a grazing
    // angle the near return remains visible while the front turns edge on.
    const facing=abs(sa),side=sa<0?-1:1;
    if(facing>.28){
      c.save();
      c.globalAlpha*=min(1,(facing-.28)*2.2);
      c.transform(.42*ca+.62*facing,(facing*.42-.62*ca)*side*squash,0,1,
        X+side*16*ca,Y+16*facing*squash);
      const dx=side>0?0:-16;
      rect(dx,-30,16,25,'#03040b');
      for(let j=0;j<23-h;j+=4)rect(dx,-29+j,16,1,'#34404c');
      if(h){
        rect(dx,-6-h,16,h,'#f46b25');
        rect(side>0?dx:dx+3,-6-h,13,h,'#ffa039');
        rect(side>0?dx:dx+6,-5-h,10,h-1,'#ffd288');
        if(h>8){
          const v=-min(h+5,14+round(sin(time*9)));
          rect(dx+5,v,5,-6-v,'#38110b');rect(dx+6,v-2,3,2,'#45190c')
        }
        rect(dx,-6-h,16,1,'#ffeca9');
        rect(side>0?dx+15:dx,-7-h,1,h+1,'#ffb75e')
      }
      c.restore()
    }
    if(ca>.015){
      c.save();c.transform(ca,squash*sa,0,1,X,Y);
      rect(-18,-30,36,25,'#020309');
      rect(-17,-29,34,23,'#101723');
      if(h){
        rect(-17,-6-h,34,h,'#ff5e25');
        rect(-15,-6-h,30,h,'#ffa34a');
        rect(-12,-6-h,24,h,'#ffd18a');
        rect(-16,-6-h,32,2,'#fff7ca');
        if(h>=10)for(let i=0;i<5;i++){
          const t=(time*1.43+variant*.48+.38*i)%1;
          const u=-12+6*i+round(sin(i*13+t*4)),v=-6-min(h,8+round(3*t));
          const step=round(sin(time*15+i*3));
          const coat='#1b1011';
          rect(u-1,v,3,3,coat);rect(u-2,v+3,5,4,coat);
          rect(u-1,v,2,1,'#b94a25');rect(u,v+1,2,1,'#f84214');
          rect(u-3,v+4,2,2,coat);rect(u+2,v+3,1,2,coat);
          rect(u-1+step,v+6,1,3,coat);rect(u+1-step,v+6,1,4,coat)
        }
      }
      for(let j=0;j<23-h;j+=4)rect(-17,-29+j,34,1,'#2a3846');
      rect(-17,-7-h,34,1,'#745042');
      c.restore()
    }
    if(gate>.01){
      c.save();c.transform(ca,squash*sa,-sa*gate,ca*squash*gate+.34,X,Y-6);
      rect(-17,0,34,16,'#2b1f22');
      for(let d=0;d<=15;d+=4)rect(-15,d,30,2,'#75432f');
      rect(-18,0,2,16,'#fc9b50');rect(16,0,2,16,'#fc9b50');
      c.restore();
      lamp(X,Y-12,55,49,'#ff5219',.57*gate);
      lamp(X,Y-6-h*.68,38,15,'#ff9b42',.46*gate)
    }
    for(const s of [-1,1]){
      // Occlude the far sensors under the near shoulder as it rotates.
      if(s!==side&&facing>.83)continue;
      c.save();
      if(s!==side)c.globalAlpha*=clamp((.83-facing)*6,0,1);
      const u=21*s*ca-53*sa,v=(21*s*sa+53*ca)*squash-28;
      rect(u-1,v,3,1,'#ffe5b6');lamp(u,v,10,7,'#ff8529',.48);
      const ex=50*s*ca-39*sa,ey=(50*s*sa+39*ca)*squash-30;
      const a=29*s*ca-50*sa,b=(29*s*sa+50*ca)*squash-25;
      if(facing<.82)for(let i=0;i<=variant%3;i++)rect(a-1,b+2*i,3,1,'#c58d6b');
      if(sin(time*4+variant*2.6)>.15){
        const width=max(2,round(5*ca));
        rect(ex-width/2,ey,width,1,'#ff8962');lamp(ex,ey,11,8,'#ff3316',.84)
      }
      c.restore()
    }
    if(facing>.18){
      const u=64*ca*side,v=64*facing*squash;
      lamp(u+10*sa,v-25-10*ca*squash,27,7,'#ff5b22',facing*.33);
      lamp(u-23*sa,v-25+23*ca*squash,18,8,'#ff5722',facing*.24)
    }
    const tx=-20*sa,ty=20*ca*squash-45;
    lamp(tx,ty,24,7,'#91c8ff',.24);
    c.restore()
  }
  return {draw}
})();
