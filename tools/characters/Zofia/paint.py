"""The frequency dial, waves of velvet pile, oxblood liner and silver thread."""
from PIL import Image,ImageDraw
import numpy as np
from pathlib import Path
here=Path(__file__).resolve().parent
rng=np.random.default_rng(193)
sheet=Image.new('RGB',(1024,1024))
v,u=np.mgrid[:256,:256]/255
for idx,col in {2:[183,26,55],3:[142,9,47],6:[171,189,195],7:[203,153,141],8:[158,12,49],10:[211,151,74],11:[63,254,220],12:[45,26,46],13:[57,20,38]}.items():
 factor=.83+.19*np.sin(u*24+v)+.097*np.cos(u*53+np.sin(v*18))+rng.normal(0,.043,u.shape)
 if idx==6:
  highlight=np.exp(-((v-.31+.09*np.sin(u*9))/.055)**2)
  factor=.79+.12*np.sin(u*16)+.096*np.cos(u*48)+.21*np.sin(v*12)+.27*highlight+rng.normal(0,.076,(1,256))
 if idx==8:factor=.84+.29*np.cos(u*72+v*2)+.068*np.cos(u*142+v*3)+rng.normal(0,.058,u.shape)-v*.14
 if idx==10:factor=.89+.31*np.sin(u*28)+.1*np.sin(v*19)+.1*np.sin(v*45)
 tex=Image.fromarray(np.clip(factor[:,:,None]*np.array(col),0,255).astype('uint8'))
 d=ImageDraw.Draw(tex);gold='#efb668';deep='#6a2a2c'
 if idx in [8,13,12,2]:
  for y in [10,13,234,247]:d.line((0,y,256,y),gold,1)
  for i in range(0,270,16):
   d.polygon([(i,239),(i+7,235),(i+12,240),(i+7,245)],outline=gold)
   if idx==8:
    d.arc((i-24,186,i+24,231),185,355,gold)
    d.line((i,229,i,202),gold)
    d.ellipse((i-1,200,i+1,204),fill='#fff7cc')
    for j in range(3):
     for s in [-1,1]:
      y=215+j*5
      d.polygon([(i,y),(i+s*6,y-7),(i+s*5,y-3)],fill=gold)
 if idx==3:
  for x in range(16,256,16):d.line((x,0,x,256),fill='#6c1224',width=2)
 sheet.paste(tex,(idx%4*256,idx//4*256))
# Face wraps from the nape, with centre at u=.5. Eyes 7.7 cm apart.
y,x=np.mgrid[:512,:512]
f=np.zeros((512,512,3))+[246,209,179]
f-=np.minimum(1,((x-256)/104)**2+((y-270)/280)**2)[:,:,None]*[90,93,65]
for s in [-1,1]:
 f-=np.exp(-((x-256-s*29)/22)**2-((y-280)/36)**2)[:,:,None]*[143,159,124]
 f-=np.exp(-((x-256-s*43)/28)**2-((y-339)/33)**2)[:,:,None]*[12,57,37]
f+=rng.normal(0,4,x.shape)[:,:,None]
img=Image.fromarray(np.clip(f,0,255).astype('uint8'));d=ImageDraw.Draw(img)
for s in [-1,1]:
 def path(points):return [(256+s*a,b) for a,b in points]
 dark='#230e21'
 d.polygon(path([(6,288),(14,263),(30,251),(52,254),(64,243),(55,268),(48,294),(34,305),(18,301)]),fill=dark)
 d.polygon(path([(9,286),(19,268),(38,263),(49,269),(44,291),(33,299),(19,296)]),fill='#ffe6cc')
 X=256+s*28
 for r,c in [(15,'#13232c'),(12,'#42e5be'),(9,'#148e85'),(7,dark)]:d.ellipse((X-r,279-r,X+r,279+r),c)
 d.line((X-8,289,X+6,290),fill='#fcffdf',width=3)
 d.ellipse((X-9,267,X-3,275),'white')
 d.polygon(path([(5,220),(16,220),(44,239),(56,243),(33,238),(14,227),(7,228)]),fill='#452733')
 d.line(path([(11,303),(28,310),(41,307)]),fill='#854545',width=2)
 d.polygon(path([(52,262),(68,258),(49,271)]),fill=dark)
d.polygon([(250,340),(260,334),(265,342),(257,345)],fill='#af5b55')
d.polygon([(239,383),(253,375),(257,378),(261,376),(273,383),(260,390),(250,389)],fill='#93334a')
d.line([(239,383),(255,381),(272,383)],fill='#371127',width=2)
d.line([(251,386),(260,386)],fill='#f7a992',width=2)
d.ellipse((295,318,299,323),'#452532')
eyes=img.crop((177,245,335,308)).resize((158,80))
img.paste(eyes,(177,238))
sheet.paste(img)
sheet.save(here/'atlas.png')
