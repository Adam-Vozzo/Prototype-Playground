// STUB(foundation): replace this file
// Owner: player (assignment 9). `InputSource`: keyboard, pad state, scripted input.
// The stub reads the keyboard only: arrows or WASD move, Space / W / Up jump, Shift sneaks,
// E eats, R and F brighten and dim, Escape pauses. *Pressed edges last exactly one read.
import type { Input, InputSource } from '../contracts';

export function createInput(signal: AbortSignal): InputSource {
  const held = new Set<string>();
  let jumpEdge = false, eatEdge = false, upEdge = false, downEdge = false;
  let scripted: Partial<Input> | null = null, scriptTicks = 0;
  let padState: Partial<Input> | null = null;

  const key = (e: KeyboardEvent) => e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const isJump = (k: string) => k === ' ' || k === 'w' || k === 'ArrowUp';
  const used = new Set([' ', 'w', 'a', 's', 'd', 'e', 'r', 'f', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Shift']);
  const formTarget = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('input, select, textarea, button');

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || formTarget(e.target)) return;
    const k = key(e);
    if (!used.has(k)) return;
    e.preventDefault();
    if (held.has(k)) return;
    held.add(k);
    if (isJump(k)) jumpEdge = true;
    if (k === 'e') eatEdge = true;
    if (k === 'r') upEdge = true;
    if (k === 'f') downEdge = true;
  }, { signal });
  addEventListener('keyup', (e) => { held.delete(key(e)); }, { signal });
  addEventListener('blur', () => held.clear(), { signal });

  return {
    read(out: Input) {
      const h = (k: string) => held.has(k);
      out.moveX = (h('d') || h('ArrowRight') ? 1 : 0) - (h('a') || h('ArrowLeft') ? 1 : 0);
      out.moveY = (h('s') || h('ArrowDown') ? 1 : 0) - (h('ArrowUp') ? 1 : 0);
      out.sneak = h('Shift');
      out.jump = h(' ') || h('w') || h('ArrowUp');
      out.jumpPressed = jumpEdge;
      out.eat = h('e'); out.eatPressed = eatEdge;
      out.glowUp = h('r'); out.glowUpPressed = upEdge;
      out.glowDown = h('f'); out.glowDownPressed = downEdge;
      out.pause = false;
      jumpEdge = eatEdge = upEdge = downEdge = false;
      if (padState) Object.assign(out, padState);
      if (scripted && scriptTicks > 0) {
        Object.assign(out, scripted);
        if (--scriptTicks === 0) scripted = null;
      }
    },
    script(state, ticks) {
      scripted = state;
      scriptTicks = ticks;
    },
    pad(state) {
      padState = state;
    },
  };
}
