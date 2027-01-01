// Encode the reviewed native frames without smoothing the pixel edges.
// Run through the CPU wrapper. Use a single FFmpeg worker.
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
const seed = Number(process.argv[2]) || 25;
const from = process.argv[3] || 'winter';
if (!/^[.\w-]+$/.test(from)) throw Error('Invalid take label');
const dir = 'moltwood.local/record-' + seed + '-' + from;
const report = JSON.parse(await readFile(dir+'/record.json','utf8'));
const {count, fps} = report;
if (!count || report.errors.length) throw Error('This take has no usable frames.');
const duration = count/fps;
const args = [
  '-v','error','-y','-threads','1','-framerate',String(fps),'-i',dir+'/frames/%04d.png',
  '-f','s16le','-ar','48000','-ac','2','-i',dir+'/mix.s16le',
  '-filter_threads','1','-vf','scale=1280:720:flags=neighbor,setsar=1',
  '-af','afade=in:d=0.05,afade=out:st='+Math.max(0,duration-.22)+':d=0.21',
  '-c:v','libvpx','-deadline','realtime','-cpu-used','8','-threads','1','-b:v','7M',
  '-g',String(fps),'-pix_fmt','yuv420p','-c:a','libopus','-b:a','160k','-t',String(duration),
  dir+'/clip.webm',
];
const result = spawnSync('ffmpeg',args,{stdio:'inherit',windowsHide:true});
if (result.status !== 0) throw Error('FFmpeg could not finish the clip.');
console.log(dir+'/clip.webm',duration+'s',fps+'fps, full stereo');
