"""Build Phong Thuẫn Thiên Thành with Blender --background --factory-startup --python tools/create-wind-ward.py."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


ASSETS = Path(__file__).resolve().parents[1] / "assets"


def ribbon(radius, angle, sweep, height, rise, breadth, billow, lean):
    vertices, uvs, faces = [], [], []
    steps, strips = 32, 4
    for i in range(steps + 1):
        t = i / steps
        phase = angle + sweep * t
        taper = max(.006, math.sin(math.pi * t) ** .78)
        for strip in range(strips + 1):
            v = strip / strips
            side = (v - .5) * breadth * taper
            r = radius + side * lean + .075 * math.sin(math.tau * t + angle)
            z = height + rise * (t - .5) + math.sin(math.pi * t) * billow + side
            vertices.append((r * math.cos(phase), r * math.sin(phase), z))
            uvs.append((t, v))
            if i < steps and strip < strips:
                k = i * (strips + 1) + strip
                faces.append((k, k + 1, k + strips + 2, k + strips + 1))
    return vertices, uvs, faces


def layer(collection, root, name, specs, color, opacity):
    vertices, uvs, faces = [], [], []
    for spec in specs:
        points, coordinates, quads = ribbon(*spec)
        start = len(vertices)
        vertices.extend(points)
        uvs.extend(coordinates)
        faces.extend(tuple(start + i for i in quad) for quad in quads)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    uv = mesh.uv_layers.new(name="Flow")
    for loop in mesh.loops:
        uv.data[loop.index].uv = uvs[loop.vertex_index]
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = next(node for node in mat.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = .65
    shader.inputs["Alpha"].default_value = opacity
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = .55
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.parent = root
    return obj


def preview(scene):
    collection = bpy.data.collections.new("Preview only")
    scene.collection.children.link(collection)
    target = Vector((0, 0, 1.3))
    lens = bpy.data.cameras.new("Wind ward preview")
    lens.type = "ORTHO"
    lens.ortho_scale = 6.1
    camera = bpy.data.objects.new("Wind ward preview", lens)
    camera.location = (5, -7, 7.5)
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    collection.objects.link(camera)
    scene.camera = camera
    scene.render.resolution_x = scene.render.resolution_y = 850
    light = bpy.data.lights.new("Soft key", "AREA")
    light.energy = 800
    light.size = 5
    lamp = bpy.data.objects.new("Soft key", light)
    lamp.location = camera.location
    lamp.rotation_euler = camera.rotation_euler
    collection.objects.link(lamp)
    scene.world = bpy.data.worlds.new("Airflow preview")
    scene.world.use_nodes = True
    background = next(node for node in scene.world.node_tree.nodes if node.type == "BACKGROUND")
    background.inputs["Color"].default_value = (.065, .105, .12, 1)
    background.inputs["Strength"].default_value = .6


def build(export_model=True):
    scene = bpy.data.scenes.new("Phong Thuan Thien Thanh")
    scene.render.fps = 30
    scene.frame_end = 150
    collection = bpy.data.collections.new("Wind shield")
    scene.collection.children.link(collection)
    root = bpy.data.objects.new("WindWard", None)
    collection.objects.link(root)
    root.empty_display_size = .15
    # Offset the curved sheets so the shield surrounds the body without covering the face.
    sheets = [
        (1.86, .18, 2.14, 1.00, .98, .96, .30, .28),
        (1.93, 2.31, 2.02, 1.31, -.80, .99, .12, -.32),
        (1.82, 4.41, 2.04, 1.05, 1.30, 1.02, .43, .22),
        (1.61, 1.24, 1.93, 1.87, .74, .58, .22, -.34),
        (1.63, 4.60, 1.80, 1.89, .62, .59, .15, -.29),
    ]
    currents = [
        (1.84, .22, 2.10, .40, .52, .27, .17, .45),
        (1.99, 2.65, 1.91, .43, .32, .22, .19, .36),
        (1.88, 4.55, 1.82, .53, .50, .24, .17, .42),
        (2.02, .85, 1.88, 1.16, .75, .21, .26, -.38),
        (2.00, 3.13, 1.70, 1.21, -.93, .21, .22, .35),
        (1.92, 5.14, 1.55, 1.26, .45, .23, .27, .38),
        (1.65, 1.59, 1.96, 2.02, .43, .21, .28, -.46),
        (1.72, 4.55, 1.62, 2.06, .40, .19, .23, -.31),
    ]
    crests = [
        (2.11, .70, 1.01, .49, .22, .155, .12, .4),
        (2.04, 1.92, .68, 1.21, .28, .147, .10, -.3),
        (2.08, 3.41, .99, .67, .46, .145, .16, .3),
        (2.01, 5.21, 1.29, .90, .39, .132, .20, .2),
        (1.76, 3.12, .96, 2.23, .31, .142, .16, .4),
        (1.67, .14, .79, 2.30, .29, .127, .13, .3),
    ]
    layers = [
        layer(collection, root, "WindWardShell", sheets, (.26, .72, .63), .24),
        layer(collection, root, "WindWardCurrents", currents, (.47, .92, .80), .72),
        layer(collection, root, "WindWardCrests", crests, (.82, 1, .92), .92),
    ]
    bpy.context.window.scene = scene
    for obj in (root, *layers):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root
    if export_model:
        bpy.ops.export_scene.gltf(filepath=str(ASSETS / "wind-ward.glb"), export_format="GLB",
                                  use_selection=True, export_animations=False)

    for obj, radians in zip(layers, (.95, 3.10, 4.40)):
        obj.keyframe_insert(data_path="rotation_euler", index=2, frame=1)
        obj.rotation_euler.z = radians * 5
        obj.keyframe_insert(data_path="rotation_euler", index=2, frame=150)
    scene.frame_set(1)
    preview(scene)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.region_3d.view_location = (0, 0, 1.3)
                view.region_3d.view_rotation = scene.camera.rotation_euler.to_quaternion()
                view.region_3d.view_distance = 8
                view.shading.color_type = "MATERIAL"
    for obj in (root, *layers):
        obj.select_set(False)

    source = ASSETS / "wind-ward.blend"
    if bpy.app.background:
        for other in list(bpy.data.scenes):
            if other != scene:
                bpy.data.scenes.remove(other)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True)
    else:
        bpy.data.libraries.write(str(source), {scene}, fake_user=True, compress=True)
    print(f"Saved {source}. {sum(len(o.data.polygons)*2 for o in layers)} triangles. Exported game mesh: {export_model}.")


if __name__ == "__main__":
    build(export_model="--source-only" not in sys.argv)
