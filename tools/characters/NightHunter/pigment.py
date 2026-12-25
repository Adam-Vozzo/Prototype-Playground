"""Ink, sponged shadows and metallic stitchwork for Night Hunter."""
from PIL import Image,ImageDraw
from random import Random
from math import sin,cos,pi,sqrt
rnd=Random(385)
a=Image.new('RGB',(1024,1024),'#0d111b')
d=ImageDraw.Draw(a)
def ramp(s):
 return [tuple(bytes.fromhex(c)) for c in s.split()]
def wash(box,pal,n,phase):
 rgb=ramp(pal)
 for y in range(box[1],box[3]):
  v=(y-box[1])/(box[3]-box[1])
  for x in range(box[0],box[2]):
   u=(x-box[0])/(box[2]-box[0])
   f=phase(u,v)+rnd.uniform(-n,n)
   a.putpixel((x,y),rgb[max(0,min(len(rgb)-1,int(f*len(rgb))))])
def line(p,c,w=1):d.line(p,fill='#'+c,width=w,joint='curve')
def piping(p,w=3):
 line(p,'090d14',w+4);line(p,'8a6048',w+1);line(p,'e5ae6c',w)
 line([(x-1,y-1) for x,y in p],'ffe6aa')
cloth='0d0d17 151422 1a1b2b 202333 283243 304556 466071 738897 98adab'
for box in [(0,0,510,512),(0,512,254,1024),(254,512,511,759),(254,759,511,890),(254,894,511,1024)]:
 wash(box,cloth,.063,lambda u,v:.35+.134*sin(2*pi*3*u+sin(v*4))+.18*sin(6.28*v)+.19*max(0,cos(u*26+sin(v*8)))**6+.071*cos(u*73+sin(v*35)*3))
# Darted panels, hand-couched piping and front fastening.
for s in [-1,1]:
 for mid in [2,254,506]:
  def path(data):return [(mid+s*x,y) for x,y in data]
  p=path([(50,80),(62,139),(54,223),(37,272),(31,344),(74,468)])
  line(p,'080b14',13);line(p,'83554e',4);line(p,'be9069',2)
  if mid==254:
   piping(path([(0,292),(46,229),(64,156),(92,118)]),4)
  else:
   d.polygon(path([(0,74),(33,87),(47,167),(40,209),(0,316)]),fill='#2b3a44')
   piping(path([(0,315),(39,213),(47,167),(33,87),(0,74)]),3)
   for j in range(5):
    line(path([(0,138+18*j),(33,110+18*j),(37,117+18*j)]),'c59869',3)
   for j in range(13):line(path([(0,87+j*22),(4,89+j*22)]),'efdcad',2)
for x,y,w in [(0,577,250),(0,797,250),(0,969,250),(258,587,239),(258,707,239),(258,853,239),(258,977,239),(1,431,504)]:
 line([(x,y),(x+w,y)],'090913',23)
 for dy in [-9,8]:piping([(x,y+dy),(x+w,y+dy)],1)
 for j in range(5,w-8,16):
  line([(x+j,y-5),(x+j+7,y+5),(x+j+12,y-5)],'a48669',2)
for x in [33,160,265,423]:
 end=1013 if x<254 else 751
 piping([(x,520),(x+16,590),(x+9,648),(x+30,end)],2)
for j in range(15):line([(345+j%2*12,926+4*j),(389-j%2*12,930+4*j)],'ad8f6d',3)
wash((512,258,1024,518),'090a18 10101d 16162a 202139 2a3450 405676 5e8090 9ec2be d7dcc4',.046,lambda u,v:.27+.13*cos(u*37+sin(v*5))+.08*sin(244*u)+.11*sin(74*u)+.34*max(0,1-abs(v-.34-.08*sin(u*7))*12)+.1*cos(v*4))
wash((512,518,1024,751),'3b1124 75112a 971831 b8252a da3520 f84f27 ff7945 ffc76e',.073,lambda u,v:.45+.14*sin(u*23+sin(v*4))+.21*sin(v*10+u*3)+.09*cos(v*33+u*10))
wash((512,751,753,1024),'331724 6b372d 9d5835 c1874d e3b35a ffe4a3 fffae3',.075,lambda u,v:.46+.28*cos(u*16+v*5)+.17*cos(v*8+u))
for y in [541,552,713,725]:piping([(513,y),(1019,y)],2)
# A wrapped portrait with bruised cool shadows and pale, luminous irises.
wash((512,0,1024,258),'52333f 865965 b97e7e d59888 e1a892 efbea3 f2d0ac f4d9b9 fce2c0 fff2d3',.025,lambda u,v:.92-.94*abs(u-.49)-.27*abs(v-.62)-.62*max(0,1-((abs(u-.5)-.08)/.08)**2-((v-.507)/.157)**2)-.18*max(0,1-abs(v-.61)*13))
for s in [-1,1]:
 def p(coords):return [(767+x*s,y) for x,y in coords]
 def poly(coords,c):d.polygon(p(coords),fill='#'+c)
 poly([(10,133),(19,110),(34,102),(64,100),(70,116),(54,137),(37,147),(17,144)],'4b293d')
 poly([(13,134),(20,117),(53,107),(71,105),(61,129),(42,141),(22,141)],'171428')
 poly([(15,135),(24,120),(39,116),(57,115),(53,133),(42,138),(21,139)],'fff4cb')
 x=767+s*36
 for rx,ry,y,c in [(12,13,126,'261124'),(10,11,126,'ff961a' if s>0 else '42bdb8'),(6,8,124,'34102b'),(7,3,133,'fff88d' if s>0 else '9efaf5')]:
  d.ellipse((x-rx,y-ry,x+rx,y+ry),fill='#'+c)
 d.ellipse((x-8,119,x-2,124),fill='#ffffff')
 poly([(11,127),(25,110),(69,100),(65,109),(75,107),(55,121),(54,115),(29,118)],'111321')
 line(p([(12,108),(38,93),(65,96)]),'422133',4)
 line(p([(20,143),(42,145),(55,140)]),'873e4b',2)
 if s==1:
  line(p([(47,145),(47,155),(63,174),(64,189)]),'482638',2)
  line(p([(50,147),(50,154),(63,169)]),'ffdb86',1)
  d.rectangle((820,145,824,149),fill='#261427')
poly([(0,150),(-6,157),(1,159),(8,156)],'b16c5a')
poly([(-16,179),(-5,176),(0,178),(7,176),(15,179),(2,184)],'af5250')
line(p([(-15,178),(0,180),(13,178)]),'481828',2)
line(p([(-6,184),(4,184)]),'fff1c1',2)
a.save(__file__.replace('pigment.py','enamel.png'))
