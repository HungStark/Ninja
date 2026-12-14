"""Elemental guardians, authored in Blender and exported for the game.

Y-up / +Z forward modelling coordinates; Blender meshes are Z-up. Indexed,
quantized geometry is embedded in the game for synchronous offline spawning.
The Blender files and GLBs also retain a real articulated armature.
"""
import bpy
import sys
import math
import json
import random
import struct
import base64
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'assets/guardians'
OUT.mkdir(parents=True,exist_ok=True)
SECOND_SET=globals().get('SECOND_SET',False)
SCENE='Five Guardian Workshop II' if SECOND_SET else 'Five Guardian Workshop'
REMAINING='--remaining' in sys.argv
FIRE_ONLY=not SECOND_SET and not REMAINING and '--fire' in sys.argv
if REMAINING:SCENE='Cửu Ấn · 9 linh thú'
elif FIRE_ONLY:SCENE='Cửu Viêm Hồ'
scene=bpy.data.scenes.get(SCENE) or bpy.data.scenes.new(SCENE)
bpy.context.window.scene=scene
for obj in list(scene.objects):
    bpy.data.objects.remove(obj,do_unlink=True)
random.seed(1906)
MODELS={}
ZUP=lambda p:(p[0],-p[2],p[1])

def rgb(hex):
    a=[int(hex[i:i+2],16)/255 for i in (1,3,5)]
    return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in a)

def curve(points,t):
    """Interpolating Catmull-Rom spline with clamped endpoints."""
    x=t*(len(points)-1);i=min(len(points)-2,int(x));f=x-i
    a,b,c,d=[Vector(points[max(0,min(len(points)-1,j))]) for j in (i-1,i,i+1,i+2)]
    return (b*2+(c-a)*f+(a*2-b*5+c*4-d)*f*f+(-a+b*3-c*3+d)*f*f*f)*.5

