"""Surveyed screen anchors in the two courtyard compositions, in reference pixels.
The volumes, sun, relief detail, leaf shadows and interreflection are rendered in Cycles.
"""
from studio import *
from math import cos, sin, tau, pi, sqrt
import random
rng=random.Random(159)
mirror=job in ('mirror','mirror-tall')
tall=job in ('portrait','mirror-tall')
if tall:
    width,height,cut,focus,horizon=600,1266,470,1010,395
    # Shaft centres, foot and underside of entablature, shaft half-width.
    anchors=[(140,428,276,11),(201,427,263,11),(262,426,250,12),
             (334,424,235,12.7),(420,422,218,14),(530,420,198,16.5)]
else:
    width,height,cut,focus,horizon=1400,700,442,1490,349
    anchors=[(588,386,139,20),(687,385,119,22),(802,384,99,24),
             (932,382,76,26),(1096,379,46,28),(1293,376,9,33)]
factor=1 if draft else (5 if tall else 3)
scene.render.resolution_x=width*factor
scene.render.resolution_y=cut*factor
lens.sensor_fit='HORIZONTAL'
lens.lens=focus*36/width
lens.shift_y=(horizon-cut*.5)/width
scene.view_settings.exposure=.04
sky.inputs[0].default_value=(.56,.63,.69,1)
sky.inputs[1].default_value=.195

# World-space bedding continues around bevels without repeating between shafts.
quarry=add('Sedimentary beds',None)
def limestone(name,shade,damp=False):
    mat=material(name,(.64,.5,.37),.63)
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    sh=nodes.get('Principled BSDF')
    coords=nodes.new('ShaderNodeTexCoord')
    coords.object=quarry
    strata=nodes.new('ShaderNodeVectorMath')
    strata.operation='MULTIPLY'
    strata.inputs[1].default_value=(1,1,5.4)
    link(coords.outputs['Object'],strata.inputs[0])
    def texture(size,detail,bed=False):
        noise=nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=size
        noise.inputs['Detail'].default_value=detail
        noise.inputs['Roughness'].default_value=.72
        link(strata.outputs[0] if bed else coords.outputs['Object'],noise.inputs['Vector'])
        return noise.outputs['Fac']
    patina=texture(2.1,6)
    pores=texture(63,2)
    band=texture(3.1,5,True)
    ramp=nodes.new('ShaderNodeValToRGB')
    link(patina,ramp.inputs[0])
    stops=ramp.color_ramp.elements
    stops[0].position=.25
    stops[1].position=.72
    stops[0].color=(.26*shade,.17*shade,.104*shade,1)
    stops[1].color=(.86*shade,.764*shade,.6*shade,1)
    stops.new(.43).color=(.55*shade,.424*shade,.302*shade,1)
    def gradient(f,keys):
        node=nodes.new('ShaderNodeValToRGB')
        link(f,node.inputs[0])
        stops=node.color_ramp.elements
        stops.remove(stops[1])
        for i,(at,colour) in enumerate(keys):
            stop=stops.new(at) if i else stops[0]
            stop.position=at
            stop.color=(*colour,1)
        return node.outputs[0]
    def tint(a,b,weight):
        mix=nodes.new('ShaderNodeMixRGB')
        mix.blend_type='MULTIPLY'
        mix.inputs[0].default_value=weight
        link(a,mix.inputs[1])
        link(b,mix.inputs[2])
        return mix.outputs[0]
    veins=gradient(band,[(.26,(.32,.24,.18)),(.45,(.78,.68,.55)),
                         (.50,(1,.94,.83)),(.54,(.84,.75,.64)),(.68,(1,1,1))])
    pits=gradient(pores,[(.27,(.09,.058,.04)),(.397,(.62,.54,.49)),(.50,(1,1,1))])
    color=tint(tint(ramp.outputs[0],veins,.51),pits,.37)
    if damp:
        crust=gradient(texture(3.25,5),[(.35,(.042,.056,.024)),(.43,(.23,.27,.1)),
                   (.48,(.54,.47,.32)),(.57,(1,1,1))])
        color=tint(color,crust,.79)
        link(gradient(band,[(.32,(.18,)*3),(.66,(.58,)*3)]),sh.inputs['Roughness'])
    link(color,sh.inputs['Base Color'])
    bedding=nodes.new('ShaderNodeBump')
    bedding.inputs['Strength'].default_value=.44
    bedding.inputs['Distance'].default_value=.012
    link(band,bedding.inputs['Height'])
    bump=nodes.new('ShaderNodeBump')
    link(bedding.outputs[0],bump.inputs['Normal'])
    bump.inputs['Strength'].default_value=.31
    bump.inputs['Distance'].default_value=.006
    link(pits,bump.inputs['Height'])
    link(bump.outputs[0],sh.inputs['Normal'])
    return mat

