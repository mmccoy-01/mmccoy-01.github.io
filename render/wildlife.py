"""Columba livia, in 64 rig poses. Body space is +X forward, Z up.
Each tile has the same sternum registration point. The flight tiles use
a wider field of view to accommodate the extended primaries.
"""
from studio import *
from math import sin, cos, pi, tau

study = job == 'study'
side = 2 if study else 8
tile = (320 if draft else 800) if study else (96 if draft else 240)
scene.render.resolution_x=scene.render.resolution_y=side*tile
cam.location=(0,-12,0)
lens.type='ORTHO'
lens.ortho_scale=1.2*side
sky.inputs[1].default_value=.92
light('Sunset','SUN',(1.7,2,1.1),(0,0,0),(1,.61,.28),6.5,.115)
light('Arcade','SUN',(-.7,-1,1.3),(0,0,0),(1,.87,.73),1.31,.75)

slate=material('Mantle',(.082,.104,.132))
chest=material('Pale blue grey',(.236,.25,.275))
throat=material('Hackles',(.044,.066,.062),.44,.27)
gloss=throat.node_tree.nodes.get('Principled BSDF')
gloss.inputs['Thin Film IOR'].default_value=1.42
gloss.inputs['Thin Film Thickness'].default_value=375
tips=material('Smoke',(.064,.067,.078))
bars=material('Wing bars',(.025,.023,.028))
feet=material('Tarsus',(.39,.094,.069))
horn=material('Horn',(.036,.029,.025),.3)
cere=material('Cere',(.64,.603,.53))
iris=material('Amber iris',(.54,.168,.024),.27)
eye=material('Cornea',(.004,.003,.003),.11)
plume=[material('Coverts %d'%i,(.235+.027*i,.266+.027*i,.299+.027*i)) for i in range(5)]
for mat in [slate,chest,throat,tips,bars]+plume:
    mat.node_tree.nodes.get('Principled BSDF').inputs['Sheen Weight'].default_value=.13

    tree=mat.node_tree
    shader=tree.nodes.get('Principled BSDF')
    link=tree.links.new
    noise=tree.nodes.new('ShaderNodeTexNoise')
    coord=tree.nodes.new('ShaderNodeTexCoord')
    mul=tree.nodes.new('ShaderNodeVectorMath')
    mul.operation='MULTIPLY'
    mul.inputs[1].default_value=(1,2,3.7)
    link(coord.outputs['Object'],mul.inputs[0])
    link(mul.outputs[0],noise.inputs[0])
    noise.inputs['Scale'].default_value=66
    noise.inputs['Detail'].default_value=3
    ramp=tree.nodes.new('ShaderNodeValToRGB')
    for stop,k in zip(ramp.color_ramp.elements,(.45,1.48)):
        stop.color=(*(v*k for v in shader.inputs[0].default_value[:3]),1)
    link(noise.outputs[0],ramp.inputs[0])
    link(ramp.outputs[0],shader.inputs[0])
    bump=tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.33
    bump.inputs['Distance'].default_value=.0018
    link(noise.outputs[0],bump.inputs['Height'])
    link(bump.outputs[0],shader.inputs['Normal'])

def body(root,name,rows,mat):
    # Cross sections through the keel and the rump.
    rings=[]
    for x,y,z,ry,rz in rows:
        rings.append([(x,y+ry*cos(a*tau/28),z+rz*sin(a*tau/28)) for a in range(28)])
    return skin(name,rings,mat,root)

def feather(root,name,a,b,width,normal,mat,camber=.008):
    # Asymmetric vanes folded along the rachis.
    axis=Vector(b)-Vector(a)
    chord=axis.cross(Vector(normal)).normalized()
    up=chord.cross(axis).normalized()
    rings=[]
    for v in (0,.15,.38,.61,.82,.926,.98,1):
        w=width*(.055+.945*sin(pi*v)**.42)
        p=Vector(a)+axis*v+up*camber*sin(pi*v)
        rings.append([p+chord*w*(u+.16)+up*(.004*(1-abs(u))-.004*u*u)
                      for u in (-1,-.56,0,.49,1)])
    skin(name,rings,mat,root,False)

