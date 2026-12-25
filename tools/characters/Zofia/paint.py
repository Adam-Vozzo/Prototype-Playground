"""The frequency dial, waves of velvet pile, oxblood liner and silver thread."""
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from pathlib import Path
here=Path(__file__).resolve().parent
rng=np.random.default_rng(193)
sheet=Image.new('RGB',(1024,1024))
v,u=np.mgrid[:256,:256]/255
for idx,col in {2:[131,23,42],3:[129,19,41],6:[201,213,219],7:[203,153,141],8:[126,16,39],10:[211,151,74],11:[63,254,220],12:[23,25,33],13:[45,34,52],14:[23,29,31],15:[44,27,25]}.items():
 factor=.92+.032*np.sin(u*24+v)+.037*np.cos(u*53+np.sin(v*18))+rng.normal(0,.053,u.shape)
 if idx in (2,3,8):
  factor+=.027*np.sin(380*u)*np.cos(310*v)-.09*v
 if idx==6:
  # Ink a dark edge around each blade. The other half of the tile is for underlayers.
  x=u*2%1
  factor=(.68+.29*np.sin(np.pi*x)**.65-.15*v+.06*np.sin(38*x+2*v)+.025*np.sin(130*x+v)+rng.normal(0,.033,(1,256)))
  factor*=np.where((x<.075)|(x>.93),.62+.12*np.sin(v*14),1)
  factor*=np.where(u>.5,.61,1)
  factor+=.11*((x>.28)&(x<.51)&(v>.24)&(v<.57))
 if idx==8:factor=.87+.061*np.cos(u*72+v*2)+.038*np.cos(u*142+v*3)+rng.normal(0,.058,u.shape)-v*.14
 if idx==10:factor=.89+.31*np.sin(u*28)+.1*np.sin(v*19)+.1*np.sin(v*45)
 tex=Image.fromarray(np.clip(factor[:,:,None]*np.array(col)+(np.array([12,18,26]) if idx==6 else 0),0,255).astype('uint8'))
 d=ImageDraw.Draw(tex);gold='#c8854c';deep='#6a2a2c'
 if idx in [8,13,12]:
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
 if idx==8:
  for sign in [-1,1]:
   for j in range(12):
    y=27+13*j
    x=128+sign*(116-j%2*3)
    d.polygon([(x,y-6),(x+5,y),(x,y+6),(x-5,y)],outline='#edac69')
    d.line((x,y,x-sign*9,y-7),gold,2)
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
# Face wraps from the nape, with centre at u=.5. Eyes 8.2 cm apart.
y,x=np.mgrid[:512,:512]
f=np.zeros((512,512,3))+[238,211,191]
f-=np.minimum(1,((x-256)/104)**2+((y-270)/280)**2)[:,:,None]*[71,89,66]
for s in [-1,1]:
 f-=np.exp(-((x-256-s*33)/27)**2-((y-254)/34)**2)[:,:,None]*[59,73,60]
 f-=np.exp(-((x-256-s*43)/28)**2-((y-339)/33)**2)[:,:,None]*[9,41,25]
f-=np.exp(-((y-212)/67)**2)[:,:,None]*[72,92,86]
# Cool shadow beneath the swept fringe and fine reflected light on the bridge.
f-=np.exp(-((y-234-.31*(x-256))/34)**2)[:,:,None]*[37,41,22]
f+=np.exp(-((x-254)/6)**2-((y-323)/15)**2)[:,:,None]*[24,19,14]
f+=rng.normal(0,4,x.shape)[:,:,None]
img=Image.fromarray(np.clip(f,0,255).astype('uint8'));d=ImageDraw.Draw(img)
blank=img.crop((180,238,332,318))
for s in [-1,1]:
 def path(points):return [(256+s*a,b) for a,b in points]
 dark='#211527'
 # A shared lid centre, common light direction and identical gaze.
 d.polygon(path([(10,281),(16,263),(24,249),(39,244),(53,244),(65,241),(56,262),(49,287),(37,298),(21,295)]),fill=dark)
 d.polygon(path([(11,281),(19,264),(30,256),(43,255),(52,259),(47,284),(39,294),(22,293)]),fill='#ffe9da')
 X=256+s*35
 for w,h,c in [(15,20,'#161427'),(12,17,'#48afab'),(10,14,'#14525d'),(7,12,dark)]:
  d.ellipse((X-w,275-h,X+w,275+h),c)
 d.arc((X-11,264,X+11,291),22,153,fill='#a7fbd9',width=3)
 d.ellipse((X-9,261,X-2,269),'#fff7db')
 d.ellipse((X+5,282,X+8,285),'white')
 d.polygon(path([(10,229),(17,222),(37,218),(54,224),(36,223),(16,229)]),fill='#533646')
 d.line(path([(16,298),(30,302),(43,298)]),fill='#a46767',width=2)
 d.polygon(path([(49,256),(66,251),(49,266)]),fill=dark)
d.polygon([(251,341),(259,336),(262,342),(257,344)],fill='#c8887e')
d.polygon([(239,389),(253,382),(257,384),(261,383),(273,389),(260,396),(250,396)],fill='#ad5163')
d.line([(239,389),(255,388),(272,389)],fill='#371127',width=2)
d.line([(251,392),(260,392)],fill='#f7a992',width=2)
d.ellipse((295,318,299,323),'#452532')
for s in (-1,1):
 for j in range(5):
  d.line((256+s*(45+j*2),259-j,256+s*(52+j*3),245-j*2),fill=dark,width=2)
 for j in range(8):
  x=256+s*(21+j*4)
  d.line((x,316-j,x+3,325-j),fill='#be6762',width=1)
for y in range(311,355,7):d.line((310,y,313,y+5),fill='#75545a',width=2)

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
