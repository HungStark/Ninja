"""Sculpt the village architecture pieces in Blender and export indexed game meshes."""

import json
from base64 import b64encode
from math import cos, pi, sin
from pathlib import Path
import random
import struct

import bmesh
import bpy


ROOT = Path(__file__).resolve().parents[1]
COLLECTION = "Cuu An - Village Architecture"
rng = random.Random(4138)


def linear(hex_color):
    values = [int(hex_color[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in values)


class Piece:
    def __init__(self, name, swatch="ffffff", uv=None):
        self.name = name
        self.swatch = swatch
        self.uv = uv or (lambda x, y, z: (x * .22 + z * .08, y * .18 + z * .14))
        self.vertices = []
        self.faces = []
        self.colors = []

    def add(self, vertices, faces, colors):
        offset = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(offset + i for i in polygon) for polygon in faces)
        self.colors.extend([colors] * len(faces) if isinstance(colors, str) else colors)

    def rings(self, rings, colors):
        sides = len(rings[0])
        faces = [(i * sides + j, i * sides + (j + 1) % sides,
                  (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j)
                 for i in range(len(rings) - 1) for j in range(sides)]
        faces += [tuple(range(sides - 1, -1, -1)), tuple(range((len(rings) - 1) * sides, len(rings) * sides))]
        self.add([p for ring in rings for p in ring], faces, colors)

    def stone(self, x, y, z, w, h, d, colors):
        # Three rough sediment layers give each cliff block a broad lit face.
        sides = 7
        angles = [j * 2 * pi / sides for j in range(sides)]
        radii = [rng.uniform(.83, 1.07) for _ in angles]
        rows = []
        for t, scale in [(0, .78), (.14, 1), (.72, .96), (1, .69)]:
            rows.append([(x + w * cos(a) * r * scale + .12 * h * t,
                          y + h * t + h * .055 * sin(j * 4.2) * t,
                          z + d * sin(a) * r * scale - .06 * t * h)
                         for j, (a, r) in enumerate(zip(angles, radii))])
        self.rings(rows, [colors[(j + j // sides) % len(colors)]
                          for j in range((len(rows) - 1) * sides + 2)])

    def bevel_box(self, center, scale, colors, bevel=.12):
        x, y, z = center
        w, h, d = (s / 2 for s in scale)
        outline = [(-1 + bevel, -1), (1 - bevel, -1), (1, -1 + bevel), (1, 1 - bevel),
                   (1 - bevel, 1), (-1 + bevel, 1), (-1, 1 - bevel), (-1, -1 + bevel)]
        rings = [[(x + px * w * s, y + yy * h, z + pz * d * s) for px, pz in outline]
                 for yy, s in [(-1, .91), (-.70, 1), (.68, 1), (1, .92)]]
        if not isinstance(colors, str):
            colors = [colors[(j * 5 + j // 8) % len(colors)] for j in range(25)] + [colors[0]]
        self.rings(rings, colors)

    def preview_and_export(self, collection, material):
        mesh = bpy.data.meshes.new("Architecture " + self.name)
        mesh.from_pydata([(x, -z, y) for x, y, z in self.vertices], [], self.faces)
        mesh.update()
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        paint = mesh.color_attributes.new(name="Architecture palette", type="FLOAT_COLOR", domain="CORNER")
        preview_tint = linear(self.swatch)
        for face, color in zip(mesh.polygons, self.colors):
            tint = linear(color)
            for loop in face.loop_indices:
                paint.data[loop].color = (*(a * b for a, b in zip(tint, preview_tint)), 1)
        mesh.materials.append(material)
        obj = bpy.data.objects.new("Architecture " + self.name, mesh)
        collection.objects.link(obj)

        mesh.calc_loop_triangles()
        data = {name: [] for name in ("position", "normal", "color", "uv", "index")}
        unique = {}
        for tri in mesh.loop_triangles:
            if tri.area < 1e-9:
                continue
            normal = tuple(round(c, 5) for c in (tri.normal.x, tri.normal.z, -tri.normal.y))
            tint = tuple(round(c, 5) for c in linear(self.colors[tri.polygon_index]))
            for index in tri.vertices:
                co = mesh.vertices[index].co
                p = tuple(round(c, 5) for c in (co.x, co.z, -co.y))
                uv = tuple(round(c, 5) for c in self.uv(*p))
                key = (p, normal, tint, uv)
                if key not in unique:
                    unique[key] = len(unique)
                    for name, value in zip(("position", "normal", "color", "uv"), key):
                        data[name].extend(value)
                data["index"].append(unique[key])
        # Quantized vertex streams keep the mobile and offline packages small.
        formats = {
            "position": ("h", 1024), "normal": ("b", 127), "color": ("B", 255),
            "uv": ("h", 4096), "index": ("H", 1),
        }
        encoded = {}
        for name, values in data.items():
            fmt, scale = formats[name]
            integers = [round(value * scale) for value in values]
            encoded[name] = b64encode(struct.pack(f"<{len(integers)}{fmt}", *integers)).decode("ascii")
        return obj, encoded


def footbridge():
    plank_tones = ["968360", "907f62", "a18b66", "88775a", "776951"]
    deck = Piece("footbridge-deck")
    for i in range(5):
        z = (i - 2) * .48
        deck.bevel_box((sin(i * 2.3) * .023, -.094, z),
                       (3.99 - rng.uniform(0, .09), .188, .475),
                       [plank_tones[i], "6a5942", "847253"], .033)
        for side in (-1, 1):
            x = side * (1.60 + .023 * sin(i))
            # Flush nail heads and grain read from above without adding solid pin meshes.
            deck.add([(x-.036, .002, z+.08), (x, .002, z+.12),
                      (x+.036, .002, z+.08), (x, .002, z+.04)], [(0,1,2,3)], "4d453b")
            sx = x + side*.10
            deck.add([(sx-.011, .002, z-.19), (sx-.011, .002, z+.022),
                      (sx+.011, .002, z+.010), (sx+.011, .002, z-.20)], [(0,1,2,3)], "675c45")
    for side in (-1, 1):
        deck.bevel_box((side * 1.32, -.225, 0), (.25, .21, 2.4), ["53483a", "66543e"])
    post = Piece("footbridge-post")
    post.bevel_box((0, -.015, 0), (.183, .96, .183), ["5b4c3b", "77674d", "64543f"])
    post.bevel_box((0, .47, 0), (.25, .058, .25), ["8f7957", "716047"])
    post.bevel_box((0, .345, 0), (.217, .060, .217), ["afa17c", "786d52"])
    rail = Piece("footbridge-rail")
    rail.bevel_box((0, 0, 0), (.145, .14, 1), ["7b664a", "5b4d3e", "9b8560"], .07)
    pier = Piece("footbridge-abutment")
    for j in range(2):
        for i in range(5):
            x = (i - 2) * .73 + (j - .5) * .08
            pier.bevel_box((x, -.27-j*.27, .035*(i%2)), (.78, .28, .83+j*.16),
                           ["7a7868", "948671", "706c5e", "a2987e"], .20)
    return deck, post, rail, pier


def stone_bridge():
    span = Piece("echo-stone-bridge")
    tones = ["8e8b74", "7b7d68", "a3a087", "918e79", "696e60"]
    deck_profile = []
    for i in range(15):
        z = (i - 7) * 1.46
        top = .045 + .98 * sin(pi * i / 14)
        deck_profile.append([z, top])
        for j in range(5):
            x = (j - 2) * .95
            span.bevel_box((x + sin(j * 4 + i) * .035, top - .18, z),
                           (.95, .36, 1.47), [tones[(i * 2 + j) % 5], tones[4], tones[2]], .11)
        for side in (-1, 1):
            span.bevel_box((side * 2.2, top - .45, z),
                           (.30, .48 + .21 * (1 - sin(pi * i / 14)), 1.45),
                           [tones[1], tones[4], tones[0]])
            if 1 <= i <= 13 and (i + (2 if side > 0 else 0)) % 6 != 3:
                cap = .62 if i % 4 != 2 else .24
                span.bevel_box((side * 2.29, top + cap * .44, z),
                               (.37, cap, 1.4), [tones[0], tones[1], "ad9f81"], .18)
        if 2 <= i <= 12 and i % 3 == 1:
            span.bevel_box((-1.52 + sin(i) * .36, top + .006, z + .29), (.49, .014, .42), "657448", .34)
    for side in (-1, 1):
        for x in (-1.65, 1.65):
            span.stone(x, -.42, side * 7.6, .50, .95, .72, tones)
    return span, deck_profile


def roof_piece(name, thatch=False, guild=False):
    roof = Piece(name, "988257" if thatch else "798988")
    rows, columns = (4, 12) if thatch else (5, 10)
    for side in (-1, 1):
        if not thatch:
            roof.rings([[(side * t * .5, 1 - t + (.036 if t else 0) + yy, z)
                         for yy, z in [(-.075, -.49), (-.075, .49), (0, .49), (0, -.49)]]
                        for t in (0, .5, 1)], "bababa")
        for row in range(rows):
            start = row / rows
            end = min(1.02, (row + 1.15) / rows)
            for col in range(columns):
                if thatch and ((side == -1 and row in (1, 2) and 5 <= col <= 7)
                               or (side == 1 and row == 3 and col in (2, 10))):
                    continue
                z = (col + .5) / columns - .5
                width = 1 / columns
                edge = abs(z * 2) ** 7
                offsets = (-.56, -.34, .32, .55) if thatch else (-.55, -.27, .27, .53)
                z_rows = []
                for t in (start, end):
                    end_curve = (.075 if guild else .045) * edge * (.25 + t * t)
                    y = 1 - t + .038 + end_curve
                    z_rows.append([(side * .5 * t, y + arch, z + dz * width)
                                   for arch, dz in zip((-.016, .019, .020, -.016), offsets)]
                                  + [(side * .5 * t, y - .046, z + offsets[0] * width)])
                roof.rings(z_rows, rng.choice(("d4d4d4", "e1e1e1", "cdcdcd", "efefef", "c4c4c4")))
                if thatch and (row * 3 + col) % 2:
                    q = .37 if col % 2 else -.15
                    roof.add([(side * .5 * start, 1 - start + .066, z + width * q),
                              (side * .5 * end, 1 - end + .074, z + width * (q - .07)),
                              (side * .5 * end, 1 - end + .071, z + width * (q + .10))],
                             [(0, 1, 2)] if side < 0 else [(0, 2, 1)], "f1f1f1")
    ridge = []
    for i in range(11):
        t = i / 10 * 2 - 1
        y = 1.01 + abs(t) ** 6 * (.125 if guild else .08)
        ridge.append([(.032 * cos(a), y + .06 * sin(a), .525 * t)
                      for a in [j * pi / 3 for j in range(6)]])
    roof.rings(ridge, "d8d8d8" if thatch else "e3e3e3")
    return roof


def gates_and_facade():
    frame = Piece("village-gate-timber", "7b4a38")
    foot = Piece("village-gate-stone")
    for s in (-1, 1):
        frame.bevel_box((s * 2.8, 3.23, 0), (.51, 5.57, .51), ["dadada", "bbbbbb"])
        frame.bevel_box((s * 2.8, 4.98, 0), (.70, .27, .62), "c2c2c2")
        frame.bevel_box((s * 2.8, 5.38, 0), (1.26, .24, .73), "e2e2e2")
        foot.bevel_box((s * 2.8, .25, 0), (1.03, .5, 1), ["8b8a76", "a5a18a"])
        foot.bevel_box((s * 2.8, .58, 0), (.74, .24, .74), ["989780", "a9a38e"])
    frame.bevel_box((0, 5.8, 0), (7, .48, .91), ["e3e3e3", "b2b2b2"])
    frame.bevel_box((0, 6.10, 0), (7.58, .20, 1.10), ["c2c2c2", "cfcfcf"])
    crest = Piece("village-gate-crest", "4f8d83")
    for j in range(2):
        points = []
        for i in range(17):
            x = (i / 16 - .5) * (8.3 - j * .7)
            y = 6.25 + j * .25 + abs(x / 4.15) ** 5 * .42
            points.append([(x, y + dy, z) for dy, z in [(-.075, -.69), (-.075, .69), (.055, .68),
                                                        (.38, .05), (.14, -.68)]])
        crest.rings(points, ["cdcdcd" if i % 5 < 2 else "f4f4f4" for i in range(16 * 5 + 2)])
    for face in (-1, 1):
        z = face * .48
        crest.bevel_box((0, 5.57, z), (1.20, 1.02, .15), "939393", .19)
        crest.add([(-.36, 5.57, z + face * .10), (0, 5.91, z + face * .10),
                   (.36, 5.57, z + face * .10), (0, 5.23, z + face * .10),
                   (0, 5.57, z + face * .16)],
                  [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)] if face < 0
                  else [(1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)], "f9f1d9")
    entry = Piece("timber-entry-trim", "7d674f")
    for s in (-1, 1):
        entry.bevel_box((s * .50, .50, 0), (.155, 1, .28), ["d7d7d7", "b2b2b2"])
        entry.bevel_box((s * .50, .10, .02), (.205, .19, .34), "aeaeae")
        entry.bevel_box((s * .50, .80, .015), (.21, .075, .31), "e2e2e2")
    entry.bevel_box((0, .985, 0), (1.24, .126, .38), ["e0e0e0", "b6b6b6"])
    entry.bevel_box((0, 1.07, 0), (1.08, .049, .23), "f6f6f6")
    awning = Piece("guild-awning", "52776b")
    for i in range(16):
        x = (i / 16 - .5) * 14.65
        end = ((i + 1) / 16 - .5) * 14.65
        paths = [(4.67, 3.95), (4.6, 4.95), (4.47, 6.5), (4.24, 7.85), (4.05, 8.63), (3.80, 8.63)]
        vertices = [(xx, y - (abs(xx) / 7.33) ** 3 * .19, z) for y, z in paths for xx in (x, end)]
        awning.add(vertices, [(j * 2, j * 2 + 1, j * 2 + 3, j * 2 + 2) for j in range(5)],
                   ["eeeeee" if i % 4 == 0 else "b8b8b8"] * 4 + ["efe0bd" if i % 2 == 0 else "a8a18d"])
    return frame, foot, crest, entry, awning


def waterfall():
    cliff = Piece("liu-li-cliff")
    wet = ["485860", "5a7477", "3f5057", "597270", "697f79"]
    chalk = ["707c71", "829387", "566d68", "6d8174"]
    for i in range(8):
        x = (i - 3.5) * 1.77
        heights = (4.3, 8, 12.4, 15.5, 17.1, 14.8, 10.2, 5.1)
        height = heights[i]
        cliff.stone(x, -.35, -.55 - .15 * i, 1.54, height * .61, 2.32, wet)
        cliff.stone(x + .06, height * .43, -1.75, 1.53, height * .57, 2.46, chalk)
        if i not in (3, 4):
            cliff.stone(x + .40, -.2, 1.25, 1.28, 2.7 + i % 3 * .52, 1.85, chalk)
    for i in range(4):
        x = (i - 1.5) * 1.52
        cliff.stone(x, 13.25, -.7, 1.28, 3.0 + (i % 2) * .19, 1.65, wet)
    for i in range(12):
        a = i / 12 * pi * 2
        cliff.stone(cos(a) * 4.4, -.24, sin(a) * 3.35 + 4.4, .52 + i % 3 * .16,
                    .52 + (i % 4) * .18, .65, wet if i % 3 else chalk)
    for i in (0, 1, 5, 6):
        x = (i - 3) * 1.85
        y = 3 if i in (0, 6) else 5 + sin(i) * 2.5
        cliff.stone(x, y, 1.0, .78, .27, 1.21, ["596c4e", "677e53", "829268"])
    flow = Piece("liu-li-water-sheet", "86c7de", uv=lambda x, y, z: ((x + 2.65) / 5.3, y / 16.7))
    for j in range(3):
        rows = []
        for k in range(17):
            t = k / 16
            half_width = (1.43 if j == 0 else .44) * (.86 + .31 * (1 - t) ** 2)
            center = (0 if j == 0 else (-1 if j == 1 else 1) * (1.67 + .19 * sin(t * 3)))
            rows.append([(center + (i / 10 * 2 - 1) * half_width,
                          .18 + 16.31 * t - abs(i / 5 - 1) ** 4 * .13 * t,
                          1.83 + (1 - t) ** 9 * 2 + .11 * sin(i * 1.37 + t * 2 + j)
                          - 1.32 * t ** 17)
                         for i in range(11)])
        flow.add([p for row in rows for p in row],
                 [(k * 11 + i, k * 11 + i + 1, (k + 1) * 11 + i + 1, (k + 1) * 11 + i)
                  for k in range(16) for i in range(10)], "eeeeee")
    return cliff, flow


def export():
    old = bpy.data.collections.get(COLLECTION)
    if old:
        for obj in list(old.objects):
            data = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if data and data.users == 0:
                bpy.data.meshes.remove(data)
        bpy.data.collections.remove(old)
    collection = bpy.data.collections.new(COLLECTION)
    bpy.context.scene.collection.children.link(collection)
    material = bpy.data.materials.get(COLLECTION) or bpy.data.materials.new(COLLECTION)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    attr = nodes.get("Architecture palette") or nodes.new("ShaderNodeVertexColor")
    attr.name = attr.layer_name = "Architecture palette"
    shader = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
    material.node_tree.links.new(attr.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = .86

    bridge, profile = stone_bridge()
    pieces = [*footbridge(), bridge, *waterfall(), roof_piece("tile-roof"),
              roof_piece("town-roof", guild=True), roof_piece("ruin-thatch", thatch=True),
              *gates_and_facade()]
    result = {}
    placement = [(0, 0), (4, 0), (5, 0), (6, 0), (-11, 0), (14, 3), (14, 3)]
    for i, piece in enumerate(pieces):
        obj, data = piece.preview_and_export(collection, material)
        x, z = placement[i] if i < len(placement) else (i % 5 * 7 - 16, 20 + i // 5 * 7)
        obj.location = (x, -z, 0)
        result[piece.name] = data
    result["echo-stone-bridge"]["deckProfile"] = profile
    target = ROOT / "assets" / "architecture-kit.json"
    target.write_text(json.dumps(result, separators=(",", ":")), encoding="utf-8")
    print(f"Exported {len(pieces)} pieces, {target.stat().st_size:,} bytes")


export()
