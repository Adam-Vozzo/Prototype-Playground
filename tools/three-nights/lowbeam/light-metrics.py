"""Compare stationary-camera lighting runs from light-study.mjs. Desktop 1280x720."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

def light(path):
    image = np.asarray(Image.open(path).convert('RGB'),dtype=np.float32)
    assert image.shape == (720,1280,3)
    return image, image @ np.array([.2126,.7152,.0722],dtype=np.float32)

def stats(y):
    return [float(round(z,2)) for z in np.percentile(y,[10,50,90,99])]

for slug in sys.argv[1:]:
    folder = Path('lowbeam.local')/slug
    results = {}
    for name in ['vault','tiled','between','under','cutting','amber','entry','exit','driver','north']:
        path = folder/(name+'.jpg')
        if not path.exists(): continue
        rgb,y = light(path)
        wall = y[145:335,12:292]
        results[name] = dict(wall=stats(wall),all=stats(y),glass=stats(y[403:450,567:704]),
           color=np.round(rgb[155:307,0:261,:].mean(axis=(0,1)),1).tolist(),
           ground=stats(y[465:657,264:436]),clip=round(float(np.mean(y>249)*100),2))
    phase=[]
    for path in sorted(folder.glob('phase-*.jpg')):
        _, y=light(path)
        phase.append([y[412:459,579:705].mean(),y[470:492,556:697].mean(),y[501:578,551:723].mean(),y[42:352,0:300].mean(),y[341:676,50:1100].mean()])
    print(slug)
    for key in ['tiled','cutting']:
        print(key,results.get(key))
    if phase:
       arr=np.asarray(phase)
       print('Range over 12 m in 8-bit luma for glass, deck, tail lights, left wall, lower frame')
       print(np.round(np.stack([arr.min(0),arr.max(0),np.abs(np.diff(arr,axis=0)).max(0)]),2))
       results['phase']=np.round(arr,3).tolist()
    (folder/'light.json').write_text(json.dumps(results,indent=1),'utf8')
