// Three ways to keep or send a world: a picture, a loop, or a link that opens it alive.
import { Check, Copy, Download, Film, Image, Link2, Share, X } from 'lucide';
import { h } from '../../../lib/dom';
import { setBusy } from '../../../lib/feedback';
import { setIcon } from '../../../lib/icon';
import { BIOME } from '../engine/biomes';
import { compose } from '../engine/compose';
import { pack } from '../engine/pack';
import type { Recipe } from '../engine/world';
import type { Stage } from '../view/stage';
import { SECONDS, canLoop, record } from './loop';
import { btn, radio } from './parts';

type Kind = 'picture' | 'loop' | 'link';

/** Just the name if the world is exactly what that name gives, or else everything in it. */
export async function linkTo(r: Recipe, slug: string): Promise<{ url: string; named: boolean }> {
  const whole = await pack(r);
  const named = (await pack(compose(r.biome, r.seed))) === whole;
  const q = named ? `seed=${encodeURIComponent(r.seed)}&biome=${r.biome}` : `w=${whole}`;
  return { url: `${location.origin}${location.pathname}#/${slug}?${q}`, named };
}

const fileName = (r: Recipe, type: string) => `${r.seed.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'world'}.${type.split('/')[1]}`;
const weigh = (n: number) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB` : `${(n / 1e6).toFixed(1)} MB`);

export function sharing(o: { stage: Stage; recipe: Recipe; slug: string; calm: () => boolean; settled: () => Promise<void> }) {
  const { stage, recipe: r } = o;
  let kind: Kind = 'picture';
  let whole = false;
  let job: AbortController | null = null;
  let film: string | null = null; // object URL of the loop on show
  let turn = 0; // which pane is showing; late results for an older one are dropped

  const says = h('p', { class: 's-note', role: 'status' });
  const pane = h('div', { class: 's-share' });
  const stop = () => {
    turn++;
    job?.abort();
    job = null;
    if (film) URL.revokeObjectURL(film);
    film = null;
  };

  const send = async (b: HTMLButtonElement, data: ShareData) => {
    setBusy(b, true);
    try {
      await navigator.share(data);
    } catch (e) {
      // Closing the system's sheet is not a problem worth mentioning.
      if ((e as Error).name !== 'AbortError') says.textContent = 'Sharing didn’t open. Saving works too.';
    } finally {
      setBusy(b, false);
    }
  };
  const save = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: fileName(r, blob.type) });
    pane.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    says.textContent = `Saved ${fileName(r, blob.type)}`;
  };
  /** Share first where the device can take a file, because on a phone that's also how it reaches the photo library. */
  const actions = (blob: Blob, what: string) => {
    const file = new File([blob], fileName(r, blob.type), { type: blob.type });
    const can = !!navigator.canShare?.({ files: [file] });
    const share = can && btn('Share', Share, 's-main', () => void send(share as HTMLButtonElement, { files: [file] }));
    return h('div', { class: 's-acts' }, share, btn(`Save ${what}`, Download, can ? '' : 's-main', () => save(blob)));
  };
  const still = () => {
    const f = stage.frameOf(whole);
    const c = h('canvas', { class: 's-shot', width: f.w, height: f.h, role: 'img', 'aria-label': `${r.seed}, ${BIOME[r.biome].name}` });
    stage.shoot(c.getContext('2d')!, f, stage.step);
    return { c, f };
  };
  const framing = () => h('div', { class: 's-field' }, h('span', {}, 'Take in'), radio('Take in', [{ id: 'view', label: 'What’s on screen' }, { id: 'whole', label: 'The whole world' }], whole ? 'whole' : 'view', (v) => {
    whole = v === 'whole';
    void show();
  }, 's-seg s-wide').el);

  const picture = () => {
    const { c, f } = still();
    const k = Math.max(2, Math.floor(3000 / Math.max(f.w, f.h)));
    const big = h('canvas', { width: f.w * k, height: f.h * k });
    const g = big.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.drawImage(c, 0, 0, big.width, big.height);
    const slot = h('div', { class: 's-acts' }, btn('Making the picture', Image, 's-main'));
    setBusy(slot.querySelector('button')!, true);
    const mine = turn;
    // Ready before it's asked for: phones only let a page share straight after a tap.
    big.toBlob((blob) => {
      if (mine !== turn) return;
      if (blob) slot.replaceWith(actions(blob, 'picture'));
      else says.textContent = 'This device couldn’t make a picture that big.';
    }, 'image/png');
    says.textContent = `${big.width} × ${big.height}, sharp at any size.`;
    return [c, framing(), slot];
  };

  const loop = () => {
    const { c, f } = still();
    if (!canLoop()) {
      says.textContent = 'This browser can’t make video. A picture or a link will still work.';
      return [c];
    }
    says.textContent = `${SECONDS} seconds that repeat without a seam. Sound isn’t included.`;
    const frame = framing();
    const acts = h('div', { class: 's-acts' });
    const go = btn('Make the loop', Film, 's-main', async () => {
      const mine = turn;
      const ctl = (job = new AbortController());
      const bar = h('progress', { max: 100, value: 0, 'aria-label': 'Making the loop' });
      const part = h('span', {}, 'Drawing 0%');
      const cancel = btn('Cancel', X, '', () => void show());
      frame.inert = true;
      says.textContent = 'Drawing every frame. Keep this open.';
      acts.replaceChildren(h('div', { class: 's-prog' }, part, bar), cancel);
      cancel.focus({ preventScroll: true });
      try {
        await o.settled();
        const blob = await record(stage, f, c, ctl.signal, (p) => {
          bar.value = Math.round(p * 100);
          part.textContent = p < 1 ? `Drawing ${Math.round(p * 100)}%` : 'Putting it together';
        });
        if (mine !== turn) return;
        film = URL.createObjectURL(blob);
        const v = h('video', { class: 's-shot', src: film, loop: true, playsinline: true, width: f.w, height: f.h, controls: o.calm(), 'aria-label': `${r.seed}, moving` });
        v.muted = true;
        c.replaceWith(v);
        if (!o.calm()) v.play().catch(() => (v.controls = true));
        frame.inert = false;
        const done = actions(blob, 'loop');
        acts.replaceWith(done);
        done.querySelector('button')!.focus({ preventScroll: true });
        says.textContent = `Ready. ${blob.type === 'video/mp4' ? 'MP4' : 'WebM'} video, ${weigh(blob.size)}.`;
      } catch {
        if (mine !== turn) return;
        frame.inert = false;
        acts.replaceChildren(go);
        says.textContent = 'The loop didn’t work on this device. Try again, or send a picture or a link.';
      } finally {
        if (job === ctl) job = null;
      }
    });
    acts.append(go);
    return [c, frame, acts];
  };

  const link = async () => {
    const { url, named } = await linkTo(r, o.slug);
    const box = h('input', { class: 's-input', type: 'text', readonly: true, value: url, 'aria-label': 'Link to this world' });
    box.addEventListener('focus', () => box.select());
    let back = 0;
    const copy = btn('Copy link', Copy, 's-main', async () => {
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        box.focus();
        says.textContent = 'Copying is blocked here. The link is selected, so you can copy it yourself.';
        return;
      }
      clearTimeout(back);
      setIcon(copy, Check, 18);
      copy.querySelector('span')!.textContent = 'Copied';
      says.textContent = 'Link copied.';
      back = window.setTimeout(() => {
        setIcon(copy, Copy, 18);
        copy.querySelector('span')!.textContent = 'Copy link';
      }, 2200);
    });
    const share = !!navigator.share && btn('Share', Share, '', () => void send(share as HTMLButtonElement, { title: `${r.seed}, ${BIOME[r.biome].name}`, url }));
    says.textContent = named
      ? `Opens this world alive. Typing “${r.seed}” in ${BIOME[r.biome].name} gives the same one.`
      : url.length > 6000
        ? 'You’ve drawn a lot, so this link is long and some chat apps may cut it short. A loop always arrives whole.'
        : 'Opens your world alive, ready to look around or remix. All of it is in the link; nothing is uploaded.';
    return [box, h('div', { class: 's-acts' }, copy, share)];
  };

  const show = async () => {
    stop();
    const mine = turn;
    says.textContent = '';
    const kids = await { picture, loop, link }[kind]();
    if (mine === turn) pane.replaceChildren(...kids);
  };
  const kinds = radio<Kind>('What to share', [{ id: 'picture', label: 'Picture', node: Image }, { id: 'loop', label: 'Loop', node: Film }, { id: 'link', label: 'Link', node: Link2 }], kind, (k) => {
    kind = k;
    void show();
  }, 's-seg s-wide');
  return { body: [kinds.el, pane, says], show, stop };
}
