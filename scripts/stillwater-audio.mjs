import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const cues = {
  shot: [
    0.5,
    'A single compact sci fi plasma rifle shot. Tight immediate magnetic snap, juicy down-pitched laser chirp, very short air tail. One shot only.',
  ],
  split: [
    0.5,
    'One prismatic energy shot, a bright crystalline zap splitting into a fast descending stereo shimmer. Crisp single pulse.',
  ],
  hit: [
    0.5,
    'Single tiny electric arc hitting titanium armor. Dry sharp hard click with a brief spray of bright sparks.',
  ],
  kill: [
    0.8,
    'Small metal drone implodes once, tight bass punch then a few tinkling metal fragments and electric fizz.',
  ],
  dash: [0.65, 'Sudden hydraulic air release into a fast smooth passing turbine swoosh over glass.'],
  refract: [
    1.45,
    'Crystal optical device powering up. One resonant glass plink blossoms into luminous harmonics rising in pitch then dispersing like a sparkling prism.',
  ],
  hurt: [0.8, 'Mech shield buckles, a sharp heavy metal crunch into a low electronic warning buzz.'],
  rise: [
    1.65,
    'Deep underwater predator rushing upward, accelerating pressurized rumble, glass straining with fine ticks building tension. No impact.',
  ],
  breach: [
    1.05,
    'One violent impact under thick aquarium glass, a deep watery slam with sharp spiderweb cracks and tiny tinkling shards.',
  ],
  reward: [
    1.25,
    'Satisfying futuristic power relay clicks into place, clear ascending three-note ceramic chime with warm harmonic decay.',
  ],
  repair: [
    1.1,
    'Precise miniature robotic repair tool ratchet and pneumatic seal followed by a soothing high confirmation ping.',
  ],
  boss: [
    2.3,
    'Ominous large mechanical drone awakening. Deep metallic horn and turbine blades winding up, spacious atrium reflections.',
  ],
  won: [
    2.5,
    'Relieved bright victory chime, ascending resonant glass bells bloom into warm major harmony and gently decay.',
  ],
  lost: [
    1.85,
    'Mechanical power failure, servo slows to a halt with a melancholy descending digital tone and soft relay clack.',
  ],
  select: [0.5, 'Quiet tactile premium switch, single ceramic button clicks into a brushed metal detent.'],
  step: [
    0.5,
    'A single light miniature robot foot tap on frosted glass, soft rubber tip with subtle servo tick.',
  ],
  wood: [0.5, 'Single soft mechanical foot tap on resonant oak parquet with a tiny actuator click.'],
  water: [
    7,
    'Continuous quiet indoor koi pond ambience. Soft flowing water trickling with distant aeration bubbles and airy room tone, peaceful spacious atrium. No birds.',
  ],
};
const key = process.env.ELEVENLABS_API_KEY || readFileSync(process.argv[2], 'utf8').trim();
const dir = 'src/prototypes/stillwater/audio';
mkdirSync(dir, { recursive: true });
for (const [name, [duration_seconds, prompt]] of Object.entries(cues)) {
  const dest = dir + '/' + name + '.mp3';
  if (existsSync(dest)) continue;
  const loop = name === 'water';
  const res = await fetch('https://api.elevenlabs.io/v1/sound-generation', {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: prompt + ' Professional isolated game sound effect, no speech or music.',
      duration_seconds,
      loop,
      prompt_influence: 0.46,
      model_id: 'eleven_text_to_sound_v2',
    }),
  });
  if (!res.ok) {
    const info = await res.json();
    console.log(name, res.status, info.detail?.status || 'Failed');
    process.exit(1);
  }
  const data = Buffer.from(await res.arrayBuffer());
  const pcm = execFileSync(
    'ffmpeg',
    ['-loglevel', 'error', '-i', 'pipe:0', '-ar', '44100', '-ac', loop ? '2' : '1', '-f', 's16le', 'pipe:1'],
    { input: data, maxBuffer: 2000000 },
  );
  let peak = 0,
    start = 0;
  for (let i = 0; i < pcm.length; i += 2) peak = Math.max(peak, Math.abs(pcm.readInt16LE(i)));
  if (peak < 50) throw Error('Silent ' + name);
  if (!loop) {
    while (start < pcm.length && Math.abs(pcm.readInt16LE(start)) < peak * 0.025) start += 2;
    start = Math.max(0, start - 440);
  }
  const sample = pcm.subarray(start);
  const prepared = execFileSync(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-f',
      's16le',
      '-ar',
      '44100',
      '-ac',
      loop ? '2' : '1',
      '-i',
      'pipe:0',
      '-af',
      'volume=' + 25000 / peak,
      '-b:a',
      '128k',
      '-f',
      'mp3',
      'pipe:1',
    ],
    { input: sample },
  );
  writeFileSync(dest, prepared);
  console.log(name, prepared.length);
}
