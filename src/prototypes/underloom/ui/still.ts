/** Less movement: because the device asks for it, or because the settings do. */
const media = matchMedia('(prefers-reduced-motion: reduce)');
let asked = false;
export const still = {
  get matches() {
    return asked || media.matches;
  },
};
/**
 * The same for the style sheets, whose own question can only be about the device: while it is asked for here, their rules for less movement
 * hold for everybody and the ones for more hold for nobody. Only this game's sheets, which go when it does.
 */
export function keepStill(on: boolean) {
  asked = on;
  for (const sheet of document.styleSheets) {
    if (!(sheet.ownerNode instanceof HTMLStyleElement) || !sheet.ownerNode.textContent!.includes('.ul')) continue;
    for (const r of sheet.cssRules) {
      if (!(r instanceof CSSMediaRule)) continue;
      const was = wrote.get(r) ?? r.media.mediaText;
      if (!was.includes('prefers-reduced-motion')) continue;
      wrote.set(r, was);
      const now = on ? was.replace(/\(prefers-reduced-motion:\s*reduce\)/, '(min-width: 0px)').replace(/\(prefers-reduced-motion:\s*no-preference\)/, '(max-width: 0px)') : was;
      if (r.media.mediaText !== now) r.media.mediaText = now;
    }
  }
}
/** What each rule asked before. */
const wrote = new WeakMap<CSSRule, string>();