stone=limestone('Honed travertine',1)
carved=limestone('Weathered relief',.78)
tread=limestone('Worn coping',.67,True)
wet=limestone('Water-darkened edge',.31,True)
brass=material('Oxidised gold leaf',(.51,.25,.055),.46,.67)
leaf=material('Canopy shadow',(.021,.038,.009))

def block(name,w,d,h,at,mat,parent,bevel=.008):
    ob=mesh(name,[(i*w/2,j*d/2,k*h/2) for k in (-1,1) for j in (-1,1) for i in (-1,1)],
       [(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)],mat,parent,False,at)
    if bevel:
        b=ob.modifiers.new('Rounded arrises','BEVEL')
        b.width=bevel
        b.segments=3
        b.harden_normals=True
    return ob

def duplicate(ob,parent,at,rotation=0):
    inst=ob.copy()
    scene.collection.objects.link(inst)
    inst.parent=parent
    inst.location=at
    inst.rotation_euler.z=rotation
    return inst

def rosette(parent,at,r,mat):
    # An eight-lobed carved sunburst on the frieze.
    verts=[]
    faces=[]
    for k in range(8):
        a=k*pi/4
        for j in range(7):
            v=(j+.05)/6.1
            for i in range(5):
                u=(i-2)/2
                t=a+u*.39*sin(pi*v)**.45
                verts.append((r*v*cos(t),-r*(.06+.31*sin(v*pi)**.55*(1-.77*u*u)),r*v*sin(t)))
                if i and j:
                    p=len(verts)-1
                    faces.append((p-6,p-1,p,p-5))
    mesh('Eight petal rosette',verts,faces,mat,parent,True,at)
    oval('Boss',(at[0],at[1]-.018,at[2]),(.016,.012,.016),brass,parent,12)

def acanthus(root,z,r,h,number):
    # Flared leaves with a recurved tip, serrated margins and a raised midrib.
    rings=[]
    for j in range(18):
        v=j/17
        reach=r+.154*v**3+.046*sin(pi*v)**5
        level=z+h*(v-.22*v**10)
        spread=pi/number*(.2+.85*sin(pi*v)**.6)*(.91+.09*cos(9*pi*v))
        row=[]
        for i in range(13):
            u=i/6-1
            a=u*spread
            rr=reach+.026*(1-abs(u))+.01*cos(4*pi*u)*sin(pi*v)
            row.append((rr*sin(a),-rr*cos(a),level-.024*u*u))
        rings.append(row)
    template=skin('Carved acanthus',rings,carved,root,False)
    for i in range(1,number): duplicate(template,root,(0,0,0),i*tau/number)

def column(root):
    block('Plinth',1.09,1.09,.132,(0,0,.066),carved,root,.012)
    lathe('Attic base',[(0,.122),(.49,.122),(.501,.14),(.5,.168),(.464,.176),(.483,.202),(.495,.22),(.467,.25),
          (.41,.265),(.388,.285),(.411,.315),(.447,.32),(.451,.346),(.432,.366),(.373,.374),(.357,.421),(.346,.46),(0,.46)],stone,root)
    lathe('Shaft · 24 flutes',[(.35,.385),(.351,.423),(.348,.46,.014),(.347,.49,.024),
          (.345,.64,.025),(.342,1.48,.025),(.324,2.59,.024),(.302,3.83,.024),
          (.301,3.97,.021),(.304,4.01,.009),(.315,4.045)],stone,root,288,24)
    lathe('Neck and bell',[(.314,3.988),(.32,4.012),(.354,4.032),(.354,4.06),(.316,4.07),
          (.321,4.19),(.358,4.33),(.435,4.46),(.46,4.48),(.455,4.51),(.44,4.55),(0,4.55)],carved,root)
    lathe('Inlaid collar',[(.323,4.064),(.326,4.075),(.323,4.09)],brass,root)
    acanthus(root,4.07,.316,.31,12)
    acanthus(root,4.24,.35,.29,16)
    for k in range(4):
        side=add('Capital face',None,parent=root)
        side.rotation_euler.z=k*pi/2
        for s in (-1,1):
            spiral=[]
            for i in range(56):
                a=i/55*3.8*pi
                r=.122*math.exp(-.17*a)
                spiral.append((s*(.391+r*cos(a+pi)),-.447,4.42+r*sin(a+pi),1-.036*a))
            tube('Volute',spiral,.032,stone,side)
        rosette(side,(0,-.475,4.445),.086,stone)
    block('Abacus',1.046,1.046,.078,(0,0,4.54),carved,root)
    block('Abacus fillet',1.105,1.105,.046,(0,0,4.595),stone,root)

