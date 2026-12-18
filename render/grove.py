"""Transparent landscape and foreground olive sprays for the two surveyed views.
Coordinates in reference pixels, positive screen Y down, depth away from viewer.
"""
from studio import *
from math import sin, cos, pi, tau
from mathutils import noise as terrain
from random import Random
rng = Random(1658)
rand = rng.uniform
tall = job == 'grove-tall'
W,H = (600,450) if tall else (1400,408)
density = 1 if draft else (4 if tall else 2)
scene.render.resolution_x = W*density
scene.render.resolution_y = H*density
scene.cycles.samples = 6 if draft else 32
if scene.cycles.device=='GPU' and backend=='OPTIX':
    scene.cycles.denoiser='OPTIX'
    scene.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL'
scene.cycles.adaptive_threshold = .027
lens.type = 'ORTHO'
lens.ortho_scale = W*.01
cam.location = (0,-10,0)
light('Late light','SUN',(.67,1,.34),(0,0,0),(1,.61,.24),9.9,.081)
light('Bounced light','SUN',(-.5,-1,.72),(0,0,0),(.98,.70,.46),.56,.82)
light('Gap in the crowns','SUN',(-.66,-.32,.68),(0,0,0),(1,.80,.48),1.19,.46)
sky.inputs[1].default_value=.29
sky.inputs[0].default_value=(.57,.62,.62,1)
def point(x,y,z):
    return Vector(((x-W*.5)*.01,z*.01,(H*.5-y)*.01))

# Collect all the tiny separate leaves and stones per material before uploading.
batches={}
def part(mat,points,faces):
    vs,fs=batches.setdefault(mat,([],[]))
    j=len(vs)
    vs.extend(points)
    fs.extend(tuple(i+j for i in face) for face in faces)

def pigment(name,base,shine=.71,transmit=0):
    mat=material(name,base,shine)
    tree=mat.node_tree
    if transmit:
        diffuse=tree.nodes.get('Principled BSDF')
        thin=tree.nodes.new('ShaderNodeBsdfTranslucent')
        thin.inputs[0].default_value=(base[0]*1.55,base[1]*1.27,base[2]*.67,1)
        mix=tree.nodes.new('ShaderNodeMixShader')
        mix.inputs[0].default_value=transmit
        tree.links.new(diffuse.outputs[0],mix.inputs[1])
        tree.links.new(thin.outputs[0],mix.inputs[2])
        tree.links.new(mix.outputs[0],tree.nodes.get('Material Output').inputs[0])
    return mat

bark=pigment('Bark',(.061,.031,.008))
grove=[pigment('Broadleaf',c,.76,.22) for c in
       [(.076,.089,.022),(.114,.133,.035),(.19,.163,.049),(.21,.196,.087)]]
evergreen=[pigment('Cypress',c) for c in
       [(.041,.049,.009),(.058,.069,.026),(.07,.067,.018)]]
stone=[pigment('Silicate',c) for c in
       [(.47,.288,.151),(.6,.414,.235),(.537,.361,.217)]]
tile=pigment('Clay',(.32,.09,.036))

def blade(base,tip,r,twist,mat):
    axis=tip-base
    side=axis.normalized().cross(Vector((0,1,0))).normalized()
    normal=side.cross(axis).normalized()
    side=side*cos(twist)+normal*sin(twist)
    normal=side.cross(axis).normalized()
    vs=[]
    for t in (0,.11,.35,.56,.78,.93,1):
        spread=(.015+sin(t*pi)**.88)*r
        middle=base+axis*t+normal*(.32*sin(pi*t)-.44*t*t)*r
        for v in (-1,-.09,0,.09,1):
            vs.append(middle+side*spread*v+normal*spread*(.16*abs(v)+.35*t*v+(.046 if v==0 else 0)))
    part(mat,vs,[(i,i+1,i+6,i+5) for i in range(30) if i%5!=4])

from olives import olive_boughs
olive_boughs(tall,point,part,bark)

# The valley is registered relative to the bridge parapet in both views.
S=.61 if tall else 1
X,Y=(455,346) if tall else (1165,246)
def land(x,y,z):return point(X+S*x,Y+S*y,S*z)

