"""Check the shipped GLB itself. Run with Python 3 and NumPy."""
import json
from pathlib import Path
from struct import unpack
import numpy as np

path = Path(__file__).resolve().parents[3] / 'src/prototypes/characters/Kagari.glb'
with path.open('rb') as fh:
    fh.seek(12)
    length = unpack('<II', fh.read(8))[0]
    model = json.loads(fh.read(length))
    fh.read(8)
    raw = fh.read()


def read(index):
    a = model['accessors'][index]
    n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
    if 'sparse' in a:
        def offset(block):
            view = model['bufferViews'][block['bufferView']]
            return view.get('byteOffset',0) + block.get('byteOffset',0)
        data = np.zeros((a['count'], n))
        sparse = a['sparse']
        dtype = {5121:'u1',5123:'<u2',5125:'<u4'}[sparse['indices']['componentType']]
        ids = np.frombuffer(raw,dtype,sparse['count'],offset(sparse['indices']))
        data[ids] = np.frombuffer(raw,'<f4',n*len(ids),offset(sparse['values'])).reshape(-1,n)
        return data
    view = model['bufferViews'][a['bufferView']]
    assert a['componentType'] == 5126 and 'byteStride' not in view
    start = view.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(raw, '<f4', n*a['count'], start).reshape(-1, n).astype(float)


def matrix(t, q, s):
    x, y, z, w = q / np.linalg.norm(q)
    a = np.array([[0,-z,y],[z,0,-x],[-y,x,0]])
    result = np.eye(4)
    result[:3,:3] = (np.eye(3)+2*w*a+2*a@a)*s
    result[:3,3] = t
    return result


clips = {a['name']: a for a in model['animations']}
assert set(clips) == {'Idle', 'TPose'}
channels = {}
for name, action in clips.items():
    channels[name] = {}
    for channel in action['channels']:
        target = channel['target']
        sampler = action['samplers'][channel['sampler']]
        data = read(sampler['output'])
        assert np.isfinite(data).all()
        if name == 'Idle':
            assert np.allclose(data[0], data[-1], atol=1e-5)
        channels[name][target['node'], target['path']] = data


def pose(clip, frame=0):
    meshes = {}
    def apply(i, parent):
        node = model['nodes'][i]
        def state(key, default):
            data = channels.get(clip, {}).get((i,key))
            return np.array(node.get(key, default)) if data is None else data[frame]
        transform = parent @ matrix(state('translation',[0]*3),state('rotation',[0,0,0,1]),state('scale',[1]*3))
        if 'mesh' in node:
            mesh = model['meshes'][node['mesh']]
            primitive = mesh['primitives'][0]
            pts = read(primitive['attributes']['POSITION'])
            for shape, w in zip(primitive.get('targets',[]), state('weights',mesh.get('weights',[]))):
                pts += w * read(shape['POSITION'])
            meshes[node['name']] = (pts @ transform[:3,:3].T + transform[:3,3])*250
        for j in node.get('children',[]):
            apply(j, transform)
    for i in model['scenes'][model.get('scene',0)]['nodes']:
        apply(i, np.eye(4))
    return meshes


base = pose('hero')
tp = pose('TPose')
assert len(model['images']) == 2
for key in ('Heel','Front platform','Front platform.001'):
    print('Sole minimum',key,base[key][:,1].min())
    assert abs(base[key][:,1].min()) < .5
print('Lifted heel',base['Heel.001'][:,1].min())
assert base['Heel.001'][:,1].min() > 1

# The inspection pose exposes both palms. The two fans only follow the
# pinches in the dance and idle poses.
def numbered(name, i):
    return name if not i else f'{name}.{i:03d}'


def check_grip(sample):
    for side in (0, 1):
        hand = numbered('Forearm and palm', side)
        caps = [numbered('Rivet cap', 2*side+i) for i in range(2)]
        nails = [numbered('Nail', 5*side+i) for i in range(5)]
        for part in caps + nails:
            def distances(data):
                return np.linalg.norm(data[hand] - data[part].mean(axis=0), axis=1)
            initial = distances(base)
            nearby = initial < 10
            assert nearby.any() and np.allclose(distances(sample)[nearby], initial[nearby], atol=.001), part
        assert np.ptp(tp[numbered('Fan rivet', side)], axis=0).max() < .001

for frame in (0,36,72,108,144):
    sample = pose('Idle',frame)
    check_grip(sample)
    for name, verts in base.items():
        if frame in (0,144) or name.startswith(('Heel','Front platform','Hosiery')):
            assert np.allclose(sample[name],verts,atol=.001)

# Different grip UV seams split vertices differently in the GLB. Compare
# the actual 3D positions in both directions, in bounded memory.
def max_gap(a, b):
    largest=0.
    for start in range(0, len(a), 128):
        delta=a[start:start+128,None,:]-b[None,:,:]
        distances=np.einsum('ijk,ijk->ij',delta,delta)
        largest=max(largest,distances.min(axis=1).max())
    return np.sqrt(largest)


pairs=[(name, name+'.001') for name in
       ('Heel','Front platform','Sandal arch','Hosiery','Kimono sleeve','Gathered sleeve','Folded shoulder','Forearm and palm')]
pairs.extend((numbered('Nail', i),numbered('Nail', i+5)) for i in range(5))
for name, partner in pairs:
    left=np.unique(tp[name],axis=0)*[-1,1,1]
    right=np.unique(tp[partner],axis=0)
    deviation=max(max_gap(left,right),max_gap(right,left))
    print('Reflected neutral error', name, round(deviation,5))
    assert deviation < .002
print('Both clips, grip stability and paired dimensions verified.')
