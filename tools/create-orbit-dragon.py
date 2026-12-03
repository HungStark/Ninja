"""Build the fire dragon with Blender --background --factory-startup --python tools/create-orbit-dragon.py."""

import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
SCENE = "Hoa Long Cuong Vu"
RADIUS = 4
LENGTH = 16.25

RED = ("b22c19", "cc331b", "e44422", "f05a29", "ce3d20")
DARK = ("702027", "8d2424", "ab2a20")
BELLY = ("ca7943", "e8a860", "ffcb80", "f4b66b")
FIRE = ("f37319", "ff9828", "ffb83d", "ffce5a", "ffe285")
BONE = ("d58d48", "f1b974", "ffe7aa")


def srgb(hex_color):
    return tuple(int(hex_color[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (1,)


class Sculpt:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.random = random.Random(5804)

    def triangle(self, a, b, c, colors):
        self.faces.append((a, b, c))
        self.colors.append(self.random.choice(colors) if isinstance(colors, tuple) else colors)

    def section(self, points):
        start = len(self.vertices)
        self.vertices.extend(points)
        return list(range(start, len(self.vertices)))

    def connect(self, rows, palette):
        for index, (before, after) in enumerate(zip(rows, rows[1:])):
            for side in range(len(before)):
                end = (side + 1) % len(before)
                colors = palette(side, index)
                if (index + side) % 2:
                    self.triangle(before[side], before[end], after[end], colors)
                    self.triangle(before[side], after[end], after[side], colors)
                else:
                    self.triangle(before[side], before[end], after[side], colors)
                    self.triangle(before[end], after[end], after[side], colors)
        for k in range(1, len(rows[0]) - 1):
            self.triangle(rows[0][0], rows[0][k + 1], rows[0][k], palette(k, 0))
            self.triangle(rows[-1][0], rows[-1][k], rows[-1][k + 1], palette(k, len(rows) - 2))

    def loft(self, sections, colors, sides=12, stagger=False):
        rows = []
        for index, (s, y, width, height) in enumerate(sections):
            phase = ((index % 2) * .28 + .5) if stagger else .5
            rows.append(self.section([
                (math.cos(a) * width, y + math.sin(a) * height, s)
                for a in (math.tau * (j + phase) / sides for j in range(sides))
            ]))
        self.connect(rows, colors if callable(colors) else lambda *_: colors)

    def tube(self, sections, colors, sides=7, flatten=1):
        rows = []
        for index, (x, y, s, radius) in enumerate(sections):
            back = Vector(sections[max(0, index - 1)][:3])
            forward = Vector(sections[min(len(sections) - 1, index + 1)][:3])
            tangent = (forward - back).normalized()
            axis = Vector((0, 1, 0)) if abs(tangent.y) < .92 else Vector((1, 0, 0))
            right = axis.cross(tangent).normalized()
            up = tangent.cross(right)
            center = Vector((x, y, s))
            rows.append(self.section([
                center + radius * (right * math.cos(a) + up * (math.sin(a) * flatten))
                for a in (math.tau * j / sides for j in range(sides))
            ]))
        self.connect(rows, lambda *_: colors)

    def blade(self, sections, side_axis, colors, thickness=.22):
        rows = []
        axis = Vector(side_axis).normalized()
        for index, (x, y, s, width) in enumerate(sections):
            back = Vector(sections[max(0, index - 1)][:3])
            forward = Vector(sections[min(len(sections) - 1, index + 1)][:3])
            center = Vector((x, y, s))
            tangent = (forward - back).normalized()
            side = (axis - tangent * axis.dot(tangent)).normalized()
            normal = tangent.cross(side)
            rows.append(self.section([center + offset * width for offset in (
                side, normal * thickness, -side, -normal * thickness
            )]))
        self.connect(rows, lambda edge, _: colors[1:] if edge < 2 else colors[:-1])

    def ellipsoid(self, x, y, s, rx, ry, rz, colors, roll=0):
        rows = []
        for i in range(5):
            latitude = -math.pi / 2 + math.pi * i / 4
            cross = max(.003, math.cos(latitude))
            points = []
            for j in range(8):
                a = math.tau * j / 8
                dx, dy = rx * cross * math.cos(a), ry * cross * math.sin(a)
                points.append((x + dx * math.cos(roll) - dy * math.sin(roll),
                               y + dx * math.sin(roll) + dy * math.cos(roll), s + rz * math.sin(latitude)))
            rows.append(self.section(points))
        self.connect(rows, lambda *_: colors)


def interpolate(keys, s):
    for a, b in zip(keys, keys[1:]):
        if s <= b[0]:
            t = (s - a[0]) / (b[0] - a[0])
            return tuple(x + (y - x) * t for x, y in zip(a[1:], b[1:]))
    return keys[-1][1:]


def wrapped(point, pulse):
    x, y, s = point
    back = max(0, s - .23)
    angle = back / RADIUS
    t = max(0, min(1.17, s / LENGTH))
    ripple = math.sin(t * 9) * (t ** .65) * pulse
    radius = RADIUS + .23 * ripple
    bx = radius * math.cos(angle) - RADIUS + x * math.cos(angle)
    by = ((RADIUS + x) * math.sin(angle) + (radius - RADIUS) * math.sin(angle)) if back else s - .23
    altitude = .36 + .27 * math.sin(t * 5.5) - .37 * t + .21 * ripple
    return bx, -by + .23, y + altitude


def dragon_body(body, flame):
    profile = [
        (-.18, 0, .36, .37), (.8, .01, .47, .42), (2.35, .03, .63, .50),
        (4.2, -.02, .53, .43), (6.75, -.015, .45, .38), (8.2, 0, .48, .38),
        (9.65, 0, .43, .37), (11.9, 0, .33, .30), (13.5, 0, .22, .20),
        (14.9, 0, .14, .135), (LENGTH, 0, .026, .030)
    ]
    sections = [(-.18 + (LENGTH + .18) * i / 49) for i in range(50)]
    body.loft([(s, *interpolate(profile, s)) for s in sections],
              lambda j, _: BELLY if j in (7, 8, 9, 10) else RED if j in (0, 1, 2, 3, 4, 5) else DARK,
              stagger=True)
    for i in range(19):
        s = .60 + i * .76
        height = interpolate(profile, s)[2]
        reach = .71 + .30 * math.sin(i * 1.7)
        base = height * .88
        flame.blade([(0, base-.07, s-.24, .23),
                     (.02, base+.18, s+.12, .26),
                     (.02, base+.44, s+.35, .16),
                     (.03, base+.56, s+reach, .006)], (0, 1, 0), FIRE)
    for s, size, stride in [(2.5, 1, 1), (9.35, .86, -1)]:
        for side in (-1, 1):
            def limb(points, palette, sides=8):
                body.tube([(side*x*size, y*size, s+z*size, r*size) for x, y, z, r in points],
                          palette, sides)
            offset = side * .11
            limb([(.29,-.06,0,.29),(.56,-.14,.09,.29),(.81,-.24,.23*stride,.24),
                  (.96,-.37,.48*stride,.19),(.97,-.51,.63*stride,.14),
                  (1.05,-.64,.45*stride+offset,.13),(1.13,-.69,.28*stride+offset,.14)], RED)
            for j in range(3):
                x = 1.04 + j*.11
                end = .20*stride + offset - abs(j-1)*.05
                limb([(x-.04,-.65,.38*stride+offset,.080),(x,-.72,end,.073),
                      (x+.07,-.77,end-.15,.052)], RED, 6)
                flame.tube([(side*(x+.07)*size,-.76*size,s+(end-.12)*size,.056*size),
                            (side*(x+.105)*size,-.81*size,s+(end-.22)*size,.051*size),
                            (side*(x+.11)*size,-.91*size,s+(end-.26)*size,.030*size),
                            (side*(x+.075)*size,-.98*size,s+(end-.255)*size,.004)], BONE, 5)
    for side, span in [(-1, .72), (1, .68), (0, .62), (-.57, .47), (.51, .41)]:
        s = LENGTH-1
        flame.blade([(0,.07,s,.13),(.13*side,.23,s+.38,.23),
                     (.54*side,.33,s+.93,.32),(span*side,.20,s+1.38,.19),
                     (.82*side,.32,s+1.92-abs(side)*.25,.004)], (1, .25, 0), FIRE)


def dragon_head(body, flame):
    body.loft([(-1.83,.01,.12,.07),(-1.68,-.018,.29,.11),(-1.39,.01,.39,.19),
               (-1.10,.065,.37,.21),(-.79,.15,.43,.30),(-.45,.16,.58,.40),
               (-.13,.12,.59,.40),(.22,.04,.51,.35),(.54,.01,.34,.32)], RED, 12, True)
    body.loft([(-1.69,-.17,.15,.04),(-1.4,-.205,.28,.07),(-1.12,-.225,.32,.10),
               (-.79,-.235,.42,.12),(-.40,-.194,.50,.17),(-.02,-.115,.41,.16)], DARK, 10)
    body.loft([(-1.63,-.295,.10,.037),(-1.42,-.31,.25,.065),(-1.09,-.33,.33,.095),
               (-.70,-.315,.42,.12),(-.25,-.215,.44,.17),(.05,-.089,.34,.095)],
              lambda j,_: RED if j<5 else BELLY, 10)
    for side in (-1, 1):
        def tube(points,palette,sides=7,flatten=1):
            return flame.tube([(side*x,y,s,r) for x,y,s,r in points],palette,sides,flatten)
        def blade(points, axis=(0,1,0), palette=FIRE):
            return flame.blade([(side*x,y,s,w) for x,y,s,w in points],axis,palette)
        body.ellipsoid(side*.392,.222,-.91,.106,.115,.205,DARK,side*.32)
        flame.ellipsoid(side*.463,.239,-.945,.056,.085,.116,("ffda52","ffec8c"),side*.42)
        body.ellipsoid(side*.507,.245,-.972,.012,.057,.035,("180e14","371218"),side*.4)
        body.ellipsoid(side*.244,.106,-1.605,.082,.035,.091,("461b1d","6c2120"))
        body.tube([(side*x,y,s,r) for x,y,s,r in [
            (.24,.214,-1.16,.065),(.38,.333,-.94,.093),(.50,.405,-.72,.102),
            (.57,.41,-.46,.076),(.71,.48,-.23,.008)]], DARK, 6,.78)
        for i,s in enumerate((-1.47,-1.20,-.92,-.63)):
            root=.22+i*.069
            tube([(root,-.137,s,.070-i*.007),(root+.015,-.257+i*.011,s-.03,.051),
                  (root-.025,-.341+i*.019,s+.035,.007)], BONE, 6)
        tube([(.29,-.315,-1.21,.073),(.305,-.25,-1.272,.054),
              (.29,-.155,-1.30,.032),(.26,-.092,-1.30,.005)], BONE, 6)
        tube([(.37,.45,-.24,.17),(.58,.70,-.04,.17),(.72,.93,.21,.13),
              (.91,1.08,.55,.082),(1.10,1.15,.97,.049),(1.29,1.12,1.24,.006)], FIRE, 8)
        tube([(.56,.71,.11,.10),(.78,.91,.05,.08),(1.16,1.01,-.12,.027),(1.27,1.04,-.22,.007)],
             BONE, 7)
        tube([(.34,-.135,-1.55,.049),(.53,-.218,-1.73,.041),(.84,-.223,-1.80,.036),
              (1.09,-.18,-1.61,.034),(1.27,-.08,-1.29,.031),(1.55,.08,-.99,.021),
              (1.86,.14,-.88,.014),(2.15,.16,-.95,.004)], FIRE, 5)
        tube([(.48,.045,-1.14,.041),(.70,.17,-1.21,.036),(.97,.37,-1.25,.027),
              (1.20,.62,-1.09,.024),(1.41,.73,-.77,.018),(1.63,.76,-.48,.013),
              (1.91,.85,-.17,.005)], BONE, 5)
        for i in range(6):
            z = -.73 + i * .24
            y = .16+i*.048
            sweep = .45+.12*math.sin(i*1.84)
            blade([(.43,y,z,.164),(.79,y+.11,z+.19,.20),(1.04+sweep,y+.24,z+.63,.115),
                   (1.24+sweep,y+.34,z+1.12,.004)])
        for i in range(3):
            z = -.57+i*.23
            blade([(.30,.43,z,.10),(.44,.57,z+.22,.14),(.53,.70,z+.46,.075),
                   (.62,.84,z+.94,.004)], (1,0,0))
        blade([(.20,-.295,-1.44,.076),(.33,-.43,-1.24,.13),(.46,-.48,-.97,.10),
               (.61,-.46,-.54,.004)], (0,1,0), BONE+FIRE)


def material(name, warm, strength):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    shader = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
    palette = nodes.new("ShaderNodeVertexColor")
    palette.layer_name = "Color"
    mat.node_tree.links.new(palette.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = .77
    shader.inputs["Emission Color"].default_value = warm
    shader.inputs["Emission Strength"].default_value = strength
    mat.diffuse_color = (.65,.135,.035,1) if strength<.30 else (1,.51,.08,1)
    return mat


def build_mesh(collection, rig, name, sculpt, mat):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([wrapped(p,0) for p in sculpt.vertices], [], sculpt.faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.parent = rig
    mesh.materials.append(mat)
    color = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    mesh.color_attributes.active_color = color
    for poly, shade in zip(mesh.polygons, sculpt.colors):
        rgba = srgb(shade)
        for index in poly.loop_indices:
            color.data[index].color_srgb = rgba
    obj.shape_key_add(name="Basis")
    for name, pulse in [("RippleLeft", 1), ("RippleRight", -1)]:
        key = obj.shape_key_add(name=name)
        for vertex, point in zip(key.data, sculpt.vertices):
            vertex.co = wrapped(point, pulse)
    return obj


def preview(scene):
    studio = bpy.data.collections.new("Preview only")
    scene.collection.children.link(studio)
    center = Vector((-3.6, .25, .38))
    lens = bpy.data.cameras.new("Dragon preview")
    lens.type = "ORTHO"
    lens.ortho_scale = 12
    camera = bpy.data.objects.new("Dragon preview", lens)
    camera.location = (1.7,-9,13)
    camera.rotation_euler = (center-camera.location).to_track_quat("-Z","Y").to_euler()
    studio.objects.link(camera)
    scene.camera = camera
    scene.render.resolution_x=960
    scene.render.resolution_y=830
    for name,position,energy,color in [
        ("Warm key",(2,-4,9),1900,(1,.78,.56)),
        ("Soft fill",(-7,3,6),1150,(.65,.76,1)),
    ]:
        data = bpy.data.lights.new(name, "AREA")
        data.energy,data.color,data.size=energy,color,7
        light = bpy.data.objects.new(name, data)
        light.location = position
        light.rotation_euler = (center-light.location).to_track_quat("-Z","Y").to_euler()
        studio.objects.link(light)


def build(export_model=True):
    scene = bpy.data.scenes.new(SCENE)
    scene.render.fps = 30
    scene.frame_end = 72
    collection = bpy.data.collections.new("Game mesh")
    scene.collection.children.link(collection)
    rig = bpy.data.objects.new("EmberOrbitDragon", None)
    collection.objects.link(rig)
    rig.empty_display_size = .22
    body, flame = Sculpt(), Sculpt()
    dragon_body(body, flame)
    dragon_head(body, flame)
    model = [
        build_mesh(collection,rig,"EmberOrbitBody",body,material("Crimson scales",(.22,.029,.007,1),.21)),
        build_mesh(collection,rig,"EmberOrbitFlame",flame,material("Golden flame and claws",(1,.26,.019,1),.36)),
    ]
    out = ROOT / "assets" / "ember-orbit-dragon.glb"
    bpy.context.window.scene = scene
    for obj in [rig,*model]:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    if export_model:
        bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", use_selection=True,
                                  export_animations=False)
    for obj in model:
        for frame in (1,19,37,55,72):
            wave = math.sin((frame-1)/71*math.tau)
            for name, weight in [("RippleLeft",max(0,wave)),("RippleRight",max(0,-wave))]:
                key=obj.data.shape_keys.key_blocks[name]
                key.value=weight
                key.keyframe_insert(data_path="value",frame=frame)
    scene.frame_set(1)
    scene["description"] = "Original low-poly fire dragon for Hoa Long Cuong Vu. Export pivot is at the head; flight and spell timing are controlled by the game."
    scene.world = bpy.data.worlds.new("Warm studio")
    scene.world.use_nodes = True
    background = next(node for node in scene.world.node_tree.nodes if node.type == "BACKGROUND")
    background.inputs["Color"].default_value=(.24,.22,.18,1)
    background.inputs["Strength"].default_value=.48
    preview(scene)
    viewport=scene.camera.rotation_euler.to_quaternion()
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=="VIEW_3D":
                view=area.spaces.active
                view.region_3d.view_location=(-3.6,.25,.38)
                view.region_3d.view_distance=14
                view.region_3d.view_rotation=viewport
                view.shading.color_type="VERTEX"
    source = ROOT / "assets" / "ember-orbit-dragon.blend"
    if bpy.app.background:
        for other in list(bpy.data.scenes):
            if other != scene:
                bpy.data.scenes.remove(other)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True)
    else:
        bpy.data.libraries.write(str(source), {scene}, fake_user=True, compress=True)
    print(f"Saved {source}. {sum(len(o.data.polygons) for o in model)} triangles. Exported game mesh: {export_model}.")


if __name__ == "__main__":
    build(export_model="--source-only" not in sys.argv)