# Three overlapping, eroded ridges behind the aqueduct. The direct sun
# lights their folds. Each successive ridge receives more aerial light.
def ridge(layer,level,centre):
    mat=material('Folded limestone',(.165,.145,.125),.93)
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Emission Color'].default_value=(1,.566,.306,1)
    shader.inputs['Emission Strength'].default_value=(.78,.425,.198)[layer]
    shader.inputs['Specular IOR Level'].default_value=.02
    # Every octave changes the direction of the strata and glancing light.
    # Erode thin gullies into the crest and let them fan out below the ridge.
    vs=[]
    faces=[]
    step=.46
    stride=756
    for j in range(82):
        for i in range(stride):
            x=-224+i*step
            u=x+5*sin(.036*x+layer)+j*.22
            crest=level+.146*abs(u-centre)+6.75*sin(u*.034+layer)+2.5*cos(.067*u-layer)
            # Keep the surface continuous along the slope. Distant
            # gullies fan out without cutting straight fissures into it.
            point3=Vector((u*.065,j*.025,13.37*layer+.34))
            warp=terrain.noise_vector(point3)*.27
            fold=terrain.fractal(point3+warp,.91,2.14,5)
            shelf=terrain.noise(point3*2.7+warp)
            y=crest+j*.92+fold*(3.6+2.8*sin(pi*j/81))+.75*shelf
            z=662-134*layer-j*1.48-1.25*fold
            vs.append(land(x,y,z))
            if i and j:
                n=j*stride+i
                faces.append((n-stride-1,n-stride,n,n-1))
    # Haze is included in the colour. Do not cast orthographic shadows
    # from the distant mountain model back over the nearer forest.
    ob=mesh('Foothills',vs,faces,mat,smooth=True)
    ob.visible_shadow=False
for i,(level,centre) in enumerate([(-42,-89),(-34,54),(-19,-54)]):
    ridge(i,level,centre)

def box(x,y,z,w,h,d,m):
    vs=[land(x+w*i,y+h*j,z+d*k) for k in (0,1) for j in (0,1) for i in (0,1)]
    part(m,vs,[(0,1,3,2),(6,7,5,4),(0,2,6,4),(1,5,7,3),(0,4,5,1),(2,3,7,6)])

def arch(x,y,r):
    # Wedge-shaped voussoirs plus solid spandrels.
    for i in range(15):
        vs=[]
        for depth in (183,188):
            for j in (i,i+1):
                a=j*pi/15
                vs.extend([land(x+r*cos(a),y-r*sin(a),depth),
                           land(x+(r+1.48)*cos(a),y-(r+1.48)*sin(a),depth)])
        part(rng.choice(stone),vs,[(0,1,3,2),(0,2,6,4),(1,5,7,3)])
        part(stone[0],[vs[1],vs[3],Vector((vs[3].x,vs[3].y,land(0,y-r-1.5,0).z)),
                      Vector((vs[1].x,vs[1].y,land(0,y-r-1.5,0).z))],[(0,1,2,3)])
for i in range(-15,12):
    x=i*15
    y=-.027*x
    box(x,y-1.9,182,15.1,2.7,7,stone[2])
    box(x,y-2,181.7,15.1,.48,7.4,stone[1])
    arch(x+7.5,y+7.5,6)
    for n in range(6):
        w=3+n*.16
        box(x-w/2,y+7.5+n*3.18,183,w,3.2,5,rng.choice(stone))
    box(x-2,y+7.3,182.6,4,.81,6,stone[1])

# Irregular lobed crowns, layered at different distances to catch grazing rays.
def crown(x,y,z,w,h,m):
    vs=[]
    for row in range(6):
        a=pi*(row/5-.5)
        for i in range(9):
            angle=i*tau/9+row*.42
            radius=w*rand(.71,1.23)*cos(a)
            vs.append(land(x+radius*sin(angle),y+h*sin(a)*rand(.92,1.08),z+radius*cos(angle)))
    part(m,vs,[(j*9+i,j*9+(i+1)%9,(j+1)*9+(i+1)%9,(j+1)*9+i) for j in range(5) for i in range(9)])

def tree(x,y,z,w,h,column=False):
    box(x-.05*w,y-h,z,.1*w,h,w*.1,bark)
    if column:
        crown(x,y-h*.56,z,w*.84,h*.44,evergreen[0])
        for i in range(52):
            t=rng.random()
            r=w*(.24+.76*sin(pi*(t*.71+.26))**1.4)
            a=i*2.4
            crown(x+cos(a)*r*.62,y-h*(.16+.82*t),z+sin(a)*r*.62,r*rand(.32,.63),h*rand(.032,.113),rng.choice(evergreen))
    else:
        for i in range(15):
            a=i*2.4
            r=rand(.1,.85)*w
            crown(x+cos(a)*r,y-h+r*.19+rand(-.09,.09)*w,z+sin(a)*r,w*.46,w*.32,rng.choice(grove))

