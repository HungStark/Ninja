"""Build the shared spell meshes in Blender and export their game-space pivots to glTF."""

from math import cos, pi, sin
from pathlib import Path
import random

import bpy
import bmesh
from mathutils import Vector


OUTPUT = Path(__file__).resolve().parents[1] / "assets" / "spell-models.glb"
COLLECTION = "Cuu An - Spell Models"


def rgb(hex_color):
    srgb = [int(hex_color[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4 for c in srgb) + (1,)


def material(name, emission, roughness):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    attribute = mat.node_tree.nodes.get("Spell Palette") or mat.node_tree.nodes.new("ShaderNodeVertexColor")
    attribute.name = "Spell Palette"
    attribute.layer_name = "Palette"
    mat.node_tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = roughness
    color, strength = emission
    shader.inputs["Emission Color"].default_value = rgb(color)
    shader.inputs["Emission Strength"].default_value = strength
    return mat


class Model:
    def __init__(self, name, smooth=False):
        self.name = name
        self.smooth = smooth
        self.points = []
        self.faces = []
        self.colors = []

    def add(self, points, faces, colors):
        offset = len(self.points)
        self.points.extend(points)
        self.faces.extend(tuple(offset + i for i in face) for face in faces)
        self.colors.extend([colors] * len(faces) if isinstance(colors, str) else colors)

    def rings(self, rings, colors, cap=True):
        sides = len(rings[0])
        faces = [
            (i * sides + j, i * sides + (j + 1) % sides,
             (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j)
            for i in range(len(rings) - 1) for j in range(sides)
        ]
        if cap:
            faces += [tuple(reversed(range(sides))), tuple(range((len(rings) - 1) * sides, len(rings) * sides))]
        self.add([p for ring in rings for p in ring], faces, colors)

    def sweep(self, points, radii, color, sides=6):
        points = [Vector(p) for p in points]
        rings = []
        for i, (p, radius) in enumerate(zip(points, radii)):
            axis = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
            guide = Vector((0, 1, 0) if abs(axis.y) < .93 else (1, 0, 0))
            u = axis.cross(guide).normalized()
            v = axis.cross(u)
            rings.append([p + radius * (u * cos(j * 2 * pi / sides) + v * sin(j * 2 * pi / sides)) for j in range(sides)])
        self.rings(rings, color)

    def loft(self, sections, colors, sides=8):
        """Oval cross-sections along Z, listed as (z, y center, half width, half height)."""
        rings = [[(w * cos(a * 2 * pi / sides), y + h * sin(a * 2 * pi / sides), z)
                  for a in range(sides)] for z, y, w, h in sections]
        if isinstance(colors, tuple):
            rng = random.Random(len(self.points))
            colors = rng.choices(colors, weights=[7] + [2] * (len(colors) - 1), k=(len(rings) - 1) * sides + 2)
        self.rings(rings, colors)

    def stone(self, center, scale, colors, detail=2, seed=0):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=1)
        bm.verts.index_update()
        rng = random.Random(seed)
        points = []
        for v in bm.verts:
            f = rng.uniform(.88, 1.12)
            points.append(tuple(center[i] + v.co[i] * scale[i] * f for i in range(3)))
        faces = [tuple(v.index for v in f.verts) for f in bm.faces]
        self.add(points, faces, rng.choices(colors, weights=[9] + [2] * (len(colors) - 1), k=len(faces)))
        bm.free()

    def blade(self, base, tip, left, right, ridge, color, highlight):
        self.add([base, left, tip, right, ridge],
                 [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 3, 2, 1)],
                 [color, highlight, highlight, color, color])

    def object(self, collection, mat):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata([(x, -z, y) for x, y, z in self.points], [], self.faces, shade_flat=not self.smooth)
        mesh.update()
        bm = bmesh.new()
        bm.from_mesh(mesh)
        # Set a consistent order before recalculating normals on closed parts.
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        palette = mesh.color_attributes.new(name="Palette", type="FLOAT_COLOR", domain="CORNER")
        for poly, color in zip(mesh.polygons, self.colors):
            for loop in poly.loop_indices:
                palette.data[loop].color = rgb(color)
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.name, mesh)
        collection.objects.link(obj)
        return obj


FIRE = ("e94619", "f87622", "91241f", "ffae39")
BONE = "ffe1a0"
INK = "281416"
SHADOW = ("271742", "37215f", "1c102e", "544293")
SHADOW_EDGE = "b59aff"
SHADOW_INK = "160e25"
WATER = ("079bbd", "087299", "23518c", "25c6dd")
FOAM = "c2fbff"
STORM = ("7655f0", "5b40bd", "a682ff", "9edcff")
WHITE = "e8f6ff"


