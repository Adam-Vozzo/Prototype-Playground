"""Original instrument parts for the Bytom service. Run with Pillow and NumPy."""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
from math import radians, sin, cos
from random import Random

out = Path(__file__).resolve().parents[2]/'src/prototypes/last-service'
rng = Random(719)
noise = np.random.default_rng(719)

def start(w,h):
    global img,draw
    img=Image.new('RGBA',(w,h))
    draw=ImageDraw.Draw(img)
def save(name,grain=11):
    w,h=img.size
    p=np.array(img)
    def patina(n):
        samples=noise.normal(112,30,(h//n+1,w//n+1)).astype('uint8')
        return (np.asarray(Image.fromarray(samples).resize((w,h),Image.Resampling.BILINEAR)).astype(float)-112)/30
    value=noise.normal(0,grain,(h,w))+patina(7)*grain*.67+patina(23)*grain*.63
    p[:,:,:3]=np.clip(p[:,:,:3]+value[:,:,None],0,255)
    Image.fromarray(p).save(out/(name+'.webp'),lossless=True)
def bolt(x,y,r=4):
    for dx,dy,w,c in [(0,1,r+1,'#7b735d'),(0,0,r+1,'#080b13'),(0,0,r,'#67573c'),(-1,-1,r-1,'#ba9864')]:
        draw.ellipse((x+dx-w,y+dy-w,x+dx+w,y+dy+w),c)
    dy=rng.randint(-2,2)
    draw.line((x-r+1,y-dy,x+r-1,y+dy),'#231d1b',2)
def scratch(n):
    for i in range(n):
        x=rng.randrange(img.width)
        y=rng.randrange(img.height)
        if img.getpixel((x,y))[3] and x>5 and y>5:
            draw.line((x,y,x+rng.randrange(-3,2),y-rng.randrange(3)),rng.choice(['#b6a384','#695135','#1e1916']))
def casting(x,y,w,h):
    for d,c in enumerate(['#05090f','#76644d','#dfc391','#423426','#110f18','#4e5563','#303748','#293242']):
        draw.rounded_rectangle((x+d,y+d,x+w-d,y+h-d),max(2,11-d),c)
    for i in (9,11):
        draw.rounded_rectangle((x+i,y+i,x+w-i,y+h-i),3,outline='#73604a')
    for a in [x+9,x+w-9]:
        for b in [y+9,y+h-9]:
            bolt(a,b,3)
def ring(x,y,r):
    for d,c in enumerate(['#090b13','#221f23','#bd9464','#ffe3af','#745431','#574737','#17161b','#697182','#353e52','#242734','#a89262','#211f23','#080a12']):
        k=r-d
        draw.ellipse((x-k,y-k,x+k,y+k),c)
    for i in range(0,360,45):
        t=radians(i+22)
        bolt(round(x+(r-7)*sin(t)),round(y+(r-7)*cos(t)),2)

# Ident and two recessed light strips. The transparent centre holds the
# actual live-game portrait, behind the machined lip.
start(226,96)
casting(25,14,199,79)
for i in range(4):
    y=27+i*5
    draw.line((194,y,211,y),'#928369',2)
    draw.line((194,y-1,211,y-1),'#0a0a11',2)
for y,h in [(47,13),(64,10)]:
    draw.rounded_rectangle((78,y,209,y+h),3,'#090d14',outline='#887658')
    draw.line((81,y+1,206,y+1),'#050404',2)
ring(47,47,46)
scratch(128)
draw.ellipse((14,14,80,80),(0,0,0,0))
save('receiver')

# The right bezel uses a moving pointer over the engraved arc, flanked
# by a split-flap window and an inset legend.
start(203,96)
casting(1,17,157,76)
draw.rounded_rectangle((15,32,117,77),4,'#11151c',outline='#a08557',width=2)
draw.line((17,34,112,34),'#060605',4)
draw.line((18,56,114,56),'#030307',2)
ring(155,47,46)
scratch(112)
draw.ellipse((122,14,188,80),'#ebd9ae')
for j in range(31):
    a=radians(-120+8*j)
    def polar(r): return (round(155+r*sin(a)),round(47-r*cos(a)))
    draw.line((*polar(30),*polar(20 if j%5==0 else 26)),'#352b27' if j<26 else '#962e37',2 if j%5==0 else 1)
for y,w in [(55,11),(58,8),(61,5)]:
    draw.line((155-w,y,155+w,y),'#7b5437',2)
save('gauge',9)

# Border image with stepped corners and screw bosses for resizable devices.
start(120,120)
casting(0,0,119,119)
draw.rounded_rectangle((14,14,105,105),4,'#131722',outline='#100f0e',width=3)
draw.rounded_rectangle((16,16,103,103),3,outline='#9a8057',width=1)
scratch(153)
draw.rectangle((19,19,100,100),(0,0,0,0))
save('bezel')
start(312,210)
draw.rectangle((0,0,312,210),'#eadaba')
for i in range(260):
    x,y=rng.randrange(312),rng.randrange(210)
    draw.line((x,y,x+rng.randrange(-2,3),y+1),rng.choice(['#ac926b','#c3aa7f','#faf0dc']))
for i in range(5,210,6):draw.line((0,i,312,i),'#e6d5b3')
save('stock',6)
start(160,104)
draw.rectangle((0,0,160,104),'#303747')
scratch(44)
save('enamel',7)
