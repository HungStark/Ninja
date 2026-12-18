"""Blender 5.2 --background --factory-startup --python tools/blender-crescent.py
Build a new skinned outfit on the actual Sunburst bind pose. Units are glTF
metres (+Y height, +Z forward). The editable .blend is imported from the GLB
after writing, so Blender's bone-axis conversions never change the game rig.
"""
import bpy, runpy, math
from pathlib import Path
from math import sin, cos, pi, tau, sqrt, asin
from mathutils import Vector, Matrix
root=Path(__file__).resolve().parents[1]
asset=runpy.run_path(str(root/'tools/character-blocks.py'))['Asset'](root/'assets/hero-sunburst.glb')
g=asset.data
nodes=g['nodes']
joints={nodes[j]['name'].removeprefix('J_Bip_'):i for i,j in enumerate(g['skins'][0]['joints'])}
suit,hand=g['meshes'][:2]
scene=g['scenes'][0]
scene['nodes']=[i for i in scene['nodes'] if 'mesh' not in nodes[i]]
scene['name']='CrescentLeader'
positions=[g['accessors'][p['attributes']['POSITION']] for m in g['meshes'][:5] for p in m['primitives']]
scene['extras']=g['extras']={'bindSource':'hero-sunburst.glb','rigHeight':max(a['max'][1] for a in positions)-min(a['min'][1] for a in positions)}
g['scenes']=[scene]
del nodes[next(i for i,n in enumerate(nodes) if 'mesh' in n):]
g['meshes']=[]
g['materials']=g['materials'][:2]
g['materials'][0]['name']='Moonless velvet'
g['materials'][1]['name']='Eyes'
def attach(item):
    scene['nodes'].append(len(nodes))
    nodes.append(dict(name=item['name'],mesh=len(g['meshes']),skin=0))
    g['meshes'].append(item)
attach(hand)
def sat(t):return max(0,min(t,1))
def wt(a,b=None,t=0):
    t=sat(t)
    return (joints[a],joints[b] if b else 0,0,0),(1-t,t,0,0)
def rgb(c):
    return tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
groups={}
part='Suit'
bone='C_Hips'
def mesh(v,f,c,reverse=False,weights=None):
    verts,tris,colors,binds=groups.setdefault(part,([],[],[],[]))
    k=len(verts)
    verts.extend(v)
    tris.extend(tuple(k+j for j in (reversed(face) if reverse else face)) for face in f)
    colors.extend([rgb(c)]*len(v) if isinstance(c,str) else c)
    binds.extend(weights if weights is not None else [bone(p) if callable(bone) else wt(bone) for p in v])
def grid(rows,c,closed=True,rev=False):
    n=len(rows[0]);f=[]
    for i in range(len(rows)-1):
        for j in range(n if closed else n-1):
            a=i*n+j;b=i*n+(j+1)%n
            f.extend(((a,b,b+n),(a,b+n,a+n)))
    mesh([p for row in rows for p in row],f,c,rev)
def rings(rows,c,n=32,rev=False):
    grid([[(x+w*sin(tau*i/n),y,z+d*cos(tau*i/n)) for i in range(n)] for x,y,z,w,d in rows],c,rev=rev)
def oval(rows,c,n=32):
    rings([(0,y,z,w,d) for y,w,d,z in rows],c,n)
def ball(x,y,z,w,h,d,c,n=18):
    rings([(x,y+h*sin(a),z,w*cos(a),d*cos(a)) for a in [-1.569+3.138*i/12 for i in range(13)]],c,n)
def stroke(pts,r,c,n=6):
    rows=[];axis=None
    for i,p in enumerate(pts):
        t=(Vector(pts[min(i+1,len(pts)-1)])-Vector(pts[max(0,i-1)])).normalized()
        axis=(t.orthogonal() if axis is None else axis-t*t.dot(axis)).normalized()
        b=t.cross(axis)
        rows.append([tuple(Vector(p)+(axis*cos(tau*j/n)+b*sin(tau*j/n))*(r[i] if isinstance(r,list) else r)) for j in range(n)])
    grid(rows,c)
def interp(rows,y):
    for a,b in zip(rows,rows[1:]):
        if y<=b[0]:
            t=sat((y-a[0])/(b[0]-a[0]))
            return tuple(x+t*(z-x) for x,z in zip(a[1:],b[1:]))
    return rows[-1][1:]