class Sculpt:
    def __init__(self,id):
        self.id=id;self.parts={};self.groups={};self.flow_path=None
        self.part('torso',(0,0,0))
    def part(self,name,pivot=(0,0,0),parent=None):
        self.parts[name]={'pivot':list(pivot),'parent':parent}
        return name
    def add(self,part,v,f,color,kind='fur',tip=None,flow=None):
        key=(part,kind)
        group=self.groups.setdefault(key,{'p':[],'i':[],'c':[],'flow':[]})
        start=len(group['p']);base=rgb(color);end=rgb(tip or color)
        for k,p in enumerate(v):
            group['p'].append(tuple(p))
            t=k/max(1,len(v)-1) if tip else 0
            shade=.93+.06*math.sin(p[0]*3+p[1]*2.1+p[2]*1.7)
            group['c'].append(tuple((a*(1-t)+b*t)*shade for a,b in zip(base,end)))
            group['flow'].append(flow[k] if flow is not None else -1)
        for face in f:
            for j in range(1,len(face)-1):
                a,b,c=(start+face[k] for k in (0,j,j+1))
                av,bv,cv=(Vector(group['p'][k]) for k in (a,b,c))
                if (bv-av).cross(cv-av).length_squared>1e-14:
                    group['i'].extend((a,b,c))
    def ell(self,part,p,s,color,kind='fur',segments=16,rings=9):
        v=[(p[0],p[1]+s[1],p[2])]
        for row in range(1,rings):
            phi=math.pi*row/rings
            for j in range(segments):
                a=j*math.tau/segments
                v.append((p[0]+s[0]*math.sin(phi)*math.sin(a),p[1]+s[1]*math.cos(phi),p[2]+s[2]*math.sin(phi)*math.cos(a)))
        v.append((p[0],p[1]-s[1],p[2]));bottom=len(v)-1
        f=[(0,1+j,1+(j+1)%segments) for j in range(segments)]
        for row in range(rings-2):
            for j in range(segments):
                a=1+row*segments+j;b=1+row*segments+(j+1)%segments
                f.append((a,a+segments,b+segments,b))
        last=1+(rings-2)*segments
        f.extend((bottom,last+(j+1)%segments,last+j) for j in range(segments))
        self.add(part,v,f,color,kind)
    def strand(self,part,points,width,color,tip=None,depth=.65,segments=9,sides=7,kind='fur',profile=None,flow=False):
        v=[];weights=[];previous_right=None
        for row in range(segments+1):
            t=row/segments;p=curve(points,t)
            tangent=(curve(points,min(1,t+.002))-curve(points,max(0,t-.002))).normalized()
            right=previous_right-tangent*previous_right.dot(tangent) if previous_right is not None else tangent.cross(Vector((0,1,0)))
            if right.length<.01:right=tangent.cross(Vector((1,0,0)))
            right.normalize();previous_right=right.copy();up=right.cross(tangent).normalized()
            r=width*((.07+math.sin(math.pi*t)**.85)*(1-.8*t**8) if profile=='plume' else (.025+.975*math.sin(t*math.pi*.5)) if profile=='dragon' else 1 if profile=='line' else .55+.45*math.cos(t*math.pi*.5) if profile=='limb' else (1-t)**.72+.012)
            for j in range(sides):
                a=j*math.tau/sides
                q=p+right*(math.cos(a)*r)+up*(math.sin(a)*r*depth)
                v.append(tuple(q));weights.append(t)
        f=[]
        for row in range(segments):
            for j in range(sides):
                a=row*sides+j;b=row*sides+(j+1)%sides
                f.append((a,a+sides,b+sides,b))
        f.append(tuple(range(sides)));f.append(tuple(segments*sides+j for j in reversed(range(sides))))
        self.add(part,v,f,color,kind,tip,weights if flow else None)
    def line(self,part,points,r,color,kind='metal'):
        self.strand(part,points,r,color,depth=1,segments=max(5,len(points)*2),sides=5,kind=kind,profile='line')
    def leaf(self,part,a,b,w,color,tip=None,kind='fur',bend=.1,normal=(0,0,1)):
        """A curved ridged feather/fur lock, rather than a cone or leaf card."""
        a,b=Vector(a),Vector(b);d=b-a
        right=d.cross(Vector(normal))
        if right.length<.01:right=d.cross(Vector((0,1,0)))
        right.normalize();normal=right.cross(d).normalized();v=[]
        for t,width in [(0,.23),(.25,.88),(.56,1),(.82,.63),(1,0)]:
            p=a+d*t+normal*(math.sin(t*math.pi)*bend)
            for side in (-1,0,1):
                q=p+right*(side*w*width)+normal*((1-abs(side))*w*.2)
                v.append(tuple(q))
        f=[]
        for row in range(4):
            for k in range(2):
                i=row*3+k;f.append((i,i+1,i+4,i+3))
        self.add(part,v,f,color,kind,tip)
    def rune(self,part,p,size,color,kind='glow',axis='front'):
        for arm in range(3):
            points=[]
            for k in range(10):
                t=k/9;a=arm*math.tau/3+t*math.pi*1.25;r=size*(.1+.86*t)
                points.append((p[0]+math.sin(a)*r,p[1]+math.cos(a)*r,p[2]) if axis=='front' else (p[0],p[1]+math.cos(a)*r,p[2]+math.sin(a)*r))
            self.line(part,points,size*.09,color,kind)
    def armor(self,part,p,s,color='#a6a3b0'):
        x,y,z=p;w,h=s
        self.leaf(part,(x,y+h*.5,z),(x,y-h*.5,z+.12),w,color,kind='metal',bend=.14)
        for side in (-1,1):
            self.line(part,[(x,y+h*.5,z+.015),(x+side*w*.83,y+h*.15,z+.13),(x+side*w*.6,y-h*.23,z+.16),(x,y-h*.5,z+.14)],.035,'#c3a26b')

    def sweep(self,part,path,width,colors,depth=.65,kind='fur',steps=8,sides=7,normal=(0,0,1)):
        # Elliptical sections follow the curve. Keep the ridges facing the viewer.
        v=[];faces=[];tints=[]
        stops=[rgb(c) for c in colors]
        for row in range(steps+1):
            t=row/steps
            p=curve(path,t)
            tangent=(curve(path,min(1,t+.003))-curve(path,max(0,t-.003))).normalized()
            right=tangent.cross(Vector(normal)).normalized()
            front=right.cross(tangent)
            u=t*(len(width)-1);i=min(int(u),len(width)-2)
            radius=max(.004,width[i]+(width[i+1]-width[i])*(u-i))
            for j in range(sides):
                a=j*math.tau/sides
                v.append(p+radius*(right*math.cos(a)+front*math.sin(a)*depth))
                u=t*(len(stops)-1);i=min(int(u),len(stops)-2)
                tints.append(tuple((x+(y-x)*(u-i))*(.85+.15*abs(math.sin(a)))
                                   for x,y in zip(stops[i],stops[i+1])))
                if row<steps:
                    k=row*sides+j;l=row*sides+(j+1)%sides
                    faces.append((k,k+sides,l+sides,l))
        faces.extend([tuple(range(sides)),tuple(steps*sides+j for j in reversed(range(sides)))])
        self.add(part,v,faces,colors[0],kind)
        self.groups[part,kind]['c'][-len(v):]=tints