def dragon_assets():
    head = Model("EmberDragonHead")
    head.loft([(-1.93, -.09, .20, .11), (-1.64, -.04, .50, .21), (-.96, .10, .59, .34),
               (-.42, .23, .87, .59), (.29, .19, .72, .63), (.86, .06, .55, .39)], FIRE, 10)
    jaw = Model("EmberDragonJaw")
    jaw.loft([(-1.85, -.42, .22, .065), (-1.48, -.45, .48, .13), (-.81, -.43, .53, .18),
              (-.24, -.36, .48, .24)], ("be321b", "f16320", INK))
    for side in (-1, 1):
        s = side
        head.sweep([(s * .49, .53, .04), (s * .77, .93, .45), (s * .99, 1.18, .95),
                    (s * .96, 1.50, 1.22)], [.22, .19, .105, .006], BONE)
        head.sweep([(s * .81, .14, -.11), (s * 1.15, .17, .53), (s * 1.45, .60, .92)], [.19, .11, .005], "ffa03a")
        head.stone((s * .66, .31, -.63), (.15, .09, .21), (BONE, "ffad39"), 1, 20 + s)
        head.stone((s * .77, .32, -.68), (.039, .063, .065), (INK,), 1, 14)
        head.sweep([(s * .41, -.03, -1.54), (s * 1.04, -.16, -1.32), (s * 1.57, .15, -.86),
                    (s * 1.69, .46, -.28), (s * 1.36, .68, .35)], [.046, .047, .041, .023, .004], "ffc660")
        for i in range(4):
            z = -1.64 + i * .24
            head.sweep([(s * .34, -.19 - i * .012, z), (s * .39, -.39 - i * .014, z + .08)],
                       [.067, .003], BONE, 5)
            jaw.sweep([(s * .39, -.39, z + .12), (s * .42, -.25, z + .14)], [.047, .002], BONE, 5)
        for i in range(3):
            head.blade((s * .54, .33, -.14 + i * .22), (s * (1.43 - i * .12), .68 + i * .22, .78 + i * .33),
                       (s * .94, .27, .47 + i * .22), (s * .83, .60, .38 + i * .22),
                       (s * 1.02, .52, .55 + i * .22), "bf2b21", "ff8e27")
    segment = Model("EmberDragonScale")
    segment.loft([(-.41, 0, .58, .56), (-.18, .01, .97, .75), (.20, .02, .94, .71),
                  (.42, 0, .54, .5)], FIRE, 8)
    segment.blade((0, .53, -.31), (0, 1.46, .39), (-.24, .86, .03), (.24, .86, .03),
                  (0, 1.04, .10), "c93b1e", "ffb33a")
    for s in (-1, 1):
        segment.blade((s * .78, .02, -.3), (s * 1.09, .24, .32), (s * .84, .47, .05),
                      (s * .86, -.21, .04), (s * 1.01, .12, .10), "bb331b", "f77b2b")
        segment.sweep([(s * .33, -.57, -.24), (s * .44, -.64, .08), (s * .27, -.56, .29)],
                      [.038, .054, .020], "ffc057", 4)
    tail = Model("EmberDragonTail")
    tail.sweep([(0, 0, -.24), (0, .07, .24), (0, .19, .52), (0, .12, .84)], [.15, .14, .095, .006], "ed5a1f")
    for s in (-1, 1):
        tail.blade((0, .03, -.18), (s * .46, .36, 1.06), (s * .22, .29, .38), (s * .28, .04, .52),
                   (s * .26, .16, .52), "ac261b", "ff9f30")
    return [head, jaw, segment, tail]


def meteor_asset():
    meteor = Model("EmberMeteor")
    rng = random.Random(83)
    # Angular crust plates share a recessed molten core.
    meteor.stone((0, 0, 0), (.95, .92, 1.02), ("ff5c19", "ffa429", "ffcb4c"), 2, 22)
    for i in range(13):
        y = 1 - 2 * (i + .5) / 13
        r = (1 - y * y) ** .5
        a = i * 2.39996
        p = (cos(a) * r * .82, y * .79, sin(a) * r * .9)
        s = rng.uniform(.32, .44)
        meteor.stone(p, (s, s * .84, s * 1.18), ("3f2527", "694038", "251e25", "a23e29"), 2, i)
    return meteor


