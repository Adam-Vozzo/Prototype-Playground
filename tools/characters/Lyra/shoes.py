"""Lyra • ankle boots. Both feet use the same last, mirrored at the instep.

The outer quarter is black chrome. The medial quarter has a lacquer guard and
crossed straps, visible on the raised foot. Units are pixels on the drawing.
"""
from math import cos, sin, pi, tau, radians
from atelier import mesh, connect, V

INK = '170e14'
RED = 'da173c'

# Heel to toe, rolling the last from the ankle down onto the ball. Each ring
# specifies its posterior and anterior limits in the sagittal plane, plus width.
LAST = [
    (772, 1175, 859, 1175, 31),
    (767, 1185, 865, 1185, 36),
    (766, 1200, 868, 1200, 39),
    (768, 1215, 869, 1214, 40),
    (770, 1226, 870, 1225, 41),
    (773, 1241, 871, 1236, 42),
    (776, 1258, 874, 1244, 43),
    (780, 1279, 880, 1249, 43),
    (786, 1285, 885, 1251, 41),
    (799, 1287, 890, 1253, 39),
    (827, 1287, 895, 1255, 36),
    (847, 1287, 899, 1257, 34),
    (855, 1285, 903, 1261, 31),
    (859, 1287, 908, 1266, 30),
    (861, 1294, 913, 1271, 31),
    (862, 1307, 919, 1275, 34),
    (862, 1322, 925, 1277, 36),
    (867, 1330, 931, 1279, 38),
    (884, 1333, 937, 1281, 39),
    (906, 1333, 943, 1284, 38),
    (926, 1331, 949, 1289, 34),
    (942, 1325, 953, 1296, 29),
    (951, 1317, 954, 1301, 19),
    (953.4, 1312, 954, 1304, 11),
    (954.5, 1308, 954.5, 1307, 1),
]
SIDE = [(816,1175),(816,1185),(817,1200),(819,1214),(821,1225),
        (822,1238),(826,1250),(830,1260),(837,1268),(844,1271),
        (852,1270),(859,1271),(865,1273),(871,1277),(877,1283),
        (882,1289),(885,1296),(890,1303),(900,1307),(913,1307),
        (926,1307),(939,1307),(949,1307),(953,1307.5),(954.4,1307.5)]


def sample(rows, s):
    """Cubic interpolation of a fair section between adjacent control rings."""
    m = len(rows) - 1
    i = min(m - 1, max(0, int(s)))
    t = s - i
    a, b, c, d = (rows[max(0, min(m, i+k))] for k in (-1, 0, 1, 2))
    return tuple(v + .5*t*(w-u + t*(2*u-5*v+4*w-z + t*(3*v-u-3*w+z)))
                 for u, v, w, z in zip(a,b,c,d))


def last(s, angle):
    """A point on the boot upper. Angle zero follows the back seam."""
    x0, y0, x1, y1, r = sample(LAST, s)
    f = (1-cos(angle))*.5
    u, v = sample(SIDE,s)
    w = sin(angle)**2
    return V((x0+(x1-x0)*f + (u-(x0+x1)*.5)*w,
              y0+(y1-y0)*f + (v-(y0+y1)*.5)*w, r*sin(angle)))


def surface(s, angle, lift=0):
    a = radians(angle)
    p = last(s,a)
    if lift:
        ds = last(s+.003,a)-last(s-.003,a)
        da = last(s,a+.003)-last(s,a-.003)
        p += da.cross(ds).normalized()*lift
    return p


def gradient(stops, u):
    if u <= stops[0][0]:
        return stops[0][1]
    for (l, a),(h, b) in zip(stops,stops[1:]):
        if u <= h:
            t = (u-l)/(h-l)
            return ''.join('%02x'%round((1-t)*c+t*d) for c,d in zip(bytes.fromhex(a),bytes.fromhex(b)))
    return stops[-1][1]


