"""Build a swimming rig and fractured basalt in a separate Blender scene."""
import bpy, math, json, struct, base64, random
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector
out=Path(__file__).resolve().parents[1]/'assets'/'guardians'
def pack(values,fmt):
    return base64.b64encode(struct.pack('<'+str(len(values))+fmt,*values)).decode()
def up(p):
    return (p[0],-p[2],p[1])
scene=bpy.data.scenes.new('Tide and fault')
collection=scene.collection
assets={}
length=17
bones=32

def form(name,v,f,colors):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([up(p) for p in v],[],f)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    collection.objects.link(obj)
    col=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    for i,c in enumerate(colors):
        col.data[i].color_srgb=tuple(x/255 for x in bytes.fromhex(c))+(1,)
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    pigment=nodes.new('ShaderNodeVertexColor')
    pigment.layer_name=col.name
    bsdf=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    mat.node_tree.links.new(pigment.outputs[0],bsdf.inputs[0])
    mesh.materials.append(mat)
    mesh.calc_loop_triangles()
    assets[name]=dict(p=pack([round(x*1024) for p in v for x in p],'h'),
        i=pack([i for tri in mesh.loop_triangles for i in tri.vertices],'H'),
        c=pack([round(x*255) for a in col.data for x in a.color[:3]],'B'))
    return obj

def dragon():
    v=[];f=[];colors=[]
    def radius(t):
        return .065+.68*(1-t**1.58)+.085*sin(pi*min(1,t*3))
    def vertex(p,color):
        v.append(p);colors.append(color);return len(v)-1
    for i in range(97):
        t=i/96;r=radius(t)
        for j in range(16):
            a=j*pi/8
            c='f5d991' if j in (5,11) else 'c4f5ee' if 5<j<11 else '008caa' if i%3==0 else '075586' if j in (0,1,15) else '117aa6'
            k=vertex((r*sin(a),r*.94*cos(a),-t*length),c)
            if i:
                n=16*i+(j+1)%16
                f.append((k-16,n-16,n,k))
    # Overlapping dorsal blades, lateral fins and bifurcated tail flukes.
    for i in range(1,28):
        t=i/30;r=radius(t)
        for side in (0,1,-1):
            w=1 if not side else (.98 if i in (5,6,7,24,25,26,27) else .45)
            def pt(x,y,z,c):
                return vertex(((x if not side else side*y)*r,(y if not side else .2+x)*r,-length*t+z*r),c)
            a=pt(-.15,.76,.38,'08355b');b=pt(.15,.76,.38,'0f6891')
            c=pt(0,1.1+w*.76,-.8-w*.6,'baffff');d=pt(0,.83,-1.05,'00a9c4')
            e=pt(0,1+w*.49,-.18,'50e9f4')
            f.extend([(a,b,e),(b,c,e),(a,e,c),(a,c,d),(b,d,c)])
    for side in [-1,1]:
        k=len(v)
        for i in range(13):
            t=i/12
            for x in [0,.5,1]:
                vertex((side*(.08+x*.84*sin(t*pi)+t*t*.79),.16*cos(t*4+x),-14.75-t*2.25),['095193','00bed0','aeffff'][round(x*2)])
            if i:
                for j in range(2):
                    a=k+i*3+j;f.append((a-3,a-2,a+1,a))
    obj=form('TideSpine',v,f,colors)
    data=bpy.data.armatures.new('Tide chain')
    arm=bpy.data.objects.new('Thuy Long',data);collection.objects.link(arm)
    scene.view_layers[0].objects.active=arm
    with bpy.context.temp_override(scene=scene,view_layer=scene.view_layers[0],object=arm,active_object=arm):
        bpy.ops.object.mode_set(mode='EDIT')
        last=None
        for j in range(bones):
            bone=data.edit_bones.new('Wake.%02d'%j)
            bone.head=(0,j*length/bones,0);bone.tail=(0,(j+1)*length/bones,0)
            if last:bone.parent=last;bone.use_connect=True
            last=bone
        bpy.ops.object.mode_set(mode='OBJECT')
    groups=[obj.vertex_groups.new(name=b.name) for b in data.bones]
    for i,p in enumerate(v):
        q=min(bones-1,-p[2]/length*bones);a=int(q)
        groups[a].add([i],1-q+a,'REPLACE')
        if q>a:groups[a+1].add([i],q-a,'REPLACE')
    obj.modifiers.new('Swim','ARMATURE').object=arm;obj.parent=arm
    assets['TideSpine'].update(length=length,bones=len(data.bones))
    # The existing game's head is retained. Include it in the editable study.
    water=json.loads((out/'reference-guardians.json').read_text())['water']
    for m in water['meshes']:
        if m['part']!='head':continue
        def raw(k,fmt):return [x[0] for x in struct.iter_unpack('<'+fmt,base64.b64decode(m[k]))]
        p=raw('p','h');idx=raw('i','H');rgb=raw('c','B')
        mesh=bpy.data.meshes.new(m['name'])
        mesh.from_pydata([up([p[i]/2048,p[i+1]/2048-6.41,p[i+2]/2048-1.617]) for i in range(0,len(p),3)],[],[idx[i:i+3] for i in range(0,len(idx),3)])
        h=bpy.data.objects.new(m['name'],mesh);collection.objects.link(h)
        h.vertex_groups.new(name=groups[0].name).add(list(range(len(p)//3)),1,'REPLACE')
        h.modifiers.new('Neck','ARMATURE').object=arm;h.parent=arm
        col=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
        for i,a in enumerate(col.data):a.color=tuple(x/255 for x in rgb[3*i:3*i+3])+(1,)
        mesh.materials.append(obj.data.materials[0])

def basalt(name,n,seed,taper,offset):
    rng=random.Random(seed);v=[];f=[];colors=[]
    for i in range(n):
        a=(i+rng.uniform(-.3,.3))*2*pi/n;r=rng.uniform(.77,1.06)
        for k,(h,s,c) in enumerate([(0,1,'482c27'),(.73,taper,'975637'),(.94,taper*.76,'de9760'),(1,taper*.59,'ffcf8c')]):
            v.append((sin(a)*r*s+.16*h,h*(.91+.12*cos(a)),-cos(a)*r*s))
            colors.append(c)
            j=(i+1)%n*4+k;q=i*4+k
            if k:f.append((q-1,q,j,j-1))
    f.append(tuple(range(3,n*4,4)));f.append(tuple(reversed(range(0,n*4,4))))
    obj=form(name,v,f,colors);obj.location.x=offset
dragon()
basalt('Ridge',7,46,.81,4)
basalt('Shard',5,12,.55,6)
basalt('Pillar',9,13,.92,8)
bpy.data.libraries.write(str(out/'guardian-motion.blend'),{scene},compress=True)
(out/'motion-forms.json').write_text(json.dumps(assets,separators=(',',':')))
print('Generated',list(assets),assets['TideSpine']['bones'],'bones')
