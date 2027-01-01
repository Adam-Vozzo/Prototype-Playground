"""Compare named frame pairs. Diagnostics only, no picture writes."""
from pathlib import Path
import sys, json
from PIL import Image, ImageChops

def compare(a,b):
    img=Image.open(a).convert("RGB")
    diff=ImageChops.difference(img,Image.open(b).convert("RGB"))
    hist=diff.histogram()
    rgb=[sum(hist[i::256]) for i in range(256)]
    high=ImageChops.lighter(ImageChops.lighter(*diff.split()[:2]),diff.split()[2])
    hist=high.histogram()
    return {"channels":sum(rgb[1:]),"pixels":sum(hist[1:]),"above4":sum(hist[5:]),"above24":sum(hist[25:]),
        "max":max(i for i,v in enumerate(hist) if v),"mean":round(sum(k*n for k,n in enumerate(rgb))/sum(rgb),8),
        "box":high.getbbox()}

if __name__=="__main__":
    rows=[{"first":str(a),"second":str(b),**compare(a,b)} for a,b in zip(sys.argv[1::2],sys.argv[2::2])]
    print(json.dumps(rows,indent=1))
