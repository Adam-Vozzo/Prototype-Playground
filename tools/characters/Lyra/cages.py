"""Display a legible subset of the original Blender edges in the third pane.
Sample the original loops before solidification, subdivision or triangulation.
"""
def guides(obj):
    name=obj.name
    data=obj.data
    total=len(data.vertices)
    # Ring size, row stride and column stride on each regular control grid.
    layout={
        'Portrait • jaw':(96,2,5),
        'Headset • garnet':(64,4,6),
        'Headset • hinge':(36,4,6),
        'Headset • chrome':(64,4,6),
        'Headset • sprung':(8,2,2),
        'Bob • continuous':(total//52,3,5),
        'Bob • nape':(81,2,5),
        'Mercury • fitted shell':(64,2,4),
        'Mercury • fitted sleeve':(48,6,6),
        'Dancer • neck':(40,2,4),
        'Last • pearl':(48,3,4),
        'Platform • candy':(64,4,7),
        'Gaiter • flare':(64,6,5),
        'Hands • shared':(1,1,1),
        'Hand • thenar':(12,1,2),
        'Foundation • waist':(1,1,1),
        'Spinal yoke':(32,2,3),
        'Pivot drum':(32,3,4),
        'Girdle':(56,4,6),
        'Folded collar':(56,5,6),
        'Ribbed facing':(56,5,6),
        'Black opal • counter':(10,15,9),
        'Chrome • vambrace':(10,9,9),
        'Chrome • upper':(10,9,9),
    }
    form=next((grid for p,grid in layout.items() if name.startswith(p)),None)
    wing='scythe' in name or 'Rose bevel' in name
    if wing:
        rows=120 if 'Rose bevel' in name else 119
        form=((total-2)//rows,5,6)
    if not form:return
    cols,sy,sx=form
    edges=[]
    for edge in data.edges:
        i,j=edge.vertices
        ai,bi=divmod(i-int(wing),cols)
        aj,bj=divmod(j-int(wing),cols)
        if ai==aj:
            if ai%sy and (ai+1)*cols<total:continue
        elif bi%sx:continue
        edges.extend([i,j])
    def to_view(points):
        encoded=[]
        for i in edges:
            x,y,z=points[i].co
            encoded.extend((round(x,5),round(z,5),round(-y,5)))
        return encoded
    obj['guides']=to_view(data.vertices)
    if data.shape_keys:obj['guidesTPose']=to_view(data.shape_keys.key_blocks[1].data)
