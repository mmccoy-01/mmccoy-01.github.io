"""Orthographic pool insets. Local camera elevation is measured separately
at each pad, keeping its projected rim and water contact in both views.
"""
from studio import *
from math import pi, tau, sin, cos, sqrt
from random import Random
rng=Random(942)
rand=rng.uniform
tall=job=='basin-tall'
W,H=(864,296) if tall else (1400,286)
scale=1 if draft else (2.5 if tall else 2)
scene.render.resolution_x=int(W*scale)
scene.render.resolution_y=int(H*scale)
cam.location=(0,-20,0)
lens.type='ORTHO'
lens.ortho_scale=W*.01
sky.inputs[0].default_value=(.64,.65,.66,1)
sky.inputs[1].default_value=.36
light('Disc','SUN',(.21,1,.31),(0,0,0),(1,.57,.22),11.4,.045)
light('Sky gap','SUN',(-.17,-.2,.8),(0,0,0),(1,.86,.68),1.04,.69)
light('Reflected arc','SUN',(-.6,-1,-.33),(0,0,0),(1,.49,.18),.52,.77)

def tissue(name,rough,transmission,leaf=False):
    m=material(name,(1,1,1),rough)
    tree=m.node_tree
    make=tree.nodes.new
    link=tree.links.new
    shader=tree.nodes.get('Principled BSDF')
    shader.inputs['Coat Weight'].default_value=.19 if leaf else .065
    shader.inputs['Coat Roughness'].default_value=.27 if leaf else .37
    color=make('ShaderNodeVertexColor')
    color.layer_name='Pigment'
    link(color.outputs[0],shader.inputs['Base Color'])
    if not leaf:
        # Warm transmitted fill within overlapping pale petals.
        link(color.outputs[0],shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value=.20
    noise=make('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=77
    noise.inputs['Detail'].default_value=4
    bump=make('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.28
    bump.inputs['Distance'].default_value=.0018
    link(noise.outputs[0],bump.inputs['Height'])
    link(bump.outputs[0],shader.inputs['Normal'])
    thin=make('ShaderNodeBsdfTranslucent')
    link(color.outputs[0],thin.inputs[0])
    mix=make('ShaderNodeMixShader')
    mix.inputs[0].default_value=transmission
    link(shader.outputs[0],mix.inputs[1])
    link(thin.outputs[0],mix.inputs[2])
    link(mix.outputs[0],tree.nodes.get('Material Output').inputs[0])
    return m

green=tissue('Floating lamina',.35,.25,True)
pink=tissue('Petal',.43,.38)
vein=material('Vein',(.205,.174,.044),.4)
stem=material('Stem',(.069,.068,.013))
ochre=material('Receptacle',(.82,.318,.022))
gold=material('Pollen',(.96,.58,.026))
drop=material('Dew',(.87,.97,.96),.055)
glass=drop.node_tree.nodes.get('Principled BSDF')
glass.inputs['Transmission Weight'].default_value=1
glass.inputs['IOR'].default_value=1.333

def paint(ob,colors):
    data=ob.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    data.data.foreach_set('color',[c for color in colors for c in (*color,1)])

def plane(x,y,elevation):
    p=Vector(((x-W/2)*.01,(H-y)*.056,(H/2-y)*.01))
    c=sqrt(1-elevation**2)
    return p,Vector((1,0,0)),Vector((0,c,elevation)),Vector((0,-elevation,c))

def pad(x,y,r,elevation,shade):
    p,u,v,up=plane(x,y,elevation)
    r*=.01
    seed=rand(0,tau)
    detail=Random(817*x+31*y)
    count=rng.randint(15,19)
    def blade(a,t):
        a+=.012*sin(4*a+seed)*t+.01*cos(6*a+2*t)
        veins=cos((a+seed)*count)
        notch=max(0,cos(a-seed))**220
        w=t*r*(1+.013*sin(7*a)+.009*cos(12*a+seed)+.007*sin(25*a)+.007*veins-.095*notch*t**4+.006*sin(49*a+seed))
        h=.007+.009*sin(3*a+seed)*t+.021*t**9*(1+.52*sin(13*a)+.24*cos(23*a))
        h+=.008*t*cos(7*a+seed)+.017*veins*t*(1-t)+.001*t*cos(2*a*count)
        h+=.0024*sin(11*a+t*12+seed)*t+.003*cos(4*a+t*6)*t
        return p+w*(u*cos(a)+v*sin(a))+up*h*r
    rings=[]
    colors=[]
    for j in range(28):
        t=.003+.997*j/27
        row=[]
        for i in range(count*16+1):
            a=i*tau/(count*16)
            row.append(blade(a,t))
            k=shade*(.48+.49*t**.33+.095*cos(count*a)+.065*sin(a*6+t*9)+rand(-.12,.12))
            k*=.87+.13*sin(7*a+11*t+seed)+.083*cos(4*a-18*t)
            margin=t**37
            colors.append((k*(.09+.177*margin),k*(.177+.045*margin),k*(.035+.019*margin)))
        rings.append(row)
    paint(skin('Pad',rings,green,closed=False),colors)
    # A curled, thin rim reads against the reflected sky at grazing angles.
    lip=[pt-.003*r*up for pt in rings[-1]]
    skin('Rolled margin',[rings[-1],lip,[pt-.012*r*up for pt in lip]],stem,closed=False)
    tube('Cuticle',lip,.0022*r,vein)
    for i in range(count):
        a=i*tau/count-seed
        tube('Rib',[(*blade(a,j/20),1-j/22) for j in range(21)],.0035*r,vein)
        for j in range(3):
            t=.21+.18*j+rand(-.03,.03)
            for sign in (-1,1):
                def branch(u):
                    return blade(a+sign*.15*u,t+.23*u-.038*sin(pi*u))
                tube('Venule',[(*branch(k/8),1-k/9) for k in range(9)],.00225*r,vein)
                if j>0:
                    start=detail.uniform(.28,.68)
                    tube('Branchlet',[branch(start),blade(a+sign*(.15*start+.012),t+.23*start+.043),
                         (*blade(a+sign*.15*start,t+.23*start+.12),.23)],.00136*r,vein)
    for i in range(23):
        d=r*rand(.003,.021)**1.055
        a,t=rand(0,tau),rand(.16,.94)
        at=blade(a,t)
        oval('Bead',at+up*d*.42,(d,d,d*.77),drop,n=14)
        for j in range(detail.randint(0,3)):
            small=d*detail.uniform(.14,.56)
            loc=blade(a+detail.uniform(-.08,.08),t+detail.uniform(-.044,.044))
            oval('Mist',loc+up*small*.44,(small,small,.83*small),drop,n=8)

def blossom(x,y,r):
    p,u,v,up=plane(x,y,.29)
    r*=.01
    tube('Flower stalk',[p-up*.26*r,p+up*.12*r],.035*r,stem)
    oval('Sepals',p,(.32*r,.28*r,.102*r),stem,n=22)
    for tier,(count,reach,rise,width) in enumerate([
        (9,1.04,.53,.365),(9,.904,.781,.327),(8,.722,.923,.269),(7,.537,.901,.221)]):
        for i in range(count):
            a=(i+.43*tier+rand(-.13,.13))*tau/count
            along=u*cos(a)+v*sin(a)
            side=v*cos(a)-u*sin(a)
            height=rise*rand(1.01,1.22)
            radius=reach*rand(.93,1.055)
            twist=rand(-.115,.115)
            rings=[]
            colors=[]
            for j in range(24):
                t=j/23
                breadth=width*(.05+sin(pi*t**1.31)**.58)
                row=[]
                for k in range(25):
                    q=k/12-1
                    rib=.5+.5*cos(q*32+.43*sin(3*t))
                    curl=(.079*q*q+.004*rib)*sin(t*pi)+twist*t*q
                    radial=.071+radius*(.38*t+.54*sin(t*pi*.46))-.105*q*q*sin(t*pi)
                    z=height*(.48*t+.52*t*t)+curl-.045*t**9
                    row.append(p+r*(along*radial+side*breadth*q+up*z))
                    flush=min(1,.025+.77*t**5+.08*abs(q)**4+.081*rib*t)
                    k0=.73+.19*t+.04*rib
                    colors.append((k0,k0*(.934-.678*flush),k0*(.702-.335*flush)))
                rings.append(row)
            paint(skin('Tepal',rings,pink,closed=False),colors)
    oval('Seed head',p+up*.54*r,(.213*r,.19*r,.16*r),ochre,n=24)
    for i in range(105):
        a=i*2.4
        axis=u*cos(a)+v*sin(a)
        end=p+r*(axis*rand(.17,.35)+up*rand(.55,.78))
        tube('Filament',[p+.24*r*up,end],.006*r,ochre)
        oval('Anther',end,(.022*r,.02*r,.043*r),gold,n=10)

# The bounds correspond to the cropped strips in light.js, in reference pixels.
if tall:
    beds=[(184,84,62,.112,.68),(403,77,98,.114,.82),(307,113,103,.135,.78),
          (724,66,83,.12,1.1),(842,45,80,.115,.83),(753,127,136,.167,.75),
          (300,214,104,.197,.49),(821,233,168,.216,.61)]
    blossom(557,99,49)
else:
    beds=[(493,70,79,.076,.55),(938,68,72,.087,.72),(893,109,110,.155,.76),
          (1214,105,106,.153,.83),(1384,57,96,.097,.78),(1310,41,109,.066,.77)]
    # The near edge is intentionally softer than the lotus focal plane.
    beds.extend([(545,223,163,.24,.41),(875,306,274,.224,.39),(1390,267,233,.246,.66)])
    blossom(1048,107,44)
for bed in beds:pad(*bed)
if not draft:save(job)
render(job)
