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
    shader.inputs['Coat Weight'].default_value=.27 if leaf else .055
    shader.inputs['Coat Roughness'].default_value=.21 if leaf else .38
    color=make('ShaderNodeVertexColor')
    color.layer_name='Pigment'
    link(color.outputs[0],shader.inputs['Base Color'])
    if not leaf:
        # Warm transmitted fill within overlapping pale petals.
        link(color.outputs[0],shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value=.61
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
    count=rng.randint(15,19)
    def blade(a,t):
        veins=cos((a+seed)*count)
        w=t*r*(1+.013*sin(7*a)+.009*cos(12*a+seed)+.007*sin(25*a)+.009*veins)
        h=.01+.019*sin(3*a+seed)*t+.026*t**8*(1+.55*sin(13*a)+.37*cos(23*a))
        h+=.008*t*cos(7*a+seed)+.022*veins*t*(1-t)+.003*t*cos(2*a*count)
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
            margin=t**37
            colors.append((k*(.09+.177*margin),k*(.177+.045*margin),k*(.035+.019*margin)))
        rings.append(row)
    paint(skin('Pad',rings,green,closed=False),colors)
    for i in range(count):
        a=i*tau/count-seed
        tube('Rib',[(*blade(a,j/20),1-j/22) for j in range(21)],.0035*r,vein)
        for j in range(3):
            t=.21+.18*j+rand(-.03,.03)
            for sign in (-1,1):
                tube('Venule',[(*blade(a+sign*.14*k/8,t+.23*k/8),1-k/9)
                       for k in range(9)],.002*r,vein)
    for i in range(23):
        d=r*rand(.003,.019)**1.07
        at=blade(rand(0,tau),rand(.16,.96))
        oval('Bead',at+up*d*.33,(d,d,d*.71),drop,n=10)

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
            height=rise*rand(1.09,1.24)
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
    oval('Seed head',p+up*.46*r,(.213*r,.19*r,.16*r),ochre,n=24)
    for i in range(105):
        a=i*2.4
        axis=u*cos(a)+v*sin(a)
        end=p+r*(axis*rand(.17,.35)+up*rand(.49,.71))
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
    blossom(1048,107,44)
for bed in beds:pad(*bed)
if not draft:save(job)
render(job)
