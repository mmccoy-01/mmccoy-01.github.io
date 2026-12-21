"""Fluted stone bowls, trailing foliage and flowers for the grove inset.
The survey radius is in plate pixels. Local Z is up and one unit is a rim radius.
"""
from math import sin, cos, pi, tau
from mathutils import Vector
from random import Random
from studio import material, add, lathe, tube, oval

def planters(tall, point, part, pigment):
    rng=Random(731)
    rand=rng.uniform
    stone=material('Garden limestone',(.39,.277,.173),.61)
    nodes=stone.node_tree.nodes
    link=stone.node_tree.links.new
    sh=nodes.get('Principled BSDF')
    grain=nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value=24
    grain.inputs['Detail'].default_value=6
    ramp=nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color=(.124,.08,.031,1)
    ramp.color_ramp.elements[0].position=.31
    ramp.color_ramp.elements[1].color=(.67,.52,.365,1)
    ramp.color_ramp.elements[1].position=.71
    link(grain.outputs[0],ramp.inputs[0])
    link(ramp.outputs[0],sh.inputs['Base Color'])
    relief=nodes.new('ShaderNodeBump')
    relief.inputs['Distance'].default_value=.006
    relief.inputs['Strength'].default_value=.42
    link(grain.outputs[0],relief.inputs['Height'])
    link(relief.outputs[0],sh.inputs['Normal'])
    soil=material('Soil',(.025,.014,.005))
    stem=material('Woody stem',(.087,.061,.014))
    foliage=[pigment('Laurel',base,.44,.32) for base in
             [(.036,.062,.008),(.068,.094,.009),(.124,.149,.025),(.174,.169,.055)]]
    corolla=[pigment('Petal',base,.52,.42) for base in
             [(.86,.59,.21),(.98,.84,.64),(.64,.136,.072),(.73,.236,.19)]]
    pollen=material('Stamens',(.73,.31,.032))

    def bowl(x,y,r,h,rose):
        pos=point(x,y,-18)
        scale=r*.01
        root=add('Fluted basin',None,pos)
        root.scale=(scale,scale,scale*h/r/1.9)
        profile=[(0,-1.90),(.61,-1.90),(.61,-1.83),(.57,-1.79),(.57,-1.73),
          (.45,-1.69),(.36,-1.62),(.28,-1.51),(.26,-1.4),(.32,-1.33),
          (.39,-1.31),(.405,-1.25),(.37,-1.22),(.32,-1.18),
          (.36,-1.09),(.48,-1.04),(.49,-.97),(.47,-.94),(.56,-.92,.018),
          (.75,-.81,.052),(.838,-.65,.053),(.87,-.44,.043),(.872,-.33,.009),
          (.915,-.31),(.916,-.26),(.875,-.25),(.89,-.16),(.986,-.11),
          (1,-.067),(.99,-.04),(.96,-.025),(.973,0),(.824,0),(.79,-.18)]
        lathe('Calyx',profile,stone,root,192,24)
        oval('Earth',(0,0,-.07),(.84,.84,.145),soil,root,24)

        # Each leaf has a ridge and two rolled margins. Flowers use the
        # same surface with a rounded end and stronger forward curvature.
        def blade(p,d,side,w,curl,mat,bloom=False):
            normal=d.cross(side).normalized()
            vertices=[]
            for t in (0,.24,.54,.83,1):
                width=w*(.016+sin(pi*t*(.89 if bloom else 1))**.66)
                center=p+d*t+normal*curl*t*t
                for a in (-1,0,1):
                    vertices.append(pos+scale*(center+side*width*a+
                        normal*width*(.23*abs(a)+.19*t*a)))
            part(mat,vertices,[(i,i+1,i+4,i+3) for i in range(12) if i%3!=2])

        def shoot(foot,delta,sag,count):
            def branch(t):
                return foot+delta*t+Vector((.056*sin(8*t),0,sag*t*(1-t)))
            tube('Stem',[(*(pos+scale*branch(i/10)),1-.84*i/10) for i in range(11)],
                 scale*.015,stem)
            for i in range(count):
                t=(i+.67)/count
                a=i*2.4
                axis=Vector((cos(a),sin(a),rand(-.63,.88))).normalized()
                side=axis.cross(Vector((rand(-.4,.4),-.83,rand(.2,.8)))).normalized()
                size=rand(.16,.44)*(1-.32*t)
                blade(branch(t),axis*size,side,.25*size,-.26*size,rng.choice(foliage))
            return branch(1)

        for i in range(63):
            a=i*2.4
            direction=Vector((cos(a),sin(a),0))
            reach=rand(.24,1.19)
            tip=shoot(direction*.18,direction*reach+Vector((0,0,rand(-.13,.74)-.19*reach)),
                      rand(.24,.71),rng.randint(6,11))
        for i in range(16 if not rose else 10):
            a=rand(-2.92,-.19)
            edge=Vector((cos(a),sin(a),0))*1.038
            shoot(edge,edge*.12+Vector((0,0,-rand(.48,2.23))),.55,rng.randint(10,18))

        for i in range(39 if rose else 31):
            a=i*2.4
            reach=rand(.14,1.14)
            p=Vector((reach*cos(a),reach*sin(a),rand(.46,.99)-.36*reach))
            shoot(p*.19,p*.81,.31,5)
            normal=Vector((rand(-.84,.84),rand(-.93,.32),rand(.23,.88))).normalized()
            tangent=normal.cross(Vector((1,0,0))).normalized()
            across=tangent.cross(normal)
            size=rand(.062,.159) if rose else rand(.044,.109)
            flower=corolla[rng.choice([2,3]) if rose else rng.choice([0,1])]
            for j in range(9):
                a=j*tau/9
                d=tangent*cos(a)+across*sin(a)
                blade(p,d*size,normal.cross(d),size*.46,size*rand(.11,.64),flower,True)
            oval('Gold centre',pos+(p+normal*.026)*scale,(scale*size*.28,)*3,pollen,n=8)

    if tall:
        bowl(111,360,22,41,False)
        bowl(575,370,21,30,True)
    else:
        bowl(539,278,35,62,False)
        bowl(1367,287,30,54,True)
