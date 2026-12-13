"""Build the Cuu An road kit from Blender's scripting workspace or in background mode."""
from math import sin, cos, pi, tau, sqrt
from pathlib import Path
from random import Random
from functools import lru_cache
import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parents[1] / 'assets'
SCENE = 'Cuu An - Village Workshop'
scene = bpy.data.scenes.new(SCENE)
collection = bpy.data.collections.new('Village kit')
scene.collection.children.link(collection)
mat = bpy.data.materials.new('Cuu An | Painted wood and foliage')
mat.use_nodes = True
nodes = mat.node_tree.nodes
shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
shader.inputs['Roughness'].default_value = .9
paint = nodes.new('ShaderNodeVertexColor')
paint.layer_name = 'Paint'
paint.location = (-480, 220)
mat.node_tree.links.new(paint.outputs[0], shader.inputs['Base Color'])

@lru_cache(None)
def rgb(c):
    return tuple(int(c[i:i+2],16)/255 for i in (0,2,4)) + (1.,)

verts, faces, colors = [], [], []
def part(points, polys, c):
    i = len(verts)
    verts.extend(points)
    colors.extend([rgb(c)] * len(points))
    faces.extend(tuple(i+j for j in f) for f in polys)

def finish(name, location):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    attr = mesh.color_attributes.new(name='Paint', type='BYTE_COLOR', domain='POINT')
    attr.data.foreach_set('color_srgb', [v for c in colors for v in c])
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.location = location
    print(name, len(verts), 'vertices', sum(len(f)-2 for f in faces), 'triangles')
    verts.clear()
    faces.clear()
    colors.clear()

def box(c,x,y,z,w,d,h):
    part([(x+i*w/2,y+j*d/2,z+k*h/2) for k in (-1,1) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))],
        [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], c)

def tube(c, points, sizes, n=6):
    pts = list(map(Vector,points))
    vs, fs = [], []
    a = None
    for j,(p,r) in enumerate(zip(pts,sizes)):
        tangent = (pts[min(j+1,len(pts)-1)]-pts[max(0,j-1)]).normalized()
        a = (a-tangent*a.dot(tangent)).normalized() if a is not None else tangent.orthogonal().normalized()
        b = tangent.cross(a)
        vs.extend(p+r*(a*cos(tau*i/n)+b*sin(tau*i/n)) for i in range(n))
        if j:
            for i in range(n):
                k = (j-1)*n
                u,v = k+i,k+(i+1)%n
                fs.append((u,v,v+n,u+n))
    fs.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
    part(vs,fs,c)

def beam(c,p,q,r,n=6):
    tube(c,(p,q),(r,r),n)

