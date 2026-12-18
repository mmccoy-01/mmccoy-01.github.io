"""Transparent landscape and foreground olive sprays for the two surveyed views.
Coordinates in reference pixels, positive screen Y down, depth away from viewer.
"""
from studio import *
from math import sin, cos, pi, tau
from random import Random
rng = Random(1658)
rand = rng.uniform
tall = job == 'grove-tall'
W,H = (600,450) if tall else (1400,408)
density = 1 if draft else (4 if tall else 2)
scene.render.resolution_x = W*density
scene.render.resolution_y = H*density
scene.cycles.samples = 4 if draft else 16
lens.type = 'ORTHO'
lens.ortho_scale = W*.01
cam.location = (0,-10,0)
light('Late light','SUN',(.67,1,.34),(0,0,0),(1,.61,.24),10.8,.048)
light('Bounced light','SUN',(-.5,-1,.72),(0,0,0),(.98,.70,.46),.56,.82)
sky.inputs[1].default_value=.33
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
leaves=[pigment('Olive leaf',c,.39,.42) for c in
       [(.065,.076,.012),(.092,.106,.022),(.15,.158,.045),(.205,.22,.126)]]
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

def spray(x,y,xx,yy,length,count):
    base=point(x,y,rand(-120,-70))
    delta=point(xx,yy,rand(-130,-75))-base
    a=math.atan2(yy-y,xx-x)
    arc=Vector((rand(-.09,.09),rand(-.16,.16),.061))
    def twig(t):return base+t*delta+sin(pi*t)*arc
    tube('Olive sprig',[(*twig(i/12),1-i/14) for i in range(13)],length*.00032,bark)
    for n in range(count):
        t=(n+rand(.18,.85))/count
        angle=a+(-1)**n*rand(.42,1.31)*(1-.31*t)
        radius=length*rand(.67,1.19)*(1-.17*t)
        leaf=Vector((cos(angle),rand(-.68,.68),-sin(angle)))*radius*.01
        width=radius*rand(.00078,.00125)
        twist=rand(-1.16,1.27)
        blade(twig(t),twig(t)+leaf,width,twist,rng.choice(leaves))
        tube('Midrib',[(*twig(t),1),(*(twig(t)+leaf*.76),.08)],width*.056,leaves[3])
        # Pairs turn independently, revealing the silver abaxial surface.
        if n%3==1:
            axis=Vector((cos(2*a-angle),rand(-.66,.66),-sin(2*a-angle)))*radius*.008
            blade(twig(t),twig(t)+axis,width*.9,-twist,rng.choice(leaves))

if tall:
    tips=[(58,34,90,167,31,16),(106,114,127,181,26,9),(292,0,345,92,40,12),
          (323,36,392,100,34,8),(410,89,430,158,19,11),(503,184,469,271,15,16),
          (504,184,536,242,12,12),(558,78,568,161,19,10),(260,214,283,259,10,8),
          (121,40,152,145,23,11),(242,-9,276,140,26,16),(528,174,476,246,16,12),
          (461,133,412,186,14,13),(575,230,557,286,17,9)]
else:
    tips=[(143,9,186,191,39,18),(394,9,431,135,44,14),(334,5,316,92,42,10),
          (579,-13,627,105,27,14),(1256,1,1190,173,20,17),(1240,4,1153,97,14,14),
          (1006,59,1008,126,15,10),(1350,-8,1392,83,25,11),(509,235,567,285,16,10),
          (1294,31,1185,160,20,16),(1020,37,973,139,15,14),(503,-8,540,117,32,10)]
for args0 in tips:spray(*args0)
# Smaller secondary shoots overlap on the sunlit side of the existing
# canopy. Keep the sky opening above the standard and the disc clear.
front=[(91,53,143,171,18,16),(114,118,77,204,16,16),
       (459,116,478,219,14,19),(552,40,524,169,22,21),
       (498,201,458,249,13,12),(183,64,202,147,16,13)] if tall else [
       (536,-17,605,75,31,18),(1240,16,1126,101,17,17),
       (1241,32,1179,157,15,21),(1342,19,1352,142,27,18)]
for twig in front:spray(*twig)

# The valley is registered relative to the bridge parapet in both views.
S=.61 if tall else 1
X,Y=(455,346) if tall else (1165,246)
def land(x,y,z):return point(X+S*x,Y+S*y,S*z)

# Three overlapping, eroded ridges behind the aqueduct. The direct sun
# lights their folds. Each successive ridge receives more aerial light.
def ridge(layer,level,centre):
    mat=material('Limestone ridge',(.34,.205,.107))
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Emission Color'].default_value=(1,.45,.165,1)
    shader.inputs['Emission Strength'].default_value=(.64,.405,.22)[layer]
    vs=[]
    faces=[]
    step=1.6
    stride=201
    for j in range(27):
        for i in range(stride):
            x=-219+i*step
            u=x+6*sin(.036*x+layer)+j*.53
            # Long talus slopes cut by progressively shorter gullies.
            crest=level+.158*abs(u-centre)+9*sin(u*.034+layer)+4*cos(.067*u-layer)
            fold=sum(5.3**(1-o*.52)*sin(u*.085*(2.47**o)+layer*3+.28*j) for o in range(5))
            y=crest+2.6*j+(.31+.61*sin(pi*j/26))*fold
            # Let the distant slopes disappear into the haze above the roofs.
            # An opaque backdrop behind the lower crowns leaves visible gaps.
            y=min(y,3+.026*abs(x))
            vs.append(land(x,y,685-126*layer-j*3+.5*fold))
            if i and j:
                n=j*stride+i
                faces.append((n-stride-1,n-stride,n,n-1))
    mesh('Foothills',vs,faces,mat,smooth=False)
for i,(level,centre) in enumerate([(-48,-89),(-32,54),(-16,-54)]):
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
for row in range(4):
    for i in range(43):
        x=-220+i*8+rand(-2,2)
        y=32+row*22+9*sin(x*.043+row)+7*cos(x*.027-row)
        r=rand(4,11)+row*2
        z=117-row*25+rand(-3,3)
        for j in range(6):
            crown(x+rand(-.7,.7)*r,y+rand(-.63,.63)*r,z+rand(-.54,.54)*r,
                  r*.72,r*.58,rng.choice(grove))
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
# Small outer shoots break up the sunward crown contours.
for j in range(2600):
    x=rand(-211,113)
    row=j%4
    y=32+row*22+9*sin(x*.043+row)+7*cos(x*.027-row)
    y+=rand(-10,7)
    size=rand(.65,2.9)
    z=99-row*25+rand(-4,5)
    crown(x,y,z,size,size*.69,rng.choice(grove))
    for n in range(3):
        blade(land(x,y,z),land(x+rand(-2,2),y-rand(.5,3),z-1),.0038*S,
              rand(-1,1),rng.choice(grove))
from planters import planters
planters(tall,point,part,pigment)
for m,(vertices,faces) in batches.items():
    mesh(m.name,vertices,faces,m,smooth=m not in stone and m!=tile)
if not draft:save(job)
render(job)
