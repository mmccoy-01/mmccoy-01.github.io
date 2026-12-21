"""Columba livia, in 81 rig poses. Body space is +X forward, Z up.
Each tile has the same sternum registration point. The flight tiles use
a wider field of view to accommodate the extended primaries.
"""
from studio import *
from math import sin, cos, pi, tau

study = job == 'study'
side = 2 if study else 9
tile = (320 if draft else 800) if study else (96 if draft else 224)
scene.render.resolution_x=scene.render.resolution_y=side*tile
cam.location=(0,-12,0)
lens.type='ORTHO'
lens.ortho_scale=1.2*side
sky.inputs[1].default_value=.4
sky.inputs[0].default_value=(.68,.68,.77,1)
# Low skylight and the reflected amber of the treads, across the entire sheet.
light('Steps','SUN',(-.3,-.6,-1),(0,0,0),(1,.55,.19),1.43,.86)
light('Sunset','SUN',(.66,2,1.3),(0,0,0),(1,.61,.23),15,.11)
light('Arcade','SUN',(-.7,-1,1.3),(0,0,0),(1,.81,.68),.69,.82)

slate=material('Mantle',(.082,.104,.132))
chest=material('Pale blue grey',(.236,.25,.275))
throat=material('Hackles',(.028,.063,.055),.44,.27)
gloss=throat.node_tree.nodes.get('Principled BSDF')
gloss.inputs['Thin Film IOR'].default_value=1.42
gloss.inputs['Thin Film Thickness'].default_value=414
tips=material('Smoke',(.064,.067,.078))
bars=material('Wing bars',(.025,.023,.028))
feet=material('Tarsus',(.39,.094,.069))
horn=material('Horn',(.036,.029,.025),.3)
cere=material('Cere',(.64,.603,.53))
iris=material('Amber iris',(.37,.096,.018),.27)
eye=material('Cornea',(.004,.003,.003),.11)
nape=material('Nape',(.049,.047,.067),.43,.15)
pearl=material('Pale edging',(.32,.34,.365))
plume=[material('Coverts %d'%i,(.235+.027*i,.266+.027*i,.299+.027*i)) for i in range(5)]
for mat in [slate,chest,throat,tips,bars,nape,pearl]+plume:
    mat.node_tree.nodes.get('Principled BSDF').inputs['Sheen Weight'].default_value=.083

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
    for stop,k in zip(ramp.color_ramp.elements,(.30,1.65)):
        stop.color=(*(v*k for v in shader.inputs[0].default_value[:3]),1)
    link(noise.outputs[0],ramp.inputs[0])
    link(ramp.outputs[0],shader.inputs[0])
    bump=tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.25
    bump.inputs['Distance'].default_value=.0018
    link(noise.outputs[0],bump.inputs['Height'])
    link(bump.outputs[0],shader.inputs['Normal'])

def body(root,name,rows,mat):
    # Cross sections through the keel and the rump.
    rings=[]
    for x,y,z,ry,rz in rows:
        rings.append([(x,y+ry*cos(a*tau/28),z+rz*sin(a*tau/28)) for a in range(28)])
    ob=skin(name,rings,mat,root)
    if name in ('Crown','Keel','Bill'):
        smooth=ob.modifiers.new('Contour','SUBSURF')
        smooth.render_levels=1
    return ob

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

