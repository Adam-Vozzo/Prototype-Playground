// `InputSource` (ENGINE.md section 1, contracts 9 and 13; assignment 9): the keyboard of
// CREATURES.md 3.4, the touch pad's state handed over through `pad()` by ui/touchpad.ts, and
// scripted input for captures and `__eb.input()`.
//
// Keys (CREATURES.md 3.4; button names Jump, Eat, Brighten, Dim, RULINGS R8):
//   move, climb, swim   arrows or WASD          sneak   hold Shift
//   Jump, swim burst    Space or Z              Eat     X or J
//   Brighten (hold)     C or K                  Dim     V or L
//   rest in a den       hold Down (arrow or S) for 1 s (the player reads moveY)
//   pause               Escape or P (`pause` is true for one read)
// Double presses (flash, ember) are timed by player.ts from the *Pressed edges.
//
// Merging: the held state of a tick is keys OR pad OR script (a script overrides the fields it
// names). Every *Pressed edge is true for exactly one read: on the read where its button goes
// from up to down, or on the read after a tap too short to span a tick (keyboard and pad latch
// it). Analog move: the keys give -1, 0 or 1; the pad gives -1..1, and a key wins when both are
// set. `sneak` is Shift or a pad deflection under one half (CREATURES.md 3.3).
import type { Input, InputSource } from '../contracts';

type Btn = 'jump' | 'eat' | 'glowUp' | 'glowDown';
const BTNS: readonly Btn[] = ['jump', 'eat', 'glowUp', 'glowDown'];
const EDGE: Readonly<Record<Btn, 'jumpPressed' | 'eatPressed' | 'glowUpPressed' | 'glowDownPressed'>> = {
  jump: 'jumpPressed', eat: 'eatPressed', glowUp: 'glowUpPressed', glowDown: 'glowDownPressed',
};

/** Which button a key drives, by `KeyboardEvent.code` (layout-independent) or `key`. */
const KEY_BTN: Readonly<Record<string, Btn | 'pause'>> = {
  Space: 'jump', KeyZ: 'jump',
  KeyX: 'eat', KeyJ: 'eat',
  KeyC: 'glowUp', KeyK: 'glowUp',
  KeyV: 'glowDown', KeyL: 'glowDown',
  Escape: 'pause', KeyP: 'pause',
};
const MOVE_CODES = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'ShiftLeft', 'ShiftRight',
]);

export function createInput(signal: AbortSignal): InputSource {
  const held = new Set<string>();                // KeyboardEvent.code values held now
  const keyEdge: Record<Btn, boolean> = { jump: false, eat: false, glowUp: false, glowDown: false };
  const padEdge: Record<Btn, boolean> = { jump: false, eat: false, glowUp: false, glowDown: false };
  const prev: Record<Btn, boolean> = { jump: false, eat: false, glowUp: false, glowDown: false };
  let pauseEdge = false;
  let padState: Partial<Input> = {};
  let scripted: Partial<Input> | null = null, scriptTicks = 0, scriptFresh = false;

  const formField = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('input, select, textarea, [contenteditable="true"]');
  const onButton = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('button, [role="button"], a');

  const codeOf = (e: KeyboardEvent): string => {
    if (e.code) return e.code;
    // Old engines without `code`: map the printed key.
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === ' ') return 'Space';
    if (k === 'Shift') return 'ShiftLeft';
    if (k === 'Escape' || k.startsWith('Arrow')) return k;
    return k.length === 1 ? `Key${k.toUpperCase()}` : k;
  };

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || formField(e.target)) return;
    const code = codeOf(e);
    const btn = KEY_BTN[code];
    if (!btn && !MOVE_CODES.has(code)) return;
    // Space and Enter on a focused button belong to the button (pause menu, pad).
    if (code === 'Space' && onButton(e.target)) return;
    e.preventDefault();
    if (held.has(code)) return;                  // key repeat
    held.add(code);
    if (btn === 'pause') pauseEdge = true;
    else if (btn) keyEdge[btn] = true;
  }, { signal });
  addEventListener('keyup', (e) => { held.delete(codeOf(e)); }, { signal });
  addEventListener('blur', () => held.clear(), { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) held.clear(); }, { signal });

  const keyBtn = (b: Btn): boolean => {
    for (const code of held) if (KEY_BTN[code] === b) return true;
    return false;
  };

  return {
    read(out: Input) {
      const h = (c: string) => held.has(c);
      // keys
      const kx = (h('ArrowRight') || h('KeyD') ? 1 : 0) - (h('ArrowLeft') || h('KeyA') ? 1 : 0);
      const ky = (h('ArrowDown') || h('KeyS') ? 1 : 0) - (h('ArrowUp') || h('KeyW') ? 1 : 0);
      const shift = h('ShiftLeft') || h('ShiftRight');
      // pad
      const px = clamp1(padState.moveX ?? 0), py = clamp1(padState.moveY ?? 0);
      out.moveX = kx !== 0 ? kx : px;
      out.moveY = ky !== 0 ? ky : py;
      const padDefl = Math.hypot(px, py);
      out.sneak = shift || !!padState.sneak || (kx === 0 && ky === 0 && padDefl > 0.05 && padDefl < 0.5);
      for (const b of BTNS) out[b] = keyBtn(b) || !!padState[b];
      out.pause = pauseEdge;
      // script: overrides the fields it names
      let scriptEdges: Partial<Record<Btn, boolean>> | null = null;
      if (scripted && scriptTicks > 0) {
        const s = scripted;
        if (s.moveX !== undefined) out.moveX = clamp1(s.moveX);
        if (s.moveY !== undefined) out.moveY = clamp1(s.moveY);
        if (s.sneak !== undefined) out.sneak = s.sneak;
        if (s.pause !== undefined) out.pause = s.pause && scriptFresh;
        for (const b of BTNS) if (s[b] !== undefined) out[b] = !!s[b];
        if (scriptFresh) {
          scriptEdges = {};
          for (const b of BTNS) if (s[EDGE[b]]) scriptEdges[b] = true;
        }
        scriptFresh = false;
        if (--scriptTicks === 0) scripted = null;
      }
      // edges: up -> down this read, or a latched tap
      for (const b of BTNS) {
        out[EDGE[b]] = (out[b] && !prev[b]) || keyEdge[b] || padEdge[b] || !!scriptEdges?.[b];
        prev[b] = out[b];
        keyEdge[b] = false; padEdge[b] = false;
      }
      pauseEdge = false;
    },
    script(state, ticks) {
      scripted = ticks > 0 ? { ...state } : null;
      scriptTicks = ticks;
      scriptFresh = true;
    },
    pad(state) {
      for (const b of BTNS) {
        if (state[EDGE[b]] || (state[b] && !padState[b])) padEdge[b] = true;
      }
      if (state.pause && !padState.pause) pauseEdge = true;
      padState = { ...state };
      for (const b of BTNS) delete padState[EDGE[b]];   // an edge is handed over once, never held
    },
  };
}

function clamp1(v: number): number {
  return v !== v ? 0 : v < -1 ? -1 : v > 1 ? 1 : v;
}
