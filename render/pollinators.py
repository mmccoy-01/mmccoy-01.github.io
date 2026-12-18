"""Five rows of orthographic exposures: two butterflies, each from two
bearings, and a hoverfly. Each stroke pivots at the thorax, in radians.
"""
from studio import *
from math import pi, sin, cos

tile=64 if draft else 128
scene.render.resolution_x=8*tile
scene.render.resolution_y=5*tile
scene.cycles.samples=6 if draft else 20
cam.location=(0,-19,0)
lens.type='ORTHO'
lens.ortho_scale=2.36*8
sky.inputs[1].default_value=.53
light('Last sun','SUN',(.43,1,.61),(0,0,0),(1,.68,.31),7.7,.125)
light('Water return','SUN',(-.3,-1,-.36),(0,0,0),(1,.59,.27),1.4,.62)

def membrane(name,color,amount):
    mat=material(name,color,.47)
    tree=mat.node_tree
    bsdf=tree.nodes.get('Principled BSDF')
    thin=tree.nodes.new('ShaderNodeBsdfTranslucent')
    thin.inputs[0].default_value=(*color,1)
    mix=tree.nodes.new('ShaderNodeMixShader')
    mix.inputs[0].default_value=amount
    for src,dst in [(bsdf,mix.inputs[1]),(thin,mix.inputs[2]),
                    (mix,tree.nodes.get('Material Output').inputs[0])]:
        tree.links.new(src.outputs[0],dst)
    return mat

umber=material('Umber',(.041,.022,.008))
black=material('Compound eye',(.009,.006,.003),.17)
ivory=membrane('Sulphur',(.84,.71,.39),.45)
orange=membrane('Copper',(.8,.226,.029),.37)
honey=membrane('Honey',(.81,.43,.058),.41)
glass=membrane('Hyaline',(.35,.43,.42),.63)

def wing(parent,s,front,warm):
    # Broad leading edge and a separate, scalloped hindwing.
    sections=36
    rings=[]
    def spot(u,v):
        if front:
            x=.04+.65*u
            y=.035+.71*u
            width=.368*sin(pi*u**1.31)**.54
            x+=width*v*.81
            y-=width*v*.53
        else:
            x=-.04-.35*u
            y=.038+.697*u
            width=.368*sin(pi*u)**.58
            x+=width*v
            y+=width*v*.39
        y+=.019*cos(v*15)*u*u
        z=.072*u*u-.056*v*v*u+.026*sin(pi*u)
        return (x,s*y,z+(.042 if front else 0))
    for j in range(sections+1):
        u=j/sections
        rings.append([spot(u,i/12-1) for i in range(25)])
    blade=skin('Forewing' if front else 'Hindwing',rings,orange if warm else ivory,parent,False)
    for mat in (umber,honey,ivory):blade.data.materials.append(mat)
    for poly in blade.data.polygons:
        i=poly.index%24
        u=(poly.index//24+.5)/sections
        v=(i+.5)/12-1
        tip=u+.13*v*v+.03*sin(v*10)
        if (front and tip>.882) or abs(v)>.94 or (not front and tip>.963):
            poly.material_index=1
        if warm and u<.25:poly.material_index=2
        if front and ((u-.64)**2+(.36*v+.02)**2)<.003:poly.material_index=1
        if warm and tip>.91 and tip<.991 and i%5 in (2,3):poly.material_index=3
    for k in range(-3,4):
        path=[]
        for i in range(13):
            t=i/12
            path.append((*spot(.18+.79*t,k*.307*(.25+.74*t)),1-.68*t))
        tube('Wing vein',path,.006 if warm else .004,umber,parent)

def pose(row,col):
    fly=row==4
    warm=row>=2
    p=add('Pollinator',None,((col-3.5)*2.36,0,(2-row)*2.36))
    p.rotation_euler.z=.94 if row%2==0 else -.49
    p.rotation_euler.y=-.23 if not fly else .07
    p.rotation_euler.x=.25
    oval('Thorax',(0,0,0),(.158,.094,.094),umber,p)
    oval('Abdomen',(-.265,0,-.026),(.288,.081,.081) if fly else (.3,.048,.047),honey if fly else umber,p)
    oval('Head',(.137,0,.033),(.093,.096,.084),umber,p)
    if fly:
        for i in range(3):
            oval('Stripe',(-.152-i*.113,0,-.023),(.043,.087,.087),umber,p)
        p.scale=(1.29,)*3
    for s in (-1,1):
        oval('Eye',(.17,s*.071,.051),(.052,.049,.054) if fly else (.037,)*3,black,p,n=12)
        if not fly:
            tube('Antenna',[(.18,s*.036,.06),(.32,s*.09,.19),(.476,s*.175,.26,1.45)],.009,umber,p)
        for j in range(3):
            x=.133-.113*j
            tube('Leg',[(x,0,0),(x*.8,.093*s,-.097),(2*x-.024,.17*s,-.205,.38)],.009,umber,p)
        base=add('Hinge',None,(.013,s*.04,.052),p)
        base.rotation_euler.x=s*(-.39+1.83*col/7)
        if fly:
            film=oval('Wing',(-.21,s*.256,.012),(.12,.376,.012),glass,base,n=12)
            film.rotation_euler.z=s*.62
        else:
            wing(base,s,True,warm)
            wing(base,s,False,warm)

for row in range(5):
    for col in range(8):pose(row,col)
if not draft:save(job)
render(job)