def wing(root,sign,stroke,spread):
    s=sign
    if spread==0:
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
                if row<2:
                    # The exposed edges of the upper coverts pick up sky light.
                    feather(root,'Scallop',(x-.066,s*(y+.004),z-.023),
                       (x-.124+.022*u,s*(y-.008),z-.036-.005*row),.012,
                       (0,s,.34-.79*u),pearl,.002)
        for i in range(2):
            # Dark subterminal markings follow the overlapping coverts.
            # Vary the outer edge of each feather along both wing bars.
            for j in range(10):
                f=j/9
                x=-.145-.073*i+.086*f-.025*sin(pi*f)
                y=.178-i*.013-.047*(2*f-1)**2
                z=.086-.021*i-.154*f
                reach=.009+.023*sin(pi*f)**.48
                feather(root,'Bar',(x+.017,s*y,z+.009),
                        (x-reach,s*(y+.002),z-.012-.004*sin(j*2.5)),.012,
                        (0,s,.44-.77*f),bars,.003)
        return
    # Humerus abducts on the power stroke, wrist flexes on recovery.
    phase=stroke
    flex=max(0,-sin(phase))
    arm=add('Shoulder',None,(.077,.082*s,.063),root)
    arm.rotation_euler.x=s*(1.13*cos(phase)+.11)*spread
    arm.rotation_euler.z=s*.86*(1-spread)
    arm.scale.y=.56+.44*spread
    wrist=add('Carpus',None,(.045,s*(.374-.076*flex),.02),arm)
    wrist.rotation_euler.x=-s*(.21+.57*flex)*sin(phase)*spread
    wrist.rotation_euler.z=s*(.29+.43*flex+.67*(1-spread))
    wrist.scale.y=.55+.45*spread
    oval('Arm',(-.063,.171*s,.005),(.131,.233,.054),plume[1],arm,16)
    for i in range(11):
        t=i/10
        y=.03+.33*t
        feather(arm,'Secondary',(.033,s*y,.02),(-.358+.092*t,s*(y+.116*t),-.042),
                .053,(0,0,1),tips,.03)
        feather(arm,'Greater coverts',(.042,s*y,.038),(-.248+.061*t,s*(y+.079*t),-.004),
                .049,(0,0,1),plume[i%5],.022)
        feather(arm,'Underwing',(.035,s*y,-.029),(-.22+.06*t,s*(y+.042),-.062),
                .054,(0,0,-1),plume[(i+2)%5],.025)
    for i in range(10):
        t=i/9
        end=Vector((-.337+.398*t,s*(.183+.42*t-.051*t**7),-.055-.09*sin(phase)))
        feather(wrist,'Primary',(-.1+.129*t,0,.006),end,.049-.021*t,(0,0,1),tips,.028)
        feather(wrist,'Primary covert',(-.093+.12*t,-.036*s,.036),end*.56+Vector((0,0,.019)),
                .042,(0,0,1),plume[i%5],.023)

