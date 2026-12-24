/** Builds card worlds off the main thread: sculpt → mesh → hand back typed arrays. */
import { Kit, type SceneDef } from './kit';
import { meshReady } from './mesh';

const scenes = import.meta.glob<SceneDef>('../cards/scenes/*.ts', { import: 'default' });

self.onmessage = async (e: MessageEvent<{ job: number; id: string }>) => {
  const { job, id } = e.data, post = self.postMessage.bind(self) as (m: unknown, t?: Transferable[]) => void;
  let def: SceneDef;
  try {
    await meshReady;
    def = await scenes[Object.keys(scenes).find((k) => k.endsWith(`/${id}.ts`)) ?? '']();
  } catch (err) {
    return post({ job, missing: true, error: `${id}: ${err instanceof Error ? err.message : String(err)}` });
  }
  try {
    const k = new Kit();
    def.build(k);
    post({ job, built: k.data }, [...k.data.meshes.flatMap((m) => [m.pos.buffer, m.color.buffer, m.normal.buffer, m.index.buffer]), ...k.data.land.flatMap((l) => [l.pos.buffer, l.nor.buffer, l.tex.buffer])] as ArrayBuffer[]);
  } catch (err) {
    post({ job, error: `${id}: ${err instanceof Error ? err.message : String(err)}` });
  }
};