def wing(root,sign,stroke,extended):
    s=sign
    if not extended:
        shield=[]
        for x,y,z,w,h in [(-.438,.057,-.074,.002,.003),(-.36,.086,-.049,.018,.027),
            (-.261,.103,-.019,.03,.056),(-.174,.111,.003,.042,.079),
            (-.082,.119,.011,.049,.108),(.017,.122,.022,.05,.116),
            (.093,.113,.045,.043,.081),(.135,.104,.053,.006,.009)]:
            shield.append((x,s*y,z,w,h))
        body(root,'Folded wing',shield,plume[1])
        for i in range(8):
            feather(root,'Folded primary',(-.13,s*.129,.029-i*.008),
             (-.476+.016*i,s*(.066+i*.005),-.066-.004*i),.023,(0,s,.3),tips)
        for row in range(4):
            for i in range(8):
                u=i/7
                x=.072-row*.07-.062*u
                y=.176-.001*row-.004*row*row-.041*(2*u-1)**2
                z=.11-.135*u
                feather(root,'Scapular',(x,s*y,z-.006*row),
                  (x-.135+.026*u,s*(y-.011),z-.04-.005*row),.021,
                  (0,s,.34-.79*u),plume[(row+i*7)%5])
        for i in range(2):
            line=[]
            for j in range(13):
                f=j/12
                line.append((-.145-.073*i+.086*f-.025*sin(pi*f),
                  s*(.178-i*.013-.047*(2*f-1)**2),.086-.021*i-.154*f,.18+.9*sin(pi*f)**.55))
            tube('Double bar',line,.009,bars,root)
        return
    # Humerus abducts on the power stroke, wrist flexes on recovery.
    phase=stroke
    flex=max(0,-sin(phase))
    arm=add('Shoulder',None,(.077,.082*s,.063),root)
    arm.rotation_euler.x=s*(1.13*cos(phase)+.11)
    wrist=add('Carpus',None,(.045,s*(.374-.076*flex),.02),arm)
    wrist.rotation_euler.x=-s*(.21+.48*flex)*sin(phase)
    wrist.rotation_euler.z=s*(.29+.43*flex)
    oval('Arm',(-.063,.171*s,.005),(.131,.233,.054),plume[1],arm,16)
    for i in range(11):
        t=i/10
        y=.03+.33*t
        feather(arm,'Secondary',(.033,s*y,.02),(-.358+.092*t,s*(y+.116*t),-.042),
                .053,(0,0,1),tips,.03)
        feather(arm,'Greater coverts',(.042,s*y,.038),(-.248+.061*t,s*(y+.079*t),-.004),
                .049,(0,0,1),plume[i%5],.022)
    for i in range(10):
        t=i/9
        end=Vector((-.337+.398*t,s*(.183+.42*t-.051*t**7),-.055-.09*sin(phase)))
        feather(wrist,'Primary',(-.1+.129*t,0,.006),end,.049-.021*t,(0,0,1),tips,.028)
        feather(wrist,'Primary covert',(-.093+.12*t,-.036*s,.036),end*.56+Vector((0,0,.019)),
                .042,(0,0,1),plume[i%5],.023)

