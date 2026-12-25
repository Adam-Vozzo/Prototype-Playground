"""The frequency dial, waves of velvet pile, oxblood liner and silver thread."""
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from pathlib import Path
here=Path(__file__).resolve().parent
rng=np.random.default_rng(193)
sheet=Image.new('RGB',(1024,1024))
v,u=np.mgrid[:256,:256]/255
for idx,col in {2:[131,23,42],3:[129,19,41],6:[201,213,219],7:[214,168,152],8:[126,16,39],10:[211,151,74],11:[63,254,220],12:[32,30,43],13:[45,34,52],14:[23,29,31],15:[63,38,45]}.items():
 factor=.92+.032*np.sin(u*24+v)+.037*np.cos(u*53+np.sin(v*18))+rng.normal(0,.053,u.shape)
 if idx in (2,3,8):
  factor+=.027*np.sin(380*u)*np.cos(310*v)-.09*v
 if idx==7:
  factor=1.12-.22*v+rng.normal(0,.012,u.shape)
 if idx==6:
  # Dusk-blue roots, broken pewter highlights and narrow ink edges.
  x=np.floor((u*2%1)*34)/34
  t=np.floor(v*72)/72
  band=t+.13*(x-.49)**2+.02*np.cos(x*18)
  l=.56-.32*t+.23*np.sin(np.pi*x)+.06*np.cos(33*x)+.035*np.sin(58*x)
  l+=np.where((band>.27)&(band<.35+.046*np.cos(26*x)),.18,0)
  l+=np.where((band>.37)&(band<.4+.03*np.sin(22*x)),.13,0)
  l-=np.where((x<.09)|(x>.89),.21,0)
  l-=np.where((x<.044)|(x>.94),.21,0)
  l-=np.where(u>.5,.25,0)
  rgb=np.clip([17,28,52]+np.floor(np.clip(l,0,1)*10)[:,:,None]*[22,24,24],0,255)
  sheet.paste(Image.fromarray(rgb.astype('uint8')),(512,256))
  continue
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
  # Cool reflected edge on calf, dark creases where the instep flexes.
  grain=.82+.15*np.cos(12*u-2.2*v)+.17*np.exp(-((u-.396)/.046)**2)
  grain+=.07*np.sin(31*u+3*v)+rng.normal(0,.046,u.shape)
  for k in (34,45,62):
   grain-=.22*np.exp(-((256*v-k-5*np.sin(10*u+k)) / 3)**2)
  tex=Image.fromarray(np.clip(grain[:,:,None]*[77,52,62],0,255).astype('uint8'))
 sheet.paste(tex,(idx%4*256,idx//4*256))
# Painted beneath the fringe, with a warm reflected edge below the eyes.
y,x=np.mgrid[:512,:512]
f=np.zeros((512,512,3))+[248,222,197]
f-=np.minimum(1,((x-256)/104)**2+((y-310)/223)**2)[:,:,None]*[53,72,61]
f-=np.clip((243+.27*(256-x)-y)/44,0,1)[:,:,None]*[86,94,77]
def shade(a,b,w,h,col):
 global f
 f-=np.exp(-((x-a)/w)**2-((y-b)/h)**2)[:,:,None]*col
for s in [-1,1]:
 shade(256+s*32,254,24,23,[66,87,67])
 shade(256+s*35,296,21,15,[37,53,39])
 shade(256+s*44,322,25,28,[1,43,24])
 shade(256+s*17,333,13,13,[-7,-7,-3])
shade(248,323,6,16,[19,32,20])
shade(256,320,4,14,[-13,-14,-11])
shade(256,381,22,21,[2,30,19])
shade(256,403,15,7,[23,33,24])
img=Image.fromarray(np.clip(f,0,255).astype('uint8'))
d=ImageDraw.Draw(img)
for s in [-1,1]:
 def path(points):return [(256+s*a,b) for a,b in points]
 d.polygon(path([(10,221 if s>0 else 225),(13,211 if s>0 else 219),(35,207),(56,222),(33,215)]),'#45313c')
 d.line(path([(15,231),(29,224),(39,225)]),fill='#ab635d',width=2)
 d.line(path([(20,300),(34,302),(44,294)]),fill='#945359',width=3)
 for j in range(5):
  a=40+4*j
  d.line(path([(a,310-j),(a-3,318-j)]),fill='#cf766d',width=2)
d.ellipse((298,316,302,322),'#452532')
d.polygon([(244,335),(253,338),(257,342),(249,341)],'#96595b')
d.polygon([(261,339),(268,333),(264,340)],'#96595b')
d.line((256,311,256,330),'#ffefd9',3)
d.polygon([(229,378),(246,373),(256,376),(263,373),(281,374),(265,386),(251,391),(245,389)],'#aa3949')
d.line([(229,378),(249,380),(261,379),(277,376),(281,372)],'#3b172b',4)
d.line([(247,386),(257,386)],'#ffa595',3)
lids=img.copy()
for s in [-1,1]:
 dark='#231b2b'
 d.line(path([(13,252),(29,237),(48,237)]),fill='#9c5855',width=3)
 d.polygon(path([(12,278),(19,256),(30,238),(46,238),(54,249),(63,242),(53,263),(48,280),(37,291),(23,291)]),dark)
 d.polygon(path([(13,278),(23,264),(33,258),(44,257),(49,261),(45,280),(39,287),(25,289)]),'#fff6dc')
 X=256+s*32
 for w,h,c in [(13,19,'#14162b'),(10,15,'#158d89'),(8,12,'#15353e'),(6,10,dark)]:
  d.ellipse((X-w,271-h,X+w,271+h),c)
 d.arc((X-10,257,X+10,286),28,143,fill='#87e8cc',width=4)
 d.rectangle((X-9,257,X-2,266),'#fff7df')
 d.point((X+6,278),'white')
 d.line(path([(46,266),(60,258)]),fill=dark,width=3)
 d.line(path([(45,274),(54,271)]),fill=dark,width=3)
 d.line(path([(38,288),(47,281)]),fill=dark,width=2)
 p=ImageDraw.Draw(lids)
 p.polygon(path([(12,278),(25,283),(43,280),(58,269),(48,286),(36,290),(25,290)]),dark)
 p.line(path([(17,272),(34,268),(44,271)]),fill='#874950',width=3)
# Preserve the pixel edges of the kohl at conversation distance.
def pixel(im,n):
 return im.resize((n,n),Image.Resampling.BOX).resize((512,512),Image.Resampling.NEAREST)
sheet.paste(pixel(img,256))
sheet.paste(lids.resize((256,256)),(256,512))
sheet.save(here/'atlas.png')
