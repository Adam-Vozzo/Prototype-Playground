"""Level and join the original Sound master of Open Channel at its 128 bpm bar line."""
from pathlib import Path
from subprocess import run
import numpy as np
import wave
import sys

root=Path('three-nights.local/audio')
with wave.open(str(root/'open-channel.wav'),'rb') as w:
    rate=w.getframerate()
    assert (rate,w.getnchannels(),w.getsampwidth())==(48000,2,2)
    a=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype('f').reshape(-1,2)/32768.

def sample(name,x):
    with wave.open(str(root/('fm-'+name+'.wav')),'wb') as writer:
        writer.setparams((2,2,rate,len(x),'NONE','not compressed'))
        writer.writeframes(np.rint(np.clip(x,-.994,.994)*32767).astype('<i2').tobytes())

# Gently ride the leading instrument, in stereo. Use the same envelope on
# both channels to keep the moving line centred and the drum image intact.
beat=round(rate*60/128)
rms=np.sqrt((a.reshape(-1,beat,2)**2).mean(axis=(1,2)))
amp=np.clip((.125/np.maximum(rms,.0001))**.61,.54,1.42)
amp=np.convolve(np.pad(amp,2,mode='edge'),[.10,.20,.40,.20,.10],mode='valid')
a*=np.interp(np.arange(len(a)),(np.arange(len(amp))+.5)*beat,amp)[:,None]
a*=float(sys.argv[1]) if len(sys.argv)>1 else .53

# Pass the last answering sax phrase over to the opening bass. The tail
# lives in the start of the file, so it survives a streaming loop too.
echo=a.copy()
end=np.linspace(0,1,beat*7)[:,None]
echo[-beat*7:]*=1-end**3.9
echo[:96]*=np.linspace(0,1,96)[:,None]
for i in [1,2,3,4,5]:
    d=beat*i
    fall=(.52**i)*np.linspace(1,0,d)[:,None]
    echo[:d]+=echo[-d:]*fall
    echo[-d:]+=a[-2*d:-d]*((.42**i)*np.linspace(0,1,d)**2)[:,None]
echo[-540:]*=np.linspace(1,0,540)[:,None]
echo[:96]*=np.linspace(0,1,96)[:,None]
def fold(b,bars,overlap):
    tail=beat*4*bars
    n=beat*overlap
    full=b[:len(b)-tail].copy()
    stage=np.linspace(0,np.pi*.5,n)[:,None]
    full[:n]=b[-tail:-tail+n if tail>n else None]*np.cos(stage)+b[:n]*np.sin(stage)
    return full
options={'echo':echo,'blend':fold(a,1,4),'beat':fold(a,2,6)}
for k,x in options.items():
    sample(k+'-join',np.concatenate([x[-rate*5:],x[:rate*5]]))
if len(sys.argv)>2:
    chosen=options[sys.argv[2]]
    sample('master',chosen)
    dest='src/prototypes/lowbeam/open-channel.mp3'
    run(['ffmpeg','-v','error','-threads','1','-filter_threads','1','-y','-i',str(root/'fm-master.wav'),'-c:a','libmp3lame','-q:a','2',dest],check=True)
    print('duration',len(chosen)/rate,'peak',np.max(abs(chosen)),'bytes',Path(dest).stat().st_size)
