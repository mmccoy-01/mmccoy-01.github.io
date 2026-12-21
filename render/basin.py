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
sky.inputs[0].default_value=(.44,.58,.70,1)
sky.inputs[1].default_value=.39
scene.cycles.samples=6 if draft else 48
scene.cycles.adaptive_threshold=.021
light('Disc','AREA',(2.35 if tall else 4.82,19.,3.47),(0,6,0),(1,.53,.159),4680,.41)
light('Sky gap','SUN',(-.17,-.2,.8),(0,0,0),(1,.89,.73),1.15,.65)
light('Reflected arc','SUN',(-.6,-1,-.33),(0,0,0),(1,.49,.18),.52,.77)

# Broad sky reflected along the waxy far margins. Keep the direct
# sun much smaller to separate the two reflections in the dew.
light('Clerestory','AREA',(-5,18,5),(0,6,0),(.74,.85,1.),1390,4.3)

def tissue(name,rough,transmission,leaf=False):
    m=material(name,(1,1,1),rough)
    tree=m.node_tree
    make=tree.nodes.new
    link=tree.links.new
    shader=tree.nodes.get('Principled BSDF')
    shader.inputs['Coat Weight'].default_value=.12 if leaf else .05
    shader.inputs['Coat Roughness'].default_value=.23 if leaf else .37
    color=make('ShaderNodeVertexColor')
    color.layer_name='Pigment'
    pigment=color.outputs[0]
    if leaf:
        # Cellular discolouration in the cuticle and areas between veins.
        mottling=make('ShaderNodeTexNoise')
        mottling.inputs['Scale'].default_value=19
        mottling.inputs['Detail'].default_value=5
        mottling.inputs['Roughness'].default_value=.7
        ramp=make('ShaderNodeValToRGB')
        link(mottling.outputs[0],ramp.inputs[0])
        stops=ramp.color_ramp.elements
        stops[0].position=.29
        stops[0].color=(.31,.36,.43,1)
        stops[1].position=.74
        stops[1].color=(1.5,1.27,.88,1)
        node=make('ShaderNodeMixRGB')
        node.blend_type='MULTIPLY'
        node.inputs[0].default_value=.78
        link(pigment,node.inputs[1])
        link(ramp.outputs[0],node.inputs[2])
        pigment=node.outputs[0]
    link(pigment,shader.inputs['Base Color'])
    if not leaf:
        # Warm transmitted fill within overlapping pale petals.
        link(color.outputs[0],shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value=.032
    noise=make('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=94 if leaf else 28
    noise.inputs['Detail'].default_value=4
    bump=make('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.44 if leaf else .15
    bump.inputs['Distance'].default_value=.022 if leaf else .001
    link(noise.outputs[0],bump.inputs['Height'])
    link(bump.outputs[0],shader.inputs['Normal'])
    if leaf:
        # Most of the glancing reflection is broken up by the microscopic
        # wax layer, with a much stronger clear reflection on dew.
        diffuse=make('ShaderNodeBsdfDiffuse')
        link(pigment,diffuse.inputs[0])
        link(bump.outputs[0],diffuse.inputs['Normal'])
        gloss=make('ShaderNodeMixShader')
        gloss.inputs[0].default_value=.012
        link(diffuse.outputs[0],gloss.inputs[1])
        link(shader.outputs[0],gloss.inputs[2])
        shader=gloss
    thin=make('ShaderNodeBsdfTranslucent')
    link(pigment,thin.inputs[0])
    mix=make('ShaderNodeMixShader')
    mix.inputs[0].default_value=transmission
    link(shader.outputs[0],mix.inputs[1])
    link(thin.outputs[0],mix.inputs[2])
    link(mix.outputs[0],tree.nodes.get('Material Output').inputs[0])
    return m

green=tissue('Floating lamina',.48,.16,True)
pink=tissue('Petal',.4,.33)
vein=material('Vein',(.127,.163,.049),.64)
vein.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.08
stem=material('Stem',(.048,.066,.011))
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
    detail=Random(817*x+31*y)
    uniform=detail.uniform
    phase=uniform(-pi,pi)
    count=detail.randint(13,18)
    gap=tau/count
    lean=uniform(-.13,.13)
    tip=uniform(-.08,.08)
    # The petiole is offset from the geometric centre. Each pleat has its
    # own spacing and curl, following the irregular primary vascular fan.
    sectors=[(i+uniform(-.25,.25))*gap for i in range(count)]
    sectors.append(tau+sectors[0])
    height=[uniform(.006,.019) for i in range(count)]
    pigments=[uniform(.68,1.14) for i in range(count)]
    nicks=[(uniform(0,tau),uniform(.014,.075),uniform(400,4700))
           for i in range(detail.randint(3,11))]
    def blade(s,t,colours=None):
        i=int(s)%count
        f=s-int(s)
        a=phase+sectors[i]*(1-f)+sectors[i+1]*f
        a+=.02*sin(4*a+phase+2*t)*t+.019*cos(6*a+4*t)*t
        ca,sa=cos(a),sin(a)
        ridge=sin(pi*f)
        rim=t**7
        # Chipped margin and a radial split, softened along the sides.
        damage=sum(depth*max(0,1-sharp*(1-cos(a-c)))**2 for c,depth,sharp in nicks)
        split=max(0,cos(a-phase-.2))**640
        length=1+.026*sin(5*a+phase)+.013*cos(9*a)+.009*sin(22*a+phase)
        length+=.018*ridge+.004*sin(47*a)+.002*cos(87*a)-damage-.18*split
        h=.004+.011*sin(3*a+phase)*t+.009*sin(6*a+phase)*t
        h+=height[i]*ridge*t*(.82+.18*sin(12*t+phase))
        h+=.0034*sin(11*a+t*13+phase)*t+.0032*cos(4*a+t*6)*t
        h+=.0045*sin(27*a+17*t+phase)*ridge*t+.004*sin(31*a)*rim
        h+=rim*(.002+.009*sin(9*a+phase)+.021*max(0,cos(3*a+phase))**7)
        h-=.019*(1-t)**13
        if colours is not None:
            mottled=.92+.11*cos(7*a+11*t+phase)+.09*cos(5*a-9*t+phase)
            k=shade**1.1*mottled*(.77+.28*t+.09*sin(21*a+12*t))
            k*=.5+.5*(pigments[i]*(1-f)+pigments[(i+1)%count]*f)
            k*=uniform(.83,1.13)
            aging=t**8*(.53+.31*cos(12*a)+.15*sin(43*a))
            weather=aging+.34*max(0,sin(11*a-6*t+phase)*cos(25*t+3*a))**3
            colours.append((k*(.101+.139*weather),k*(.162+.013*weather),k*(.056+.039*weather)))
        return p+r*(u*(t*length*ca+lean*(1-t))+v*(t*length*sa+tip*(1-t))+up*h)
    points=count*18
    colours=[]
    rows=[[blade(i/18,.002+.998*j/36,colours) for i in range(points)] for j in range(37)]
    leaf=skin('Pad',rows,green)
    leaf.data.flip_normals()
    paint(leaf,colours)
    # Let an occluded green underside taper into the water instead of
    # carrying the same reflective coating all the way around the edge.
    rim=rows[-1]
    lip=[pt-.004*r*up for pt in rim]
    underside=[.992*pt+.008*p-max(0,(pt-p).dot(up))*.61*up for pt in rim]
    skin('Rolled margin',[rim,lip,underside],stem)
    tube('Cuticle',rim,.002*r,vein,closed=True)
    oval('Petiole attachment',blade(0,.001),(.032*r,.031*r,.012*r),stem,n=16)
    for i in range(count):
        tube('Midrib',[(*blade(i,.025+.93*j/24),1-j/25) for j in range(25)],.0029*r,vein)
        for side in (-1,1):
            for j in range(4):
                t=.14+.165*j+uniform(-.05,.05)
                span=uniform(.28,.62)
                reach=uniform(.15,.29)
                def branch(q):
                    return blade(i+side*span*q,t+reach*q-.025*sin(pi*q))
                tube('Venule',[(*branch(k/8),1-k/9) for k in range(9)],.00142*r,vein)
    for i in range(detail.randint(16,42)):
        d=r*uniform(.004,.026)**1.10
        a,t=uniform(0,count),uniform(.13,.96)
        oval('Dew',blade(a,t)+up*d*.69,(d,d,d*.90),drop,n=14)
        for j in range(detail.randint(0,3)):
            small=d*uniform(.13,.59)
            loc=blade((a+uniform(-.18,.18))%count,t+uniform(-.037,.037))
            oval('Mist',loc+up*small*.59,(small,small,.88*small),drop,n=8)

def blossom(x,y,r,elevation=.34):
    p,u,v,up=plane(x,y,elevation)
    r*=.01
    # A soft interior bounce from the sunlit petal bases.
    warm=bpy.data.lights.new('Receptacle bounce','POINT')
    warm.color=(1,.53,.118)
    warm.energy=2.7*r*r
    warm.shadow_soft_size=.32*r
    add('Receptacle bounce',warm,p+r*(up*.82-v*.14))
    tube('Flower stalk',[p-up*.12*r,p+up*.12*r],.035*r,stem)
    oval('Sepals',p,(.28*r,.21*r,.103*r),stem,n=22)
    for tier,(count,reach,rise,width) in enumerate([
        (8,1.038,.435,.281),(9,.925,.66,.289),(9,.723,.88,.236),(7,.521,.775,.208)]):
        for i in range(count):
            a=(i+.38*tier+rand(-.13,.13))*tau/count
            along=u*cos(a)+v*sin(a)
            side=v*cos(a)-u*sin(a)
            height=rise*rand(.937,1.124)*(1+.053*sin(a))
            radius=reach*rand(.93,1.055)
            twist=rand(-.115,.115)
            rings=[]
            colors=[]
            for j in range(24):
                t=j/23
                breadth=width*(.021+sin(pi*t**1.14)**.85)
                row=[]
                for k in range(25):
                    q=k/12-1
                    rib=.5+.5*cos(q*32+.43*sin(3*t))
                    curl=(.096*q*q+.013*rib)*sin(t*pi)+twist*t*(1-t)*q
                    radial=.071+radius*(.36*t+.57*sin(t*pi*.48))-.105*q*q*sin(t*pi)
                    z=height*(.54*t+.46*t*t)+curl-.060*t**9
                    row.append(p+r*(along*radial+side*breadth*q+up*z))
                    flush=min(1,.033+1.25*t**4+.19*abs(q)**5+.15*rib*t)
                    k0=.73+.19*t+.04*rib
                    colors.append((k0,k0*(.938-.838*flush),k0*(.655-.357*flush)))
                rings.append(row)
            paint(skin('Tepal',rings,pink,closed=False),colors)
    oval('Seed head',p+up*.54*r,(.192*r,.18*r,.151*r),ochre,n=24)
    for i in range(105):
        a=i*2.4
        axis=u*cos(a)+v*sin(a)
        end=p+r*(axis*rand(.17,.35)+up*rand(.55,.698))
        tube('Filament',[p+.24*r*up,end],.006*r,ochre)
        oval('Anther',end,(.019*r,.018*r,.032*r),gold,n=10)

# The bounds correspond to the cropped strips in light.js, in reference pixels.
if tall:
    beds=[(184,84,62,.112,.68),(403,77,98,.114,.82),(307,113,103,.135,.78),
          (724,66,83,.12,1.1),(842,45,80,.115,.83),(753,127,136,.167,.75),
          (300,214,104,.197,.49),(821,233,168,.216,.61)]
    blossom(557,99,47)
else:
    beds=[(493,70,79,.076,.55),(938,68,72,.087,.72),(893,109,110,.155,.76),
          (1214,105,106,.153,.83),(1384,57,96,.097,.78),(1310,41,109,.066,.77)]
    # The near edge is intentionally softer than the lotus focal plane.
    beds.extend([(545,223,163,.24,.41),(875,306,274,.224,.39),(1390,267,233,.246,.66)])
    blossom(1048,107,42)
# Reserve a clear patch between the near pads for the view from
# below the water plane. Re-run the same seeded construction so petal
# tips coincide, while stamens and sepals occlude in the opposite order.
rng.seed(942)
if tall:
    blossom(557,215,47,-.235)
else:
    blossom(1048,208,42,-.235)
for bed in beds:pad(*bed)
if not draft:save(job)
render(job)