def wave_asset():
    wave = Model("TidalBreaker", smooth=True)
    profile = [
        (0, -3.15, "136782"), (.18, -2.68, "1989a5"), (.29, -2.36, "269eb3"), (.47, -1.84, "1bb1cb"),
        (.65, -1.42, "40c7df"), (.79, -1.04, "65d8e5"), (.91, -.73, "a3edf3"),
        (1, .15, FOAM), (.96, .97, FOAM),
        (.84, 1.64, "afeefa"), (.68, 1.94, "5fd5e8"), (.58, 1.65, "1099bf"),
        (.72, 1.08, "187f9f"), (.64, .47, "105a82"), (.30, .34, "0a6f91"),
        (.09, 1.68, "33aac2"), (0, 3.15, "126883"),
    ]
    def surface(x, y, z):
        taper = 1 - .82 * (abs(x) * 2) ** 8
        ruffle = sin(x * 50) * .022 + cos(x * 28) * .035
        return x, y * (taper + ruffle), z * (.88 + taper * .12) - x * x * 3

    rings = [[surface(i / 32 - .5, y, z) for y, z, _ in profile] for i in range(33)]
    colors = [profile[j][2] for _ in range(32) for j in range(len(profile))] + ["087698"] * 2
    wave.rings(rings, colors)
    for i in range(21):
        x = (i / 20 - .5) * .92
        length = 2 + i % 6
        line = [surface(x + sin(j * 1.1 + i * .42) * .012, y + .008, z - .032)
                for j, (y, z, _) in enumerate(profile[7:7 - length:-1])]
        # This mesh is scaled 12× in width and 5× in height at cast time.
        wave.sweep(line, [.0012 + .0032 * sin(j * pi / (len(line) - 1)) for j in range(len(line))],
                   FOAM if i % 3 else "80dbea", 4)
    return wave