def upper():
    # Painted highlights run along the length of the last and turn over the toe.
    chrome = [(0,'776565'),(15,'978787'),(21,'f7c9c7'),(26,'dac2bd'),
              (57,'907d7b'),(89,'baa29e'),(115,'bfa7a2'),(133,'c9aca2'),
              (149,'f3cfcf'),(164,'fff5f1'),(176,'f9e2df'),(180,'f2d5d3')]
    points, colors = [], []
    count = 48
    rows = 2*(len(LAST)-1)+1
    for row in range(rows):
        s = row/2
        for j in range(count):
            a = (j/count-.5)*360
            p = surface(s,a)
            points.append(p)
            c = gradient(chrome,abs(a))
            # The toe is lit across the whole vamp, including the end of the
            # radial construction. A longitudinal highlight would pinch here.
            if s > 13:
                height = p.y - (p.x-889)*.53 + .005*p.z*p.z
                toe = gradient([(1245,'ffe8db'),(1255,'fffbf1'),(1261,'ffdfd6'),
                                (1275,'b79894'),(1306,'987878'),(1325,'cb7e82'),
                                (1332,'89142b')],height)
                c = gradient([(13,c),(20,toe)],s)
            if s > 12 and s < 17.5 and a<0:
                # Triangular black nickel lining visible under the rear arch.
                c = gradient([(0,INK),(.54,'1c141c'),(1,c)],
                             (a/82)**2+((s-14.45)/2.89)**2)
            colors.append(c)
    mesh('Last • pearl nappa',points,connect(rows,count),colors)


def panel(name, guides, colors, lift=.8, outline=True):
    """A leather overlay between two stitched lines on the last."""
    n, m = (len(guides)-1)*3+1, 15
    pts, pigment, faces = [], [], []
    for i in range(n):
        s, a, b = sample(guides,i/3)
        for j in range(m):
            t = j/(m-1)
            pts.append(surface(s,a+t*(b-a),lift))
            c = colors if isinstance(colors,str) else gradient(colors,t)
            if outline and (j in (0,m-1) or i in (0,n-1)):
                c = INK
            pigment.append(c)
            if i and j:
                k = i*m+j
                faces.append((k-m-1,k-m,k,k-1))
    mesh(name,pts,faces,pigment,solid=1.25)


def quarter():
    panel('Counter • onyx',[(2.85,10,49),(3.15,9,65),(3.5,10,81),
                           (4.5,11,84),(5.3,12,78),(5.65,16,67)],
          [(0,'514547'),(.1,'fff6ee'),(.16,'ecd8d4'),(.19,'463439'),(.23,INK),(.77,'0f0b0e'),(1,'2b1f25')])
    panel('Quarter • smoked mirror',[(5.7,26,71),(6.3,33,71),(7,37,65),
                                   (8,37,54),(8.8,35,45),(9.4,32,36)],
          [(0,INK),(.33,'68565a'),(.46,'736565'),(.73,INK),(1,'0d080a')])
    panel('Quarter • chrome spur',[(2.5,67,72),(3,77,83),(4,90,99),
                                   (6,98,111),(8,91,105),(10,68,79),(11,35,46)],
          [(0,INK),(.12,'100913'),(.23,'ffc5bf'),(.71,'ffdfdb'),(.85,'752d3b'),(1,INK)])
    panel('Counter • lacquer',[(4.7,-20,-35),(5,-11,-53),(5.5,-9,-74),
                              (6,-7,-81),(7,-7,-82),(8,-9,-74),(9,-11,-60),(10,-21,-38)],
          [(0,'76122b'),(.15,'b81038'),(.55,'aa1545'),(.91,'c9284b'),(1,'6c0b24')])
    panel('Tie • garnet',[(2,-13,-28),(3,-30,-52),(3.75,-53,-76),
                          (4.4,-78,-107),(5.2,-108,-126),(6.18,-135,-144)],
          [(0,'79132e'),(.25,RED),(.58,'fc4355'),(.65,INK),(1,INK)],1.25)
    panel('Tie • graphite',[(2.4,-131,-141),(3,-112,-127),(4.4,-78,-95),
                            (5.2,-50,-66),(5.42,-39,-50),(5.67,-35,-42)],
          [(0,INK),(.38,'2c212a'),(.45,'f2bfba'),(.8,'72585b'),(1,INK)],2.5)
    panel('Ankle • tab',[(1.9,-10,-25),(2.7,-11,-26),(3.4,-9,-20),
                         (4.5,-9,-17),(5,-10,-21)],INK,1.1)
    panel('Ankle • silver clasp',[(1.85,-17,-19),(2.14,-5,-34),(2.51,-16,-20)],
          [(0,INK),(.25,'a28179'),(.55,'fff3e8'),(.63,'d6c3ba'),(.88,INK)],2.3)
    panel('Instep • edge',[(5.6,-148,-154),(6,-138,-148),(8,-119,-133),
                           (10,-107,-114),(12,-89,-96),(14,-72,-76)],
          [(0,INK),(.33,INK),(.44,'957864'),(.71,'ead0bb'),(1,INK)])
    panel('Vamp • fork',[(6,139,146),(8,128,137),(11,111,120),
                         (14,94,104),(16,85,94),(17,77,86),
                         (18,53,62),(18.65,26,34)],
          [(0,INK),(.56,INK),(.72,'ffb3bb'),(1,'6b1826')],1.1)


