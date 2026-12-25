/** One context's worth of sound: desk, band, effects and the wires between them and the game. Works offline too. */
import type { App } from '../core/app';
import { wire } from './cues';
import { Desk, type Stock } from './desk';
import { db } from './dsp';
import { Effects } from './effects';
import { Music } from './music';

/** The whole band sits this far down so blows come out on top. */
export const MUSIC_BUS = db(-3);

export class Engine {
  readonly desk: Desk;
  readonly music: Music;
  readonly fx: Effects;
  private wires: ReturnType<typeof wire>;
  private vol = { music: -1, sfx: -1 };

  constructor(
    readonly app: App,
    readonly ctx: BaseAudioContext,
    readonly stock: Stock,
    rnd?: () => number,
  ) {
    this.desk = new Desk(ctx);
    this.music = new Music(this.desk, stock);
    this.fx = new Effects(this.desk, stock, rnd);
    this.wires = wire(app, this.desk, this.music, this.fx);
    const { land } = app.sim;
    if (land) {
      this.music.set(land.floor, land.seed);
      this.fx.place(land.floor);
    }
  }
  /** Schedule whatever is due. Cheap; call it as often as you like. */
  tick(): void {
    const room = this.stock.get('stairwell');
    if (room) this.desk.setRoom(room);
    this.music.tick();
  }
  update(dt: number): void {
    const { music, sfx } = this.app.profile.settings;
    const t = this.ctx.currentTime;
    if (music !== this.vol.music) {
      // 0.7 is where it was mixed; the top of the slider is 4 dB more
      const g = MUSIC_BUS * (music / 0.7) ** 1.3;
      for (const n of [this.desk.musicVol, this.desk.musicWet]) n.gain.setTargetAtTime(g, t, 0.03);
      this.vol.music = music;
    }
    if (sfx !== this.vol.sfx) {
      const g = (sfx / 0.8) ** 1.3;
      for (const n of [this.desk.sfx, this.desk.sfxWet]) n.gain.setTargetAtTime(g, t, 0.03);
      this.vol.sfx = sfx;
    }
    this.wires.update(dt);
  }
  fade(to: number, seconds: number): void {
    const t = this.ctx.currentTime;
    const p = this.desk.master.gain;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(to, t, seconds / 4);
  }
  stop(): void {
    this.wires.off();
    this.music.stop();
    this.fx.stop();
  }
}