def ship_asset():
    ship = Model("TideCorsair")
    timber = ("362838", "563751", "29505d", "885949")
    # Tapered prow, raised stern and a deck built into the hull's cap.
    stations = [(-2.83, .61, .76), (-2.36, 1, .48), (-1.62, 1.18, .44), (0, 1.24, .42),
                (1.5, .97, .53), (2.25, .54, .78), (2.98, .035, 1.08)]
    rings = [[(0, -.75 + abs(z) * .17, z), (w * .67, -.45, z), (w, top, z), (w * .91, top + .06, z),
              (-w * .91, top + .06, z), (-w, top, z), (-w * .67, -.45, z)]
             for z, w, top in stations]
    ship.rings(rings, [timber[j % 4] if j != 3 else "a57450"
                       for i in range(len(stations) - 1) for j in range(7)] + ["563751"] * 2)
    for side in (-1, 1):
        ship.sweep([(side * w, top + .085, z) for z, w, top in stations], [.067] * len(stations), "d4a163")
        ship.sweep([(side * w * .92, top - .21, z) for z, w, top in stations], [.047] * len(stations), "67b6bc")
        for z in (-1.57, -.78, .02, .8):
            ship.sweep([(side * .96, .58, z), (side * 1.4, .66, z + .08)], [.15, .095], "344456", 7)
    for z in (-2, -1.35, -.7, -.05, .6, 1.23, 1.8):
        w = 1.08 if abs(z) < 1.55 else .72
        y = .47 + abs(z) * .05
        ship.sweep([(-w, y, z), (w, y, z)], [.013, .013], "644032", 4)
    for z, mast_height, width, bottom in [(-1.44, 3.4, 1.14, 1.62), (.56, 4.9, 1.61, 2.21)]:
        ship.sweep([(0, .54, z), (0, mast_height, z)], [.105, .045], "644032", 7)
        for y, extent in [(mast_height - .46, width), (bottom, width * .68)]:
            ship.sweep([(-extent, y, z), (extent, y, z)], [.055, .038], "ab7d52")
        sails = []
        for j in range(7):
            t = j / 6
            row = []
            for i in range(11):
                u = i / 5 - 1
                x = u * width * (1 - t * .3)
                y = (mast_height - .46) * (1 - t) + bottom * t + .20 * u * u * t
                if j == 6:
                    y += .18 * (1 + sin(i * 2.9))
                row.append((x, y, z + .095 + sin(t * pi) * cos(u * 1.35) * .58))
            sails.append(row)
        faces = [(j * 11 + i, j * 11 + i + 1, (j + 1) * 11 + i + 1, (j + 1) * 11 + i)
                 for j in range(6) for i in range(10)]
        colors = ["5ea9af" if i % 10 in (0, 9) else "d6bc82" if (i % 10 - 4.5) ** 2 + (i // 10 - 2.5) ** 2 < 3.5
                  else ("253456" if i % 7 else "2e4968") for i in range(len(faces))]
        front = [p for row in sails for p in row]
        back = [(x, y, depth - .015) for x, y, depth in front]
        ship.add(front, faces, colors)
        ship.add(back, [tuple(reversed(f)) for f in faces], colors)
        for side in (-1, 1):
            ship.sweep([(side * width, mast_height - .46, z), (0, mast_height, z), (side * .92, .68, z - .72)],
                       [.021, .025, .022], "a98853", 5)
    ship.blade((0, 4.8, .57), (1.13, 4.75, .63), (.34, 5.12, .57), (.28, 4.62, .69),
               (.44, 4.83, .76), "2f4269", "71bdc0")
    ship.sweep([(0, .79, 2), (0, 1.1, 2.92), (0, 1.6, 3.23), (0, 1.55, 3.61)],
               [.135, .18, .13, .025], "b78655")
    return ship


def lightning_assets():
    bird = Model("StormRaptorBody")
    bird.loft([(-1.38, .02, .17, .14), (-.82, 0, .31, .29), (0, .04, .43, .39), (.73, .13, .34, .33),
               (1.18, .27, .28, .28), (1.46, .25, .14, .14)], STORM)
    bird.sweep([(0, .30, 1.23), (0, .25, 1.65), (0, .12, 1.8)], [.16, .095, .008], WHITE)
    for side in (-1, 1):
        bird.stone((side * .235, .36, 1.29), (.096, .052, .11), (WHITE,), 1, 20)
        bird.blade((side * .16, .03, -.73), (side * .58, -.07, -2.89), (side * .18, .10, -1.42),
                   (side * .61, .07, -1.67), (side * .44, .14, -1.7), STORM[0], STORM[3])
    bird.blade((0, .08, -.75), (0, .16, -3.43), (-.23, .08, -1.83), (.22, .1, -1.61), (0, .25, -1.64), STORM[1], WHITE)
    wing = Model("StormRaptorWing")
    wing.blade((0, .04, .17), (2.49, -.03, -.36), (.99, .16, .81), (1.15, -.16, -.84), (1.22, .26, .05),
               STORM[1], STORM[0])
    for i in range(7):
        x = .30 + i * .29
        wing.blade((x, .04, .30 - .05 * i), (x + .5 + i * .14, -.03, -1.04 - sin(i * .68) * .39),
                   (x + .15, .03, -.51), (x + .04, -.11, -.83), (x + .29, .11, -.58),
                   STORM[i % 2], STORM[3] if i % 2 else STORM[2])
    wing.sweep([(0, .10, .19), (.89, .22, .65), (1.43, .19, .40), (2.1, .13, .11), (2.94, -.02, -.82)],
               [.075, .089, .058, .040, .006], WHITE, 5)
    lance = Model("StormJavelin")
    lance.loft([(-5.15, 0, .01, .01), (-3.72, 0, .12, .12), (2.75, 0, .105, .105), (3.86, 0, .24, .24),
                (5.32, 0, .004, .004)], (WHITE, STORM[3], STORM[2]), 6)
    for j in range(3):
        points = [(cos(i * 1.22 + j * 2.1) * (.17 + .49 * (i % 3) / 2),
                   sin(i * 1.22 + j * 2.1) * (.17 + .49 * (i % 3) / 2), -4.7 + i * .72) for i in range(14)]
        lance.sweep(points, [.008] + [.039] * 12 + [.008], STORM[j], 5)
    bolt = Model("StormSkyBolt")
    path = [(0, 0, 0), (-.57, .11, .31), (.26, .245, -.24), (-.82, .33, .23), (.70, .48, -.42),
            (.28, .58, -.05), (.91, .68, .33), (-.61, .78, -.14), (-.17, .89, .2), (0, 1, 0)]
    # Build the cross-section in scene units and only then normalize its height.
    height = 20
    bolt.sweep([(x, y * height, z) for x, y, z in path], [.14, .22, .18, .27, .24, .21, .24, .22, .18, .06], WHITE)
    for i in (2, 4, 6, 7, 8):
        x, y, z = path[i]
        s = -1 if i % 3 == 1 else 1
        bolt.sweep([(x, y * height, z), (x + s * .94, (y - .035) * height, z - .75),
                    (x + s * 2.1, (y - .09) * height, z + .37), (x + s * 3.4, (y - .14) * height, z - 1.55)],
                   [.118, .087, .047, .008], STORM[3] if i % 2 else STORM[2], 5)
    bolt.points = [(x, y / height, z) for x, y, z in bolt.points]
    return [bird, wing, lance, bolt]


def shadow_assets():
    dog = Model("UmbralHound")
    dog.loft([(-.75, .65, .15, .22), (-.48, .67, .29, .31), (-.08, .69, .24, .26), (.40, .75, .34, .4),
              (.61, .79, .21, .28)], SHADOW)
    dog.loft([(.41, .99, .15, .22), (.64, 1.03, .29, .25), (.83, .99, .20, .19),
              (1.11, .96, .11, .09)], SHADOW)
    bull = Model("UmbralBull")
    bull.loft([(-1.02, .99, .25, .34), (-.66, .97, .55, .47), (.10, 1.05, .57, .56), (.50, 1.19, .63, .61),
               (.78, 1.12, .37, .45)], SHADOW, 10)
    bull.loft([(.70, 1.33, .35, .34), (1.04, 1.31, .48, .38), (1.37, 1.18, .33, .23),
               (1.49, 1.16, .26, .17)], SHADOW)
    elephant = Model("UmbralElephant")
    elephant.loft([(-1.32, 1.73, .52, .52), (-.89, 1.81, .89, .8), (.11, 1.79, 1.02, .86), (.83, 1.91, .84, .75),
                   (1.08, 1.93, .53, .49)], SHADOW, 10)
    elephant.loft([(.60, 2.16, .60, .58), (1.16, 2.10, .69, .69), (1.66, 2.04, .43, .48), (1.83, 1.94, .31, .37)], SHADOW)
    elephant.sweep([(0, 2.10, 1.65), (0, 1.82, 1.92), (0, 1.25, 2.03), (.09, .86, 2.24), (.19, .93, 2.48),
                    (.16, 1.18, 2.55)], [.31, .27, .23, .17, .13, .10], SHADOW[1], 8)
    elephant.sweep([(0, 1.54, -1.17), (0, 1.06, -1.40), (.03, .69, -1.47)], [.087, .06, .037], SHADOW_INK)
    for s in (-1, 1):
        dog.blade((s * .13, 1.12, .64), (s * .32, 1.54, .39), (s * .28, 1.22, .44),
                  (s * .09, 1.22, .45), (s * .19, 1.26, .60), SHADOW[0], SHADOW[3])
        dog.stone((s * .196, 1.075, .865), (.048, .037, .073), (SHADOW_EDGE,), 1, 12)
        for i in range(3):
            dog.blade((s * .23, .80, .42 - i * .13), (s * .40, .52, .15 - i * .10),
                      (s * .35, .72, .51 - i * .13), (s * .26, .67, .24 - i * .13),
                      (s * .35, .66, .36 - i * .13), SHADOW[1], SHADOW[3])
        bull.sweep([(s * .32, 1.53, 1), (s * .63, 1.66, .94), (s * .89, 1.89, .87),
                    (s * .93, 2.12, 1.02)], [.16, .13, .085, .006], "d4c8e9", 7)
        bull.stone((s * .396, 1.43, 1.23), (.07, .044, .096), (SHADOW_EDGE,), 1, 15)
        bull.sweep([(s * .26, 1.49, 1.22), (s * .54, 1.39, .72), (s * .57, 1.23, .47),
                    (s * .49, .98, .29)], [.006, .044, .046, .006], "855fca", 5)
        elephant.blade((s * .51, 2.35, .93), (s * 1.53, 2.58, .53), (s * 1.1, 2.93, .73),
                       (s * 1.08, 1.48, .74), (s * 1.12, 2.21, 1.04), SHADOW[1], SHADOW[3])
        elephant.sweep([(s * .45, 1.88, 1.64), (s * .54, 1.58, 1.94), (s * .62, 1.51, 2.31),
                        (s * .67, 1.74, 2.72)], [.17, .138, .085, .008], "ddcdeb", 7)
        elephant.stone((s * .49, 2.33, 1.52), (.10, .056, .078), (SHADOW_EDGE,), 1, 41)
        for f in (-1, 1):
            p = s * .58
            elephant.sweep([(p, 1.56, f * .72), (p, .78, f * .72), (p, .19, f * .72 + .1)],
                           [.38, .28, .31], SHADOW[0], 7)
            elephant.stone((p, .15, f * .72 + .14), (.35, .18, .39), (SHADOW_INK, SHADOW[1]), 1, 31 + f)
    parts = [dog, bull, elephant]
    for name, upper, lower, width, paw in (("Hound", .28, .23, .12, .104), ("Bull", .38, .36, .20, .14)):
        thigh = Model(f"Umbral{name}Thigh")
        thigh.sweep([(0, .11, 0), (0, -.09, 0), (0, -upper, .02)], [width * 1.17, width, width * .57], SHADOW[1])
        shin = Model(f"Umbral{name}Shin")
        shin.sweep([(0, .04, 0), (0, -.12, 0), (0, -lower, .034)], [width * .61, width * .49, width * .56], SHADOW[0])
        shin.stone((0, -lower, paw * .53), (paw, paw * .71, paw * 1.45), (SHADOW_INK, SHADOW[3]), 1, 17)
        tail = Model(f"Umbral{name}Tail")
        if name == "Hound":
            tail.sweep([(0, 0, 0), (0, .13, -.22), (.05, .32, -.46), (.10, .43, -.54)],
                       [.105, .088, .067, .008], SHADOW[1])
        else:
            tail.sweep([(0, 0, 0), (0, -.23, -.07), (.03, -.48, -.14), (.08, -.6, -.19)],
                       [.058, .047, .08, .006], SHADOW[0])
        parts.extend([thigh, shin, tail])
    return parts


def flare_wall():
    wall = Model("EmberRampart")
    for i in range(19):
        x = i / 18 - .5
        width = .058 + .02 * cos(i * 2)
        height = .68 + .26 * sin(i * 2.399) ** 2
        lean = sin(i * .9) * .032
        wall.blade((x, .015, 0), (x + lean, height, sin(i) * .46),
                   (x - width, height * .40, -.13), (x + width, height * .30, .14),
                   (x + lean * .6, height * .53, .29), FIRE[2], FIRE[0])
        wall.blade((x, .07, .16), (x - lean * .5, height * .68, .36),
                   (x - width * .45, height * .31, .22), (x + width * .38, height * .23, .25),
                   (x, height * .42, .46), FIRE[1], "ffcf64")
    return wall


def guard_assets():
    cage = Model("TidalCage")
    guard = Model("TidalGuard")
    for m, count, arc in [(cage, 6, 125), (guard, 3, 87)]:
        for i in range(count):
            theta = i * 2 * pi / count
            points = [(cos(a) * sin(theta + .55 * a), sin(a), cos(a) * cos(theta + .55 * a))
                      for a in [-arc * pi / 360 + arc * pi / 180 * j / 14 for j in range(15)]]
            m.sweep(points, [.004 + .048 * sin(j * pi / 14) ** .65 for j in range(15)], WATER[3 if i % 2 else 0])
            if i % 2 == 0:
                x, y, z = points[6]
                m.stone((x, y, z), (.071, .12, .071), (FOAM, WATER[3]), 1, i)
    field = Model("StormSeal")
    for i in range(12):
        a = i * 2 * pi / 12
        x, z = cos(a) * .92, sin(a) * .92
        field.blade((x * .91, .02, z * .91), (x * 1.06, .18 + .10 * (i % 2), z * 1.06),
                    (x + z * .038, .074, z - x * .038), (x - z * .038, .074, z + x * .038),
                    (x * .96, .115, z * .96), STORM[1], STORM[3])
        pts = [(cos(t), .025, sin(t)) for t in [a + .09 + j * .034 for j in range(11)]]
        field.sweep(pts, [.003] + [.008] * 9 + [.003], STORM[2], 4)
    return cage, guard, field


def wind_assets():
    crescent = Model("JadeWindEdge")
    rows = []
    for i in range(23):
        x = (i / 11 - 1) * 1.63
        bell = max(.008, 1 - (x / 1.63) ** 2)
        rows.append([(x, -.38 + bell * y, z * bell) for y, z in
                     [(0.96, 0), (.86, .075), (.67, .09), (.48, 0), (.69, -.065)]])
    crescent.rings(rows, ["e4fff1" if j % 5 in (0, 4) else "70c9b3" if j % 5 == 1 else "2c8f7c"
                          for j in range(22 * 5)] + ["b1f0d2"] * 2)
    funnel = Model("JadeCyclone")
    for turn in range(3):
        points = []
        for i in range(48):
            t = i / 47
            a = t * pi * 5 + turn * 2 * pi / 3
            radius = .18 + 1.65 * t ** .82
            points.append((cos(a) * radius, .15 + t * 5.15, sin(a) * radius))
        funnel.sweep(points, [.013 + .085 * max(0, sin(i * pi / 47)) ** .65 for i in range(48)],
                     ("e6fff3", "91e4c2", "49b49f")[turn], 5)
    wing = Model("JadeSpiritWing")
    wing.blade((0, -.45, -.04), (.20, .72, -.14), (-.48, .53, -.02), (.38, .14, .08), (.02, .29, .13),
               "3ea66c", "b6ed88")
    wing.blade((0, -.35, .04), (-.34, .6, .01), (-.30, .36, .07), (.22, .34, .08), (-.09, .33, .17),
               "8bd78e", "d6f6a5")
    wing.sweep([(0, -.38, .05), (-.04, .20, .16), (-.15, .35, .16), (-.35, .55, .04)],
               [.014, .02, .016, .002], "cef2a9", 4)
    return crescent, funnel, wing


def earth_assets():
    spike = Model("EarthFang")
    spike.sweep([(-.16, -.5, 0), (-.16, -.22, 0), (.08, .21, -.12), (.32, .5, -.23)],
                [.83, .76, .41, .02], "9d755a", 6)
    spike.sweep([(-.36, -.47, .17), (-.45, -.27, .23), (-.5, .14, .38)],
                [.52, .37, .006], "c1966b", 5)
    spike.sweep([(.21, -.48, -.1), (.63, -.25, -.05), (.77, .15, .02)],
                [.48, .34, .008], "765947", 5)
    wall = Model("EarthRampart")
    for i in range(5):
        x = sin(i * 6.4) * .21
        h = .86 + sin(i * 1.6) * .13
        wall.sweep([(x, 0, 0), (x, .34, .006), (x + .1, h, .02), (x - .04, h + .085, -.04)],
                   [.47, .44, .31, .13], ("826049", "b08260", "a37a57")[i % 3], 6)
    mass = Model("EarthFallingMass")
    mass.stone((0, 0, 0), (.92, .98, .91), ("6e5348", "42404a", "9b7b64"), 2, 77)
    for i in range(11):
        y = 1 - (i + .5) * 2 / 11
        r, a = (1 - y * y) ** .5, i * 2.399
        mass.stone((r * cos(a) * .74, y * .68, r * sin(a) * .74), (.36, .38, .37),
                   ("705c54", "48444b", "9c775d"), 1, i)
    return spike, wall, mass


def radial_trim(name, radius, count, palette, xz=False, axes=(1, 1)):
    trim = Model(name)
    for i in range(count):
        a = i * 2 * pi / count
        r = radius

        def p(angle, distance, depth):
            x, y = cos(angle) * distance * axes[0], sin(angle) * distance * axes[1]
            return (x, depth, y) if xz else (x, y, depth)

        segment = 2 * pi / count
        trim.sweep([p(a + segment * j / 8, r, .01) for j in range(8)],
                   [.016] * 8, palette[0], 5)
        trim.blade(p(a - segment * .16, r, 0), p(a, r * 1.13, .02),
                   p(a - segment * .24, r * 1.02, .018), p(a + segment * .16, r * .96, .015),
                   p(a, r * 1.025, .065), palette[0], palette[1])
    return trim


def nature_assets():
    ice = Model("GlacialLance")
    ice.sweep([(0, -1.14, 0), (0, -.42, 0), (0, .44, 0), (0, 1.31, 0)],
              [.009, .27, .25, .003], "6cd6ff", 7)
    for i in range(7):
        a = i * pi * 2 / 7
        x, z = cos(a), sin(a)
        ice.sweep([(x * .09, -.64, z * .09), (x * .28, -.16, z * .28), (x * .38, .42 + .35 * sin(i), z * .38)],
                  [.028, .098, .006], ("c8f9ff", "399bd9", "a2e5f4")[i % 3], 5)
    ball = Model("SnowdriftBoulder")
    ball.stone((0, 0, 0), (.91, .93, .90), ("cedfeb", "accce1", "effaff"), 3, 104)
    for i in range(16):
        y = 1 - (i + .5) * 2 / 16
        r, a = (1 - y * y) ** .5, i * 2.399
        ball.stone((r * cos(a) * .78, y * .81, r * sin(a) * .78), (.25, .22, .23),
                   ("e3f5ff", "acccdf", "84bad4"), 2, i)
    leaf = Model("BambooSpear")
    leaf.blade((0, -1.4, 0), (-.06, 1.6, .08), (-.44, -.1, -.07), (.47, -.25, -.14),
               (.08, .21, .18), "287a42", "afd96b")
    leaf.sweep([(0, -1.5, 0), (.08, -.26, .13), (.07, .54, .15), (-.06, 1.59, .083)],
               [.034, .037, .024, .002], "d1e082", 5)
    vine = Model("BriarTendril")
    vine.sweep([(0, -.33, 0), (0, .34, 0), (.09, .67, .14), (.04, .87, .27)],
               [.16, .13, .07, .006], "357949", 6)
    for s in (-1, 1):
        vine.blade((s * .05, .14, .04), (s * .34, .72, .17), (s * .18, .37, -.10),
                   (s * .19, .38, .24), (s * .17, .46, .17), "478d4d", "c6db74")
    nut = Model("WalnutAegis")
    nut.stone((0, 0, 0), (.91, 1.07, .76), ("9b5e35", "bd8746", "784324"), 3, 92)
    for i in range(9):
        a = i * 2 * pi / 9
        points = []
        for j in range(13):
            t = pi * (.025 + j * .95 / 12)
            angle = a + sin(t * 6 + i) * .075
            points.append((cos(angle) * sin(t) * .92, cos(t) * 1.11, sin(angle) * sin(t) * .76))
        nut.sweep(points, [.01 + .057 * sin(j * pi / 12) for j in range(13)],
                  "cc9251" if i % 2 else "745135", 5)
    return ice, ball, leaf, nut, vine


def export():
    mat_fire = material("Cuu An - Ember palette", ("d44317", .2), .72)
    mat_water = material("Cuu An - Water palette", ("039fbd", .15), .55)
    mat_ship = material("Cuu An - Corsair palette", ("406487", .09), .86)
    mat_storm = material("Cuu An - Lightning palette", ("a3a6ff", .32), .42)
    mat_shadow = material("Cuu An - Umbral palette", ("6041be", .14), .8)
    mat_wind = material("Cuu An - Jade palette", ("67c69c", .23), .67)
    mat_earth = material("Cuu An - Earth palette", ("815334", .06), .95)
    mat_ice = material("Cuu An - Glacial palette", ("9bcbf3", .18), .61)
    mat_wood = material("Cuu An - Wood palette", ("618644", .12), .82)
    mat_light = material("Cuu An - Prism palette", ("e9bc7a", .26), .43)
    old = bpy.data.collections.get(COLLECTION)
    if old:
        for obj in list(old.all_objects):
            mesh = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if mesh and not mesh.users:
                bpy.data.meshes.remove(mesh)
        bpy.data.collections.remove(old)
    collection = bpy.data.collections.new(COLLECTION)
    bpy.context.scene.collection.children.link(collection)
    originals = list(bpy.context.selected_objects)
    active = bpy.context.view_layer.objects.active
    cage, guard, field = guard_assets()
    ice, ball, leaf, nut, vine = nature_assets()
    gold = ("c2964d", "fff1ba")
    assets = [
        *[(m, mat_fire) for m in [*dragon_assets(), meteor_asset(), flare_wall()]],
        (wave_asset(), mat_water), (ship_asset(), mat_ship),
        *[(m, mat_storm) for m in lightning_assets()],
        *[(m, mat_shadow) for m in shadow_assets()],
        (cage, mat_water), (guard, mat_water), (field, mat_storm),
        *[(m, mat_wind) for m in wind_assets()],
        *[(m, mat_earth) for m in earth_assets()],
        (ice, mat_ice), (ball, mat_ice), (leaf, mat_wood), (nut, mat_wood), (vine, mat_wood),
        (radial_trim("PrismOrbFrame", 1, 9, gold), mat_light),
        (radial_trim("PrismMirrorFrame", 1.13, 12, gold, axes=(1, 1.27)), mat_light),
        (radial_trim("PrismDomeSill", .89, 24, gold, xz=True), mat_light),
        (radial_trim("PrismSkyGate", 3.33, 16, gold, xz=True), mat_light),
        (radial_trim("UmbralSealRim", .88, 36, ("4c3171", "9874d5"), xz=True), mat_shadow),
    ]
    objects = [model.object(collection, mat) for model, mat in assets]
    try:
        for obj in originals:
            obj.select_set(False)
        for obj in objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                                  use_selection=True, export_texcoords=False,
                                  export_vertex_color="MATERIAL", export_animations=False)
    finally:
        for obj in objects:
            obj.select_set(False)
        for obj in originals:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = active
    for i, obj in enumerate(objects):
        obj.location = ((i % 5 - 2) * 7, (i // 5) * 8 - 10, 0)
    print(f"Exported {len(objects)} meshes, {OUTPUT.stat().st_size:,} bytes")


export()
