import type { AnimationClip, AnimationMixer } from 'three';

// The five performances share the same frame-zero pose. Join cuts there,
// so planted hands, feet and tools never blend through another pose.
export function performances(mixer: AnimationMixer, animations: AnimationClip[]) {
  const walk = animations.find((a) => a.name === 'Walk')!;
  const clips = animations.filter((a) => a.name !== 'Idle' && a.name !== 'TPose' && a !== walk);
  const idle = animations.find((a) => a.name === 'Idle')!;
  const rest = animations.find((a) => a.name === 'TPose')!;
  let selection = 'Idle',
    current = idle,
    action = mixer.clipAction(idle);
  let sequenceOption: HTMLOptionElement | undefined;

  function cue(clip: AnimationClip, time = 0) {
    current = clip;
    mixer.stopAllAction();
    action = mixer.clipAction(clip).reset().play();
    action.time = time;
    mixer.update(0);
    if (sequenceOption)
      sequenceOption.text = selection === 'All' && clip !== rest ? 'All · ' + clip.name : 'Play all five';
  }
  function select(value: string) {
    if (value === 'All' && !clips.length) value = 'Walk';
    const clip = value === 'All' ? clips[0] : value === 'Walk' ? walk : clips.find((c) => c.name === value);
    selection = clip ? value : 'Idle';
    cue(clip ?? idle);
  }
  function populate(menu: HTMLSelectElement) {
    sequenceOption = new Option('Play all five', 'All');
    menu.replaceChildren(
      ...(clips.length ? [sequenceOption] : []),
      ...clips.map((c) => new Option(c.name, c.name)),
      new Option('Walk', 'Walk'),
      new Option('Idle', 'Idle'),
    );
    menu.value = selection;
    if (selection === 'All' && current !== rest) sequenceOption.text = 'All · ' + current.name;
  }
  function tick(dt: number) {
    if (selection === 'All' && action.time + dt >= current.duration) {
      const next = (clips.indexOf(current) + 1) % clips.length;
      cue(clips[next], action.time + dt - current.duration);
    } else mixer.update(dt);
  }
  return {
    populate,
    select,
    tick,
    next(step: number) {
      const takes = clips.length ? [...clips, walk] : [walk, idle];
      const i = takes.indexOf(current);
      select(takes[i < 0 ? (step > 0 ? 0 : takes.length - 1) : (i + step + takes.length) % takes.length].name);
    },
    pose(neutral: boolean) {
      if (neutral) cue(rest);
      else select(selection);
    },
    seek(phase: number) {
      action.time = Math.min(0.999999, Math.max(0, phase)) * current.duration;
      mixer.update(0);
    },
    get phase() {
      return current.duration ? action.time / current.duration : 0;
    },
    get frames() {
      return Math.max(1, Math.round(current.duration * 24));
    },
    get name() {
      return current.name;
    },
    get selection() {
      return selection;
    },
    get extended() {
      return current !== idle && current !== rest;
    },
  };
}