ink='15131c';night='32303c';wine='802934';red='ad3542';ivory='fff4ef';skin='f6c4a6'
# Keep the hero's exact sandal, toe, and ankle topology and weights.
prim=suit['primitives'][0]
attrs={k:asset.read(a) for k,a in prim['attributes'].items()}
pos=attrs['POSITION']
idx=[i[0] for i in asset.read(prim['indices'])]
keep=lambda p:p[1]<.332
faces=[idx[i:i+3] for i in range(0,len(idx),3) if all(keep(pos[j]) for j in idx[i:i+3])]
lut={i:k for k,i in enumerate(sorted({i for f in faces for i in f}))}
def dye(i):
    c=attrs['COLOR_0'][i][:3];x,y,z=pos[i]
    if y>.332:return rgb(skin)
    if .121<y<.332 and c[0]>.3:return rgb('3c3949')
    return c
mesh([pos[i] for i in lut],[[lut[j] for j in f] for f in faces],[dye(i) for i in lut],weights=[(attrs['JOINTS_0'][i],attrs['WEIGHTS_0'][i]) for i in lut])
for side,s in [('L',1),('R',-1)]:
    x=.09936*s
    bone=lambda p:wt(side+'_LowerLeg',side+'_UpperLeg',(p[1]-.515)/.14)
    rings([(x,y,z,r,r*1.05) for y,r,z in [(.215,.05,-.03),(.249,.054,-.028),(.256,.063,-.028),(.274,.069,-.028),(.293,.081,-.027),(.322,.082,-.024),(.36,.073,-.023),(.512,.069,-.012),(.589,.066,-.008),(.654,.064,0),(.72,.047,0),(.75,.003,0)]],'494553',24)
    rings([(x,y,-.027,r,r*1.05) for y,r in [(.245,.061),(.258,.068),(.265,.065)]],'27232e',24)
    bone=side+'_LowerArm'
    grid([[(x*s,1.416+r*sin(tau*i/20),-.03+r*cos(tau*i/20)) for i in range(20)] for x,r in [(.515,.036),(.624,.034),(.676,.027)]],skin,rev=s>0)
    # Full bell cuff. Hem hangs further down on the inner side of the arm.
    bone=lambda p:wt(side+'_UpperArm',side+'_LowerArm',(abs(p[0])-.31)/.125)
    def sleeve(x,r,k=0):
        return [((x+k*sin(a))*s,1.416+r*sin(a),-.03+r*cos(a)) for a in [tau*i/36 for i in range(36)]]
    outer=[sleeve(*row) for row in [(.114,.038),(.15,.054),(.18,.064),(.21,.075),(.269,.082),(.34,.076),(.385,.074),(.467,.082,-.008),(.565,.094,-.019),(.661,.107,-.031)]]
    grid(outer,night,rev=s>0)
    grid([outer[-1],sleeve(.663,.105,-.031),sleeve(.661,.101,-.031)],ink,rev=s>0)
    grid([sleeve(.661,.101,-.031),sleeve(.566,.086,-.019),sleeve(.47,.065,-.008),sleeve(.46,.032)],wine,rev=s>0)
    for j in (2,12,21,30):
        grid([[outer[i][j],outer[i][j+1]] for i in range(5,10)],'24212d',False,s>0)


# Fitted yoke, flared split skirt and open standing collar.
profile=[(.335,.294,.227,-.012),(.347,.293,.226,-.012),(.42,.281,.218,-.009),(.55,.259,.203,-.005),(.69,.237,.18,0),(.82,.217,.158,0),(.94,.201,.144,0),(1.06,.188,.138,0),(1.19,.181,.13,0),(1.31,.197,.139,-.003),(1.39,.207,.128,-.007),(1.43,.187,.116,-.008),(1.466,.144,.101,-.012),(1.475,.062,.06,-.012)]
def robe(a,y,pad=0):
    w,d,z=interp(profile,y)
    ripple=sat((.995-y)/.6)
    fold=(.004*cos(10*a)+.003*cos(18*a+.52))*ripple
    return ((w+fold+pad)*sin(a),y+.004*ripple*cos(6*a),(d+pad+fold)*cos(a)+z)
def spine(p):
    y=p[1]
    return wt('C_Hips','C_Spine',(y-1.01)/.12) if y<1.13 else wt('C_Spine','C_Chest',(y-1.13)/.16)