def dragon():
    m=Sculpt('water')
    points=[(2.4,.40,-3.5),(-.5,.64,-3.2),(-2.1,1.6,-2.2),(1.6,2.7,-1.7),(1.7,3.65,-1.1),(-1.05,4.6,-.4),(-1.05,5.55,.45),(0,6.25,1.45)]
    m.flow_path=points
    m.part('spine')
    m.part('serpent-skin',parent='spine')
    m.strand('serpent-skin',points,.69,'#05224e','#0081b5',depth=.9,segments=84,sides=14,profile='dragon',flow=True)
    # Taper a continuous ventral stripe with the spine. Keep the same flow
    # weights at both edges of a ring when the dragon changes direction.
    stripe=[];faces=[];weights=[]
    for row in range(121):
        t=.02+row*.949/120
        p=curve(points,t)
        d=(curve(points,t+.002)-curve(points,t-.002)).normalized()
        right=d.cross(Vector((0,0,1))).normalized()
        front=right.cross(d)
        radius=.69*(.025+.975*math.sin(t*math.pi*.5))
        for j in range(7):
            a=(j-3)*.187
            lift=(.068 if row%2 else .043)*min(1,t*5)
            stripe.append(p+(radius+lift)*(right*math.sin(a)+front*math.cos(a)))
            weights.append(t)
            if row and j:
                k=row*7+j
                faces.append((k-8,k-7,k,k-1))
    m.add('spine',stripe,faces,'#38a3bc','fur','#bafff4',weights)

    for row in range(52):
        t=.08+row*.017;p=curve(points,t);d=(curve(points,min(1,t+.01))-curve(points,max(0,t-.01))).normalized()
        right=d.cross(Vector((0,0,1)))
        if right.length<.01:right=d.cross(Vector((0,1,0)))
        right.normalize();front=right.cross(d).normalized();r=.69*(.025+.975*math.sin(t*math.pi*.5))
        for col in range(9):
            a=(col-4)*.54+(row%2)*.22;out=right*math.sin(a)+front*math.cos(a)
            if abs(a)<.45:continue
            center=p+out*(r*.97)
            m.leaf('spine',tuple(center+d*.15),tuple(center-d*.33),.076+.21*r,'#035d9c' if col%3 else '#0b99ba','#48f5dc',bend=.028,normal=tuple(out))
        if row%2==0:
            back=p-front*r
            m.leaf('spine',tuple(back),tuple(back-front*.98-d*.437),.29,'#126c9c','#57ffed','metal',normal=tuple(right))
    m.part(H,(0,6.41,1.617));m.mouth=(0,5.978,3.596)
    jade='#08dacd';blue='#00579b';deep='#072856';foam='#c2ffff'
    origin=(0,6.419,1.897);size=(1.047,.861,1.031)
    m.ell(H,origin,size,foam,segments=20,rings=12)
    m.sweep(H,[(0,6.326,2.207),(0,6.199,2.869),(0,6.227,3.381),(0,6.219,3.597)],
            [.859,.641,.553,.442,.188],[jade,foam,blue],.619,steps=11,sides=12,normal=(0,1,0))
    m.ell(H,(0,5.905,2.986),(.596,.298,.667),deep,segments=14,rings=8)
    m.ell(H,(0,5.728,2.983),(.621,.182,.702),foam,segments=14,rings=8)
    for s in (-1,1):
        def P(*pts):
            return reflected(s,pts)
        gaze(m,s,origin,size,'#fff577',deep,1.273)
        m.ell(H,(s*.246,6.365,3.503),(.118,.061,.098),deep,segments=10,rings=5)
        for j in range(2):
            plume(m,H,P((.471,6.126,3.29-.362*j),(.483,5.956,3.402-.372*j),
                         (.426,5.703,3.381-.364*j)),.118,IVORY,GOLD,depth=.87)
        # Antlers rise from an aqua mane swept back like a breaking wave.
        horn=P((.488,6.957,1.691),(.885,7.516,1.067),(1.596,7.872,.87),(1.937,8.501,1.18),
               (1.651,9.076,1.134))
        m.sweep(H,horn,[.288,.24,.191,.11,0],[deep,GOLD,IVORY],.84,'metal',18,9)
        for j in (1,2,3):
            p=horn[j];dx=s*(-.368 if j==1 else .56)
            m.strand(H,[p,(p[0]+dx,p[1]+.31,p[2]-.153),(p[0]+dx*.953,p[1]+.779,p[2]-.286)],
                     .147,GOLD,IVORY,kind='metal',depth=.904)
        for j in range(5):
            plume(m,H,P((.527,6.842-.179*j,1.936),(.998,7.268-j*.316,1.491),
                         (1.58+.145*j,7.189-.34*j,.683),(1.906+j*.166,7.648-.412*j,.279)),
                  .345,blue,jade if j%2 else foam,steps=9)
            plume(m,H,P((.416,6.67-.147*j,2.297),(1.088,6.641-.229*j,2.058),
                         (1.674,7.162-.331*j,1.34)),.209,deep,foam)
        plume(m,H,P((.132,6.598,2.941),(.631,6.84,2.705),(1.244,7.442,1.78)),.19,blue,jade)
        m.strand(H,P((.385,6.101,3.407),(1.19,5.923,3.669),(2.293,6.386,3.078),
                     (2.628,6.826,2.197),(3.116,6.448,1.56),(3.085,6.109,1.403)),
                 .085,GOLD,IVORY,1,26,7,'metal')
        for j in range(3):
            plume(m,H,P((.189,5.746,3.159-.071*j),(.339+.15*j,5.202,3.126-.196*j),
                         (.893+.255*j,4.83+.139*j,2.39),(.97+.315*j,5.05+.123*j,1.774)),
                  .199,foam,jade,steps=8)
    amulet(m,H,(0,6.96,2.757),.268,.426,jade,GOLD,.76)
    m.ell(H,(0,4.746,3.02),(.314,.314,.314),foam,'glow',14,8)
    # Flukes follow the last moving vertebra and fan away from the coil.
    for j in range(-2,3):
        plume(m,'spine',[(1.269,.49,-3.423),(2.519,.706,-3.43+j*.21),
                         (3.083,1.173+j*.338,-3.312+j*.384),
                         (3.169-j*.126,2.236+j*.609,-3.304+j*.534)],
              .348,blue,jade if j%2 else foam,steps=9)
    # Floating pearls and a gold collar belong to the flowing spine, not wings.
    for side in (-1,1):
        m.line('spine',[(side*.45,5.62,.96),(side*.75,5.13,1.0),(side*.68,4.72,1.12)],.045,'#c8ac74')
        for k in range(4):m.ell('spine',(side*(.68+k*.03),4.92-k*.20,1.16),(.10 if k else .23,.10 if k else .23,.10 if k else .23),'#deebf0','metal',10,7)
        # Small dragon foreclaws emerge from the body; they are not wing bones.
        m.strand('spine',[(side*.45,4.52,.14),(side*1.13,3.97,.60),(side*1.28,3.25,1.10)],.267,'#14648a','#b2ffff',profile='limb',segments=9,sides=8)
        m.ell('spine',(side*1.282,3.257,1.096),(.288,.232,.235),blue,segments=10,rings=6)
        m.sweep('spine',[(side*1.197,3.699,.779),(side*1.244,3.474,.923)],[.181,.245,.172],
                [deep,GOLD,deep],1,'metal',5,8)
        for k in range(3):m.strand('spine',[(side*1.28+(k-1)*.14,3.27,1.08),(side*1.34+(k-1)*.19,3.04,1.45),(side*1.40+(k-1)*.18,2.92,1.62)],.108,'#e0922a','#fff6c9',segments=6,sides=6,kind='metal')
    # Detached translucent flow ribbons: explicitly water, with no wing joint.
    for k in range(6):
        side=-1 if k%2 else 1
        pts=[(side*.5,2.0+k*.35,-1.4),(side*(2.0+k*.16),2.8+k*.37,-2.0),(side*(2.5+k*.12),4.0+k*.35,-1.8),(side*(1.75+k*.12),4.8+k*.38,-1.2)]
        m.sweep('spine',pts,[.09,.31,.41,.21,0],[blue,jade,foam],.19,'water',20,6)
        m.line('spine',[(x,y,z+.025) for x,y,z in pts],.025,'#b1faff','glow')
        for t in (.42,.77):
            p=curve(pts,t);m.ell('spine',(p.x+.16,p.y+.12,p.z+.04),(.065,.08,.065),'#9ef2f4','water',8,5)
    return m

