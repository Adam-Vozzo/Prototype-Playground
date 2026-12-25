"""Original screen-print atlas. Each panel wraps from centre back."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
from random import Random
from math import pi, sin, cos
r=Random(88)
atlas=Image.new('RGB',(512,1024))
for i,ink in enumerate([(194,116,39),(53,81,89),(216,147,55),(55,64,68),(64,46,49),(34,24,27)]):
 a=Image.new('RGB',(256,256));g=ImageDraw.Draw(a)
 for y in range(256):
  for x in range(256):
   t=x*pi/128
   fold=.09*sin(12*t+.005*y)+.037*sin(24*t)+.027*cos(t*47+.003*y)
   n=.82+.18*cos(t+.93)+fold+.04*sin(.007*x*y)+r.uniform(-.075,.075)-.19*(y/256)**4
   if i==0:n-=.5*max(0,1-abs(y-94)/28)
   if i==3:n+=.16*cos(.19*y+.07*x)
   a.putpixel((x,y),tuple(max(0,min(255,round(c*n))) for c in ink))
 for pos in [11,19,229,243]:
  g.line((0,pos,256,pos),'#271e24',width=4)
  g.line((0,pos,256,pos),'#af8b52')
 for s in range(4,256,8):
  g.polygon([(s-3,234),(s+2,234),(s-1,239),(s-5,239)],fill='#e9ba63')
 if i<2:
  for x in [32,75,181,224]:
   g.rectangle((x-2,0,x+2,250),fill='#231b2290'[:7])
   for y in range(3,250,6):g.line((x,y,x,y+2),'#e4b475')
  for y in range(38,225,21):
   g.ellipse((125,y,131,y+7),'#35271f');g.ellipse((126,y,130,y+4),'#d3b377');g.line((127,y,129,y),'white')
  if i==0:
   g.line((101,75,52,175,83,214),fill='#3c281c',width=15)
   g.line((101,75,52,175,83,214),fill='#ac7244',width=8)
   g.text((150,174),'06',fill='#ffe8ae',font=ImageFont.truetype('DejaVuSans-Bold.ttf',20))
  else:
   g.rectangle((144,95,169,147),'#131c20',outline='#dabc6f',width=2)
   for x in range(146,168,4):g.rectangle((x,98,x+1,119),'#c38134')
   g.text((151,120),'B',fill='#ffce99',font=ImageFont.truetype('DejaVuSans-Bold.ttf',16))
 if i==2:
  for k,c in enumerate(['#5a3619','#deb259','#b78636','#291e22','#090d12']):
   g.ellipse((73+k*2,87+k*3,183-k*2,227-k*3),c)
  g.arc((84,102,172,209),190,310,'#51726e',width=4)
  for x in [111,145]:
   g.ellipse((x-14,124,x+14,191),'#16282d',outline='#966139',width=3)
   g.ellipse((x-9,130,x+9,177),'#3a716b')
   g.ellipse((x-5,135,x+5,168),'#dffff5')
   g.line((x-2,133,x-2,150),'white',width=2)
  for x in range(114,146,5):g.rectangle((x,191,x+2,200),'#695e44')
 if i==4:
  for j in range(35,190,19):
   for s in [-1,1]:g.line((102,j,154,j+s*16),'#ae8063',width=3)
 atlas.paste(a,(i%2*256,i//2*256))
atlas.save(Path(__file__).with_name('wax.png'))