# Model front-to-back depth by similar triangles. Keep the shafts vertical.
tops=[]
for i,(x,base,top,r) in enumerate(anchors):
    depth=focus*4.61/(base-top)
    size=r*depth/focus/.307
    root=add('Order %02d'%i,None,((x-width/2)*depth/focus,depth,(horizon-base)*depth/focus))
    root.scale=(size,size,1)
    column(root)
    if mirror:
        # The highest tread hides the foundation from the first camera.
        block('Substructure',1.13,1.13,.31,(0,0,-.154),tread,root,.012)
    tops.append(Vector(root.location)+Vector((0,0,4.615)))

def beam(a,b):
    mid=(a+b)*.5
    root=add('Entablature',None,mid)
    root.rotation_euler=(b-a).to_track_quat('X','Z').to_euler()
    w=(b-a).length
    for z,h,d,mat in [(0,.06,1.18,stone),(.06,.066,1.07,carved),(.126,.034,1.14,stone),
             (.16,.19,1.02,carved),(.35,.035,1.11,stone),(.385,.025,1.12,brass),
             (.41,.084,1.04,carved),(.494,.048,1.2,stone),(.542,.079,1.32,stone),(.621,.035,1.4,carved)]:
        block('Cornice',w+.01,d,h,(0,0,z+h*.5),mat,root,.005)
    n=round(w/.147)
    dentil=block('Dentil',w/n*.68,.1,.08,(-w/2+w/n/2,-.56,.45),stone,root,.004)
    for i in range(1,n): duplicate(dentil,root,(-w/2+(i+.5)*w/n,-.56,.45))
    for i in range(4):
        x=-w/2+(i+.5)*w/4
        rosette(root,(x,-.514,.25),.088,stone)
        for direction in (-1,1):
            vine=[]
            for j in range(33):
                t=j/32
                vine.append((x+direction*(.094+t*(w/8-.094)),-.518,.248-.059*sin(2*pi*t),1-.28*t))
            tube('Rinceau',vine,.014,stone,root)

for a,b in zip(tops,tops[1:]): beam(a,b)
beam(tops[0]+(tops[0]-tops[1])*.83,tops[0])
beam(tops[-1],tops[-1]+(tops[-1]-tops[-2])*1.37)

# The steps recede towards a different vanishing point in each composition.
# Construct blocks from surveyed front edges. Recess the back of the highest
# course so the front corners of the plinths cut into the tread naturally.
def project(x,y,d):
    return ((x-width/2)*d/focus,d,(horizon-y)*d/focus)

# (riser front depth, projected nosing at centre, slope, rise, tread depth)
courses=([(18.7,426,-.014,12.5,2.8),(18.2,435,.003,13,.5),
              (17.7,445,.009,11,.5),(17.2,452,.013,10,.5)] if tall else
             [(20,384,-.012,26,3.7),(19.45,399,.009,21,.55),
              (18.9,416,.011,19,.55),(18.35,431,.011,11,.55)])
def stairs():
    for row,(depth,y,fall,rise,run) in enumerate(courses):
        x=(96 if tall else 450)-row*(6 if tall else 12)
        while x<width+5:
            end=x+rng.uniform(.84,1.53)*focus/depth
            start=x+.38
            x=end
            drift=rng.uniform(-.35,.35)
            pts=[]
            for h in (rise+1,0):
                for d in (depth,depth+run):
                    for u in (start,end):
                        v=y+fall*(u-width*.5)+drift+h
                        pts.append(project(u,horizon+(v-horizon)*depth/d,d))
            ob=mesh('Travertine block',pts,
                [(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)],
                wet if row==3 else tread,smooth=False)
            bevel=ob.modifiers.new('Worn nosing','BEVEL')
            bevel.width=rng.uniform(.013,.026)
            bevel.segments=4
            bevel.harden_normals=True
stairs()

