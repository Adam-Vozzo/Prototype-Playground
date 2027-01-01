import { basin, eruption } from './caldera.ts';
import { city, timekeeper } from './city.ts';
import { band, rect, surface, type Ctx } from './ink.ts';
import { northworks, snowfall } from './north.ts';
import { placeAt, type Place } from './places.ts';
import { harbour, sweepBeacon } from './shores.ts';
import { ORIGIN_X, ORIGIN_Y, BACK_H, BACK_W, valley, weather } from './valley.ts';
import { BELL, LIP, type Foundry } from './world.ts';

const drawings = { inlet:harbour, cinder:basin, ice:northworks, city };
const motion = { inlet:sweepBeacon, cinder:eruption, ice:snowfall, city:timekeeper };
const reflection = { inlet:'#473757', cinder:'#641332', ice:'#195a7c', city:'#412551' };

export class Vista {
  private images = new Map<Place, HTMLCanvasElement>();
  private showing: Place | undefined;
  private departing: Place | undefined;

  private image(place: Place): HTMLCanvasElement {
    const previous = this.images.get(place);
    if (previous) return previous;
    if (place === 'pine' || place === 'dawn') {
      const mountains = valley(place === 'dawn');
      this.images.set(place,mountains);
      return mountains;
    }

    // The foundry floor and its winding underground river travel with the player.
    const c = surface(BACK_W,BACK_H);
    c.drawImage(this.image('pine'),0,0);
    c.translate(-ORIGIN_X,-ORIGIN_Y);
    c.save();
    c.beginPath();
    c.rect(ORIGIN_X,ORIGIN_Y,BACK_W,182-ORIGIN_Y);
    c.clip();
    drawings[place](c);
    c.restore();
    const shade = reflection[place];
    band(c,148,276,[[0,shade+'00'],[.31,shade+'52'],[1,shade+'00']]);
    this.images.set(place,c.canvas);
    return c.canvas;
  }

  postcard(place: Place) {
    const c = surface(144,96);
    c.translate(-78,-10);
    c.drawImage(this.image(place), ORIGIN_X, ORIGIN_Y);
    if (place !== 'pine' && place !== 'dawn') motion[place](c,place === 'cinder' ? 21 : 1.4);
    else weather(c,0,place==='pine' ? 0 : 7);
    c.canvas.setAttribute('aria-hidden','true');
    return c.canvas;
  }

  paint(c: Ctx, world: Foundry, time: number, reduced: boolean) {
    const place = placeAt(world.choices);
    if (this.showing !== place) {
      this.departing = !reduced && world.flare > .9 ? this.showing : undefined;
      this.showing = place;
    }
    if (world.yard.open && c.canvas.width>BACK_W-12) {
      // On a panoramic screen the shipyard can reveal both outer cliffs.
      for (const edge of [ORIGIN_X,ORIGIN_X+BACK_W]) {
        c.save();
        // Keep the reflection short of the central sun, even at 32:9.
        const stretch=1.27;
        c.translate(edge*(1+stretch),0);
        c.scale(-stretch,1);
        c.drawImage(this.image(place),ORIGIN_X,ORIGIN_Y);
        c.restore();
      }
    }
    c.drawImage(this.image(place),ORIGIN_X,ORIGIN_Y);
    if (place === 'pine' || place === 'dawn') weather(c,time,world.choices.length);
    else if(place==='cinder')eruption(c,time,reduced?0:world.wave);
    else motion[place](c,time);

    if (this.departing && world.flare > .5 && !reduced) {
      // Follow the expanding peal from the bell, keeping the bridge solid.
      const previous = this.image(this.departing);
      const f = (1 - world.flare) * 2;
      const radius = f * 528;
      c.save();
      c.beginPath();
      c.rect(ORIGIN_X,ORIGIN_Y,BACK_W,BACK_H);
      c.moveTo(BELL + radius,LIP);
      c.ellipse(BELL,LIP,radius,radius * .79,0,0,Math.PI * 2);
      c.clip('evenodd');
      c.globalAlpha = 1 - f * f;
      c.drawImage(previous,ORIGIN_X,ORIGIN_Y);
      c.restore();
      c.globalAlpha = (1 - f) * .82;
      for (let i=0; i<radius * 6.28; i++) {
        const a = i / radius;
        if (Math.sin(a * 17 + time * 3) > .62) continue;
        const x = BELL + Math.cos(a) * radius;
        const y = LIP + Math.sin(a) * radius * .79;
        rect(c,'#ffe0b6',x,y);
      }
      c.globalAlpha = 1;
    } else {
      this.departing = undefined;
    }
  }
}