for module in ('sculpt-fire-fox','sculpt-beasts','sculpt-later-guardians','sculpt-eagles'):
    source=ROOT/'tools'/(module+'.py')
    exec(compile(source.read_text(encoding='utf-8'),str(source),'exec'))

first={'nameless':lambda:predator('nameless'),'fire':fire_fox,'water':dragon,
       'lightning':lambda:predator('lightning'),'wind':lambda:eagle('wind')}
later={'earth':mountain_turtle,'wood':living_stag,'ice':lambda:predator('ice'),
       'light':lambda:eagle('light'),'dark':lambda:predator('dark')}
def fit_studies(scene):
    # Leave room for a full silhouette even in Blender's 4:3 multi-frame preview.
    for marker in scene.timeline_markers:
        cam=marker.camera
        rig=next(o for o in scene.objects if o.type=='ARMATURE' and o.name.startswith(marker.name+' guardian rig'))
        rotation=cam.rotation_euler.to_quaternion()
        inv=rotation.inverted()
        projected=[inv @ (v.co+rig.location-cam.location)
                   for mesh in rig.children if mesh.type=='MESH' for v in mesh.data.vertices]
        xmin,xmax=min(v.x for v in projected),max(v.x for v in projected)
        ymin,ymax=min(v.y for v in projected),max(v.y for v in projected)
        cam.location+=rotation @ Vector(((xmin+xmax)/2,(ymin+ymax)/2,0))
        cam.data.ortho_scale=1.12*max(xmax-xmin,(ymax-ymin)*4/3)
        cam.data.passepartout_alpha=1

