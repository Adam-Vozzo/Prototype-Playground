import dock from './zones/dock.webp';
import petal from './zones/petal.webp';
import port from './zones/port.webp';
import honey from './zones/honey.webp';
import snow from './zones/snow.webp';
import aurora from './zones/aurora.webp';

// Portrait crops keep the landmark in the strip above the board. All locations
// below use the same 836 × 470 art coordinates, including the moving parts.
const views = [
  { src: '', focus: .28, lift: 0 },
  { src: dock, focus: 1, lift: .22 },
  { src: petal, focus: .08, lift: 0 },
  { src: port, focus: .02, lift: .05 },
  { src: honey, focus: 1, lift: .285 },
  { src: snow, focus: .015, lift: .16 },
  { src: aurora, focus: .98, lift: 0 },
];
const tau = Math.PI * 2;
const frac = (n: number) => n - Math.floor(n);
const pulse = (n: number) => .5 + .5 * Math.sin(n);

// Fixed seeds keep the weather independent of the gameplay random sequence.
const motes = Array.from({ length: 128 }, (_, i) => ({
  u: frac(.618034 * i + .18), v: frac(Math.sin(i + 23) * 541),
  speed: .55 + frac(Math.sin(i + 6) * 731), phase: tau * frac(i * .3813),
}));