def sole():
    """A scarlet welt fitted under the rounded front of the last."""
    pts, colors = [], []
    rocker = [(861,1327,3),(862,1330,10),(865,1334,17),(875,1337,23),
              (886,1338,28),(899,1338,31),(913,1338,32),(928,1336,32),(940,1331,29),
              (947,1326,25),(950,1323,20),(951,1321,13),(951.5,1320,2)]
    # The interior bevel sits inside the shoe. Only a narrow red lip shows
    # above the ground. Keep the sole pad level on both axes at its low point.
    bevel = [(-.47,-15,'6b2830'),(-.92,-7,INK),(-1,-6,'72122b'),(-1,-2.5,RED),
             (-.98,-1,'b81323'),(-.92,0,INK),(-.83,0,'bd0c21'),(-.46,0,'bd0c21')]
    loop = bevel + [(-d,y,c) for d,y,c in reversed(bevel)]
    for i,(x,b,r) in enumerate(rocker):
        for d,y,c in loop:
            cut = (1-min(1,i/3)) + max(0,(i-8)/4)
            pts.append((x,b+y+cut*(3*abs(d)-2),r*d))
            colors.append(c)
    mesh('Outsole • red welt',pts,connect(len(rocker),len(loop)),colors,sub=1)


def heel():
    # A flared steel ferrule supports the block heel. The two lateral faces of
    # the lacquer are different, as seen on the inside of the raised foot.
    rows = [(815,1264,29,29),(818,1281,37.2,34),(819,1284,38.4,36.8),
            (819,1285,38.9,37.2),(819,1287,39,37.2),
            (820,1290,38.4,37),(821,1296,37.5,36.7),(821,1298,37.5,36.7),
            (823,1321,36.2,35.8),(823,1322,36.2,35.8),(824,1335,35.3,35.4),
            (824,1336,35.1,35.2),(824,1338,33.8,34),(824,1338,32.5,32.5)]
    red = [(0,'891333'),(30,'c01632'),(40,'ff9993'),(47,'ff5255'),
           (55,'dc1233'),(83,'c70729'),(100,'ea3860'),(113,'ea4770'),
           (125,'ff9d9e'),(132,'ff878c'),(142,'cf183a'),(165,'841529'),(180,'671126')]
    nickel = [(0,'806a6a'),(25,'ae9792'),(32,'fff8ea'),(44,'f7e1d8'),
              (48,'b49799'),(117,'a08682'),(128,'dec1bd'),(167,'756564'),(180,'473037')]
    points, pigment = [], []
    count = 64
    for row,(x,y,rx,rd) in enumerate(rows):
        for j in range(count):
            angle = tau*(j/count-.5)
            # Slightly squared cross section, with rounded corners.
            u = cos(angle)
            v = sin(angle)
            points.append((x-rx*u*(1+.2*v*v),y,rd*v*(1+.2*u*u)))
            paint = nickel if row < 3 or (row in (7,8) and v<0) else red
            color = gradient(paint,abs(angle*180/pi))
            if row in (7,8) and -.1<v<.04:
                color='521525'
            if row in (3,4,12):
                color = INK
            if row == 13:
                color='b70c24'
            pigment.append(color)
    mesh('Platform • candy apple',points,connect(len(rows),count),pigment)


def build():
    upper()
    quarter()
    sole()
    heel()
