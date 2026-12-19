"""Neutral inspection pose for the same vertices and control loops as Noa's idle."""
from math import cos, sin, tau

import bpy
from mathutils import Vector


def design(p):
    return Vector((368 + 115*p.x, 759 - 115*p.z, -115*p.y))


def world(p):
    x, y, z = p
    return Vector(((x-368)/115, -z/115, (759-y)/115))


def centered(points, n, level=False, hem=False):
    # Preserve the stitched folds but level the pelvis and undo its pitch.
    for j in range(0, len(points), n):
        row = points[j:j+n]
        center = sum(p.x for p in row)/n
        slope = (row[n//4].y - row[3*n//4].y)/2 if level else 0
        pitch = (row[0].y - row[n//2].y)/2 if hem else 0
        for i, (x, y, z) in enumerate(row):
            yield (x + 368-center, y-slope*sin(tau*i/n)-pitch*cos(tau*i/n), z)


def shift(j, i):
    # The open armholes turn from a hanging sleeve angle to a level one.
    # Preserve the returned edges of the two layers of the sleeveless dress.
    y, r, d, z, drop = [
        (244,23,23,12,10), (239,26,30,12,10), (240,43,35,10,13),
        (242,73,45,4,16), (263,76,48,0,10), (285,64,54,0,8),
        (340,65,54,0,6), (366,70,56,1,4), (386,75,61,1,2),
        (401,83,67,1,1), (407,84,67,1,1), (409,82,65,1,1),
        (404,79,62,1,1), (388,75,57,1,2), (365,69,52,0,4),
        (339,61,49,0,5), (285,60,50,0,8), (263,72,44,0,10),
        (247,69,41,4,16), (245,41,31,10,12),
    ][j]
    a = tau*i/40
    row = min(j, 21-j)
    if row in (3, 4, 5):
        # Both armpit edges use the same index interval, each five steps wide.
        q = i % 20
        u = q*6.4/9 if q <= 9 else 6.4+(q-9)*7.2/5 if q <= 14 else 13.6+(q-14)*6.4/6
        a = tau*(u+i-q)/40
        if row == 3:
            y -= 11*sin(a)**2
    k = min(1, max(0, (row-5)/4))
    bulge = 3*k*cos(6*a)
    return (368+(r+bulge)*sin(a), y+drop*cos(a)+2*k*sin(4*a), z+(d+bulge)*cos(a))


def leg(name, pts):
    # Both soles are horizontal. Undo the inward yaw of the left foot as a
    # rigid assembly, including straps, lights, buttons and their settings.
    side = -1 if sum(p.x for p in pts)/len(pts) < 365 else 1
    foot = 368+side*62
    if name.startswith(('Foam', 'Vamp', 'Padded', 'Button', 'Heel lamp')):
        orig, yaw = (298, 0) if side < 0 else (455, -.655)
        for x, y, z in pts:
            x, z = x-orig, z+9
            yield (foot+x*cos(yaw)-z*sin(yaw), y, -9+z*cos(yaw)+x*sin(yaw))
        return

    # Leg centers run on a single axis. A slight symmetric abduction lets
    # the broad soles stand side by side. Scale neither the boots nor knees.
    def axis(y):
        t = (y-414)/(650-414)
        return Vector((368+side*(28+34*t), y, -9*t))
    if name.startswith('Garter'):
        for x, y, z in pts:
            q = axis(y)
            yield (q.x+x-310, y, q.z+z-6)
        return
    n = 24 if name.startswith('Striped') else 20
    for j in range(0, len(pts), n):
        ring = pts[j:j+n]
        center = sum(ring, Vector())/n
        y = center.y
        if name.startswith('Knee'):
            y = [396,414,453,486,503,527,569,611,650][j//n]
        elif name.startswith('Striped') and side > 0:
            # Keep a small asymmetry in how the elastic rests on each shin.
            y -= 6 + 13*max(0, (629-y)/115)
        offset = axis(y) - center
        # The elastic opening sits squarely on the shin in the neutral pose.
        pitch = (ring[0].y-ring[n//2].y)/2 if name.startswith('Striped') else 0
        for k,p in enumerate(ring):
            yield p+offset-Vector((0,pitch*cos(tau*k/n),0))


def target(ob, pts, neutral_points):
    if ob in neutral_points:
        return neutral_points[ob]
    name = ob.name
    if ob.parent.name == 'Stance':
        return leg(name, pts)
    if ob.parent.name in ('Nod', 'Breeze'):
        return [(x-7, y, z) for x,y,z in pts]
    if name == 'Nape' or name == 'Body':
        return centered(pts, 20)
    if name == 'Turned collar':
        return centered(pts, 38, True)
    if name.startswith('Kilting'):
        return centered(pts, 80, level=True, hem=True)
    if name.startswith('Wish'):
        return [shift(j,i) for j in range(20) for i in range(40)
                if not (j in (4,17) and 9 < i%20 < 14)]
    if name.startswith('Binding'):
        result = []
        i = 9 if pts[0].x > 368 else 34
        for j in range(3):
            ring = pts[j*8:j*8+8]
            offset = Vector(shift(3+j,i))-sum(ring, Vector())/8
            result.extend(p+offset for p in ring)
        return result
    raise ValueError('Missing neutral coordinates for '+name)


def track(owner, label):
    data = owner.animation_data
    action, slot = data.action, data.action_slot
    data.action = None
    nla = data.nla_tracks.new()
    nla.name = label
    strip = nla.strips.new(label, 1 if label=='TPose' else 0, action)
    strip.extrapolation = 'NOTHING'
    strip.action_slot = slot
    return nla


def audit():
    """Check the 3D segment lengths of the actual posed and neutral loops."""
    scene = bpy.context.scene
    scene.frame_set(0)
    reach = []
    for part, n, joints in [
        ('Bare arm • raised',16,(1,6,-1)), ('Bare arm • lowered',16,(2,6,-1)),
        ('Knee • support',20,(1,4,-1)), ('Knee • dropped',20,(1,4,-1)),
    ]:
        ob = scene.objects[part]
        def landmarks(shape):
            points = [design(ob.matrix_world @ v.co) for v in shape.data]
            rows = [sum(points[i:i+n], Vector())/n for i in range(0,len(points),n)]
            return [rows[j] for j in joints]
        keys = ob.data.shape_keys.key_blocks
        a, b, c = landmarks(keys['Pointing'])
        x, y, z = landmarks(keys['T-pose'])
        posed = ((a-b).length, (b-c).length)
        neutral = ((x-y).length, (y-z).length)
        print(part, 'posed / neutral', *(tuple(round(v,2) for v in pair) for pair in (posed,neutral)))
        assert all(abs(p-q) < .01*q for p,q in zip(posed,neutral)), (part,posed,neutral)
        assert (y-x).normalized().dot((z-y).normalized()) > .999, part
        if n == 16:
            assert all(abs(p.y-261) < 1 and abs(p.z) < 1 for p in (x,y,z)), part
            glove = scene.objects[part.replace('Bare arm','Glove')]
            hand = glove.data.shape_keys.key_blocks['T-pose']
            reach.append(max(abs(design(glove.matrix_world @ v.co).x-z.x) for v in hand.data))
        else:
            assert abs(x.y-414) < 1 and abs(z.y-650) < 1, part
    print('Straight glove reach from each wrist', *(round(d,2) for d in reach))
    assert abs(reach[0]-reach[1]) < .01*max(reach)
    for ob in scene.objects:
        if ob.type != 'MESH':
            continue
        assert len(ob['guidesTPose']) == len(ob['guides']), ob.name
        if ob.name.startswith('Foam'):
            sole = ob.data.shape_keys.key_blocks['T-pose']
            assert abs(min((ob.matrix_world @ v.co).z for v in sole.data)) < .00001, ob.name


def export(path, neutral_points):
    """Add the T-pose and export both clips, preserving authored rest values."""
    scene = bpy.context.scene
    scene.frame_set(0)
    shapes = []
    for ob in scene.objects:
        if ob.type != 'MESH':
            if ob.animation_data and ob.animation_data.action:
                track(ob, 'Idle')
            continue
        mesh = ob.data
        pts = [design(ob.matrix_world @ v.co) for v in mesh.vertices]
        dest = list(target(ob, pts, neutral_points))
        assert len(dest) == len(pts), ob.name
        local = ob.matrix_world.inverted()
        ob.shape_key_add(name='Pointing')
        shape = ob.shape_key_add(name='T-pose')
        for v, p in zip(shape.data, dest):
            v.co = local @ world(p)
        ob['guidesTPose'] = [round(value,5) for e in mesh.edges for i in e.vertices
                             for value in (shape.data[i].co.x, shape.data[i].co.z, -shape.data[i].co.y)]
        shape.value = 1
        for frame in (0,1):
            shape.keyframe_insert('value', frame=frame)
        shape.value = 0
        track(mesh.shape_keys, 'TPose')
        shapes.append(shape)
    scene.frame_set(0)
    # NLA export resets parent transforms while sampling the final clip.
    # Preserve the authored local offsets for the editable scene as well.
    offsets = {o: o.matrix_basis.copy() for o in scene.objects if o.type == 'MESH'}
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_apply=False,
        export_attributes=True, export_extras=True, export_vertex_color='NAME',
        export_vertex_color_name='Moonlight', export_morph=True, export_animations=True,
        export_animation_mode='NLA_TRACKS', export_frame_range=False, export_anim_slide_to_zero=True)
    for ob, matrix in offsets.items():
        ob.matrix_basis = matrix

    # One control in the editable file sets the same inspection pose as the GLB.
    scene['T-pose'] = False
    scene.id_properties_ui('T-pose').update(description='At frame zero, show the neutral proportion study')
    for shape in shapes:
        shape.id_data.animation_data_clear()
        shape.value = 0
        driver = shape.driver_add('value').driver
        driver.type = 'AVERAGE'
        source = driver.variables.new().targets[0]
        source.id_type = 'SCENE'
        source.id = scene
        source.data_path = '["T-pose"]'
    scene.frame_set(0)