export function scenery(signal: AbortSignal) {
  const element = document.createElement('div');
  element.className = 'cs-scenery';
  element.setAttribute('aria-hidden','true');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  element.append(canvas);
  let backdrop: HTMLImageElement | undefined;
  let level = 0, requested = 0, paused = false, frame = 0, last = 0, t = 0;
  let w = 0, h = 0, left = 0, top = 0, sx = 1, sy = 1;
  let sunriseAt = -Infinity;
  const X = (x: number) => left + x * sx;
  const Y = (y: number) => top + y * sy;

  function rect(x: number, y: number, width: number, height: number, color: string, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), width, height);
  }

  function light(x: number, y: number, color: string, strength: number, r = 1) {
    rect(x - 4*r, y - 2*r, 9*r, 5*r, color, strength * .07);
    rect(x - 2*r, y - 4*r, 5*r, 9*r, color, strength * .07);
    rect(x - 2*r, y - 2*r, 5*r, 5*r, color, strength * .15);
    rect(x - r, y - r, 3*r, 3*r, color, strength * .3);
    rect(x, y, r, r, '#fffad1', strength);
  }

  function chimney(x: number, y: number) {
    for (let i = 0; i < 11; i++) {
      const age = frac(t / 5 + i / 11);
      const size = 2 + Math.floor(5 * age);
      const u = X(x - age * (19 + 8 * Math.cos(age * 8 + t))) - size / 2;
      const v = Y(y - 64 * age);
      rect(u, v, size + 2, size - 1, '#efddff', .34 * (1 - age));
      rect(u + 1, v - 1, size, size + 1, '#fffeed', .18 * (1 - age));
    }
  }

  function lake() {
    if (level === 1) {
      chimney(813,94);
      for (const [x,y] of [[107,203],[664,204],[742,204],[790,209],[790,148]]) {
        light(X(x),Y(y),'#ffab38',.48 + .47 * pulse(t * 2.6 + x),Math.max(2,Math.round(sy * 5)));
      }
      // Short breaks in the reflected lantern light.
      for (let i = 0; i < 32; i++) {
        const {u,v,phase} = motes[i];
        const x = [188,664,742,790][i%4] + 12 * u + 6 * Math.sin(t + phase);
        rect(X(x-9),Y((i%4 ? 317 : 348) + v * 45),Math.ceil(8*u),1,'#ffde84',.87 * pulse(t * 2.4 + phase));
      }
    }
    for (let i = 0; i < 45; i++) {
      const {u,v,phase,speed} = motes[i];
      const y = h * (.79 + v * .2);
      light(u * w + Math.sin(t * .5 + phase) * 9,y + 5 * Math.sin(t * speed),'#dbff63',pulse(phase+t * speed) ** 2);
      if (!level) {
        const a = pulse(phase + t * speed);
        const x = u*w, sky = v * h * .26;
        rect(x,sky,1,1,'#fff6bd',a);
        if (a > .95) light(x,sky,'#ffdc96',.7);
      }
    }
  }

  function petals() {
    for (let i = 0; i < 60; i++) {
      const {u,v,speed,phase} = motes[i];
      const x = frac(u + t * .018) * (w+20) - 10 + Math.sin(t * 1.2 + phase) * 7;
      const y = frac(v + t * .043 * speed) * h + Math.sin(t * 1.7 + phase) * 2;
      const flip = Math.round(2 * pulse(phase + t * 3));
      rect(x,y,1+flip,1,'#ffd3ea',.95);
      rect(x+flip,y-1,1,1,'#fff1f1',.9);
      rect(x-1,y+1,1+flip,1,'#e75d91',.8);
    }
    for (let i = 0; i < 3; i++) {
      const a = i * 5 + t * .77;
      const x = X([73,772,131][i]+38*Math.sin(a)), y = Y(366+32*Math.sin(a*1.4)+9*Math.sin(a*5));
      const wing = 1+Math.round(2*pulse(t*16+i));
      rect(x-wing,y-1,2*wing+1,2,'#53294a');
      rect(x-wing,y-2,wing,2,'#ffbd55');
      rect(x+1,y-2,wing,2,'#fff090');
    }
  }

  function harbor() {
    const x = X(67), y = Y(54);
    const angle = Math.sin(t * .83) * .24 + .07;
    const beam = ctx.createLinearGradient(x,y,x + sx*330,y);
    beam.addColorStop(0,'#fff7ba99');
    beam.addColorStop(1,'#fff7ba00');
    ctx.globalAlpha = .4 + pulse(t * .83 + 1.6) * .57;
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x,y-2);
    ctx.lineTo(x+sx*330,y+(angle-.085)*sy*330);
    ctx.lineTo(x+sx*330,y+(angle+.085)*sy*330);
    ctx.lineTo(x,y+2);
    ctx.fill();
    light(x,y,'#ffd056',.88,4);
    for (const {u,v,phase,speed} of motes) {
      const drop = frac(v + t * .58 * speed);
      const px = w * frac(u - t * .07 * speed);
      const py = h * drop;
      rect(px,py,1,3,'#d6f7ff',.25);
      rect(px-1,py+3,1,2,'#d6f7ff',.18);
      const ripple = frac(phase + t * .62);
      if (ripple < .25) {
        const size = Math.floor(26*ripple);
        rect(u*w-size/2,h*(.69+v*.29),size,1,'#cdfcff',.58-2*ripple);
      }
    }
  }

  function windmill() {
    ctx.save();
    ctx.translate(X(770.5),Y(148));
    ctx.scale(sx,sy);
    ctx.rotate(.78 + t * .28);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI/2);
      rect(0,-3,68,6,'#54232a');
      rect(13,-10,56,19,'#622827');
      rect(16,-7,50,13,'#ffda8a');
      rect(16,2,50,4,'#ec9957');
      for (let j = 24; j < 66; j+=10) rect(j,-8,2,15,'#964324');
      rect(6,-1,62,2,'#a85528');
    }
    rect(-7,-7,14,14,'#48202a');
    rect(-5,-5,10,10,'#bf5929');
    rect(-2,-2,4,4,'#ffce66');
    ctx.restore();
    chimney(112,92);
    for (let i = 0; i < 42; i++) {
      const {u,v,phase,speed} = motes[i];
      const x = frac(u + t * .033 * speed) * w;
      const y = h * (.8 + .18 * v + .036 * Math.sin(phase + t));
      rect(x,y,2,1,'#fff5a1',pulse(t + phase));
    }
  }

  function snowfield() {
    chimney(84,79);
    for (const [x,y] of [[132,228],[110,286],[150,286]]) {
      light(X(x),Y(y),'#ffb056',.45 + .26*pulse(t*2+x),4);
    }
    for (const {u,v,speed,phase} of motes) {
      const x = frac(u + t * .015 + .018 * Math.sin(phase + t)) * w;
      const y = frac(v + t * speed * .069) * h;
      const size = speed > 1.32 ? 2 : 1;
      rect(x,y,size,size,'#fffaff',speed * .62);
      if (speed > 1.5) {
        rect(x-1,y,4,2,'#e9f4ff',.47);
        rect(x,y-1,2,4,'#e9f4ff',.47);
      }
    }
  }

  // Reuse one painted column for the changing folds of the aurora.
  const ribbon = document.createElement('canvas');
  ribbon.width = 2;
  ribbon.height = 80;
  const brush = ribbon.getContext('2d')!;
  const glow = brush.createLinearGradient(0, 0, 0, ribbon.height);
  glow.addColorStop(0, '#a7aaff00');
  glow.addColorStop(.48, '#63fcd558');
  glow.addColorStop(.86, '#6dffc5cd');
  glow.addColorStop(1, '#79d0ff00');
  brush.fillStyle = glow;
  brush.fillRect(0, 0, ribbon.width, ribbon.height);

  function peak() {
    for (let x = 0; x < w; x += 2) {
      const a = x/w * 9 + .23*t;
      const fold = Math.sin(a) + .38 * Math.sin(a * 2.8 - t * .15);
      const height = Math.round(h * (.19 + .085 * pulse(a * 1.2)));
      ctx.globalAlpha = .35 + .35 * pulse(a * 3 + t * .61);
      ctx.drawImage(ribbon,x,Math.round(h * (.22 + .07 * fold)) - height,2,height);
    }
    for (let i = 0; i < 52; i++) {
      const {u,v,speed,phase} = motes[i];
      const a = pulse(t * speed + phase);
      const x = u*w, y = (i%4 ? v*.4 : .8+v*.2)*h;
      rect(x,y,1,1,'#edffff',a);
      if (a > .92) light(x,y,'#87ffff',.84);
    }
    const star = t % 8;
    if (star < 1) for (let i = 0; i < 18; i++) {
      rect(w*(.99-.54*star)+i,h*(.01+.19*star)-i*.39,2,1,'#d8ffff',(1-i/18)*Math.sin(star*Math.PI));
    }
  }

  const paint = [lake,lake,petals,harbor,windmill,snowfield,peak];
  function draw() {
    ctx.clearRect(0,0,w,h);
    paint[level]();
    if (t - sunriseAt < 3.2) {
      const a = Math.sin(Math.PI*(t-sunriseAt)/3.2);
      const dawn = ctx.createRadialGradient(w/2,h*.44,0,w/2,h*.44,Math.max(w,h)*.72);
      dawn.addColorStop(0,'#fffdda');
      dawn.addColorStop(1,'#ff904466');
      ctx.globalAlpha = .82*a;
      ctx.fillStyle = dawn;
      ctx.fillRect(0,0,w,h);
    }
  }

  function arrange() {
    if (!w || !h) return;
    const {focus,lift} = views[level];
    const portrait = Math.max(0, Math.min(1, (1.12 - w/h) / .5));
    const height = h * (1 + lift * portrait);
    const width = Math.max(w, height * 1.5);
    left = (w-width) * focus;
    top = h-height;
    sx = width / 836;
    sy = height / 470;
    if (backdrop) {
      backdrop.style.cssText = 'left:' + left/w*100 + '%;top:' + top/h*100 +
        '%;width:' + width/w*100 + '%;height:' + height/h*100 + '%';
    }
    draw();
  }

  function tick(now: number) {
    if (now - last >= 50) {
      t += Math.min(100, now - last) / 1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  // Decode before switching the art and its animation together. A newer map
  // selection always wins, even if a previous image takes longer to load.
  async function setLevel(next: number) {
    if (next === requested) return;
    requested = next;
    const image = next ? new Image() : undefined;
    if (image) {
      image.alt = '';
      image.src = views[next].src;
      try { await image.decode(); } catch { return; }
    }
    if (signal.aborted || requested !== next || level === next) return;
    const old = backdrop;
    if (image) element.insertBefore(image,canvas);
    if (image && old && !paused) {
      // Keep the outgoing landscape underneath until the new one is opaque.
      const fade = image.animate({opacity:[0,1]}, {duration:420,easing:'ease-out'});
      fade.onfinish = fade.oncancel = () => old.remove();
    } else old?.remove();
    backdrop = image;
    element.dataset.zone = String(next);
    level = next;
    sunriseAt = -Infinity;
    arrange();
  }

  const observer = new ResizeObserver(() => {
    const {width,height} = element.getBoundingClientRect();
    const scale = Math.max(2, width/590, height/428, Math.min(width/498,height/280));
    canvas.width = w = Math.round(width/scale);
    canvas.height = h = Math.round(height/scale);
    arrange();
  });
  observer.observe(element);
  signal.addEventListener('abort', () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  }, {once:true});

  return {
    element, setLevel,
    sunrise() { if (!paused) sunriseAt = t; },
    setPaused(next: boolean) {
      if (paused === next && (frame || paused)) return;
      paused = next;
      if (paused) {
        cancelAnimationFrame(frame);
        sunriseAt = -Infinity;
        draw();
      } else {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
  };
}