def skirt(p):
    x,y,z=p
    if y>=.94:return spine(p)
    joint=sat((.94-y)/.18)
    knee=sat((.58-y)/.25)*.48
    return (joints['C_Hips'],joints[side+'_UpperLeg'],joints[side+'_LowerLeg'],0),(1-joint,joint*(1-knee),joint*knee,0)
def slit(y):return max(0,.94-y)*.161
for side,s in [('L',1),('R',-1)]:
    bone=skirt
    rows=[r[0] for r in profile]+[.393,.46,.493,.59,.62,.65,.72,.76,.87,.985,1.12,1.24,1.36]
    rows.sort()
    def panel(y,pad):
        gap=slit(y)
        return [robe(s*(i*pi/48-gap*cos(i*pi/48)),y,pad) for i in range(49)]
    grid([panel(y,0) for y in rows],night,False,s<0)
    grid([panel(y,-.004) for y in rows if y<.96],wine,False,s>0)
    grid([panel(.335,-.004),panel(.335,.001),panel(.341,.001)],ink,False,s<0)
    for a in [.36,1.32,1.83,2.73]:
        grid([[robe(s*(a+v*sat((.98-y)/.63)),y,.0012) for v in (-.071,.077)] for y in rows if y<=.94],'24212c',False,s<0)
    # A single placket follows the left flap as the legs separate.
    if s==1:
        for w,pad,c in [(.009,.006,ink),(.006,.007,red)]:
            grid([[robe((i*w-.0015)/interp(profile,y)[0]-slit(y),y,pad) for i in (-1,1)] for y in rows if y<1.45],c,False)
def moon(a,cy,r,back=False):
    # The white keyline and carmine inlay follow the same curved fabric.
    for size,pad,color in [(1,.0026,ivory),(.917,.004,red)]:
        radius=r*size
        angle=.986+(1-size)*1.25
        dx=.51*size
        inner=sqrt(1+dx*dx-2*dx*cos(angle))
        ai=math.atan2(sin(angle),cos(angle)-dx)
        def at(t,u):
            b=angle+(tau-2*angle)*t
            c=ai+(tau-2*ai)*t
            x=radius*((1-u)*cos(b)+u*(dx+inner*cos(c)))
            y=cy+radius*((1-u)*sin(b)+u*inner*sin(c))
            return robe(a+x/interp(profile,y)[0],y,pad)
        grid([[at(i/64,j/6) for j in range(7)] for i in range(65)],color,False,True)
for side,s in [('L',1),('R',-1)]:
    bone=skirt
    moon(.815*s,.694,.101)
    moon(pi-.815*s,.694,.101)
bone=spine
moon(0,1.161,.109)
moon(pi,1.174,.109)
bone='C_Chest'
def collar(rows,c):
    # Raised at the nape, scooped below the jaw, showing the lining.
    grid([[(w*sin(a),y-.018*cos(a)*sat((y-1.46)/.07),z+d*cos(a)) for a in [tau*i/48 for i in range(48)]] for y,w,d,z in rows],c)
collar([(1.395,.127,.105,-.015),(1.438,.13,.11,-.016),(1.492,.144,.128,-.016),(1.53,.149,.134,-.016)],night)
collar([(1.53,.149,.134,-.016),(1.534,.148,.133,-.016),(1.534,.144,.129,-.016)],ink)
collar([(1.534,.144,.129,-.016),(1.46,.12,.103,-.016),(1.455,.048,.04,-.016)],wine)
for w,c,d in [(.009,ink,.002),(.0057,red,.003)]:
    grid([[(i*w-.0015,y,z+d) for i in (-1,1)] for y,z in [(1.41,.117),(1.438,.109),(1.462,.111),(1.483,.112),(1.515,.118)]],c,False)
bone='C_Neck'
oval([(1.446,.058,.053,-.018),(1.609,.054,.054,-.018)],skin)
# Facial planes, narrowed eyes, cheek creases and the blink target.
part='Face'
bone='C_Head'
face=[(1.535,.012,.02,.044),(1.541,.031,.041,.026),(1.557,.053,.064,.012),(1.584,.08,.089,-.003),(1.61,.096,.101,-.01),(1.64,.102,.108,-.015),(1.67,.105,.111,-.018),(1.701,.103,.108,-.019),(1.748,.089,.094,-.019),(1.785,.046,.053,-.019),(1.79,.001,.001,-.02)]
oval(face,skin,56)
def onface(x,y,o=.002):
    w,d,z=interp(face,y)
    return (x,y,z+d*sqrt(max(.01,1-(x/w)**2))+o)