def pose(frame,index):
    flight=frame>=48
    walk=tau*frame/12 if frame<12 else 0
    turn=min(1,(frame-11)/8) if 12<=frame<20 else 0
    peck=(frame-19)/8 if 20<=frame<28 else 0
    preen=(frame-27)/8 if 28<=frame<36 else 0
    scan=(frame-35)/8 if 36<=frame<44 else 0
    crouch=(frame-43)/4 if 44<=frame<48 else 0
    stroke=tau*(frame-48)/16 if flight else 0
    x=(index%side-(side-1)*.5)*1.2
    z=((side-1)*.5-index//side)*1.2
    root=add('Pose %02d'%frame,None,(x,0,z))
    root.scale=(.493,)*3 if flight else (1,)*3
    root.rotation_euler.z=.49 if flight else -pi*.5*turn
    root.rotation_euler.y=-.1 if flight else .23*peck+.08*crouch
    root.rotation_euler.x=.12 if flight else .038*sin(walk)
    root.location.z-=.057*crouch+.024*peck
    body(root,'Keel',[(-.37,0,-.025,.007,.007),(-.29,0,-.013,.068,.058),
       (-.22,0,-.004,.092,.084),(-.133,0,-.003,.125,.119),
       (-.028,0,-.01,.148,.152),(.052,0,-.01,.152,.166),(.123,0,.005,.149,.164),
       (.187,0,.041,.128,.14),(.231,0,.076,.098,.101),
       (.258,0,.093,.059,.063),(.272,0,.107,.003,.004)],chest)
    for i in range(12):
        d=(i-5.5)/5.5
        fan=.195 if flight else .071
        end=Vector((-.556+.049*d*d,d*fan,-.047 if flight else -.10+.019*d*d))
        base=Vector((-.218,d*.05,-.005))
        feather(root,'Rectrix',base,end,.038,(0,0,1),tips)
        feather(root,'Subterminal band',base.lerp(end,.69)+Vector((0,0,.008)),
                end.lerp(base,.061)+Vector((0,0,.008)),.032,(0,0,1),bars,.001)
    neck=add('Cervical',None,(.122+.025*sin(2*walk),0,.066),root)
    neck.rotation_euler.y=1.06 if flight else 1.52*peck+.32*crouch+.072*sin(walk*2)
    neck.rotation_euler.z=-2.23*preen-.83*scan
    rings=[]
    for z,cx,r in [(-.057,0,.12),(.018,.016,.129),(.076,.035,.119),
       (.122,.051,.102),(.176,.068,.084),(.228,.076,.072),(.267,.082,.046)]:
        rings.append([(cx+r*cos(i*tau/28),r*.89*sin(i*tau/28),z) for i in range(28)])
    skin('Neck',rings,throat,neck)
    for row in range(2):
        for j in range(26):
            a=(j+.5*row)*tau/26
            radial=Vector((cos(a),.90*sin(a),0))
            base=Vector((.046,0,.149-.057*row))+.098*radial
            end=Vector((.019,0,.042-.037*row+.012*cos(7*a)))+(.128+.004*row)*radial
            feather(neck,'Hackle',base,end,.021,radial,
                    (slate if row else throat),.003)
    head=add('Skull',None,(.085,0,.245),neck)
    head.rotation_euler.y=-.92 if flight else .35*peck+.42*preen-.14*scan
    head.rotation_euler.z=-.49*preen
    head.rotation_euler.x=-.26*scan
    oval('Crown',(0,0,0),(.099,.085,.096),slate,head,28)
    body(head,'Bill',[(.062,0,-.018,.039,.032),(.105,0,-.022,.029,.025),
          (.157,0,-.039,.016,.013),(.177,0,-.055,.002,.003)],horn)
    for s in (-1,1):
        oval('Cere',(.103,.014*s,-.004),(.025,.018,.015),cere,head,12)
        oval('Orbital',(.037,.074*s,.012),(.024,.011,.023),tips,head,16)
        oval('Iris',(.038,.081*s,.012),(.017,.007,.017),iris,head,16)
        oval('Pupil',(.039,.086*s,.012),(.011,.004,.011),eye,head,16)
        wing(root,s,stroke,flight)
        leg=add('Hock',None,(-.012,s*.056,-.101),root)
        if flight:leg.rotation_euler.y=1.22
        stride=s*.142*sin(walk) if walk else .038*s
        height=.056*max(0,s*cos(walk)) if walk else 0
        foot=-.184+height+.057*crouch+.024*peck+stride*.23*peck
        oval('Thigh',(0,0,-.022),(.057,.045,.068),chest,leg,14)
        tube('Leg',[(0,0,0),(-.046+.45*stride,0,-.094+.45*height),
                    (stride,0,foot)],.012,feet,leg)
        for j in (-1,0,1,2):
            dx=-.052 if j==2 else .087-.023*abs(j)
            dy=0 if j==2 else .04*j
            tube('Digit',[(stride,0,foot),(stride+dx*.5,dy*.55,foot+.004),
              (stride+dx,dy,foot,.49),(stride+dx*1.1,dy,foot-.004,.04)],.006,feet,leg)

for n,f in enumerate([0,18,27,51] if study else range(64)):
    pose(f,n)
if not draft:save(job)
render(job)
