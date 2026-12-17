"""Build the editable Sunburst studio from the exact game meshes in a clean Blender process."""
import bpy
from mathutils import Matrix, Quaternion, Vector
from pathlib import Path
import contextlib, io

ROOT = Path(__file__).resolve().parents[1]
if not bpy.app.background:
    raise RuntimeError("Run this script using --background --factory-startup")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
with contextlib.redirect_stdout(io.StringIO()):
    bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/hero-sunburst.glb'))
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
hero = rig.users_scene[0]
hero.name = '01 · Sunburst'
bpy.context.window.scene = hero
rig.hide_set(True)
for side, angle in [('L',1.25),('R',-1.25)]:
    bone = rig.pose.bones['J_Bip_'+side+'_UpperArm']
    rest = rig.matrix_world @ bone.bone.matrix_local
    p = rest.translation
    rot = Quaternion(Vector((0,1,0)),angle).to_matrix().to_4x4()
    bone.matrix = rig.matrix_world.inverted() @ Matrix.Translation(p) @ rot @ Matrix.Translation(-p) @ rest
rig.hide_set(False)
rig.show_in_front=False
rig.data.display_type='STICK'
bpy.context.view_layer.update()
forge = bpy.data.scenes.new('02 · Forge')
parts = {'body':(0,0,0),'shoulderL':(.224,.03,1.416),'shoulderR':(-.224,.03,1.416),
         'hip':(.099,0,.982),'shin':(.105,0,.59),'wrist':(.33,0,1.126)}
kits = sorted(o.name[:-5] for o in bpy.data.objects if o.name.endswith('_body'))
assert len(kits)==21, kits
for i,kit in enumerate(kits):
    c = bpy.data.collections.new(kit)
    forge.collection.children.link(c)
    offset = Vector(((i%7-3)*1.20,0,(2-i//7)*1.73))
    for part, pos in parts.items():
        obj = bpy.data.objects[kit+'_'+part]
        for old in list(obj.users_collection):
            old.objects.unlink(obj)
        obj.parent = None
        c.objects.link(obj)
        obj.location = offset + Vector(pos)
        if part in ('hip','shin','wrist'):
            other = obj.copy()
            c.objects.link(other)
            other.location.x -= 2*pos[0]
for scene in list(bpy.data.scenes):
    if scene not in (hero,forge):
        bpy.data.scenes.remove(scene)
for scene,z,size,w,h in [(hero,.93,2.1,800,1050),(forge,2.64,8.6,1680,920)]:
    bpy.context.window.scene=scene
    scene.world = bpy.data.worlds.new(scene.name)
    scene.world.color = (.28,.28,.32)
    scene.render.resolution_percentage=100
    scene.render.resolution_x=w
    scene.render.resolution_y=h
    scene.view_settings.view_transform='Standard'
    camera = bpy.data.objects.new('Front',bpy.data.cameras.new('Front'))
    scene.collection.objects.link(camera)
    camera.data.type='ORTHO'
    camera.data.ortho_scale=size
    camera.location=(0,-8,z)
    camera.rotation_euler=(1.570796,0,0)
    scene.camera=camera
    for name,loc,energy in [('Key',(-3,-5,z+5),600),('Fill',(4,-4,z+2),330),('Rim',(1,4,z+3),450)]:
        lamp=bpy.data.objects.new(name,bpy.data.lights.new(name,'AREA'))
        scene.collection.objects.link(lamp)
        lamp.location=loc
        lamp.rotation_euler=(Vector((0,0,z))-lamp.location).to_track_quat('-Z','Y').to_euler()
        lamp.data.energy=energy
        lamp.data.shape='DISK'
        lamp.data.size=5
    bpy.ops.object.select_all(action='DESELECT')
bpy.context.window.scene=hero
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.overlay.show_overlays=False
        space.shading.color_type='VERTEX'
        space.shading.light='STUDIO'
        space.region_3d.view_perspective='CAMERA'
        space.region_3d.view_camera_zoom=10
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'assets/hero-sunburst.blend'),compress=True)
