"""Run with Blender --background --factory-startup -P tools/author-ultimate-props.py.
Small rigid props for the nine spell cinematics. Export indexed triangles
directly in the local axes used by the Three.js shot rig.
"""
import bpy, math, json, random
from mathutils import Vector
from pathlib import Path
base = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(107)
pi=math.pi
tau=2*pi
verts,faces,library=[],[],{}
def vertex(co):
    verts.append(tuple(co))
    return len(verts)-1
def put(name,tint):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    data.calc_loop_triangles()
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    obj.location=(len(library)%3*3,len(library)//3*3,0)
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=(*tint,1)
    obj.data.materials.append(mat)
    library[name]=[[round(x,4) for v in verts for x in v],[i for tri in data.loop_triangles for i in tri.vertices]]
    faces.clear()
    verts.clear()
def pt(a,r,z=0):return Vector((math.cos(a)*r,math.sin(a)*r,z))
def line(a,b,w):
    n=(b-a).cross(Vector((0,0,1))).normalized()*w
    faces.append([vertex(p) for p in (a+n,b+n,b-n,a-n)])
def ring(radius,width,segments,turn=0):
    pairs=[(vertex(pt(turn+tau*i/segments,radius-width)),vertex(pt(turn+tau*i/segments,radius+width))) for i in range(segments)]
    for i,(a,b) in enumerate(pairs):
        c,d=pairs[i-1]
        faces.append((c,d,b,a))
for radius,width,n in [(.99,.009,96),(.939,.003,96),(.78,.006,96),(.73,.003,96),(.36,.009,64),(.31,.003,48),(.22,.007,8)]:
    ring(radius,width,n)
for i in range(12):
    a=i*tau/12
    line(pt(a,.36),pt(a+.52,.72),.006)
    line(pt(a,.36),pt(a-.52,.72),.006)
    for j in range(8):
        b=a+j*tau/96
        line(pt(b,.94),pt(b,.987 if j%2==0 else .965),.005)
    for j in range(3):
        b=a+j*tau/36
        line(pt(b,.805),pt(b,.91),.008)
        line(pt(b,.91),pt(b+.056,.838),.007)
        line(pt(b+.056,.838),pt(b+.09,.9 if j%2 else .81),.007)
put('Seal',(1,.63,.14))
for i in range(6):
    a=tau*i/6
    line(pt(a,0),pt(a,1),.024)
    for sign in [-1,1]:
        for r,l in [(.26,.22),(.50,.32),(.66,.23),(.83,.12)]:
            line(pt(a,r),pt(a,r)+pt(a+sign*.94,l),.015)
        line(pt(a,.21),pt(a+sign*.52,.38),.018)
ring(.14,.015,6)
put('Crystal',(.48,.92,1))
def tube(points,start,end,n=5):
    prev=None
    for j,p in enumerate(points):
        axis=(points[min(j+1,len(points)-1)]-points[max(0,j-1)]).normalized()
        u=axis.orthogonal().normalized() if prev is None else (u-axis*u.dot(axis)).normalized()
        v=axis.cross(u)
        r=start+(end-start)*j/(len(points)-1)
        current=[vertex(p+r*(u*math.cos(tau*i/n)+v*math.sin(tau*i/n))) for i in range(n)]
        if prev:
            for i in range(n):faces.append((prev[i-1],prev[i],current[i],current[i-1]))
        prev=current
for i in range(8):
    a=i*tau/8
    path=[pt(a+.12*math.sin(j*1.32+i),j/10,.022*math.sin(j+i)) for j in range(11)]
    tube(path,.033,.002)
    for j in (3,5,7):
        tube([path[j]+pt(a+(-1)**(i+j//2)*(.49+.21*k),k*.09,k*.004) for k in range(4)],.019,.001,4)
put('Root',(.41,.23,.07))
last=None
for i in range(9):
    t=i/8
    row=[vertex((.36*side*math.sin(pi*t),2*t-1,.28*t*t-.12*abs(side)*math.sin(pi*t))) for side in (-1,0,1)]
    if last:
        for j in (0,1): faces.append((last[j],last[j+1],row[j+1],row[j]))
    last=row
put('Leaf',(.55,.96,.21))
for j in range(5):
    a=j*pi/4
    row=[vertex(pt(i*tau/7+.16*j,math.sin(a)*random.uniform(.7,1.09),math.cos(a)*.87)) for i in range(7)]
    if j:
        for i in range(7):faces.append((last[i-1],row[i-1],row[i],last[i]))
    last=row
put('Basalt',(.32,.18,.09))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'assets/ultimate-props.blend'),compress=True)
(base/'src/ultimate-props.json').write_text(json.dumps(library,separators=(',',':')))