def pose(frame,index):
    # 0 rest, 1–12 step pair, 13–44 gestures, 45–48 compression,
    # 49–64 wing cycle, 65–72 unfurl, 73–80 flare and settle.
    flight=frame>=49
    walking=1<=frame<=12
    walk=tau*(frame-1)/12 if walking else 0
    launch=65<=frame<=72
    landing=frame>=73
    spread=(frame-64)/9 if launch else (81-frame)/9 if landing else float(flight)
    # Keep the roots of the remiges folded against the scapulae until lift.
    opening=spread*spread*(3-2*spread)
    flare=sin(pi*spread) if landing else 0
    tile_id=frame
    frame-=1
    turn=min(1,(frame-11)/8) if 12<=frame<20 else 0
    peck=(frame-19)/8 if 20<=frame<28 else 0
    preen=(frame-27)/8 if 28<=frame<36 else 0
    scan=(frame-35)/8 if 36<=frame<44 else 0
    crouch=(frame-43)/4 if 44<=frame<48 else 0
    if launch or landing: crouch=1-opening
    stroke=tau*(frame-48)/16 if 48<=frame<64 else 0
    x=(index%side-(side-1)*.5)*1.2
    z=((side-1)*.5-index//side)*1.2
    root=add('Pose %02d'%tile_id,None,(x,0,z))
    root.scale=(.493,)*3 if flight else (1,)*3
    root.rotation_euler.z=.49*opening-pi*.5*turn
    root.rotation_euler.y=-.10*opening-.27*flare+.26*peck+.09*crouch
    root.rotation_euler.x=.12*opening+.026*sin(walk)
    root.location.z-=(.057*crouch+.027*peck)*root.scale.z
    body(root,'Keel',[(-.37,0,-.025,.007,.007),(-.29,0,-.013,.068,.058),
       (-.22,0,-.004,.092,.084),(-.133,0,-.003,.125,.119),
       (-.028,0,-.01,.148,.152),(.052,0,-.01,.152,.166),(.123,0,.005,.149,.164),
       (.187,0,.041,.128,.14),(.231,0,.076,.098,.101),
       (.258,0,.093,.059,.063),(.272,0,.107,.003,.004)],chest)
    for i in range(12):
        d=(i-5.5)/5.5
        fan=.071+.124*opening+.126*flare
        end=Vector((-.556+.049*d*d,d*fan,-.10+.019*d*d+.053*opening-.08*flare))
        base=Vector((-.218,d*.05,-.005))
        feather(root,'Rectrix',base,end,.038,(0,0,1),tips)
        feather(root,'Subterminal band',base.lerp(end,.69)+Vector((0,0,.008)),
                end.lerp(base,.061)+Vector((0,0,.008)),.032,(0,0,1),bars,.001)
    neck=add('Cervical',None,(.122-.029*sin(2*walk),0,.066-.046*peck),root)
    neck.rotation_euler.y=1.06*opening+1.39*peck+.32*crouch-.095*sin(walk*2)
    neck.rotation_euler.z=-2.23*preen-.83*scan
    rings=[]
    for z,cx,r in [(-.057,0,.12),(.018,.016,.129),(.076,.035,.119),
       (.122,.051,.102),(.176,.068,.084),(.228,.076,.072),(.267,.082,.046)]:
        rings.append([(cx+r*cos(i*tau/28),r*.89*sin(i*tau/28),z) for i in range(28)])
    skin('Neck',rings,throat,neck)
    oval('Bib',(0,0,.006),(.117,.114,.095),slate,neck,20)
    # Overlap the bib in uneven rows. Shorter side hackles expose slate
    # at the nape and the long, iridescent feathers cover the upper breast.
    for row in range(3):
        for j in range(26):
            a=(j+.5*row)*tau/26
            if cos(a)<-.42 and row>0: continue
            radial=Vector((cos(a),.90*sin(a),0))
            base=Vector((.068-.02*row,0,.194-.046*row))+(.078+.014*row)*radial
            z=.103-.048*row+.012*cos(7*a+row)-.025*cos(a)
            end=Vector((.05-.014*row,0,z))+(.116+.013*row)*radial
            tint=throat if cos(a)>.19*sin(5*a)-.37 else nape
            feather(neck,'Hackle',base,end,.022,radial,
                    slate if row==2 and cos(a)<.53 else tint,.005)
    head=add('Skull',None,(.085,0,.245),neck)
    head.rotation_euler.y=-.92*opening+.35*peck+.42*preen-.14*scan
    head.rotation_euler.z=-.49*preen
    head.rotation_euler.x=-.26*scan
    body(head,'Crown',[(-.108,0,-.016,.004,.005),(-.097,0,-.008,.041,.052),
        (-.068,0,0,.069,.079),(-.017,0,.002,.088,.091),(.03,0,.005,.083,.084),
        (.064,0,.001,.067,.064),(.089,0,-.009,.043,.039),(.107,0,-.02,.006,.007)],slate)
    body(head,'Bill',[(.062,0,-.018,.039,.032),(.105,0,-.022,.029,.025),
          (.157,0,-.039,.016,.013),(.177,0,-.055,.002,.003)],horn)
    for s in (-1,1):
        oval('Cere',(.103,.014*s,-.004),(.025,.018,.015),cere,head,12)
        oval('Orbital',(.037,.074*s,.012),(.023,.011,.022),nape,head,16)
        oval('Iris',(.038,.081*s,.012),(.015,.007,.015),iris,head,16)
        oval('Pupil',(.039,.086*s,.012),(.011,.004,.011),eye,head,16)
        oval('Glint',(.044,.09*s,.018),(.0029,.0018,.0029),cere,head,10)
        wing(root,s,stroke,opening)
        leg=add('Hock',None,(-.012,s*.056,-.101),root)
        # During stance the toes travel backwards exactly one step. Solve
        # their world height independently of the rolling, pitching breast.
        phase=(walk/tau+(.5 if s<0 else 0)+.25)%1
        stride=.15*(1-4*phase if phase<.5 else -cos(2*pi*(phase-.5))) if walking else .038*s
        height=.068*sin(2*pi*phase)**2 if walking and phase>.5 else 0
        leg.rotation_euler.y=1.25*opening-.82*flare
        if not flight:
            leg.rotation_euler=root.rotation_euler.to_matrix().inverted().to_euler()
            # Rotate with the turn, compensating only the body pitch and roll.
            leg.rotation_euler.z=0
        hip=root.rotation_euler.to_matrix() @ leg.location
        foot=-.285+height-hip.z+.057*crouch+.027*peck
        if flight:foot=-.184+.057*crouch-.042*flare
        oval('Thigh',(0,0,-.022),(.057,.045,.068),chest,leg,14)
        tube('Leg',[(0,0,0),(-.046+.45*stride,0,-.094+.45*height),
                    (stride,0,foot)],.012,feet,leg)
        for j in (-1,0,1,2):
            dx=-.052 if j==2 else .087-.023*abs(j)
            dy=0 if j==2 else .04*j
            tube('Digit',[(stride,0,foot),(stride+dx*.5,dy*.55,foot+.004),
              (stride+dx,dy,foot,.49),(stride+dx*1.1,dy,foot-.004,.04)],.006,feet,leg)

for n,f in enumerate([0,69,28,52] if study else range(81)):
    pose(f,n)
if not draft:save(job)
render(job)
