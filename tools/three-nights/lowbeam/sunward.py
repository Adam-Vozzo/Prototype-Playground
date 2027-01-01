"""Prepare listening cuts, or encode the selected 168 bpm Sound master."""
from pathlib import Path
import wave, sys, subprocess
import numpy as np

root=Path('three-nights.local/audio')
with wave.open(str(root/'sunward.wav'),'rb') as src:
    spec=src.getparams()
    sr=spec.framerate
    assert (sr,spec.nchannels,spec.sampwidth)==(48000,2,2)
    buf=np.frombuffer(src.readframes(spec.nframes),'<i2').reshape(-1,2).astype('f')/32768
bar=lambda bars:round(sr*240*bars/168)
assert len(buf)==bar(112)
def export(name,b):
    path=root/('sunward-'+name+'.wav')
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
        loop=buf[:bar(112-n)].copy()
        # Let the late pad hang under the first attack, with the beat back on the bar.
        size=bar(.20)
        f=np.linspace(0,np.pi*.5,size)[:,None]
        loop[:size]=buf[len(loop):len(loop)+size]*np.cos(f)+loop[:size]*np.sin(f)
    return loop*.683

if len(sys.argv)==1:
    # Locate the performed pulse and compare it to the requested tempo.
    ns=240
    mids=buf.sum(axis=1).reshape(-1,ns)
    energy=np.sqrt((mids*mids).mean(axis=1))
    odf=np.maximum(0,np.diff(energy))
    beats=[(np.dot(odf[i:],odf[:-i]),i) for i in range(65,87)]
    print('energy dB', [round(20*np.log10(np.sqrt((a*a).mean()))) for a in np.array_split(buf,16)])
    print('periods',[(int(n),i) for n,i in sorted(beats,reverse=True)[:4]])
    export('sample',np.concatenate([buf[x*sr:(x+4)*sr] for x in (0,25,62,81,123,156)]))
    print('start and end',buf[:2],buf[-2:])
    print('energy',[(float(np.sqrt(np.mean(buf[:n]**2))),float(np.sqrt(np.mean(buf[-n:]**2)))) for n in [120,4000,48000]])
    for n in [8,12,16]:
        b=cut(n)
        export('join-'+str(n),np.concatenate([b[-sr*3:],b[:sr*3]]))
else:
    b=cut(int(sys.argv[1]))
    master=export('master',b)
    target=Path('src/prototypes/lowbeam/sunward.mp3')
    args=['ffmpeg','-nostdin','-v','error','-threads','1','-filter_threads','1','-y']
    subprocess.run(args+['-i',str(master),'-c:a','libmp3lame','-q:a','2',str(target)],check=True)
    final=np.frombuffer(subprocess.check_output(args+['-i',str(target),'-f','s16le','-']),'<i2').reshape(-1,2)
    assert len(final)==len(b)
    export('seam',np.concatenate([final[-sr*5:],final[:sr*5]])/32768.)
    print(len(final),'samples',len(final)/sr,'seconds',target.stat().st_size,'bytes')