def line(points,r,c,off=.002):
    stroke([onface(x,y,off) for x,y in points],r,c)
def disk(x,y,w,h,c,o):
    grid([[onface(x+r*w*cos(a),y+r*h*sin(a),o) for a in [i*tau/28 for i in range(28)]] for r in [1,.58,.001]],c)
for s in [-1,1]:
    ball(s*.101,1.624,-.018,.018,.033,.018,skin)
    line([(s*x,y) for x,y in [(.014,1.649),(.026,1.654),(.044,1.659),(.064,1.661),(.08,1.659)]],[.0004,.0024,.0034,.0028,.0008],ink)
    line([(s*x,y) for x,y in [(.012,1.642),(.009,1.636),(.01,1.627)]],[.0002,.00085,.0002],'754940')
    line([(s*x,y) for x,y in [(.017,1.629),(.028,1.614),(.04,1.597),(.047,1.583)]],[.0004,.001,.0008,.00012],'502f30')
    line([(s*.004,1.591),(s*.009,1.593),(s*.012,1.596)],[.00025,.00094,.0001],'83493b')
    part='Blink'
    upper=[(.017,1.634),(.024,1.641),(.035,1.644),(.048,1.645),(.06,1.645),(.071,1.644)]
    lower=[(.017,1.634),(.024,1.632),(.035,1.629),(.048,1.629),(.06,1.63),(.071,1.644)]
    grid([[onface(s*x,y,.003) for x,y in points] for points in [lower,upper]],'fff9f4',False,s<0)
    line([(s*x,y) for x,y in upper+[(.077,1.649)]],[.0001,.0016,.002,.0021,.0023,.0025,.0001],ink,.004)
    line([(s*x,y) for x,y in lower],[.0003,.0007,.0007,.0008,.0014,.0014],ink,.004)
    disk(s*.0435,1.6367,.0111,.0085,'14121c',.005)
    disk(s*.0435,1.635,.0074,.0057,'35303b',.0057)
    disk(s*.0435,1.637,.0055,.0066,'14121c',.0063)
    disk(s*.0435-.004,1.641,.0017,.0017,'fffaff',.007)
    part='Face'
ball(0,1.599,.089,.006,.009,.006,'f2b899')
line([(-.022,1.571),(-.013,1.572),(0,1.5723),(.013,1.572),(.022,1.571)],[.0001,.001,.001,.001,.0001],'532f2e')
line([(-.01,1.562),(0,1.561),(.01,1.562)],[.0001,.0012,.0001],'c17b66')


part='Hair'
black='24232c';graphite='393842';shine='464451'
oval([(1.698,.113,.122,-.02),(1.737,.111,.116,-.02),(1.775,.095,.096,-.02),(1.801,.068,.069,-.02),(1.816,.028,.03,-.02),(1.818,.001,.001,-.02)],graphite,52)
# Nape and side locks taper around the jaw. Open the front for the brows.
def lock(rows,c):
    rings([(x,y,z,w,d) for x,y,z,w,d in rows],c,14)
for s in (1,-1):
    for i in range(8):
        a=.95+i*.285
        x=s*sin(a);z=cos(a)
        lock([(x*.086,1.504+.018*cos(i*4),z*.104-.045,.001,.001),
              (x*.104,1.574,z*.115-.035,.024,.026),
              (x*.107,1.658,z*.116-.023,.025,.029),
              (x*.094,1.73,z*.1-.02,.028,.032),
              (x*.065,1.764,z*.075-.02,.017,.02)],graphite if i%2==0 else '32313c')
    def bang(xys,c):
        lock([(s*x,y,z,w,d) for x,y,z,w,d in xys],c)
    bang([(.075,1.508,.042,.0006,.0006),(.079,1.557,.05,.009,.009),(.085,1.643,.062,.015,.017),(.071,1.723,.071,.028,.023),(.047,1.774,.044,.029,.021),(.011,1.809,.014,.005,.006)],black)
    bang([(.081,1.519,.062,.001,.001),(.089,1.575,.06,.012,.013),(.093,1.648,.053,.019,.023),(.077,1.721,.064,.031,.027),(.055,1.775,.04,.033,.026),(.012,1.809,.013,.013,.012)],graphite)
    bang([(.114,1.556,.016,.0006,.001),(.112,1.627,.02,.008,.018),(.105,1.705,.014,.014,.025),(.087,1.757,.012,.013,.018)],'302f3a')
    bang([(.04,1.637,.092,.0003,.0003),(.041,1.687,.087,.006,.007),(.044,1.726,.083,.015,.013),(.041,1.761,.063,.019,.014),(.019,1.795,.023,.007,.007)],graphite)
    bang([(.094,1.606,.079,.0003,.0003),(.093,1.672,.079,.0028,.002),(.079,1.723,.091,.003,.002),(.063,1.753,.08,.0005,.001)],shine)
    bang([(.0,1.698,.103,.0003,.0003),(.009,1.711,.101,.01,.004),(.024,1.726,.096,.01,.004),(.034,1.743,.089,.001,.001)],black)