for x,y,h in [(-189,41,74),(-163,46,64),(-147,55,71),(-129,62,84),(-10,52,36),(77,49,49)]:
    tree(x,y,138,h*.076,h,True)
for x,y in [(-174,35),(-88,54),(39,39)]:
    tree(x,y,144,14,22)
for x,y in [(-112,27),(-97,29),(-89,27),(12,31),(29,28)]:
    box(x,y,146,11,6.7,8,stone[1])
    box(x-.4,y-1.3,145,12,1.9,9,tile)
    for i in (2,5,8):box(x+i,y+2,145.7,.83,1.5,.25,bark)
# Start the distant trees with softer, smaller crowns and follow the
# hollows in the terrain. The tops on the nearest slope break the sky
# in little groups, with the roofline still visible through the gaps.
def ground(x,d):
    return 23+85*d+5*sin(.051*x+4*d)+7*cos(.075*x-3*d)+5.5*cos(.097*x+9*d)
for i in range(805):
    d=rand(0,1)
    x=rand(-215,95)
    y=ground(x,d)
    r=rand(2.4,6.1)*(1+1.05*d)
    z=143-d*114
    tone=rng.choice(grove)
    crown(x,y,z,r,r*.91,tone)
    for j in range(5):
        a=j*2.4
        dist=rand(.48,.99)*r
        width=r*rand(.29,.58)
        crown(x+dist*cos(a),y+dist*sin(a)*.91,z-.44*r,width,width*rand(.61,1.28),tone)
tree(70 if tall else 67,86,73,12.7,164,True)
# The terminal shoots follow the spire and break its backlit outline.
for i in range(255):
    t=rand(.03,.99)
    x=(70 if tall else 67)+rng.choice([-1,1])*rand(8,13)*(.20+.80*sin(pi*(t*.71+.26))**1.4)
    crown(x,86-164*(.16+.82*t),rand(57,73),rand(.33,1.45),rand(1,4),rng.choice(evergreen))
# Individual sunstruck fans emerge from shaded foliage, breaking the
# rounded clumps without introducing more moving layers in the browser.
for i in range(1050):
    t=rand(.08,1)
    x=(70 if tall else 67)+rand(-14,14)*(.17+.83*sin(pi*(t*.71+.26))**1.4)
    y=86-164*(.16+.82*t)
    z=rand(52,68)
    s=1 if x>68 else -1
    for j in range(3):
        blade(land(x,y,z),land(x+s*rand(.1,2.6),y-rand(1,5),z+rand(-1,1)),.0033*S,
              rand(-1,1),rng.choice(evergreen))
# Small sun-facing clumps around the tree line break the smooth outline
# of the larger crown meshes. Use flat leaf fans below pixel scale.
edge_rng=Random(231)
for i in range(5600):
    x=edge_rng.uniform(-203,93)
    d=edge_rng.random()**1.3
    y=ground(x,d)+edge_rng.uniform(-8,4)
    z=114-110*d
    radius=edge_rng.uniform(.43,1.56)*(1+.45*d)
    mat=edge_rng.choice(grove)
    for k in range(5):
        a=edge_rng.uniform(0,tau)
        p=land(x+radius*cos(a),y+radius*sin(a),z)
        t=Vector((cos(a),.28,sin(a)))*radius*.011*S
        u=Vector((-sin(a),-.17,cos(a)))*radius*.0045*S
        part(mat,[p-t,p+u,p+t,p-u],[(0,1,2,3)])
# The smallest twigs and sun-facing leaves are attached to the same
# slopes. Put them in irregular modules rather than a grid of trees.
for j in range(1710):
    x=rand(-210,94)
    d=rand(.012,1)
    y=ground(x,d)+rand(-8,6)
    size=rand(.46,2.16)*(1+.34*d)
    z=125-113*d
    crown(x,y,z,size,size*.88,rng.choice(grove))
    for n in range(4):
        blade(land(x,y,z),land(x+rand(-2.4,2.4),y-rand(.35,3.3),z-rand(.32,1.55)),
              .0036*S,rand(-1,1),rng.choice(grove))
from planters import planters
planters(tall,point,part,pigment)
for m,(vertices,faces) in batches.items():
    mesh(m.name,vertices,faces,m,smooth=m not in stone and m!=tile)
if not draft:save(job)
render(job)
