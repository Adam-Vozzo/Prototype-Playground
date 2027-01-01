"""Build a local-only visual study library from public press assets.
Never import these into a game. Only video renditions are requested, no sound.
Usage from repo root: python tools/three-nights/reference.py [slug]
"""
from pathlib import Path
from urllib.parse import urljoin, urlparse
from urllib.request import urlopen
from xml.etree import ElementTree
import json, math, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

root=Path('three-nights.local/reference')
root.mkdir(parents=True,exist_ok=True)
GAMES={'lowbeam':2707900, 'chimefall':1473350, 'moltwood':3526710}

def get(url):
    if urlparse(url).scheme!='https' or not urlparse(url).hostname.endswith(('.steamstatic.com','.steampowered.com')): raise ValueError(url)
    with urlopen(url,timeout=25) as resp: return resp.read()

def ff(*args):
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-threads','1','-filter_threads','1',*args],check=True)

def fetch(slug,appid):
    folder=root/slug
    folder.mkdir(exist_ok=True)
    path=root/f'{appid}.json'
    if path.exists(): info=json.loads(path.read_text('utf-8-sig'))
    else:
        raw=json.loads(get(f'https://store.steampowered.com/api/appdetails?appids={appid}&l=english&cc=au'))[str(appid)]['data']
        info=dict(page=f'https://store.steampowered.com/app/{appid}/',title=raw['name'],screenshots=raw['screenshots'],movies=raw['movies'])
        path.write_text(json.dumps(info,indent=2),'utf-8')
    stills=[]
    def still(pair):
        i,asset=pair
        url=asset['path_full']
        name='still-%02d.jpg'%i
        tmp=folder/name
        if not tmp.exists():
            payload=get(url)
            if not payload.startswith(b'\xff\xd8'): raise ValueError(url)
            tmp.write_bytes(payload)
        return dict(file=name,source=url)
    with ThreadPoolExecutor(2) as ex:
        stills=list(ex.map(still,enumerate(info['screenshots'],1)))
    print(slug,len(stills),'stills',flush=True)
    for i,shot in enumerate(stills,1):
        if not (folder/f'thumb-{i:02}.jpg').exists():
            ff('-i',str(folder/shot['file']),'-vf','scale=352:198:force_original_aspect_ratio=decrease,pad=352:198:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuvj420p','-frames:v','1','-q:v','2',str(folder/f'thumb-{i:02}.jpg'))
    ff('-i',str(folder/'thumb-%02d.jpg'),'-vf',f'tile=4x{math.ceil(len(stills)/4)}:padding=3:margin=3','-frames:v','1','-q:v','2',str(folder/'sheet.jpg'))
    clips=[]
    movie=info['movies'][0]
    url=movie['dash_h264']
    manifest=ElementTree.fromstring(get(url))
    choices=[a for track in manifest.findall('.//{*}AdaptationSet') if track.get('contentType')=='video' for a in track.findall('{*}Representation') if a.get('mimeType')=='video/mp4']
    choice=min(choices, key=lambda c:abs(720-int(c.get('height'))))
    form=choice.find('{*}SegmentTemplate')
    secs=int(form.get('duration'))/int(form.get('timescale'))
    base=lambda s:urljoin(url,s.replace('$RepresentationID$',choice.get('id')))
    init=get(base(form.get('initialization')))
    # Three short, non-consecutive moments sampled from the first trailer.
    previous=json.loads((folder/'sources.json').read_text('utf-8'))['clips'] if (folder/'sources.json').exists() else []
    for n,start in enumerate([6 if slug=='chimefall' else 48,21,36],1):
        filename='motion-%02d.mp4'%n
        tmp=folder/'video-only.part.mp4'
        out=folder/filename
        first=int(start/secs)
        if not out.exists() or n>len(previous) or previous[n-1]['start']!=first*secs:
            data=bytearray(init)
            for i in range(2):
                number=int(form.get('startNumber','1'))+first+i
                segment=base(form.get('media').replace('$Number%05d$',f'{number:05}').replace('$Number$',str(number)))
                data+=get(segment)
            tmp.write_bytes(data)
            ff('-i',str(tmp),'-an','-map','0:v:0','-c:v','copy','-movflags','+faststart',str(out))
            tmp.unlink()
        clips.append(dict(file=filename,source=url,video=movie['name'],start=secs*first,duration=secs*2))
        ff('-i',str(out),'-vf','fps=1,scale=320:180,tile=3x2:padding=3:margin=3','-frames:v','1','-q:v','2',str(folder/f'moments-{n:02}.jpg'))
    (folder/'sources.json').write_text(json.dumps(dict(title=info['title'],source=info['page'],stills=stills,clips=clips),indent=2),'utf-8')
    print(slug,len(clips),'silent clips',flush=True)
for slug,i in GAMES.items():
    if len(sys.argv)==1 or slug in sys.argv[1:]:
        try: fetch(slug,i)
        except Exception as exc: print('failed',slug,repr(exc),flush=True)