# Moss follows protected joints and the underside of the wet nosings.
# Short shoots break the silhouette without making a continuous green band.
def colonise():
    moss=random.Random(420)
    tones=[material('Moss in shade',(.026,.038,.009),.86),
           material('New growth',(.083,.091,.017),.78)]
    patches=[([],[]) for _ in tones]
    for row,(depth,y,fall,_,_) in enumerate(courses[1:]):
        for _ in range(12+row*8):
            x=moss.uniform(.27,.99)*width
            length=moss.uniform(.07,.48)*focus/depth
            for _ in range(37):
                u=x+moss.gauss(0,.31)*length
                v=y+fall*(u-width*.5)+moss.uniform(-.7,.45)
                origin=Vector(project(u,v,depth-.003))
                size=moss.uniform(.002,.012)*(1+.29*row)
                vs,fs=patches[int(moss.random()<.23)]
                for _ in range(4):
                    n=len(vs)
                    a=moss.random()*tau
                    dx=Vector((cos(a),sin(a),0))*size
                    tip=origin+dx+Vector((0,-.003,moss.uniform(.35,1.7)*size))
                    vs.extend((origin-dx*.65,origin+Vector((dx.y,-dx.x,0)),tip,
                               origin+Vector((-dx.y,dx.x,0))))
                    fs.extend(((n,n+1,n+2),(n+2,n+3,n)))
    for mat,(vs,fs) in zip(tones,patches):
        mesh('Cushions',vs,fs,mat,smooth=False)
colonise()

# Illumination outside the frame. The canopy casts real penumbras on stone.
sun=Vector((.84,.77,.32)).normalized()
light('Late sun','SUN',sun,(0,0,0),(1,.55,.21),14.4,.045)
light('Pool bounce','AREA',(2,12,-2),(0,18,2),(.78,.73,.55),138,8)
light('West terrace','AREA',(11,6,6),(0,16,2),(1,.74,.49),298,7)
for pt in tops:
    for _ in range(6):
        centre=pt+sun*2.8+Vector((rng.uniform(-1,1),rng.uniform(-.55,.55),rng.uniform(-3.9,.8)))
        for _ in range(6):
            offset=Vector((rng.gauss(0,.17),rng.gauss(0,.18),rng.gauss(0,.13)))
            ob=oval('Shadow leaf',centre+offset,(.17,.029,.054),leaf,n=8)
            ob.rotation_euler=(rng.random(),rng.random()*tau,rng.random()*pi)
            ob.visible_camera=False
            ob.visible_diffuse=False

# Secondary sunlight returned from the side of the peristyle. Project a
# bank of olive branches across this light only. A finite disc makes the
# leaves nearest the columns cast the sharpest shadows.
side=Vector((.94,-.55,.38)).normalized()
light('East court','SUN',side,(0,0,0),(1,.61,.29),1.27,.063)
shade=random.Random(471)
vertices=[]
faces=[]
for pt in tops:
    for _ in range(22):
        origin=pt+side*shade.uniform(1.1,2.7)+Vector((
            shade.uniform(-.71,.65),-.13,shade.uniform(-4.75,.89)))
        stem=Vector((shade.uniform(-.51,.51),0,shade.uniform(-.59,.14)))
        for j in range(13):
            p=origin+stem*(j/13)
            direction=Vector((.34,(-1)**j*shade.uniform(.51,1),shade.uniform(-1,.51)))
            tip=direction*shade.uniform(.093,.224)
            blade=tip.cross(side).normalized()*shade.uniform(.024,.061)
            n=len(vertices)
            vertices.extend((p,p+tip*.45+blade,p+tip,p+tip*.55-blade))
            faces.append((n,n+1,n+2,n+3))
veil=mesh('Olive penumbra',vertices,faces,leaf,smooth=False)
veil.visible_camera=veil.visible_glossy=veil.visible_diffuse=False
if mirror:
    # A reflected view sees the underside of the cornice and the fronts
    # of the risers. Move the eye through the water plane by twice its
    # height and keep the real lens and geometry. Only bake the angular
    # range that a wave can see. The shader inverts Y when sampling.
    end,span,rim=(.73,.4,.365) if tall else (1.08,.52,.618)
    cam.location.z=-2*(rim*height-horizon)*courses[-1][0]/focus
    cut=round(span*height)
    lens.shift_y=(end*height-horizon-cut*.5)/width
    factor=1 if draft else (2 if tall else 1)
    scene.render.resolution_x=width*factor
    scene.render.resolution_y=cut*factor
    scene.cycles.samples=6 if draft else 18
elif not draft:
    save(job)
render(job)