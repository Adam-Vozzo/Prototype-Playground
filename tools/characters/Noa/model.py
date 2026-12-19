"""Noa | run in Blender 5.3 from the repository root (see README)."""
from pathlib import Path
from math import pi, tau, sin, cos, atan2, copysign, exp
from mathutils import Vector
import struct, zlib, bpy, bmesh

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parents[2] / 'src/prototypes/characters/Noa.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.view_settings.view_transform = 'Standard'
scene.render.fps = 24
scene.frame_start, scene.frame_end = 0, 239
bpy.context.preferences.filepaths.save_version = 0
cache = {}
units = 115

# Reference-space guides: horizontal, downward, towards the lens.
def world(p):
    x,y,z = p
    return Vector(((x-368)/units,-z/units,(759-y)/units))

def control(name, p, parent=None):
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_size = 0.08
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    ob.location = world(p) - (world(parent['at']) if parent else Vector())
    ob['at'] = tuple(p)
    return ob

body = control('Breathing', (350,397,0))
head = control('Nod', (376,228,23), body)
legs = control('Stance', (350,427,0))
back = control('Breeze', (382,146,-18), head)
raised = control('Pointing forearm',(286,334.15,33.65),body)
relaxed = control('Resting arm',(433,263,-26),body)
# Each fan hovers on its own pivot, with no stem running back to the shoulder.
wings = [control('Flight R',(262,206,-127),body),control('Flight L',(518,263,-127),body)]

def power(x, r): return 0 if abs(x)<1e-7 else copysign(abs(x)**r,x)
def clamp(x): return min(1,max(0,x))
def lerp(a,b,t): return a+(b-a)*t
def rgb(c): return [x/255 for x in bytes.fromhex(c)]
def mix(a,b,t): return tuple(lerp(x,y,t) for x,y in zip(rgb(a),rgb(b)))
def linear(c): return c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4

def material(key):
    if key in cache: return cache[key]
    m = cache[key] = bpy.data.materials.new(key)
    nodes,link = m.node_tree.nodes,m.node_tree.links.new
    shader = nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .9
    ink = nodes.new('ShaderNodeVertexColor')
    ink.layer_name = 'Moonlight'
    ink.location = (-680,440)
    out = ink.outputs[0]
    if key != 'Moonlight':
        uv = nodes.new('ShaderNodeTexImage')
        uv.image = bpy.data.images.load(str(ROOT/(key+'.png')))
        uv.image.pack()
        uv.location=(-680,190)
        uv.interpolation='Closest'
        mul = nodes.new('ShaderNodeMixRGB')
        mul.blend_type='MULTIPLY'
        mul.inputs[0].default_value = 1
        mul.location = (-380,300)
        link(out,mul.inputs[1])
        link(uv.outputs[0],mul.inputs[2])
        out = mul.outputs[0]
    link(out,shader.inputs['Base Color'])
    return m

def texture(name,w,h,fn):
    # Small, nearest-filtered RGB swatches are authored here and packed in the scene.
    def block(tag,buf):
        return struct.pack('>I',len(buf))+tag+buf+struct.pack('>I',zlib.crc32(tag+buf))
    px = bytearray()
    for y in range(h):
        px.append(0)
        for x in range(w):
            c = fn(x,y)
            px.extend(round(clamp(k)*255) for k in (rgb(c) if isinstance(c,str) else c))
    (ROOT/(name+'.png')).write_bytes(b'\x89PNG\r\n\x1a\n'+block(b'IHDR',struct.pack('>2I5B',w,h,8,2,0,0,0))
                                    +block(b'IDAT',zlib.compress(px,9))+block(b'IEND',b''))

# One unit of eye artwork spans about 2.5 px in the hero framing.
iris = [
    '           ### ',
    '      #########',
    '   #####***### ',
    '  ##%***##*##. ',
    '  #%%%**##*##. ',
    '  #*****##*##. ',
    '  #*****##*##. ',
    '  #+%+**##*##. ',
    '  #++=*****#+. ',
    '  #++%%****+.  ',
    '  #==+====+.   ',
    '  #++++++      ',
]
inks = dict(zip('#*+%=.',('302c40','483d51','675569','fff9ff','b294a0','fffefa')))
def face_paint(u,v):
    dx = u-72
    x = abs(dx)
    # Brows beneath her fringe, and a single tiny mark for the mouth.
    if 7<=x<=16 and v==31+(16-x)//5: return '6f5b64'
    if dx in (-1,-2) and v in (54,55,56): return '563e41'
    if dx==0 and v in (55,56): return 'c59a95'
    i = x-(4 if dx>0 else 6)
    j = v-36-(1 if dx<0 else 0)
    if dx<0 and 2<=i<=8 and 3<=j<=9:
        if i<4 and j>4: return '675569'
        if (i in (5,6,7) and j in (4,5)) or (i==5 and j in (6,7)): return 'ffffff'
        if i in (4,5) and j==7: return '594658'
    if 0<=j<len(iris) and 0<=i<len(iris[j]):
        symbol=iris[j][i]
        if symbol!=' ': return inks[symbol]
    blush=exp(-((v-48)**2+(x-14)**2)/17)
    shadow=clamp((39-v)/9)*.45 + .26*clamp((x-13)/7)
    return tuple(lerp(k,b,blush*.6) for k,b in zip(mix('f6e9df','706276',shadow),rgb('f4bfc1')))

texture('Porcelain',144,64,face_paint)

# The tiny chest print reads as the curled tail of a white cat, with two hearts.
cat=[
    '                 **   ',
    '              * ****  ',
    '          r r r **** *',
    '          rrrr  ***** ',
    '           rr   ****  ',
    '         ***          ',
    '       **  ***        ',
    '      **    **        ',
    '      *     **        ',
    '      *     **      * ',
    '      *    **    ***  ',
    '  *   *  ****  ****   ',
    '  *****##  ######     ',
    ' ####### #  ####      ',
    ' ####### #   ###      ',
    ' # ##  # #    ##      ',
    '   #   #       #      ',
]
def jersey(x,y):
    i,j=x-61,y-16
    if 0<=j<len(cat) and 0<=i<len(cat[j]) and cat[j][i]!=' ':
        return {'r':'ba4e81','*':'8194c5','#':'e4eafb'}[cat[j][i]]
    return '535e79' if (x-y)%2 and y>32 else '505c74'
