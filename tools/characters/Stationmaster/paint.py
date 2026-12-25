from PIL import Image,ImageDraw,ImageColor
from math import pi,sin,cos
import random
random.seed(28)
out=Image.new("RGB",(1024,1024))
for k,ramp in enumerate(['11132c 1c3a49 577077','121428 203848 476673','1b1420 352333 786059','331324 a32e2a f1a050','5e302f cb7353 ffe1a6','813e33 d68560 ffd192','493934 cdbb99 fff7d8','0e0e16 291c29 795038','46161c c57928 fff79b','00262e 18958c f5faa2','38262d 937b6b eac69b','191321 4e3034 a26b49','311d26 98693b fab454','1c1220 543133 975038']):
 a,b,c=[ImageColor.getrgb('#'+t) for t in ramp.split()]
 t=Image.new("RGB",(256,256));d=ImageDraw.Draw(t)
 for y in range(256):
  for x in range(256):
   u=(x-128)*pi/128;v=y/256
   weight=1.03+.047*cos(2*u+.4)-v*.20+.02*sin(7*u-v*3)+random.uniform(-.141,.141)
   if k==4:
    weight=1.51-.3*sin(u)**2-.39*v-.53*max(0,1-abs(y-116)/26)*max(0,1-abs(abs(x-128)-17)/18)+random.uniform(-.08,.08)
   elif k==13:
    # Dye the curved cap onto the very same vamp. The brown outsole and
    # saddle seam below it now read as one continuous profile.
    edge=92+(.023*(x-128)**2)
    weight=.95+.13*cos(3*u+.6)+random.uniform(-.061,.061)
    if y>edge:weight=.36+.17*cos(4*u)+.43*max(0,1-abs(y-110)/21)
    if edge-4<y<edge-2:weight=1.31
    if y>160:weight=.36+.12*cos(4*u)
    if 171<y<177:weight=1.17
    if 174<y<177 and x%7>4:weight=1.83
    if y>=185:weight=.16+.052*sin(u*22)+.13*cos(v*12)
   elif k==11:weight+=.1+.17*cos(3*u-.4*v)+.11*sin(6*u+v*4)-.15*cos(v*13)
   elif k in [6,10]:weight+=.08+.13*sin(u*15+v)+.04*sin(x*.91+v)-.49*v
   elif k in [8,9]:weight+=.32+.38*sin(u*5+v)+.4*cos(y*.084)
   else:weight+=.024*sin(17*u+v*5)+.04*cos(v*25+u*3)+.06*((x-y)%4==1)
   p,q,h=(a,b,weight) if weight<1 else (b,c,weight-1)
   h=min(1,max(0,h));t.putpixel((x,y),tuple(round(i+(j-i)*h) for i,j in zip(p,q)))
 if k in [0,2,3]:
  for y in [12,228,241]:
   d.line((0,y,256,y),'#160e22',5)
   d.line((0,y-2,256,y-2),'#dda657' if k!=2 else '#6e6a6c',2)
  for x in range(0,257,12):
   d.line((x-6,222,x,210,x+6,222),'#cf9858',2)
   d.line((x,238,x+4,238),'#ffe78e',2)
  for x in [63,91,165,193]:
   d.line((x,0,x,229),'#100e22',3)
   d.line((x+2,0,x+2,228),'#72958a')
 if k in [0,1,2,3]:
  for i in range(680):
   x=random.randrange(256);y=random.randrange(256)
   d.line((x,y,x-random.randint(0,3),y+1),fill=random.choice([a,a,b,b,b,b,c]))
 if k==4:
  for s in [-1,1]:
   def line(points,color,w=1):
    d.line([(128+x*s,y) for x,y in points],color,w)
   def patch(points,color):
    d.polygon([(128+x*s,y) for x,y in points],color)
   patch([(7,111),(16,106),(24,106),(31,104),(24,122),(12,125)],'#401f24')
   patch([(9,115),(18,111),(26,110),(22,119),(13,121)],'#fff3c0')
   patch([(17,111),(24,110),(22,120),(17,120)],'#191023')
   patch([(18,112),(22,112),(20,115)],'#f8fbea')
   line([(7,120),(15,126),(23,125),(29,119)],'#954634',2)
   line([(12,129),(21,130),(28,125)],'#f1a374',2)
   line([(24,116),(35,109)],'#653327',2)
   line([(28,116),(39,118)],'#81442a',2)
   line([(10,147),(19,155),(24,171)],'#833729',3)
   line([(13,146),(22,155),(26,174)],'#ffbd89',2)
   line([(0,183),(8,185),(15,191)],'#591c20',4)
   line([(0,191),(6,192)],'#f09b73',3)
   line([(1,100),(9,91),(21,92)],'#9b4c37',2)
 if k==1:
  for x in [55,132,219]:
   d.line((x,10,x,255),'#121427',4)
   d.line((x+2,20,x+2,255),'#468184',2)
  for y in [184,195]:
   d.line((0,y,256,y),'#152236',5)
   d.line((0,y-2,256,y-2),'#9b713e',2)
 if k==7:
  for x in range(14,256,48): d.line((x,0,x,255),'#120f1f',2)
 out.paste(t,(256*(k%4),256*(k//4)))
out.save('ink.png')
