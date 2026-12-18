"""Shared Cycles setup for independent offline assets. Run via render/bake.py."""
import os
import sys
import math
from pathlib import Path
import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index('--')+1:]
job = args[0]
out = Path(args[1]).resolve()
out.mkdir(parents=True, exist_ok=True)
draft = 'draft' in args
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 5 if draft else 28
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 2
scene.cycles.use_denoising = True
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .04
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.resolution_percentage = 100
scene.render.use_persistent_data = True
scene.render.threads_mode = 'FIXED'
scene.render.threads = 6
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Sky fill')
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes.get('Background')
sky.inputs[0].default_value = (.44, .56, .75, 1)
sky.inputs[1].default_value = .46
if 'cpu' not in args:
    cycles = bpy.context.preferences.addons['cycles'].preferences
    for backend in ('OPTIX','CUDA'):
        try:
            cycles.compute_device_type=backend
            cycles.refresh_devices()
            if any(d.type == backend for d in cycles.devices):
                for dev in cycles.devices:
                    dev.use = dev.type == backend
                scene.cycles.device = 'GPU'
                print('Cycles backend',backend)
                break
        except (TypeError,RuntimeError):
            pass

def add(name, data, at=(0,0,0), parent=None):
    ob = bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.parent = parent
    ob.location = at
    return ob

lens = bpy.data.cameras.new('Camera')
scene.camera = cam = add('Camera',lens)
cam.rotation_euler = (math.pi/2,0,0)
lens.clip_start=.01
lens.clip_end=250

def light(name, kind, at, target, color, power, spread):
    lamp = bpy.data.lights.new(name,kind)
    lamp.energy=power
    lamp.color=color
    if kind=='SUN': lamp.angle=spread
    else: lamp.shape, lamp.size = 'DISK',spread
    ob=add(name,lamp,at)
    ob.rotation_euler=(Vector(target)-Vector(at)).to_track_quat('-Z','Y').to_euler()
    return ob

def material(name, color, rough=.56, metal=0):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    sh=mat.node_tree.nodes.get('Principled BSDF')
    sh.inputs['Base Color'].default_value=(*color,1)
    sh.inputs['Roughness'].default_value=rough
    sh.inputs['Metallic'].default_value=metal
    return mat

def mesh(name, verts, faces, mat, parent=None, smooth=True, at=(0,0,0)):
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(verts,[],faces)
    geo.materials.append(mat)
    if smooth: geo.polygons.foreach_set('use_smooth',[True]*len(faces))
    geo.update()
    return add(name,geo,at,parent)

def skin(name,rings,mat,parent=None,closed=True,smooth=True):
    m=len(rings[0])
    faces=[]
    for j in range(len(rings)-1):
        for i in range(m if closed else m-1):
            a=j*m+i
            b=j*m+(i+1)%m
            faces.append((a,b,b+m,a+m))
    return mesh(name,[v for ring in rings for v in ring],faces,mat,parent,smooth)

def lathe(name,profile,mat,parent=None,n=64,flutes=0):
    rings=[]
    for row in profile:
        r,z=row[:2]
        ring=[]
        for i in range(n):
            a=i*math.tau/n
            rad=r-(row[2] if len(row)>2 else 0)*abs(math.sin(flutes*a*.5))**.72
            ring.append((rad*math.cos(a), rad*math.sin(a), z))
        rings.append(ring)
    return skin(name,rings,mat,parent)

def oval(name,at,radii,mat,parent=None,n=20):
    ob=lathe(name,[(math.cos(a),math.sin(a)) for a in
        [math.pi*(i/(n//2)-.5) for i in range(n//2+1)]],mat,parent,n)
    ob.location=at
    ob.scale=radii
    return ob

def tube(name,points,radius,mat,parent=None,closed=False):
    curve=bpy.data.curves.new(name,'CURVE')
    curve.dimensions='3D'
    curve.bevel_depth=radius
    curve.bevel_resolution=2
    spline=curve.splines.new('POLY')
    spline.points.add(len(points)-1)
    for slot,p in zip(spline.points,points):
        slot.co=(*p[:3],1)
        if len(p)==4: slot.radius=p[3]
    spline.use_cyclic_u=closed
    curve.materials.append(mat)
    return add(name,curve,parent=parent)

def save(name):
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)

def render(name):
    scene.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