texture('Wish',144,64,jersey)

def shell(name,rings,color,owner,nrm=.6,rim=.14,uv=None,closed=False,texture='Moonlight',dye=None,armholes=False):
    n,m = len(rings[0]),len(rings)
    pts = [Vector(p) for r in rings for p in r]
    faces,tones = [],[]
    for j in range(m if closed else m-1):
        for i in range(n):
            a,b = j*n,((j+1)%m)*n
            k = (i+1)%n
            if armholes:
                if j in (3,4,16,17) and (9<=i<14 or 29<=i<34):
                    continue
            faces.append((a+i,a+k,b+k,b+i))
            tones.append(color(j,i) if callable(color) else color)
    if armholes:
        for left,right in [(9,14),(29,34)]:
            loop=[(3,i) for i in range(left,right)]+[(3,right),(4,right)]
            loop+=[(5,i) for i in range(right,left,-1)]+[(5,left),(4,left)]
            for (j,i),(h,k) in zip(loop,loop[1:]+loop[:1]):
                faces.append((j*n+i,h*n+k,(21-h)*n+k,(21-j)*n+i))
                tones.append('a5adca')
    if not closed:
        faces += [list(range(n)),list(range((m-1)*n,m*n))]
        tones += [tones[0],tones[-1]]
    return finish(name,pts,faces,tones,owner,n,nrm,rim,uv,texture,dye)