if REMAINING:
    builders={**first,**later}
    del builders['fire']
elif FIRE_ONLY:
    builders={'fire':fire_fox}
else:
    builders=later if SECOND_SET else first
MODELS={key:build() for key,build in builders.items()}

def packed(values,fmt):
    return base64.b64encode(struct.pack('<'+fmt*len(values),*values)).decode()

material_cache={}
def blender_material(kind):
    if kind in material_cache:return material_cache[kind]
    mat=bpy.data.materials.new('Guardian '+kind);mat.use_nodes=True
    shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    color=mat.node_tree.nodes.new('ShaderNodeVertexColor');color.layer_name='Col'
    mat.node_tree.links.new(color.outputs['Color'],shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value=.36 if kind=='metal' else .18 if kind in ('water','crystal') else .84
    shader.inputs['Metallic'].default_value=.28 if kind=='metal' else .04
    if kind in ('glow','eyes','water','spirit','crystal'):
        mat.node_tree.links.new(color.outputs['Color'],shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value=1.6 if kind in ('glow','eyes') else .35
    if kind in ('water','spirit'):
        shader.inputs['Alpha'].default_value=.52 if kind=='water' else .29
        shader.inputs['Transmission Weight'].default_value=.18 if kind=='water' else 0
    mat.diffuse_color=(.6,.65,.7,.5 if kind in ('water','spirit') else 1)
    material_cache[kind]=mat;return mat

exported={};summaries=[];rigs=[]
for index,id in enumerate(MODELS):
    model=MODELS[id];collection=bpy.data.collections.new(id+' guardian');scene.collection.children.link(collection)
    armature=bpy.data.armatures.new(id+' anatomical rig');rig=bpy.data.objects.new(id+' guardian rig',armature);collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig;rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for name,part in model.parts.items():
        bone=armature.edit_bones.new(name);bone.head=ZUP(part['pivot']);bone.tail=Vector(bone.head)+Vector((0,0,.28))
    for name,part in model.parts.items():
        if part['parent']:armature.edit_bones[name].parent=armature.edit_bones[part['parent']]
    if id=='water':
        for k in range(13):
            bone=armature.edit_bones.new('flow-'+str(k).zfill(2));p=curve(model.flow_path,k/12)
            bone.head=ZUP(p);bone.tail=ZUP(curve(model.flow_path,(k-1)/12)) if k else Vector(bone.head)+Vector((0,0,.20))
        for k in range(13):armature.edit_bones['flow-'+str(k).zfill(2)].parent=armature.edit_bones['flow-'+str(k+1).zfill(2)] if k<12 else armature.edit_bones['torso']
        armature.edit_bones['head'].parent=armature.edit_bones['flow-12']
    bpy.ops.object.mode_set(mode='OBJECT')
    meshes=[];entries=[];triangles=0
    for (part,kind),data in model.groups.items():
        name='serpentine-dragon' if id=='water' and part=='serpent-skin' else 'fire-tail-'+str(int(part[5:])+1) if id=='fire' and part.startswith('tail-') and kind=='fur' else part+'-'+kind
        mesh=bpy.data.meshes.new(name);mesh.from_pydata([ZUP(p) for p in data['p']],[],[data['i'][k:k+3] for k in range(0,len(data['i']),3)]);mesh.update()
        for poly in mesh.polygons:poly.use_smooth=kind not in ('rock','crystal')
        colors=mesh.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
        for k,c in enumerate(data['c']):colors.data[k].color=(*c,1)
        obj=bpy.data.objects.new(name,mesh);collection.objects.link(obj);obj.parent=rig;obj.data.materials.append(blender_material(kind))
        flow=[]
        if id=='water' and part in ('spine','serpent-skin'):
            samples=[curve(model.flow_path,k/84) for k in range(85)]
            for k,p in enumerate(data['p']):
                t=data['flow'][k]
                if t<0:t=min(range(85),key=lambda i:(samples[i]-Vector(p)).length_squared)/84
                flow.append(round(t*255))
            weights=[obj.vertex_groups.new(name='flow-'+str(k).zfill(2)) for k in range(13)]
            for k,value in enumerate(flow):
                t=value/255*12;a=int(t);b=min(12,a+1);blend=t-a
                weights[a].add([k],1-blend,'REPLACE')
                if b!=a and blend:weights[b].add([k],blend,'REPLACE')
        else:
            group=obj.vertex_groups.new(name=part);group.add(list(range(len(data['p']))),1,'REPLACE')
        mod=obj.modifiers.new('Anatomical rig','ARMATURE');mod.object=rig
        obj['guardian_part']=part;obj['material_role']=kind;meshes.append(obj)
        positions=[round(x*2048) for p in data['p'] for x in p]
        normals=[]
        for v in mesh.vertices:
            n=v.normal;normals.extend(round(max(-1,min(1,x))*127) for x in (n.x,n.z,-n.y))
        cols=[round(max(0,min(1,c))*255) for rgb_ in data['c'] for c in rgb_]
        item={'name':name,'part':part,'kind':kind,'p':packed(positions,'h'),'n':packed(normals,'b'),'c':packed(cols,'B'),'i':packed(data['i'],'H')}
        if flow:
            item['flow']=packed(flow,'B')
        entries.append(item);triangles+=len(data['i'])//3
    mouth=getattr(model,'mouth',[0,6.10,3.22] if id=='water' else [0,4.90,1.5] if id=='wind' else [0,4.42,3.25])
    exported[id]={'version':1,'parts':model.parts,'meshes':entries,'head':model.parts['head']['pivot'],'mouth':mouth,'triangles':triangles}
    # Export one independently rigged GLB in metres, at the origin.
    bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
    for obj in meshes:obj.select_set(True)
    export_enum=bpy.ops.export_scene.gltf.get_rna_type().properties['export_format'].enum_items
    # Blender 5.2's dynamic enum omits its values from RNA; GLB was also
    # verified against the operator's own TypeError list on this version.
    glb=next((i.identifier for i in export_enum if i.identifier=='GLB'),'GLB')
    bpy.ops.export_scene.gltf(filepath=str(OUT/(id+'.glb')),export_format=glb,use_selection=True,use_active_scene=True,export_animations=False)
    rig.location.x=0 if FIRE_ONLY else (index-len(MODELS)//2)*16;rigs.append(rig)
    summaries.append({'id':id,'triangles':triangles,'draws':len(entries),'joints':len(armature.bones),'glbBytes':(OUT/(id+'.glb')).stat().st_size})
for batch,asset_file,report_file in [(first,'reference-guardians.json','report.json'),
                                     (later,'later-guardians.json','later-report.json')]:
    if not set(batch).intersection(exported):
        continue
    models={};reports={}
    if not set(batch).issubset(exported):
        models=json.loads((OUT/asset_file).read_text(encoding='utf-8'))
        reports={r['id']:r for r in json.loads((OUT/report_file).read_text(encoding='utf-8'))}
    models.update(exported)
    reports.update({r['id']:r for r in summaries})
    (OUT/asset_file).write_text(json.dumps({k:models[k] for k in batch},separators=(',',':')),encoding='utf-8')
    (OUT/report_file).write_text(json.dumps([reports[k] for k in batch],indent=2),encoding='utf-8')
scene.world=bpy.data.worlds.new('Guardian studio');scene.world.use_nodes=True
bg=next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND');bg.inputs[0].default_value=(.10,.13,.18,1);bg.inputs[1].default_value=.5
for name,pos,power,size in [('Key',(-18,-15,18),2400,12),('Fill',(18,-8,14),1800,10),('Rim',(0,8,18),3000,12)]:
    data=bpy.data.lights.new('Guardian '+name,'AREA');data.energy=power;data.size=size
    obj=bpy.data.objects.new('Guardian '+name,data);scene.collection.objects.link(obj);obj.location=pos;obj.rotation_euler=(Vector((0,0,3))-obj.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('Guardian review');camera=bpy.data.objects.new('Guardian review',data);scene.collection.objects.link(camera)
camera.location=(10,-22,12);camera.rotation_euler=(Vector((0,0,4))-camera.location).to_track_quat('-Z','Y').to_euler();data.lens=54;scene.camera=camera
scene.render.resolution_x=1200;scene.render.resolution_y=1100;scene.render.resolution_percentage=100
if FIRE_ONLY:
    data.type='ORTHO';data.ortho_scale=13
    camera.location=(7,-22,8)
    camera.rotation_euler=(Vector((0,0,4.3))-camera.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.preferences.filepaths.save_version=0
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.shading.color_type='VERTEX'
                space.overlay.show_overlays=False
                space.region_3d.view_perspective='CAMERA'
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'fire.blend'),compress=True)
elif REMAINING:
    scene.frame_end=len(rigs)*30
    for i,(id,rig) in enumerate(zip(MODELS,rigs)):
        x=rig.location.x
        y=3.5
        cam=camera.copy();cam.data=camera.data.copy();cam.name=id+' study'
        scene.collection.objects.link(cam)
        cam.location=(x+10,-22,y+5)
        cam.rotation_euler=(Vector((x,0,y))-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.type='ORTHO'
        scene.timeline_markers.new(id,frame=1+30*i).camera=cam
        for key,delta,power in [('Key',(-5,-7,10),980),('Rim',(4,3,8),1450)]:
            light=bpy.data.lights.new(id+key,'AREA');light.energy=power;light.size=6
            obj=bpy.data.objects.new(id+key,light);scene.collection.objects.link(obj)
            obj.location=Vector((x,0,0))+Vector(delta)
            obj.rotation_euler=(Vector((x,0,3))-obj.location).to_track_quat('-Z','Y').to_euler()
    fit_studies(scene)
    scene.frame_set(1)
    bpy.ops.object.select_all(action='DESELECT')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.shading.color_type='VERTEX'
                space.overlay.show_overlays=False
                space.region_3d.view_perspective='CAMERA'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'nine-guardians.blend'),compress=True)
elif SECOND_SET:
    scene.timeline_markers.clear()
    for index,rig in enumerate(rigs):
        offset=rig.location.x
        marker=scene.timeline_markers.new(rig.name.split()[0],frame=1+index*30)
        review=camera.copy();review.data=camera.data.copy();scene.collection.objects.link(review)
        review.name=rig.name.split()[0]+' study';review.location=(offset+13,-19,10)
        review.rotation_euler=(Vector((offset,0,3.4))-review.location).to_track_quat('-Z','Y').to_euler()
        review.data.type='ORTHO';review.data.ortho_scale=12 if index!=3 else 14
        marker.camera=review
    scene.frame_set(1)
    bpy.data.libraries.write(str(OUT/'last-five-guardians.blend'),{scene},fake_user=True,compress=True)
else:
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'first-five-guardians.blend'))
print(json.dumps(summaries))