# Short tied tail lies on the outside of the collar.
ball(0,1.552,-.154,.02,.016,.017,red)
lock([(0,1.353,-.16,.001,.001),(0,1.423,-.173,.023,.018),(0,1.478,-.177,.031,.022),(0,1.521,-.171,.021,.017),(0,1.55,-.156,.011,.011)],graphite)
for s in [-1,1]:
    lock([(s*.026,1.389,-.16,.001,.001),(s*.021,1.467,-.174,.01,.015),(s*.012,1.535,-.164,.006,.009)],black)
    lock([(s*.01,1.397,-.18,.0003,.0004),(s*.012,1.455,-.196,.004,.002),(s*.005,1.512,-.188,.001,.002)],shine)
# Blender computes the normals. Copy the skin and bind matrices exactly.
for name,(v,f,col,weights) in groups.items():
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(v,[],f)
    geo.update()
    normals=[tuple(p.normal) if p.normal.length>.5 else (0,1,0) for p in geo.vertices]
    bpy.data.meshes.remove(geo)
    attr={'POSITION':asset.append(v,'VEC3'),'NORMAL':asset.append(normals,'VEC3'),
          'COLOR_0':asset.append([tuple(round(x*65535) for x in c)+(65535,) for c in col],'VEC4',5123)}
    g['accessors'][-1]['normalized']=True
    attr['JOINTS_0']=asset.append([w[0] for w in weights],'VEC4',5121)
    attr['WEIGHTS_0']=asset.append([w[1] for w in weights],'VEC4')
    primitive=dict(attributes=attr,material=int(name=='Blink'),indices=asset.append([(i,) for tri in f for i in tri],'SCALAR',5123,34963))
    m=dict(name=name,primitives=[primitive])
    if name=='Blink':
        primitive['targets']=[dict(POSITION=asset.append([(0,(1.637-y)*.97,0) for x,y,z in v],'VEC3'))]
        m.update(weights=[0],extras={'targetNames':['Fcl_EYE_Close']})
    attach(m)
    print(name,len(v),'vertices',len(f),'triangles')
out=root/'assets/crescent-leader.glb'
asset.save(out)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out),bone_heuristic='BLENDER')
armature=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
armature.show_in_front=False
armature.data.display_type='STICK'
armature.name='Crescent Leader • Sunburst'
for bone in armature.pose.bones:
    bone.custom_shape=None
for o in list(bpy.context.scene.objects):
    if o.name=='Icosphere' and not o.find_armature():
        bpy.data.objects.remove(o,do_unlink=True)
        continue
    o.select_set(False)
    if o.type=='MESH':
        assert o.find_armature()==armature and all(v.groups for v in o.data.vertices),o.name
# Reversible relaxed pose for the .blend. Rest transforms and exported bind matrices stay untouched.
bpy.context.view_layer.objects.active=armature
bpy.context.view_layer.update()
for side,sign in [('L',1),('R',-1)]:
    arm=armature.pose.bones['J_Bip_'+side+'_UpperArm']
    pivot=Matrix.Translation(arm.head)
    arm.matrix=pivot @ Matrix.Rotation(sign*1.21,4,'Y') @ pivot.inverted() @ arm.matrix
bpy.context.view_layer.update()
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.overlay.show_overlays=False
        space.shading.color_type='VERTEX'
        space.shading.light='STUDIO'
        space.region_3d.view_location=(0,0,.94)
        space.region_3d.view_distance=2.55
        space.region_3d.view_rotation=(.70710678,.70710678,0,0)
        space.region_3d.view_perspective='ORTHO'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix('.blend')),compress=True)