neutral_points={}
neutral_pass=False
def finish(name,pts,faces,tones,owner,n,nrm,rim,uv=None,texture='Moonlight',dye=None):
    if neutral_pass:
        ob=scene.objects[name]
        neutral_points[ob]=[pts[i] for i in sorted({i for f in faces for i in f})]
        assert len(neutral_points[ob])==len(ob.data.vertices),name
        return ob
    me = bpy.data.meshes.new(name)
    center = world(owner['at'])
    used=sorted({i for f in faces for i in f})
    compact={i:j for j,i in enumerate(used)}
    me.from_pydata([world(pts[i])-center for i in used],[],[[compact[i] for i in f] for f in faces])
    bm=bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges)
    bm.to_mesh(me)
    bm.free()
    ob=bpy.data.objects.new(name,me)
    ob.parent=owner
    bpy.context.collection.objects.link(ob)
    me.materials.append(material(texture))
    for f in me.polygons: f.use_smooth = True
    me.update()
    if uv:
        layer=me.uv_layers.new(name='Ink')
        for f in me.polygons:
            coords=[uv(i%n,i//n,pts[i]) for i in (used[k] for k in f.vertices)]
            seam=max(c[0] for c in coords)-min(c[0] for c in coords)>.5
            for k,(u,v) in zip(f.loop_indices,coords): layer.data[k].uv=(u+int(seam and u<.5),1-v)
    colors = me.color_attributes.new(name='Moonlight',type='FLOAT_COLOR',domain='CORNER')
    # A cool ambient fill and a broad key on her right. Bake in sRGB to control
    # contrast across pale skin, indigo cloth, metal and the pearlescent wings.
    for f,tone in zip(me.polygons,tones):
        base = rgb(tone)
        for k in f.loop_indices:
            index=me.loops[k].vertex_index
            norm=me.vertices[index].normal
            x,y,z = pts[used[index]]
            light=clamp(.33-.64*norm.x+.4*norm.z-.23*norm.y)
            edge=clamp(-norm.x)**3
            t = 1 - nrm*(.59-light*.84)
            tinted=[c*t+edge*rim*(1-c)+nrm*(1-light)*a for c,a in zip(base,(.012,.021,.055))]
            if dye: tinted=dye(used[index]%n,used[index]//n,pts[used[index]],tinted)
            colors.data[k].color=(*map(lambda v:linear(clamp(v)),tinted),1)
    ob['guides']=[round(v,5) for e in me.edges for i in e.vertices
                  for v in (me.vertices[i].co.x,me.vertices[i].co.z,-me.vertices[i].co.y)]
    return ob

def form(name,rows,color,owner,n=20,p=1,warp=None,**kw):
    rings=[]
    for j,row in enumerate(rows):
        x,y,z,r,d,*etc = row
        ring=[]
        for i in range(n):
            a=tau*i/n
            sx=power(sin(a),p)
            cz=power(cos(a),p)
            v=(x+r*sx,y+(etc[0]*sx if etc else 0)+(etc[1]*cz if len(etc)>1 else 0),z+d*cz)
            ring.append(warp(v,a,j) if warp else v)
        rings.append(ring)
    return shell(name,rings,color,owner,**kw)

def stroke(name,path,color,owner,n=10,axis=(0,0,1),p=1,**kw):
    centers=[Vector(pt[:3]) for pt in path]
    rings=[]
    for j,pt in enumerate(path):
        t=(centers[min(j+1,len(path)-1)]-centers[max(0,j-1)]).normalized()
        across=t.cross(Vector(axis)).normalized()
        normal=across.cross(t)
        assert across.length>.01, name
        a,b = pt[3],pt[-1]
        rings.append([centers[j]+across*a*power(sin(i*tau/n),p)+normal*b*power(cos(i*tau/n),p)
                      for i in range(n)])
    return shell(name,rings,color,owner,**kw)

def oval(name,center,radii,col,owner,n=14,**kw):
    x,y,z=center
    w,h,d=radii
    return form(name,[(x,y+h*sin(a),z,w*cos(a),d*cos(a))
                     for a in (-1.46,-1.18,-.75,-.36,0,.36,.75,1.18,1.46)],col,owner,n=n,**kw)
def uv_face(i,j,p):
    # Hold a constant texel size over the changing arc length of the cheek.
    a=atan2(sin(tau*i/40),cos(tau*i/40))
    f=clamp((1.76-abs(a))/.62)
    k=(face[j][3]/61-1)*f
    return ((.50+(1+k)*a/tau)%1,(p[1]-76)/2.6/64)
def uv_jersey(i,j,p): return ((.48+.8*atan2(sin(i*tau/40),cos(i*tau/40))/tau)%1,(p[1]-229)/3.5/64)

# The cheeks broaden near the lower lash line and taper to a very short jaw.
face = [
 (377,78,21,16,22),(377,85,22,43,41),(376,102,21,60,56),
 (376,126,21,69,64),(375,147,21,70,67),(375,166,22,67,66),
 (375,182,25,63,64),(375,194,26,59,62),(375,201,27,55,59),
 (375,210,30,47,53),(375,218,34,36,43),(375,226,39,25,33),
 (375,231,45,14,22),(375,234,48,7,9)]
form('Porcelain • cheek loops',face,'ffffff',head,n=40,uv=uv_face,texture='Porcelain',nrm=.355,rim=.13)
form('Nape',[(376,200,19,24,25),(375,225,17,19,22),(375,244,10,18,19),(372,258,6,29,26)],
     'dfc8c4',body)
for s in (-1,1):
    oval('Ear',(374+s*64,181,17),(10,16,11),'edc6be',head)

# Bob with swept asymmetry, tucked behind the headphone cushions.
def hair_warp(v,a,j):
    x,y,z=v
    t=clamp((j-3)/4)
    dz=(1-cos(a))*.5
    return x+7*t*dz,y-t*67*(1-dz)**3+5*t*sin(a*5),z-6*t

form('Rounded bob',[
    (376,82,1,43,40),(377,104,2,69,58),(378,119,2,76,64),
    (378,143,1,84,67),(379,174,-3,82,65),(381,202,-8,76,56),
    (382,224,-15,68,41),(380,240,-22,56,34),(378,244,-28,42,22)],
    '3e3c53',head,n=32,warp=hair_warp,nrm=.75,rim=.28)
locks=[
 [(308,135,-21,16,21),(309,169,-25,21,24),(313,196,-24,17,23),(314,229,-14,13,17),(312,255,-8,3,4)],
 [(323,148,-38,19),(315,184,-47,21),(327,218,-35,19),(321,244,-26,12),(322,272,-21,1)],
 [(344,164,-54,18),(337,202,-52,24),(343,236,-54,17),(341,262,-48,9),(348,276,-37,2)],
 [(368,168,-56,20),(366,210,-61,22),(372,238,-62,20),(362,266,-60,7),(358,275,-56,2)],
 [(393,165,-57,22),(397,203,-63,23),(390,230,-59,20),(394,254,-55,11),(390,275,-41,2)],
 [(419,158,-47,24),(425,200,-49,23),(421,232,-44,15),(434,254,-27,10),(431,271,-15,1.6)],
 [(436,149,-29,16),(446,182,-22,20),(445,211,-12,15),(447,231,0,8),(452,249,9,2)],
 [(441,148,-10,13),(447,171,-14,18),(457,198,-10,14),(467,223,-15,9),(473,252,-24,1)],
]
for k,path in enumerate(locks):
    x,y,z=path[0][:3]
    path[0]=(375+(x-375)*.93,y,z*.91,*path[0][3:])
    path[:0]=[(375+(x-375)*.77,113,z*.65,9),(375+(x-375)*.81,130,z*.78,14)]
    stroke('Wind • lock '+str(k+1),path,['42415b','373649','46435a'][k%3],back,nrm=.63,rim=.22)

fringe=[
 [(329,115,54,24,15),(330,137,63,22,14),(320,158,62,16,13),(312,171,54,6,9),(308,192,46,1,2)],
 [(346,122,63,17,17),(339,142,76,18,15),(332,157,78,11,11),(316,172,67,2,5)],
 [(365,121,77,18,14),(363,136,84,17,14),(361,150,87,13,11),(354,165,90,8,8),(347,184,91,1.4,2.3)],
 [(387,116,77,19,15),(384,134,82,15,12),(385,148,87,10,11),(393,163,86,7,7),(398,171,84,1.4,2.4)],
 [(410,112,67,21,18),(409,133,77,20,13),(413,153,78,15,12),(425,165,70,9,11),(429,186,63,1.7,4)],
 [(424,111,49,18,19),(434,133,57,20,19),(438,156,52,17,17),(431,181,52,13,13),(426,202,48,10,11),(417,219,54,1.4,3)],
 [(313,126,29,9,14),(309,156,43,16,17),(315,189,42,14,14),(327,219,34,9,12),(320,247,39,1.7,3)],
 [(311,140,49,8,9),(318,164,58,10,13),(322,187,60,8,11),(332,209,68,2,4)],
 [(439,133,30,15,18),(446,157,31,14,20),(439,185,38,13,19),(429,207,42,10,13),(406,216,50,2,3)],
]
for k,path in enumerate(fringe): stroke('Fringe • lock '+str(k+1),path,
    ['414158','39374b','3d3b51','35334a','39364b','403d57','39394d','34334a','3c3c51'][k],head,
    n=12,nrm=.62,rim=.3 if k in (0,6,7) else .13)
# A thin dark sweep crosses the screen-right arm in front of the binding.
stroke('Temple wisp',[(436,182,32,8,11),(441,207,22,7,9),(448,232,19,6,7),
    (451,251,17,4,5),(447,270,19,3.4,4),(438,285,21,2.9,4),(425,300,18,1.3,2)],
    '373249',back,n=10,nrm=.5,rim=.09)
# Pearly, over-ear disks sit beneath the folded brim.
for s in (-1,1):
    xc=379+75*s
    stroke('Velour',[(xc-6*s,164,2,26),(xc+3*s,163,2,32),(xc+11*s,163,2,31),(xc+17*s,162,2,27)],'363649',head,n=20)
    stroke('Silver ear cups',[(xc+12*s,162,2,26),(xc+15*s,162,2,28),(xc+22*s,162,2,24),
                              (xc+24*s,162,2,18),(xc+25*s,162,2,13)],lambda j,i:['676e8c','a7badb','8e9abd','687698'][j],head,n=20,nrm=.73,rim=.34)
    stroke('Ear cup inset',[(xc+24*s,162,2,15),(xc+26*s,162,2,13)],'c3cde8',head,n=18)

# Hand-shaped bands share all loops, including the pinched folded corners and crown.
def cap():
    rings=[]
    for k in range(15):
        ring=[]
        t=clamp((k-2)/10)
        for i in range(48):
            a=tau*i/48
            u=power(sin(a),.81)
            v=power(cos(a),.81)
            w=80+14*t**3
            x=375+u*w
            z=16+(88-59*t**3)*v
            valley=sin(pi*t)
            side=abs(u)
            edge=125+26*abs(v)-8*u
            top=38+7*min(1,abs(u)*3)-6*u**6+6*u
            # Vertical loops fold into the upper seam. A softly curved stripe
            # turns at each dart independent of the rim.
            profile=.5*side-15*side**8-3*cos(5*a)*t-4*sin(a)*cos(a)
            y=lerp(edge,top,t)+valley*profile-4*u*(1-t)
            if k<2:
                x=375+u*(74+4*k)
                z=16+(80+6*k)*v
                y-=4-3*k
            if k in (13,14):
                x=375+(93 if k==13 else 92)*u
                z=16+(12 if k==13 else 2)*v
                y=top-(1.5 if k==13 else 2)
            ring.append((x,y,z))
        rings.append(ring)
    def knit(j,i):
        if j<2: return '38374f'
        if j>=12: return '716e8e'
        return '918ea6' if j%2==1 else '575369'
    shell('Tabby • double pointed knit',rings,knit,head,nrm=.75,rim=.32)
cap()


# Continual body under the sleeveless shift. Collar and hem are returned inward.
form('Body',[(373,236,7,17,19),(370,256,5,40,27),(367,264,1,56,37),
             (364,289,-1,54,41),(358,340,1,43,32),(351,375,1,56,36),
             (350,404,1,53,34),(350,424,1,38,29),(347,431,1,21,25)],
     lambda j,i:'d2b3af' if j<1 else '25273a',body)
def pleats(q,a,j):
    x,y,z=q
    row=min(j,21-j)
    if row in (3,4,5):
        # Draw the rear and front edges around the forward and trailing arms.
        around=round(a*40/tau)
        if 25<around<34:
            t=exp(-((around-29)/2.7)**2)
            x+=t*(10 if row==4 else 4)
            z+=t*[7,13,16][row-3]
        if 7<=around<=11:
            t=exp(-((around-9)/1.8)**2)
            x+=t*[1,1,0][row-3]
            z+=t*[-4,1,1][row-3]
    k=clamp((row-5)/4)
    bulge=3*k*cos(6*a)
    return (x+sin(a)*bulge,y+2*k*sin(4*a),z+cos(a)*bulge)
dress=[
    (374,244,12,23,23,-4,10),(374,239,12,26,30,-4,10),
    (370,240,10,43,35,-6,13),(366,242,4,73,45,-5,16),
    (364,272,0,78,48,-6,15),(362,299,0,64,54,-4,11),
    (359,340,0,65,54,2,7),(355,366,0,70,56,7,7),
    (353,386,1,75,61,11,8),(352,401,1,83,67,10,11),
    (351,407,1,84,67,10,11),(351,409,1,82,65,10,11),
    (351,404,1,79,62,10,11),(353,388,1,70,55,11,8),
    (355,365,0,64,49,7,7),(359,339,0,56,48,2,5),
    (362,299,0,60,50,-4,11),(364,272,0,74,44,-6,15),
    (366,247,4,69,41,-5,16),(370,245,10,40,31,-6,13)]
def fabric(i,j,pt,c):
    x,y,z=pt
    t=clamp((y-257)/86)
    level=(.83+.135*t+.06*clamp((375-x)/30))
    edge=clamp((340-x)/65)
    return [(v*level+edge*.26) for v in c]
form('Wish • sleeveless shift',dress,'ffffff',body,n=40,warp=pleats,armholes=True,dye=fabric,
     nrm=.73,rim=.23,uv=uv_jersey,texture='Wish',closed=True)

def rib(j,i):
    if j in (1,4): return '989abc' if i%2==0 else '535977'
    if j==3: return '37405c'
    return '252636'
form('Turned collar',[(375,238,10,23,28,-2,9),(375,227,10,25,29,-2,15),
     (375,230,10,30,35,-4,17),(374,233,9,37,44,-5,21),
     (374,234,9,40,46,-6,27),(373,237,9,42,48,-6,30),
     (373,242,9,43,46,-6,26),(374,244,9,29,31,-6,16)],
     rib,body,n=38,closed=True)
# The contrast binding traces the front edge of each arm opening.
for i in [9,34]:
    path=[]
    for j in (3,4,5):
        x,y,z,r,d,dy,dz=dress[j]
        a=tau*i/40
        edge=pleats((x+r*sin(a),y+dy*sin(a)+dz*cos(a),z+d*cos(a)),a,j)
        path.append((*edge,2.2))
    stroke('Binding',path,'333044',body,n=8)

def plaid(j,i):
    if j in [0,1,2]: return '30334e'
    if j in [3,6,10]: return '65647b'
    if j in [4,5,11]: return 'd8d3dc' if (i+j)%3 else '8e8ca4'
    return ['858399','a5a4b7','9494a7','5b5d76'][i%4]
def pleat(q,a,j):
    x,y,z=q
    k=clamp((j-2)/5)*(1 if j<13 else .5)
    bulge=3*k*cos(20*a)
    return (x+sin(a)*bulge,y+2*k*sin(6*a),z+cos(a)*bulge)
skirt=[(352,375,0,62,47),(352,380,0,65,51),(351,396,0,70,54),
       (351,404,0,74,57),(351,408,0,78,60),(350,412,0,85,67),
       (350,415,0,86,68),(350,417,0,86,68),(349,424,0,87,69),
       (349,432,0,88,70),(349,438,0,89,71),(349,441,0,89,71),
       (349,445,0,89,71),(349,445,0,85,67),(349,435,0,77,58),
       (351,392,0,62,46),(352,380,0,60,45)]
form('Kilting • pearl plaid', [(*v,11,16) for v in skirt],plaid,body,n=80,warp=pleat,nrm=.84,rim=.31,closed=True)
# Reconstruct the forearm in depth. The blue band wraps a wrist *ahead*
# of the elbow. In the reference the two joints almost line up in projection.
skin='dccfce'
def glove(raised_side, owner, elbow, wrist, aim, radial, pointing=False):
    """Both gloves have the same pattern. Change only handedness and joint angles."""
    label='raised' if raised_side else 'lowered'
    origin=Vector(wrist)
    forearm=(origin-Vector(elbow)).normalized()
    along=Vector(aim).normalized()
    across=Vector(radial)
    across=(across-along*along.dot(across)).normalized()
    dorsal=across.cross(along)*(1 if raised_side else -1)
    def palm(x,y,z): return origin+across*x+along*y+dorsal*z

    # Turn a single padded collar inside at both edges. Its axis is the
    # direction of the forearm, regardless of how the palm rotates.
    forearm=(forearm*.67+along*.33).normalized()
    side=(across-forearm*forearm.dot(across)).normalized()
    normal=side.cross(forearm)*(1 if raised_side else -1)
    rings=[]
    for t,r in [(-24,15),(-34,17),(-37,23),(-35,31),(-29,36),(-20,38),
                (-11,38),(-5,36.5),(0,33.5),(2,29),(2,23),(-1,18),(-6,15)]:
        row=[]
        for i in range(24):
            a=tau*i/24
            radius=r*(1+.014*cos(4*a))
            row.append(origin+forearm*(t-1.3*sin(2*a))+
                       (side*sin(a)+normal*cos(a))*radius)
        rings.append(row)
    colors=['435779','7087ae','90a6cb','98afd4','94aed6','8da6d0','849ec9',
            '7d96bd','7389b1','60779f','495c7f','344363','344363']
    shell('Cuff • '+label,rings,lambda j,i:colors[j],owner,nrm=.41,rim=.1,closed=True)

    # A connected glove with webbing. Each finger grows out of its own
    # opening in the palm. Carry the thumb saddle into the palmar surface.
    pts,faces,light=[],[],[]
    def add(p,tone=0):
        pts.append(p)
        light.append(tone)
        return len(pts)-1
    def loft(a,b,omit=()):
        for i in range(len(a)):
            if i in omit: continue
            k=(i+1)%len(a)
            faces.append((a[i],a[k],b[k],b[i]))
    rows=[]
    # axial distance, half breadth, half thickness, thumb-side offset
    for j,(v,w,d,offset) in enumerate([
        (-8,17,15,0),(1,21,17,0),(9,23,18,0),(14,24,17,1),
        (20,25,16.8,2),(26,27.5,17,2),(32,29.5,16,1.5),(38,31,14,0),
        (44,31,12,0),(48,31,10,0)]):
        row=[]
        def vertex(i,h):
            u=i/8-1
            taper=clamp((j-6)/3)
            x=w*u+offset
            y=v+taper*(3-5*u*u+2*u)
            z=h*d*(1-(.47-.27*taper)*u**4)
            if u>0:
                # Continue the cuff edge into the thumb pad. Recess the web
                # under the index where the free thumb passes the palm.
                x+=u**4*[2,4,5,5,4,2,0,0,0,0][j]
                x-=u**4*max(0,-h)*[0,0,0,0,2,8,5,1,0,0][j]
                z-=u**4*[3,4,4,3,2,0,0,0,0,0][j]
                z+=u**2*max(0,-h)*[0,0,0,2,5,7,6,2,0,0][j]
            return add(palm(x,y,z),-.04 if j<3 else .01)
        for i in range(17): row.append(vertex(i,1))
        for h in (.5,0,-.5): row.append(vertex(16,h))
        for i in range(16,-1,-1): row.append(vertex(i,-1))
        for h in (-.5,0,.5): row.append(vertex(0,h))
        if j: loft(rows[-1],row,range(18,22) if 1<j<=5 else ())
        else: faces.append(row[::-1])
        rows.append(row)
    end=rows[-1]
    webs=[ [end[i] for i in (0,39,38,37,36)] ]
    for i in (4,8,12):
        a,b=end[i],end[36-i]
        webs.append([a]+[add(pts[a].lerp(pts[b],t),-.06) for t in (.25,.5,.75)]+[b])
    webs.append(end[16:21])

    # Sweep each finger in a parallel frame, from a four-sided opening
    # into soft, slightly squared leather. Give tips a small lit end plane.
    def digit(ring, path, axis, shade, saddle=False):
        for i,(p,width,depth,highlight) in enumerate(path):
            tangent=(path[min(len(path)-1,i+1)][0]-path[max(0,i-1)][0]).normalized()
            axis=(axis-tangent*axis.dot(tangent)).normalized()
            up=axis.cross(tangent)*(1 if raised_side else -1)
            section=[]
            for k in range(16):
                a=tau*k/16-pi/4
                section.append(p+axis*power(sin(a),.84)*width+up*power(cos(a),.84)*depth)
            if saddle and i==0:
                # Blend the pad into the wrist rail before the straight
                # section. The wrist edge is wider and tilts into the palm.
                rails=[(pts[a],b-tangent*3.5,b) for a,b in zip(ring,section)]
                for t in (.38,.74):
                    r=[add(a.lerp(c,t).lerp(c.lerp(b,t),t),shade) for a,c,b in rails]
                    loft(ring,r)
                    ring=r
            r=[add(v,shade+highlight) for v in section]
            loft(ring,r)
            ring=r
        faces.append(ring)
        return ring
    for i in range(4):
        ring=end[i*4:i*4+4]+webs[i+1][:4]+end[32-4*i:36-4*i]+webs[i][4:0:-1]
        u=(i-1.5)*15.5
        v=[46.5,50,51,50][i]
        base=palm(u,v,0)
        radius=[6.85,7.45,7.6,7.75][i]
        path=[]
        if pointing and i==3 and not neutral_pass:
            # The index straightens toward the lens after the first joint.
            # A little inclination exposes its length above the folded fist.
            ray=Vector((.154,-.292,.944)).normalized()
            for distance,r,h in [(5,1.01,0),(10,1.12,.01),(14,1.16,.015),(18,1.18,.02),(25,1.12,-.015),
                       (31,1.13,-.005),(36,1.18,.002),(40,1.23,.01),(46,1.25,.051),(50,1.14,.078),
                       (53,.89,.115),(54.6,.50,.115)]:
                t=clamp(distance/33)
                delta=along*(10*t)+ray*(distance-10*t)+across*(5*t+3.2*sin(t*pi))
                path.append((base+delta,radius*r,9.2*r,h*1.5))
            index_base=ring[:]
        else:
            # Three bent fingers beneath the point, or a relaxed hand.
            # Curl primarily at the first two joints, with shorter outer digits.
            size=[.88,.99,1.04,.98][i]
            shape=([ (5,0,1,0),(10,-1,1,.02),(14,-4,1,.085),(17,-9,.99,.107),
                     (18,-15,.97,.048),(16.8,-21,.96,-.033),(13,-26,.94,.012),
                     (8,-29,.93,.035),(2,-30,.93,.005),(-3,-30,.83,-.025),
                     (-6,-30,.6,-.025),(-7,-30,.34,-.035)] if pointing and not neutral_pass else
                   [ (5,0,1,0),(10,-.2,1,.016),(15,-.8,1,.018),(18,-1.3,1,.016),(21,-2,.98,.01),
                     (27,-4.5,.96,-.026),(32,-8,.95,.01),(36,-12,.94,.018),
                     (39,-16,.9,0),(41,-20,.81,-.02),(42,-22,.58,-.02),(42.3,-23,.3,-.03)])
            for y,z,r,h in shape:
                path.append((palm(u,v+y*size,z*size),radius*r,8.7*r,h))
        # Match the arc length of each corresponding digit across all poses.
        distance=sum((p-q).length for (p,*_),q in zip(path,[base]+[x[0] for x in path[:-1]]))
        factor=[51,57,59,54][i]/distance
        path=[(base+(p-base)*factor,w,d,h) for p,w,d,h in path]
        if neutral_pass:
            # Uncurl along the finger's own centerline, retaining every loop
            # and phalanx length. Fan the straight fingers very slightly.
            total=0
            prev=base
            extent=(along+across*((i-1.5)*.07)).normalized()
            for k,(p,w,d,h) in enumerate(path):
                total+=(p-prev).length
                path[k]=(base+extent*total,w,d,h)
                prev=p
        last=digit(ring,path,across,.01 if i<3 else .03)
        if i==3: index_tip=last
    # As on Lumi, use the palm itself for the base. The free thumb travels
    # along one short axis. Change opposition at the saddle, not at the tip.
    ring=rows[1][18:22]+[rows[j][22] for j in range(1,5)]+[
          rows[5][i] for i in (22,21,20,19)]+[rows[j][18] for j in range(5,1,-1)]
    pad=palm(31.5,24,-18.5)
    close=pointing and not neutral_pass
    ray=(along+across*(-.29 if close else .24)-dorsal*(.47 if close else .21)).normalized()
    profile=[
        (0,10.2,0),(5,10,0),(10,9.7,.008),(15,9.35,.014),(19,8.95,.021),
        (22,8.35,.027),(24.5,7.1,.025),(26,5.15,.023),(27,2.45,.019)]
    digit(ring,[(pad+ray*t,r,r*1.04,h) for t,r,h in profile],
          -dorsal*.8-across*.6,.004,saddle=True)
    def dye(i,j,pt,c):
        return [v+light[i]*(1.12 if pointing else .43) for v in c]
    obj=finish('Glove • '+label,pts,faces,['384361']*len(faces),owner,len(pts),.82,.14,dye=dye)
    if neutral_pass: return
    compact={i:j for j,i in enumerate(sorted({i for face in faces for i in face}))}
    obj['thumbStart']=compact[len(pts)-len(profile)*16]
    if pointing:
        obj['indexBase']=[compact[i] for i in index_base]
        obj['indexTip']=[compact[i] for i in index_tip]
    obj['wrist']=tuple(origin)
    obj['elbow']=tuple(elbow)

# The raised elbow is behind the cuff in projection. Both anatomical wrists
# run into the small end of the same rolled cuff with the skin visible above.
stroke('Bare arm • raised',[(319,248,10,17),(310,258,15,20),(302,273,19,18),
    (291,295,19,17),(286,314,20,15.5),(285,326,25,15),(286,334.15,33.65,15),
    (289,337,46,16),(294,332,61,17),(300,325,77,17),
    (305,316,91,15),(310,307,105,15)],'c8cadd',body,n=16,axis=(1,0,0),nrm=.58,rim=.27)
stroke('Bare arm • lowered',[(421,242,-12,11),(427,247,-12,16),(432,259,-13,20),
    (436,279,-3,19),(437,300,-4,18),(439,323,-3,16),
    (442,340.1,-6,16),(445,349,-16,16),(448,358,-33,17),(451,368,-53,16),(453,379,-75,15)],
    skin,relaxed,n=16,axis=(1,0,0),nrm=.32,rim=.07)
glove(True,raised,(286,334.15,33.65),(310,307,105),(.35,-.5,.79),(.27,-.8,-.51),True)
glove(False,relaxed,(442,340.1,-6),(453,379,-75),(.12,.59,-.8),(.92,-.31,.29))

# The neutral hands share the glove pattern and vertex layout. Form the
# arms from those same cross sections along a straight shoulder-to-wrist line.
neutral_pass=True
for side,owner,label in [(-1,raised,'raised'),(1,relaxed,'lowered')]:
    shoulder_x=368+side*62
    elbow=(shoulder_x+side*82,261,0)
    wrist=(shoulder_x+side*162,261,0)
    axis=(side,0,0)
    path=([(-13,17),(0,20),(14,18),(36,17),(58,15.5),(71,15),(82,15),
           (95,16),(111,17),(127,17),(144,15),(162,15)] if side<0 else
          [(-12,11),(-6,16),(0,20),(22,19),(45,18),(66,16),(82,16),
           (94,16),(112,17),(131,16),(162,15)])
    stroke('Bare arm • '+label,[(shoulder_x+side*x,261,0,r) for x,r in path],
           skin,owner,n=16,axis=(0,0,1))
    glove(side<0,owner,elbow,wrist,axis,(0,0,1),side<0)
neutral_pass=False

# The nearly straight right leg takes her weight. The left knee drops outward.
for s in (-1,1):
    right = s==-1
    leg = [(322,397,0,23,28),(322,412.74,0,27,29),(319,454,3,25,26),
      (316,485,8,21,23),(315,502,9,21,23),(311,526,2,20,22),(305,568,-3,19,21),
      (300,610,-9,17,19),(300,648.76,-9,18,19)] if right else [
      (377,397,-3,23,26),(377,424.86,-2,27,27),(382,457,0,25,25),(391,488,9,23,24),
      (401,511,8,22,24),(411,535,0,21,22),(429,577,-4,20,20),
      (442,614,-7,17,19),(449,650.86,-7,19,20)]
    form('Knee • support' if right else 'Knee • dropped',leg,skin,legs,n=20,nrm=.59,rim=.3)
    if right:
        form('Thigh band',[(317,467,6,24,26,3,4),(317,470,6,24.7,26,3,4),
             (317,481,7,23.5,25,2,5),(317,483,7,22,24,2,5)],'39384b',legs)
    # Gathered gaiters with turned tops, deep folds and a scallop above the vamp.
    rows = [(315,499,9,22),(315,491,9,24),(314,486,9,30),(314,485,9,34),
      (313,490,9,37),(312,508,9,35),(311,512,9,34),(310,524,8,31),
      (306,526,6,31),(306,531,5,36),(305,539,4,35),(303,549,3,34),
      (303,554,3,37),(301,567,1,40),(300,580,0,41),(300,585,0,42),
      (299,597,-3,46),(299,603,-3,48),(299,615,-4,48),(299,620,-4,46),
      (299,628,-4,39),(299,632,-4,31)]
    dyes=['38384d','6f718a','9892a8','9e99ae','9c96af','43445d','41425a',
          '535269','928da6','9f99ad','ada8b9','45465a','414458','9994ac','a39db1',
          '434351','444553','3e3f51','8a869a','333449','333449']
    def garter(j,i): return dyes[j]
    def drape(q,a,j):
        x,y,z=q
        k=clamp((j-6)/11)
        slant=(1.3*sin(a) if right else -3*sin(a))
        return x,y+slant+1.1*sin(3*a+j*.16)+k*1.3*sin(6*a),z
    gaiter=[]
    for j,(x,y,z,r) in enumerate(rows):
        t=(y-485)/144
        if not right:
            x=403+43*t+7*sin(t*pi)
            y+=29-18*t
            r+=3.4
        gaiter.append((x,y,z,r,r*.96,0,8+3*t))
    form('Striped gaiter',gaiter,garter,legs,n=24,warp=drape,nrm=.83,rim=.27)
    if right:
        stroke('Garter buckle',[(290,527,40,3),(290,537,40,3),(312,538,40,3),(314,528,40,3),
            (296,527,40,3)],'77788e',legs,n=8,p=.65)
        stroke('Garter keeper',[(290,532,41,3),(314,533,41,3)],'2e3143',legs,n=8,p=.65)

    # Local shoe coordinates rotate the entire last, tongue and both straps as one.
    angle=0 if right else -.655
    C,S=cos(angle),sin(angle)
    cx,cz = (298,-9) if right else (455,-9)
    def xyz(x,y,z):
        return cx+x*C+z*S,y,cz+z*C-x*S
    def shoe_piece(name,rows,colors,**kw):
        rings=[]
        for y,w,front,heel,bend in rows:
            ring=[]
            for i in range(32):
                a=tau*i/32
                t=power(cos(a),.73)
                # Larger toe box, slightly higher at the back, slight toe spring.
                x=power(sin(a),.67)*w*(1-.1*exp(-((t+.35)/.32)**2))
                z=lerp(heel,front,(t+1)/2)
                ring.append(xyz(x,y+max(0,t)**2*bend,z))
            rings.append(ring)
        return shell(name,rings,lambda j,i:colors[j],legs,**kw)
    shoe_piece('Foam • broad sole',[
        (695,49,87,-49,14),(699,54,99,-54,15),(703,55,105,-57,15),
        (710,56,109,-57,13),(733,56,111,-57,7),(738,56,110,-57,6),
        (742,56,109,-57,4),(753,54,107,-55,-1),(759,51,103,-52,-4)],
        ['b9c3df','b1bcdd','dee4fa','b7c7e8','9aaed3','bccceb','8894b6','686e93'],
        nrm=.73,rim=.16)
    shoe_piece('Vamp • puffed leather',[
        (610,27,18,-34,16),(618,42,27,-44,15),(622,46,38,-49,17),
        (630,50,52,-51,22),(641,51,65,-51,27),(663,52,81,-52,24),
        (679,52,96,-52,17),(696,52,103,-52,14),(706,51,103,-52,12),
        (711,46,100,-48,10)],
        ['474b69','5f6581','787e97','adb6d2','bac5dd','c2cce4','e4e4ee','dddfe9','7887aa'],nrm=.69,rim=.18)
    # Straps arch over the vamp and turn down into leather loops on both sides.
    for k,(y,z) in enumerate([(657,65),(696,95)]):
        path=[]
        for a,b in [(-42,-31),(-43,-22),(-36,-11),(-20,-2),(0,0),(20,-2),(36,-11),(43,-22),(42,-31)]:
            path.append((*xyz(a,y+4*(a/47)**2,z+b),12+4*k+5*(1-abs(a/47)),7.5))
        stroke('Padded fastening',path,'cbd3e6',legs,n=10,axis=(S,-.5,C),p=.76,nrm=.72,rim=.08)
        # Beveled enamel buttons set into the middle of the strap.
        rs=12+3*k
        stroke('Button • setting',[(*xyz(0,y,z+d),r) for r,d in [(rs,3),(rs+1,9),(rs,12),(rs-2,13)]],
               'bfc8df',legs,n=16,axis=(0,1,0))
        stroke('Button • enamel',[(*xyz(0,y,z+d),r) for r,d in [(rs-2,10),(rs,13),(rs-1,17),(rs-5,19)]],
               '474e5f',legs,n=16,axis=(0,1,0),nrm=.74,rim=.17)
    # A small light on each outside heel, set into a recessed housing.
    lamp_y,lamp_z=(680,12) if right else (704,18)
    stroke('Heel lamp • bezel',[(*xyz(s*d,lamp_y,lamp_z),r) for d,r in [(45,25),(51,29),(57,27),
      (60,25),(61,20),(63,17)]],lambda j,i:['7d8eaf','b8c6dc','7987a6','5b6484','785f7b'][j],
      legs,n=20,axis=(0,1,0))
    stroke('Heel lamp • rose',[(*xyz(s*d,lamp_y,lamp_z),r) for d,r in [(62,14),(67,14),(71,11),(74,7)]],
         'f389b8' if not right else 'f3b1c9',legs,n=16,axis=(0,1,0),nrm=.34,rim=.16)

# Both floating fans use this single pattern. Roll the moonlit fan up and
# turn it away from the viewer. Its apparently shorter spans are foreshortened.
vanes=[(41,-10,11,9),(65,11,17,10),(95,32,18,10),(78,74,12,10),
       (34,117,7,10),(-7,54,2,7),(-28,82,-4,8),(-41,30,-6,7)]
def fan(j,wing):
    right=j==0
    base='dfe0eb' if right else '788fbe'
    x,y,z=wing['at']
    def place(X,Y,Z):
        if neutral_pass:
            return 368+(-1 if right else 1)*(150+X),235+Y,z+Z
        if right:
            X,Y=X*cos(.2)+Y*sin(.2),Y*cos(.2)-X*sin(.2)
            X,Z=X*cos(.81)-Z*sin(.81),Z*cos(.81)+X*sin(.81)
            X=-X
        return x+X,y+Y,z+Z
    for k,(X,Y,Z,w) in enumerate(vanes):
        path=[]
        for t,a in [(-.09,.58),(.03,1.38),(.22,1.32),(.37,1.08),(.58,.78),(.79,.42),(1,.08)]:
            path.append((*place(X*t,Y*t-sin(t*pi)*4,Z*t+sin(t*pi)*6),w*a,w*a*.49))
        axis=Vector(place(0,0,1))-Vector(place(0,0,0))
        stroke(wing.name+' feather '+str(k+1),path,base,wing,n=8,nrm=.34,rim=.08,axis=axis)

for neutral_pass in (False, True):
    for j,wing in enumerate(wings):
        fan(j,wing)
neutral_pass=False

def animate():
    controls=[body,head,back,raised,relaxed,*wings]
    rest = [ctrl.location.copy() for ctrl in controls]
    for f in range(0,241,5):
        t=f*tau/240
        breath=sin(2*t+.19*sin(2*t))
        wave=sin(t)
        look=.014*(cos(t)-1)
        motions=[
          (-.008*breath,.011*wave,.009*wave,-.021*breath),
          (.009*breath,-.011*wave,look,-.002*breath),
          (.032*wave,.028*breath,-.021*wave,0),
          (.004*breath,.002*wave,.005*wave,0),
          (.013*wave,.009*breath,-.009*wave,0),
          (.044*breath,.033*wave,.048*breath,0),
          (-.048*wave,-.043*wave,-.066*breath,0)]
        for ctrl,home,(x,y,z,h) in zip(controls,rest,motions):
            ctrl.rotation_euler=(x,y,z)
            ctrl.keyframe_insert('rotation_euler',frame=f)
            if h:
                ctrl.location=home+Vector((0,0,h))
            else:
                ctrl.location=home
            ctrl.keyframe_insert('location',frame=f)
    for ctrl in controls: ctrl.animation_data.action.name='Idle | '+ctrl.name
    scene.frame_set(0)
animate()
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.region_3d.view_location=(0,0,3.14)
        view.region_3d.view_distance=8.9
        view.region_3d.view_rotation=(.70710678,.70710678,0,0)
        view.shading.color_type='VERTEX'
        view.shading.light='FLAT'
        view.overlay.show_overlays=False
import sys
sys.path.insert(0,str(ROOT))
import neutral
neutral.export(OUT,neutral_points)
scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'Noa.blend'),compress=True)