def tree(willow=False):
    rnd = Random(214 if willow else 723)
    rand = rnd.uniform
    bark = '54322d' if not willow else '473330'
    palette = ('194c4b','276551','398366','609e5e','a1c674') if willow else ('912c49','c44663','ef6983','ff99a1','ffcdc2')
    trunk = [(0,0,-.29),(.02,0,.27),(-.31,.03,1.15),(-.42,.07,1.85),(.1,.12,2.72),(.38,0,3.58),(.05,-.19,4.44),(.32,.03,5.54)]
    tube(bark,trunk,[.58,.46,.34,.32,.27,.2,.13,.035],9)
    for i in range(7):
        a = i*tau/7
        u,v = cos(a),sin(a)
        tube(bark,[(-.15,0,.83),(.43*u,.43*v,.19),(1.08*u,.92*v,-.07)],[.21,.18,.025])
    def leaf(p,size,tone,angle,droop):
        size *= 1.08 if willow else 1.21
        u = Vector((cos(angle),sin(angle),droop)).normalized()*size
        v = Vector((-sin(angle),cos(angle),rand(-.34,.34)))*size*(.36 if willow else .73)
        h = Vector((0,0,.36*size))
        part([p-u,p-v,p+u,p+v,p+h,p-h*.65],
             [(0,1,4),(1,2,4),(2,3,4),(3,0,4),(1,0,5),(2,1,5),(3,2,5),(0,3,5)],palette[max(0,min(4,tone))])
    for i in range(12):
        a = i*2.4+rand(-.16,.16)
        u = Vector((cos(a),sin(a),0))
        v = Vector((-sin(a),cos(a),0))
        start = Vector(trunk[3+i//3])
        reach = (2.58 if willow else 2.38)-i*.108+rand(-.31,.34)
        end = u*reach+Vector((0,0,3.15+i*.245+rand(-.2,.38)+(.38 if willow else 0)))
        bent = start.lerp(end,.52)+v*rand(-.5,.5)+Vector((0,0,rand(-.3,.42)))
        tube(bark,[start,bent,end],[.16-i*.006,.094,.026],7)
        for j in (-1,1):
            tip = end+v*j*rand(.42,.8)+u*rand(-.42,.24)+Vector((0,0,rand(-.25,.28)))
            tube(bark,[bent,bent.lerp(tip,.55)+Vector((0,0,.19)),tip],[.075,.045,.013],5)
            for t in range(38):
                phi,r = rand(0,tau),sqrt(rnd.random())
                height = .31*(1-r*r)+rand(-.23,.25)
                p = tip+v*(sin(phi)*r*.88)+u*(cos(phi)*r*1.14)+Vector((0,0,height))
                tone = int(rand(.15,3.4)+height*2.8)
                leaf(p,rand(.105,.245),tone,rand(0,tau),rand(-.55,.42))
            if willow:
                for k in range(3):
                    p = tip+u*rand(.28,.88)+v*rand(-.57,.57)
                    length = rand(.62,1.97)
                    bottom = p+u*.15-Vector((0,0,length))
                    tube('4d7542',[p,bottom],[.023,.005],3)
                    for t in range(10):
                        leaf(p.lerp(bottom,t/10)+v*(.075*(-1)**t),rand(.14,.22),rnd.randrange(1,5),a+t,-1.55)
    finish('RiverWillow' if willow else 'HillCherry',(5 if willow else -5,5,0))

timber, dark, plaster, gold, paper = '854535','482831','f2d5a1','e6ac54','ffd989'

def roof(cx,cy,z,w,d,rise,sea):
    # Four swept planes with a lifted hip at each corner.
    base, rib, edge = ('234058','446a7c','192b42') if sea else ('683a35','a45a43','402a32')
    rw = w*.43
    def point(side,t,s):
        x,y = [(s,-1),(1,s),(-s,1),(-1,-s)][side]
        return (cx+x*(rw+(w-rw)*t),cy+y*d*t,z+rise*(1-t)**1.68+.36*t**3*abs(s)**3)
    for side in range(4):
        count = 18 if side%2==0 else 12
        for j in range(count+1):
            s = j*2/count-1
            pts = [point(side,k/5,s) for k in range(6)]
            if j<count:
                for k in range(5):
                    if k==0 and side%2:
                        part([pts[0],pts[1],point(side,.2,s+2/count)],[(0,1,2)],base)
                    else:
                        part([pts[k],pts[k+1],point(side,(k+1)/5,s+2/count),point(side,k/5,s+2/count)],[(0,1,2,3)],base)
                if j or side%2==0:
                    tube(rib,pts[1 if side%2 else 0:],[.039]*len(pts[1 if side%2 else 0:]),5)
                a,b = pts[-1],point(side,1,s+2/count)
                part([a,(*a[:2],a[2]-.16),(*b[:2],b[2]-.16),b],[(0,1,2,3)],edge)
                beam(timber,(*a[:2],a[2]-.17),(*b[:2],b[2]-.17),.053,5)
        corner = [point(side,k/5,-1) for k in range(6)]
        end = Vector(corner[-1])
        tip = end+(end-Vector(corner[-2]))*.48+Vector((0,0,.13))
        tube(edge,corner+[tip],[.12]*6+[.068],7)
        beam(gold,tip.lerp(end,.35),tip,.079)
    tube(edge,[(cx+rw*t,cy,z+rise+.07+.17*abs(t)**6) for t in (-1.2,-1,-.6,.6,1,1.2)],[.12,.16,.16,.16,.16,.12],8)
    for sign in [-1,1]:
        x = cx+sign*rw*1.11
        beam(gold,(x,cy,z+rise+.18),(x,cy,z+rise+.56),.072,7)

def lantern(x,y,z):
    beam(dark,(x,y,z+.31),(x,y,z+.8),.025)
    tube('ff763b',[(x,y,z+t) for t in (-.34,-.24,0,.24,.34)],[.12,.21,.24,.21,.12],10)
    for h in (-.33,.33):
        beam(dark,(x,y,z+h-.04),(x,y,z+h+.04),.16,9)
    for h in (-.17,.17):
        beam('ffb14d',(x,y,z+h-.018),(x,y,z+h+.018),.235,10)
    beam(gold,(x,y,z-.56),(x,y,z-.36),.036,5)

def house(sea=False):
    cloth='167785' if sea else 'ad3042'
    box('4f4244',0,0,.1,5.7,4.52,.48)
    box(timber,0,-.17,.4,5.96,4.94,.22)
    box(plaster,0,0,1.95,5.12,3.74,2.98)
    for i in range(3):
        box('918078',0,-2.75-i*.22,.37-i*.15,2.3,.5,.15)
    for i in range(16):
        box('a56549',-2.76+i*.368,-2.24,.53,.352,.75,.065)
    for z in (.62,.99,2.61,3.14):
        box(dark,0,0,z,5.29,3.93,.13)
    for sign in (-1,1):
        for y in (-1.92,0,1.92):
            box(dark,sign*2.56,y,1.91,.16,.17,3.03)
        for x in (-.87,.87):
            box(timber,x,sign*1.9,1.92,.17,.2,3.04)
        # Back and side shoji windows.
        for x in (-1.7,0,1.7):
            if x==0 and sign==-1: continue
            box(timber,x,sign*1.93,1.8,1.56,.12,1.52)
            box(paper,x,sign*2,1.81,1.36,.05,1.29)
            for k in range(-2,3): box(dark,x+k*.23,sign*2.04,1.81,.032,.04,1.31)
            for k in (-1,0,1): box(timber,x,sign*2.04,1.81+k*.33,1.36,.04,.045)
        for y in (-.91,.91):
            box(timber,sign*2.58,y,1.83,.14,1.52,1.46)
            box(paper,sign*2.66,y,1.83,.055,1.33,1.27)
            for k in range(-2,3): box(dark,sign*2.71,y+k*.22,1.83,.04,.036,1.28)
            for k in [-1,0,1]: box(dark,sign*2.71,y,1.83+k*.32,.04,1.36,.042)
        box(dark,sign*2.58,-2.47,1.87,.15,.17,2.88)
        box(timber,sign*2.58,-2.47,2.97,.36,.35,.19)
        lantern(sign*2.12,-2.52,2.3)
        for i in range(5):
            box(timber,sign*(1.36+i*.26),-2.54,.87,.066,.074,.68)
        box(dark,sign*1.96,-2.54,1.22,1.37,.14,.09)
    box(dark,0,-2,1.55,1.59,.15,2.08)
    for k in range(12):
        box(timber,-.705+.128*k,-2.09,1.53,.1,.07,1.92)
    box(dark,0,-2.5,3.01,5.52,.16,.17)
    beam(gold,(-1.24,-2.44,2.72),(1.24,-2.44,2.72),.046)
    for i in (-1,0,1):
        x=i*.68
        box(cloth,x,-2.46,2.34,.647,.055,.78)
        box(gold,x,-2.50,2.04,.64,.02,.038)
        for r,c,depth in [(.178,gold,2.51),(.118,cloth,2.53)]:
            beam(c,(x,-depth,2.36),(x,-depth-.021,2.36),r,8)
    roof(0,0,3.29,2.94 if sea else 3.32,2.83,1.57,sea)
    if sea:
        box(plaster,0,0,4.54,3.6,2.6,2.2)
        for x in (-1.8,0,1.8):
            for s in (-1,1): box(dark,x,s*1.32,4.68,.15,.14,1.82)
        for s in (-1,1):
            box(timber,0,s*1.42,4.51,4.04,.88,.16)
            box(dark,0,s*1.85,4.99,4.12,.11,.1)
            for i in range(-7,8): box(timber,i*.27,s*1.85,4.75,.055,.07,.53)
            for k in (-1,1):
                box(paper,k*.89,s*1.36,5.09,1.47,.06,.86)
                for i in range(-2,3):box(dark,k*.89+i*.25,s*1.405,5.1,.045,.05,.91)
            box(timber,s*1.83,0,5,.14,1.75,.89)
            for k in range(5):box(dark,s*1.93,0,4.67+k*.17,.08,1.69,.08)
        roof(0,0,5.58,2.47,2,1.16,True)
    finish('HarborInn' if sea else 'HillHouse',(5 if sea else -5,-4,0))

tree()
tree(True)
house()
house(True)

# Isolate the kit from the artist's working scene, including when exporting from MCP.
with bpy.context.temp_override(scene=scene,view_layer=scene.view_layers[0]):
    bpy.ops.export_scene.gltf(filepath=str(OUT/'road-village.glb'), use_active_scene=True,
                              export_normals=False, export_animations=False, export_cameras=False,
                              export_lights=False, export_texcoords=False, export_extras=False)
bpy.data.libraries.write(str(OUT/'road-village.blend'), {scene}, compress=True)
print('Kit saved:',(OUT/'road-village.glb').stat().st_size)
