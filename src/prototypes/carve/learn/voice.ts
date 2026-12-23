/** The coach out loud, for when you are too far from the screen to read. Uses the browser's own speech. */
export function createVoice(signal: AbortSignal, onTalk: (talking: boolean) => void) {
  const synth: SpeechSynthesis | undefined = window.speechSynthesis;
  let on = true;
  let voice: SpeechSynthesisVoice | null = null;
  let talking = 0; // which line is being said, 0 for none
  let lines = 0;
  const pick = () => {
    const all = synth?.getVoices().filter((v) => /^en/i.test(v.lang)) ?? [];
    // Voices that run on this device answer faster than ones fetched over the network.
    const score = (v: SpeechSynthesisVoice) => (v.localService ? 4 : 0) + (/natural|enhanced|premium|samantha|karen|daniel|aria|jenny/i.test(v.name) ? 2 : 0) + (v.lang.slice(0, 5) === navigator.language ? 1 : 0);
    voice = all.sort((a, b) => score(b) - score(a))[0] ?? null;
  };
  if (synth) {
    pick();
    synth.addEventListener?.('voiceschanged', pick, { signal });
    signal.addEventListener('abort', () => synth.cancel(), { once: true });
  }
  return {
    get able() {
      return !!synth;
    },
    get talking() {
      return talking > 0;
    },
    setOn(v: boolean) {
      on = v;
      if (!v) this.hush();
    },
    /** Say something now, cutting off whatever came before. */
    say(text: string) {
      if (!synth || !on || !text) return;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? 'en-US';
      u.rate = 1.03;
      const mine = (talking = ++lines);
      const end = () => {
        if (talking !== mine) return;
        talking = 0;
        onTalk(false);
      };
      u.onend = u.onerror = end;
      setTimeout(end, 1500 + text.length * 95); // some browsers forget to say when they are done
      onTalk(true);
      synth.speak(u);
    },
    hush() {
      synth?.cancel();
      talking = 0;
      onTalk(false);
    },
  };
}
export type Voice = ReturnType<typeof createVoice>;
