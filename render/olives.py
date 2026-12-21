"""Backlit olive branches in the foreground of the two registered cameras."""
from random import Random
from math import sin, cos, pi, tau
from mathutils import Vector
from studio import material

def olive_boughs(tall, point, part, bark):
    rng = Random(4547)
    rand = rng.uniform
    eye = Vector((0, -1, 0))
    down = Vector((0, 0, -1))
    # The two leaf faces are quite different: waxy upper cuticle and
    # short silvery hairs on the underside. Keep the undersurface matte.
    def leaf_pigment(colour, age):
        mat = material('Olea europaea', colour, .37)
        nodes = mat.node_tree.nodes
        link = mat.node_tree.links.new
        upper = nodes.get('Principled BSDF')
        upper.inputs['Specular IOR Level'].default_value = .14
        upper.inputs['Coat Weight'].default_value = .027
        upper.inputs['Coat Roughness'].default_value = .42
        two_sided = nodes.new('ShaderNodeNewGeometry')
        pigment = nodes.new('ShaderNodeMixRGB')
        pigment.inputs[1].default_value = (*colour, 1)
        pigment.inputs[2].default_value = (1.47*colour[0], 1.35*colour[1], 2.6*colour[2], 1)
        link(two_sided.outputs['Backfacing'], pigment.inputs[0])
        link(pigment.outputs[0], upper.inputs['Base Color'])
        rough = nodes.new('ShaderNodeMapRange')
        rough.inputs[3].default_value, rough.inputs[4].default_value = .48, .78
        link(two_sided.outputs['Backfacing'],rough.inputs[0])
        link(rough.outputs[0],upper.inputs['Roughness'])
        cells = nodes.new('ShaderNodeTexNoise')
        cells.inputs['Scale'].default_value = 112
        cells.inputs['Detail'].default_value = 3.5
        link(two_sided.outputs['Position'], cells.inputs['Vector'])
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Distance'].default_value = .00072
        bump.inputs['Strength'].default_value = .32
        link(cells.outputs[0],bump.inputs['Height'])
        link(bump.outputs[0],upper.inputs['Normal'])
        tissue = nodes.new('ShaderNodeBsdfTranslucent')
        tissue.inputs[0].default_value = (1.42*colour[0], 1.22*colour[1], .49*colour[2], 1)
        mix = nodes.new('ShaderNodeMixShader')
        mix.inputs[0].default_value = .28 + age*.023
        link(upper.outputs[0],mix.inputs[1])
        link(tissue.outputs[0],mix.inputs[2])
        link(mix.outputs[0],nodes.get('Material Output').inputs[0])
        return mat

    tones = [leaf_pigment(c, i) for i,c in enumerate([
        (.022,.036,.012), (.039,.053,.012), (.047,.065,.018),
        (.076,.089,.022), (.105,.113,.032), (.163,.136,.039)])]
    wood = material("Spring growth", (.128,.078,.022), .61)
    vein = material("Pale midrib", (.215,.19,.063), .62)

    def rod(points, radii, mat, n=5):
        # Tapered wood and leaf stalks, batched per material like the leaves.
        vs=[]
        for i,p in enumerate(points):
            a=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
            b=a.cross(eye).normalized()
            c=a.cross(b)
            for j in range(n):
                angle=j*tau/n
                vs.append(p+radii[i]*(b*cos(angle)+c*sin(angle)))
        part(mat,vs,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j)
                     for i in range(len(points)-1) for j in range(n)])

    def leaf(p, axis, length, roll, age):
        width=length*rand(.072,.137)
        cross=axis.cross(eye).normalized()
        transverse=cross*cos(roll)+axis.cross(cross)*sin(roll)
        normal=transverse.cross(axis)
        arch=rand(.013,.115)
        bend=rand(-.09,.095)
        droop=rand(.036,.225)
        twist=rand(-.63,.66)
        curl=rand(.09,.41)
        fullness=rand(.72,1.05)
        vs=[]
        mid=[]
        for t in (0,.09,.24,.43,.63,.81,.94,1):
            center=p+length*(axis*t+normal*(arch*sin(pi*t))+down*(droop*t*t)+
                             transverse*bend*t*t)
            a=twist*(t-.4)
            side=transverse*cos(a)+normal*sin(a)
            n=normal*cos(a)-transverse*sin(a)
            w=width*(.023+sin(pi*t)**fullness)*(1+.28*(t-.5))
            mid.append(center+n*.048*w)
            for u in (-1,-.51,0,.51,1):
                vs.append(center+w*(side*u+n*(curl*abs(u)-.26*u*u+.056*(u==0))))
        part(tones[age],vs,[(j,j+1,j+6,j+5) for j in range(35) if j%5!=4])
        if length>.18:
            rod(mid[:6],[width*.041*(1-.15*i) for i in range(6)],vein,3)

    def shoot(p, tip, L, count, order):
        chord=tip-p
        arch=chord.length*(Vector((rand(-.08,.08),rand(-.18,.18),rand(.018,.178))))
        elbow=chord.length*Vector((rand(-.02,.02),rand(-.026,.026),rand(-.028,.028)))
        def twig(t):
            return p+t*chord+arch*sin(pi*t)+elbow*sin(tau*t)
        rod([twig(i/12) for i in range(13)],
            [L*(.019+.033*order)*(1-.84*i/12) for i in range(13)],bark if order else wood)
        phyllotaxy=rand(-pi,pi)
        age=rng.choice([0,1,1,2,2,3])
        for i in range(count):
            t=(i+rand(.54,.93))/count
            base=twig(t)
            fwd=(twig(t+.01)-base).normalized()
            transverse=fwd.cross(eye).normalized()
            normal=transverse.cross(fwd)
            phyllotaxy+=pi/2+rand(-.32,.32)
            stalk=transverse*cos(phyllotaxy)+normal*sin(phyllotaxy)
            for sign in (-1,1):
                angle=rand(.49,1.39)*(1-.19*t)
                axis=fwd*cos(angle)+stalk*sign*sin(angle)
                length=L*rand(.74,1.26)*(1-.23*t)
                if order and i<count-1 and (i+sign)%3==0 and rand(0,1)<.69:
                    destination=base+length*rand(1.3,2.6)*(axis+down*.17)
                    shoot(base,destination,length*.78,rng.randint(4,7),order-1)
                else:
                    roll=rand(-1.34,1.36)
                    leaf(base,axis,length,roll,min(5,max(0,age+rng.choice([-1,0,0,0,1,2]))))

    # End points follow the same flexible tips as the browser mesh.
    # Out-of-frame branches are in the penumbra behind the nearest leaves.
    if tall:
        shoots=[
         (-6,-38,32,164,21,11), (33,-28,115,119,19,11),
         (149,-14,161,170,19,12), (51,-23,80,170,28,10),
         (92,-8,123,201,29,12), (141,-23,86,145,17,12),
         (177,-15,238,119,17,11), (214,-12,183,112,27,9),
         (291,-20,256,132,17,11), (293,-21,349,97,35,9),
         (41,-42,129,184,13,16), (209,-12,259,102,12,11),
         (321,-12,366,114,13,10), (562,-6,511,95,14,11),
         (356,-18,407,123,22,9), (396,-18,453,83,19,9),
         (502,-17,459,83,16,9), (562,-11,583,131,19,11),
         (521,-24,540,89,17,10), (602,-10,554,124,18,8),
         (510,201,475,276,13,8), (507,198,527,255,10,6),
         (487,206,451,252,10,6), (277,232,287,277,10,5),
         (599,173,578,280,18,10), (360,224,381,258,9,6)]
    else:
        shoots=[
         (116,-29,182,192,39,11), (172,-35,211,124,24,10),
         (219,-33,157,126,23,10), (248,-39,286,104,32,9),
         (319,-16,278,91,22,8), (375,-54,428,130,44,10),
         (399,-19,366,133,20,11), (465,-31,406,96,22,9),
         (535,-22,582,65,24,8), (597,-23,626,86,20,8),
         (1256,7,1135,99,14,10), (1246,6,1205,170,17,12),
         (1261,30,1179,126,12,9), (1301,-42,1371,120,24,10),
         (367,-11,429,124,17,10), (558,-38,539,86,18,9),
         (1290,2,1192,140,12,13), (1376,-26,1371,112,18,11),
         (1391,-18,1362,114,19,10), (1390,34,1394,159,14,11),
         (976,79,1007,140,14,5), (1044,68,1065,109,11,5),
         (889,99,846,144,11,5), (556,96,526,205,13,10)]
    for x,y,xx,yy,length,count in shoots:
        z=rand(-112,-64)-3*length
        shoot(point(x,y,z),point(xx,yy,z+rand(-45,35)),length*.01,count,1)
