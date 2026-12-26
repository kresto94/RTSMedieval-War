import bpy,math,numpy as np
KEEP=False
def reset(w,h,samples=64,transparent=False,exposure=0.):
    import mats
    if not KEEP:bpy.ops.wm.read_factory_settings(use_empty=True);mats._m.clear()
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.samples=samples;c.use_denoising=True;c.use_adaptive_sampling=True;c.adaptive_threshold=.03;c.max_bounces=5;c.diffuse_bounces=3;c.glossy_bounces=3;c.transparent_max_bounces=6;c.sample_clamp_indirect=6
    s.render.resolution_x,s.render.resolution_y=w,h;s.render.film_transparent=transparent;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=exposure;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA' if transparent else 'RGB';wd=bpy.data.worlds.new('w');s.world=wd;wd.use_nodes=True;return s
def world(c,k=1.):
    n=bpy.context.scene.world.node_tree;b=[q for q in n.nodes if q.type=='BACKGROUND'][0];b.inputs[0].default_value=(*c,1);b.inputs[1].default_value=k
def light(kind,loc,to,power,size=1.,c=(1,1,1),angle=.02):
    from mathutils import Vector
    l=bpy.data.lights.new('l',kind);l.energy=power;l.color=c
    if kind=='AREA':l.size=size
    if kind=='SUN':l.angle=angle
    if kind=='POINT':l.shadow_soft_size=size
    o=bpy.data.objects.new('l',l);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o);return o
def camera(loc,to,lens=50.,ortho=0.,dof=0.,focus=None):
    from mathutils import Vector
    c=bpy.data.cameras.new('c');c.lens=lens;c.clip_end=20000
    if ortho:c.type='ORTHO';c.ortho_scale=ortho
    if dof:c.dof.use_dof=True;c.dof.aperture_fstop=dof;c.dof.focus_distance=(Vector(focus or to)-Vector(loc)).length
    o=bpy.data.objects.new('c',c);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o);bpy.context.scene.camera=o;return o
def render(f):bpy.context.scene.render.filepath=f;bpy.ops.render.render(write_still=True)
