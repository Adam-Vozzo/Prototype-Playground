"""Prepare listening cuts, or encode the selected 105 bpm Sound master."""
from pathlib import Path
import wave, sys, subprocess
import numpy as np

root=Path('three-nights.local/audio')
with wave.open(str(root/'high-water.wav'),'rb') as src:
    spec=src.getparams()
    sr=spec.framerate
    assert (sr,spec.nchannels,spec.sampwidth)==(48000,2,2)
    buf=np.frombuffer(src.readframes(spec.nframes),'<i2').reshape(-1,2).astype('f')/32768
bar=lambda bars:round(sr*240*bars/105)
assert len(buf)==bar(56)
def export(name,b):
    path=root/('high-water-'+name+'.wav')
    with wave.open(str(path),'wb') as dst:
        dst.setparams(spec)
        dst.writeframes(np.rint(np.clip(b,-.999,.999)*32767).astype('<i2').tobytes())
    return path
def cut(n):
    if n==0:
        loop=buf.copy()
        fade=np.linspace(0,1,160)[:,None]
        loop[:160]*=fade
        loop[-160:]*=1-fade
    else:
        loop=buf[:bar(56-n)].copy()
        # Compress the answering percussion into the first instrumental attack.
        size=bar(.75)
        f=np.linspace(0,np.pi*.5,size)[:,None]
        loop[:size]=buf[len(loop):len(loop)+size]*np.cos(f)+loop[:size]*np.sin(f)
    return loop*.527

if len(sys.argv)==1:
    print('start and end',buf[:2],buf[-2:])
    print('energy',[(float(np.sqrt(np.mean(buf[:n]**2))),float(np.sqrt(np.mean(buf[-n:]**2)))) for n in [120,4000,48000]])
    for n in [0,2,4]:
        b=cut(n)
        export('join-'+str(n),np.concatenate([b[-sr*3:],b[:sr*3]]))
else:
    b=cut(int(sys.argv[1]))
    master=export('master',b)
    target=Path('src/prototypes/lowbeam/high-water.mp3')
    args=['ffmpeg','-nostdin','-v','error','-threads','1','-filter_threads','1','-y']
    subprocess.run(args+['-i',str(master),'-c:a','libmp3lame','-q:a','2',str(target)],check=True)
    final=np.frombuffer(subprocess.check_output(args+['-i',str(target),'-f','s16le','-']),'<i2').reshape(-1,2)
    assert len(final)==len(b)
    export('seam',np.concatenate([final[-sr*5:],final[:sr*5]])/32768.)
    print(len(final),'samples',len(final)/sr,'seconds',target.stat().st_size,'bytes')
