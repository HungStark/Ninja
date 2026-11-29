"""Build the original, reusable models for the spell arenas and export glTF."""

import math
import random
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(r"D:\Ninja")
COLLECTION = "Cuu An - Lanh dia"
scene = bpy.context.scene
previous_selection = list(bpy.context.selected_objects)
previous_active = bpy.context.view_layer.objects.active
collection = bpy.data.collections.new(COLLECTION)
scene.collection.children.link(collection)
rng = random.Random(185)


def material(name, color, glow=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*color, 1)
    shader = next(node for node in mat.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = 0.79
    if glow:
        shader.inputs["Emission Color"].default_value = (*color, 1)
        shader.inputs["Emission Strength"].default_value = glow
    return mat


bark = material("Bark | sienna", (.20, .075, .034))
bark_light = material("Bark | copper", (.38, .19, .075))
leaf_colors = [
    material("Leaf | deep jade", (.075, .25, .095)),
    material("Leaf | emerald", (.16, .43, .13)),
    material("Leaf | lime tip", (.37, .64, .16)),
]
stem = material("Stalk | forest green", (.12, .30, .08))
nodes = material("Bamboo | pale nodes", (.64, .58, .23))
petals = [
    material("Petal | plum", (.28, .035, .33)),
    material("Petal | orchid", (.63, .105, .48)),
    material("Petal | pale edge", (.92, .36, .64)),
]
heart = material("Bloom | luminescent heart", (.53, .86, .21), .42)
rock = material("Stone | glacial slate", (.15, .22, .28))
frost = material("Snow | bluish crust", (.69, .82, .89))
snow = material("Snow | powder", (.93, .96, 1))


def empty(name, location, parent=None):
    ob = bpy.data.objects.new(name, None)
    collection.objects.link(ob)
    ob.parent = parent
    ob.location = location
    return ob


def mesh(name, vertices, faces, parent, mat, smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.validate()
    data.update()
    ob = bpy.data.objects.new(name, data)
    collection.objects.link(ob)
    ob.parent = parent
    data.materials.append(mat)
    for polygon in data.polygons:
        polygon.use_smooth = smooth
    return ob


def tube(parent, name, points, radii, mat, sides=7):
    vertices = []
    for i, point in enumerate(points):
        p = Vector(point)
        direction = (Vector(points[min(i + 1, len(points) - 1)]) - Vector(points[max(0, i - 1)])).normalized()
        up = direction.cross(Vector((0, 1, 0)))
        if up.length_squared < 1e-5:
            up = direction.cross(Vector((1, 0, 0)))
        up.normalize()
        side = direction.cross(up)
        for j in range(sides):
            a = 2 * math.pi * j / sides
            vertices.append(p + (up * math.cos(a) + side * math.sin(a)) * radii[i])
    faces = [(i * sides + j, i * sides + (j + 1) % sides,
              (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j)
             for i in range(len(points) - 1) for j in range(sides)]
    faces += [tuple(reversed(range(sides))), tuple(range(len(vertices) - sides, len(vertices)))]
    return mesh(name, vertices, faces, parent, mat, True)


def bud(parent, name, pos, scale, mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1)
    ob = bpy.context.object
    for old_collection in list(ob.users_collection):
        old_collection.objects.unlink(ob)
    collection.objects.link(ob)
    ob.name = name
    ob.parent = parent
    ob.location = pos
    for vertex in ob.data.vertices:
        vertex.co *= rng.uniform(.87, 1.13)
        for i in range(3):
            vertex.co[i] *= scale[i]
    ob.data.materials.append(mat)
    return ob


def blade(parent, pos, angle, length, width, slope, mat, curved=0.18):
    forward = Vector((math.cos(angle), math.sin(angle), slope))
    side = Vector((-math.sin(angle), math.cos(angle), 0))
    center = Vector(pos)
    verts = []
    for t in (0, .25, .52, .78, 1):
        p = center + forward * (t * length)
        p.z += math.sin(t * math.pi) * curved - t * t * curved * .7
        w = (math.sin(t * math.pi) ** .86 + .025) * width
        verts.extend((p - side * w, p + Vector((0, 0, w * .29)), p + side * w))
    faces = [(i, i + 3, i + 4, i + 1) for i in range(0, 12, 3)]
    faces += [(i + 1, i + 4, i + 5, i + 2) for i in range(0, 12, 3)]
    mesh("Folded leaf", verts, faces, parent, mat, True)


def join_meshes(parent, name):
    objects = [ob for ob in parent.children if ob.type == "MESH"]
    if not objects:
        return
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    bpy.context.object.name = name


bloom = empty("DomainBloom", (0, 0, 0))
tube(bloom, "Arched stalk", [(0, 0, 0), (.12, .04, .65), (.07, .13, 1.28), (0, 0, 1.97)],
     [.18, .11, .085, .06], stem)
for i in range(7):
    blade(bloom, (.06, .02, .15 + i * .22), i * 2.4, .75 - i * .045, .18 - i * .012, .34,
          leaf_colors[i % 3])
head = empty("DomainBloomHead", (0, 0, 1.97), bloom)
bud(head, "Velvet cup", (0, -.07, 0), (.43, .31, .40), petals[0])
for ring, petals_count in enumerate((8, 6)):
    for i in range(petals_count):
        angle = 2 * math.pi * (i + .4 * ring) / petals_count
        axis = Vector((math.cos(angle), 0, math.sin(angle)))
        side = Vector((-axis.z, 0, axis.x))
        vertices = []
        for t in (0, .25, .5, .75, 1):
            p = axis * (.22 + t * (.78 - ring * .22))
            p.y = -.15 - .26 * t * t - .08 * math.sin(t * math.pi)
            width = (.015 + .235 * math.sin(t * math.pi)) * (1 - ring * .18)
            vertices.extend((p - side * width, p + Vector((0, -.1 * math.sin(t * math.pi), 0)), p + side * width))
        faces = [(q, q + 3, q + 4, q + 1) for q in range(0, 12, 3)]
        faces += [(q + 1, q + 4, q + 5, q + 2) for q in range(0, 12, 3)]
        mesh("Cupped petal", vertices, faces, head, petals[ring + 1], True)
for i in range(12):
    angle = i * 2.4
    radius = .22 * math.sqrt((i + 1) / 12)
    bud(head, "Glowing pollen", (math.cos(angle) * radius, -.34, math.sin(angle) * radius),
        (.052, .045, .052), heart)
join_meshes(bloom, "Curved flower stalk and foliage")
join_meshes(head, "Layered orchid bloom")


vine = empty("DomainVine", (3, 0, 0))
for side in range(4):
    points = []
    for i in range(18):
        t = i / 17
        angle = side * 1.8 + t * (4.2 + side * .54)
        radius = .16 + t * (.49 if side % 2 else .29)
        points.append((radius * math.cos(angle), radius * math.sin(angle), t * (1.63 + side * .33)))
    tube(vine, "Climbing tendril", points, [.085 * (1 - i / 19) + .012 for i in range(18)], stem, 6)
    for i in (3, 6, 9, 12, 15, 17):
        blade(vine, points[i], side * 1.82 + i * 1.8, .55 - .012 * i, .155, .32, leaf_colors[(i + side) % 3])
join_meshes(vine, "Braided tendrils and ivy")


bamboo = empty("DomainBamboo", (6, 0, 0))
for cane, (x, y, h) in enumerate(((-.32, -.16, 3.37), (.23, -.09, 3.91), (.14, .30, 3.08), (-.10, .22, 2.78))):
    points = [(x + math.sin(i) * .035 + i * .014 * (cane - 1), y + i * .023, h * i / 7) for i in range(8)]
    tube(bamboo, "Jade cane", points, [.124 - .012 * i for i in range(8)], leaf_colors[cane % 3], 9)
    for i in range(1, 7):
        px, py, pz = points[i]
        tube(bamboo, "Bamboo ridge", [(px, py, pz - .027), (px, py, pz + .028)],
             [.138 - i * .011] * 2, nodes, 9)
        if i < 3:
            continue
        angle = cane * 2.4 + i * 2.2
        tip = (px + math.cos(angle) * .59, py + math.sin(angle) * .59, pz + .26)
        tube(bamboo, "Side branch", [points[i], tip], [.043, .012], stem, 5)
        for j in range(5):
            t = .27 + j * .161
            origin = tuple(Vector(points[i]).lerp(Vector(tip), t))
            blade(bamboo, origin, angle + (-1 if j % 2 else 1) * .84, .53 - j * .045, .075, .05,
                  leaf_colors[(j + cane) % 3], .10)
join_meshes(bamboo, "Segmented canes and branches")


tree = empty("DomainWalnut", (9.3, 0, 0))
tube(tree, "Twisted trunk", [(0, 0, 0), (-.14, .10, .55), (-.25, .16, 1.28), (-.06, .1, 2.38), (.1, 0, 3.37)],
     [.42, .33, .24, .17, .08], bark, 11)
for i in range(7):
    a = i * 2.399
    tube(tree, "Flared root", [(math.cos(a) * 1.04, math.sin(a) * .98, .045),
         (math.cos(a) * .6, math.sin(a) * .6, .18), (-.12, .07, .66)], [.025, .13, .21], bark_light, 7)
    r = 1.14 + rng.random() * .42
    end = (math.cos(a) * r, math.sin(a) * r, 2.95 + rng.random() * .87)
    tube(tree, "Forked walnut limb", [(-.12, .07, 1.96 + i * .09),
        (end[0] * .61, end[1] * .62, end[2] - .37), end], [.17, .11, .037], bark, 7)
    for j in range(4):
        b = a + j * 2.4
        pos = (end[0] + math.cos(b) * .37, end[1] + math.sin(b) * .37, end[2] + .13 * j)
        bud(tree, "Walnut crown", pos, (.68, .61, .48), leaf_colors[(i + j) % 3])
        for k in range(3):
            blade(tree, pos, b + k * 2.1, .61, .14, .16, leaf_colors[(j + k) % 3], .12)
    if i % 2 == 0:
        bud(tree, "Walnut cluster", (end[0] * .87, end[1] * .87, end[2] - .56), (.15, .15, .21), bark_light)
for i in range(5):
    a = i * 2.4
    bud(tree, "Upper leaf canopy", (.57 * math.cos(a), .55 * math.sin(a), 4.18 + i * .07),
        (.74, .68, .49), leaf_colors[i % 3])
join_meshes(tree, "Gnarled walnut with foliage")


for variant in range(3):
    boulder = empty(f"DomainSnowRock{variant}", (13 + variant * 2.8, 0, 0))
    sides = 10
    angles = [i * 2 * math.pi / sides for i in range(sides)]
    radii = [rng.uniform(.82, 1.15) for _ in angles]
    top = [(math.cos(a) * r * .76 - .11, math.sin(a) * r * .65,
            rng.uniform(.65, .97) + .09 * math.cos(a)) for a, r in zip(angles, radii)]
    vertices = [(math.cos(a) * r * .88, math.sin(a) * r * .86, .02) for a, r in zip(angles, radii)]
    vertices += [(math.cos(a) * r * 1.14, math.sin(a) * r * .93, .29 + rng.random() * .17) for a, r in zip(angles, radii)]
    vertices += top + [(-.17, .03, 1.03)]
    faces = [(j + i * sides, (j + 1) % sides + i * sides, (j + 1) % sides + (i + 1) * sides, j + (i + 1) * sides)
             for i in range(2) for j in range(sides)]
    faces += [(2 * sides + j, 2 * sides + (j + 1) % sides, 3 * sides) for j in range(sides)]
    mesh("Angular slate", vertices, faces, boulder, rock)
    overhang = [(p[0] * 1.055, p[1] * 1.07, p[2] - (.13 if (j + variant) % 3 else .27)) for j, p in enumerate(top)]
    middle = [(p[0] * .58 - .08, p[1] * .63, .99 + rng.random() * .09) for p in top]
    snow_vertices = overhang + [(p[0], p[1], p[2] + .095) for p in top] + middle + [(-.15, 0, 1.16)]
    snow_faces = [(j + i * sides, (j + 1) % sides + i * sides, (j + 1) % sides + (i + 1) * sides, j + (i + 1) * sides)
                  for i in range(2) for j in range(sides)]
    snow_faces += [(2 * sides + j, 2 * sides + (j + 1) % sides, 3 * sides) for j in range(sides)]
    cap = mesh("Irregular powder cap", snow_vertices, snow_faces, boulder, snow, True)
    cap.data.materials.append(frost)
    for polygon in cap.data.polygons:
        if polygon.index < sides:
            polygon.material_index = 1
    join_meshes(boulder, "Slate with snow draping over the edges")


bpy.ops.object.select_all(action="DESELECT")
roots = [ob for ob in collection.objects if ob.parent is None]
locations = {ob: ob.location.copy() for ob in roots}
for root in roots:
    root.location = (0, 0, 0)
for ob in collection.objects:
    ob.select_set(True)
try:
    bpy.ops.export_scene.gltf(filepath=str(ROOT / "assets" / "spell-domain-models.glb"), export_format="GLB",
                              use_selection=True)
finally:
    for ob, location in locations.items():
        ob.location = location
    bpy.ops.object.select_all(action="DESELECT")
    for ob in previous_selection:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = previous_active

print("Exported spell-domain-models.glb with", len(roots), "original models.")
