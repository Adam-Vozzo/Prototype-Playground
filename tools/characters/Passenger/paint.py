"""Original screen-print atlas. Each panel wraps from centre back."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
from random import Random
from math import pi, sin, cos
r=Random(88)
atlas=Image.new('RGB',(512,1024))
for i,ink in enumerate([(194,116,39),(53,81,89),(216,147,55),(116,38,36),(64,46,49),(34,24,27),(115,52,39),(27,24,39)]):
 a=Image.new('RGB',(256,256));g=ImageDraw.Draw(a)
 for y in range(256):
  for x in range(256):
   t=x*pi/128
   fold=.05*sin(12*t+.005*y)+.023*sin(24*t)+.017*cos(t*47+.003*y)
   n=.92+.05*cos(t+.93)+fold+.04*sin(.007*x*y)+r.uniform(-.075,.075)-.19*(y/256)**4
   if i==0:n-=.37*max(0,1-abs(y-95)/38)
   if i==3:n+=.08*cos(.091*y+.05*x)
   a.putpixel((x,y),tuple(max(0,min(255,round(c*n))) for c in ink))
 for pos in [11,19,229,243]:
  g.line((0,pos,256,pos),'#271e24',width=4)
  g.line((0,pos,256,pos),'#af8b52')
 for s in range(4,256,8):
  g.polygon([(s-3,234),(s+2,234),(s-1,239),(s-5,239)],fill='#e9ba63')
 if i in (0,1,6):
  for x in [32,75,181,224]:
   g.rectangle((x-2,0,x+2,250),fill='#231b2290'[:7])
   for y in range(3,250,6):g.line((x,y,x,y+2),'#e4b475')
  for x in [123,133]:
   g.line((x,0,x,255),'#512522' if i!=1 else '#18313e',width=2)
   for y in range(2,256,7):g.line((x,y,x,y+2),'#b99866')
  if i==1:
   # Gold-thread stepped railway mark along the hem and centre back.
   for x in range(0,256,16):
    g.line((x,222,x+8,203,x+16,222),'#d2a36b',width=2)
    g.line((x,216,x+8,197,x+16,216),'#a98d57')
   for k in (0,256):
    for w,col in [(25,'#9d7240'),(21,'#e2b872'),(19,'#17232c'),(10,'#bb744a'),(6,'#f9dca0')]:
     g.polygon([(k-w,94),(k,94-w*2),(k+w,94),(k,94+w*2)],col)
    for j in range(3):
     g.line((k-18+j*5,123+j*13,k,153+j*11,k+18-j*5,123+j*13),'#dbb56d',width=3)

  if i==0:
   for x in (106,150):
    g.polygon([(x-10,177),(x-9,145),(x+9,145),(x+10,177),(x,183)],'#8b4925',outline='#56361f')
    g.polygon([(x-11,144),(x+11,144),(x+11,152),(x,160),(x-11,152)],'#503531',outline='#e7ad58')
    g.ellipse((x-2,149,x+2,154),'#f0c77f')
   for x in range(0,256,16):
    g.polygon([(x,221),(x+7,211),(x+14,221),(x+7,226)],outline='#563824',width=2)
 if i==2:
  for x in [5,47,209,251]:
   g.line((x,0,x,256),'#603926',4)
   for y in range(3,250,6):g.line((x,y,x,y+2),'#edbb6a')
  for k,c in enumerate(['#5a3619','#deb259','#b78636','#291e22','#090d12']):
   g.ellipse((73+k*2,87+k*3,183-k*2,227-k*3),c)
  g.arc((84,102,172,209),190,310,'#51726e',width=4)
  for x in [111,145]:
   g.ellipse((x-14,124,x+14,191),'#16282d',outline='#966139',width=3)
   g.ellipse((x-9,130,x+9,177),'#3a716b')
   g.ellipse((x-5,135,x+5,168),'#dffff5')
   g.line((x-2,133,x-2,150),'white',width=2)
  for x in range(114,146,5):g.rectangle((x,191,x+2,200),'#695e44')
 if i==7:
  for k,col in enumerate(['#120811','#743c27','#ffbe57','#2e2224','#0a131c','#08807c','#1fcfc3','#d7efc2']):
   g.ellipse((93+k*4,70+k*6,163-k*4,177-k*6),col)
  g.arc((96,75,160,174),202,278,fill='#fff2ac',width=3)
 if i in [0,1,2,3,6]:
  for j in range(270):
   y=r.randrange(256);x=r.randrange(256)
   if i==2 and 69<x<187 and 79<y<236:continue
   d=.77 if j%4 else 1.1
   g.line((x,y,x+(j%5==0)*2,y),fill=tuple(min(255,int(d*c)) for c in a.getpixel((x,y))))
 if i==3:
  # Inset hardware swatches behind the scarf's unused UV strip.
  g.rectangle((194,0,255,255),'#2b2323')
  for y in range(16,240):
   g.line((198,y,224,y),tuple(round(c*(.8+.23*cos((y-80)*.035))) for c in (244,180,89)))
   g.line((230,y,252,y),'#17333b')
  g.rectangle((232,61,250,181),outline='#bd9758',width=2)
  g.line((240,72,240,164),'#fff3c1',width=2)
  for y in (87,117,147):g.line((235,y,246,y),'#dbab66',width=2)
 if i==4:
  for j in range(35,190,19):
   for s in [-1,1]:g.line((102,j,154,j+s*16),'#ae8063',width=3)
 atlas.paste(a,(i%2*256,i//2*256))
atlas.save(Path(__file__).with_name('wax.png'))
