"""The frequency dial, waves of velvet pile, oxblood liner and silver thread."""
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from pathlib import Path
here=Path(__file__).resolve().parent
rng=np.random.default_rng(193)
sheet=Image.new('RGB',(1024,1024))
v,u=np.mgrid[:256,:256]/255
for idx,col in {2:[134,12,29],3:[112,13,31],6:[125,154,164],7:[203,153,141],8:[122,13,34],10:[211,151,74],11:[63,254,220],12:[23,25,33],13:[41,27,35],14:[23,29,31],15:[44,27,25]}.items():
 factor=.83+.19*np.sin(u*24+v)+.097*np.cos(u*53+np.sin(v*18))+rng.normal(0,.043,u.shape)
 if idx==6:
  highlight=np.exp(-((v-.31+.09*np.sin(u*9))/.055)**2)
  factor=.79+.12*np.sin(u*16)+.096*np.cos(u*48)+.21*np.sin(v*12)+.27*highlight+rng.normal(0,.076,(1,256))
 if idx==8:factor=.84+.29*np.cos(u*72+v*2)+.068*np.cos(u*142+v*3)+rng.normal(0,.058,u.shape)-v*.14
 if idx==10:factor=.89+.31*np.sin(u*28)+.1*np.sin(v*19)+.1*np.sin(v*45)
 tex=Image.fromarray(np.clip(factor[:,:,None]*np.array(col),0,255).astype('uint8'))
 d=ImageDraw.Draw(tex);gold='#c8854c';deep='#6a2a2c'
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
 if idx==14:
  d.rectangle((9,9,246,246),outline=gold,width=9)
  d.rectangle((22,26,234,59),fill='#b52029')
  d.text((128,121),'719',font=ImageFont.truetype('DejaVuSans-Bold.ttf',97),anchor='mm',fill='#feeecc')
  for i in range(10):d.rectangle((28+i*20,192,37+i*20,227),fill=gold)
  tex=tex.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 if idx==15:
  for x in [16,26,227,236]:
   for y in range(0,254,5):d.line((x,y,x,y+3),fill='#bca06d',width=2)
  for y in range(16,252,26):
   d.ellipse((107,y,149,y+8),outline='#b68b54',width=2,fill='#100e16')
 sheet.paste(tex,(idx%4*256,idx//4*256))
# Face wraps from the nape, with centre at u=.5. Eyes 7.7 cm apart.
y,x=np.mgrid[:512,:512]
f=np.zeros((512,512,3))+[238,211,191]
f-=np.minimum(1,((x-256)/104)**2+((y-270)/280)**2)[:,:,None]*[90,93,65]
for s in [-1,1]:
 f-=np.exp(-((x-256-s*29)/22)**2-((y-280)/36)**2)[:,:,None]*[143,159,124]
 f-=np.exp(-((x-256-s*43)/28)**2-((y-339)/33)**2)[:,:,None]*[9,41,25]
f-=np.exp(-((y-212)/67)**2)[:,:,None]*[130,141,119]
f+=rng.normal(0,4,x.shape)[:,:,None]
img=Image.fromarray(np.clip(f,0,255).astype('uint8'));d=ImageDraw.Draw(img)
blank=img.crop((180,238,332,318))
for s in [-1,1]:
 def path(points):return [(256+s*a,b) for a,b in points]
 dark='#230e21'
 d.polygon(path([(6,288),(14,263),(30,251),(52,254),(64,243),(55,268),(48,294),(34,305),(18,301)]),fill=dark)
 d.polygon(path([(9,286),(19,268),(38,263),(49,269),(44,291),(33,299),(19,296)]),fill='#ffe6cc')
 X=256+s*27
 for r,c in [(17,'#13232c'),(13,'#42e5be'),(10,'#148e85'),(9,dark)]:d.ellipse((X-r,279-r,X+r,279+r),c)
 d.line((X-8,289,X+6,290),fill='#fcffdf',width=3)
 d.ellipse((X-11,263,X-2,274),'white')
 d.polygon(path([(5,220),(16,220),(44,239),(56,243),(33,238),(14,227),(7,228)]),fill='#452733')
 d.line(path([(11,303),(28,310),(41,307)]),fill='#854545',width=2)
 d.polygon(path([(52,262),(68,258),(49,271)]),fill=dark)
d.polygon([(250,340),(260,334),(265,342),(257,345)],fill='#bb7971')
d.polygon([(239,383),(253,375),(257,378),(261,376),(273,383),(260,390),(250,389)],fill='#ad5163')
d.line([(239,383),(255,381),(272,383)],fill='#371127',width=2)
d.line([(251,386),(260,386)],fill='#f7a992',width=2)
d.ellipse((295,318,299,323),'#452532')
for s in (-1,1):
 for j in range(5):
  d.line((256+s*(45+j*2),259-j,256+s*(52+j*3),245-j*2),fill=dark,width=2)
 for j in range(8):
  x=256+s*(21+j*4)
  d.line((x,316-j,x+3,325-j),fill='#be6762',width=1)
for y in range(311,355,7):d.line((310,y,313,y+5),fill='#75545a',width=2)
eyes=img.crop((177,245,335,308)).resize((158,80))
img.paste(eyes,(177,238))
sheet.paste(img)
lids=img.copy()
lids.paste(blank,(180,238))
p=ImageDraw.Draw(lids)
for s in (-1,1):
 points=[(6,283),(23,289),(39,287),(56,277),(68,272),(60,280),(50,290),(39,295),(24,295)]
 p.polygon([(256+s*x,y) for x,y in points],fill=dark)
 p.line([(256+s*x,y) for x,y in [(13,279),(29,275),(46,278)]],fill='#743c4e',width=2)
sheet.paste(lids.resize((256,256)),(256,512))
sheet.save(here/'atlas.png')
