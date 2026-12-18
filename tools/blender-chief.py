"""Build the village chief on the hero rig. The fire palette is the default.
Run blender --background --factory-startup --python tools/blender-chief.py
Only the Mantle mesh changes color in the game. Positions use glTF Y-up.
"""
import bpy, runpy, math
from pathlib import Path
from math import sin, cos, pi, tau, sqrt
from mathutils import Vector, Matrix
root=Path(__file__).resolve().parents[1]
asset=runpy.run_path(str(root/'tools/character-blocks.py'))['Asset'](root/'assets/hero-sunburst.glb')
g=asset.data
nodes=g['nodes']
joints={nodes[j]['name'].removeprefix('J_Bip_'):i for i,j in enumerate(g['skins'][0]['joints'])}
suit,hand=g['meshes'][:2]
scene=g['scenes'][0]
scene['nodes']=[i for i in scene['nodes'] if 'mesh' not in nodes[i]]
positions=[g['accessors'][p['attributes']['POSITION']] for m in g['meshes'][:5] for p in m['primitives']]
scene['extras']=g['extras']={'bindSource':'hero-sunburst.glb','rigHeight':max(a['max'][1] for a in positions)-min(a['min'][1] for a in positions)}
g['scenes']=[scene]
del nodes[next(i for i,n in enumerate(nodes) if 'mesh' in n):]
g['meshes']=[]
g['materials']=g['materials'][:2]
g['materials'][0]['name']='Fabric and skin'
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
def ball(x,y,z,w,h,d,c,n=12):
    rings([(x,y+h*sin(a),z,w*cos(a),d*cos(a)) for a in [-1.569+3.138*i/8 for i in range(9)]],c,n)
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
scene['name']='VillageChief'
slug='village-chief'
red='a3474d';fold='783138';lining='5e2930'
cream='f3ece7';shade='d5c9c3';seam='aea09d';edge='625451'
skin='dfb594';pants='55474b';silver='ddd9d4';ink='292129'
# Preserve the original toe and foot weights. Build a soft trouser cuff above the sandal.
prim=suit['primitives'][0]
attrs={k:asset.read(a) for k,a in prim['attributes'].items()}
pos=attrs['POSITION']
idx=[i[0] for i in asset.read(prim['indices'])]
faces=[idx[i:i+3] for i in range(0,len(idx),3) if all(pos[j][1]<.171 for j in idx[i:i+3])]
lut={i:k for k,i in enumerate(sorted({i for f in faces for i in f}))}
def dye(i):
    c=attrs['COLOR_0'][i][:3]
    if c[0]>.3:return rgb(skin if pos[i][1]<.108 else pants)
    return c
mesh([pos[i] for i in lut],[[lut[j] for j in f] for f in faces],[dye(i) for i in lut],weights=[(attrs['JOINTS_0'][i],attrs['WEIGHTS_0'][i]) for i in lut])
for side,s in [('L',1),('R',-1)]:
    x=.09936*s
    bone=lambda p:wt(side+'_LowerLeg',side+'_UpperLeg',(p[1]-.507)/.146)
    # Wrapped shins beneath gathered dark trousers.
    rings([(x,y,-.023,r,r*1.08) for y,r in [(.103,.05),(.145,.049),(.202,.054),(.225,.059)]],cream,18)
    for j in range(3):
        grid([[(x+.053*sin(a),.143+j*.016+sin(a+.8*j)*.009+h,-.023+.057*cos(a)) for a in [i*tau/18 for i in range(18)]] for h in [0,.002]],seam)
    rings([(x,y,-.022,r,r*1.08) for y,r in [(.103,.05),(.117,.058),(.141,.056),(.146,.049)]],'3a3339',18)
    rings([(x,y,-.022,r,r*1.09) for y,r in [(.194,.055),(.206,.061),(.213,.08),(.233,.089),(.272,.085),(.35,.082),(.48,.063),(.56,.056),(.68,.054),(.78,.049),(.86,.041),(.92,.009)]],pants,20)
    rings([(x,y,-.022,r,r*1.09) for y,r in [(.19,.058),(.2,.069),(.208,.063)]],'362c32',20)
    bone=lambda p:wt(side+'_UpperArm',side+'_LowerArm',(abs(p[0])-.317)/.111)
    def sleeve(x,r,slant=0):
        return [((x+slant*sin(a))*s,1.416+r*sin(a),-.03+r*cos(a)) for a in [tau*j/24 for j in range(24)]]
    grid([sleeve(x,r) for x,r in [(.489,.041),(.612,.034),(.676,.028)]],skin,rev=s>0)
    grid([sleeve(x,r) for x,r in [(.255,.045),(.325,.057),(.388,.065),(.46,.061),(.588,.055),(.638,.054),(.643,.054),(.643,.05)]],cream,rev=s>0)
    grid([sleeve(x,r) for x,r in [(.643,.05),(.63,.046),(.61,.024)]],seam,rev=s>0)
    grid([sleeve(.641,.055),sleeve(.643,.054)],edge,rev=s>0)
    part='Mantle'
    outer=[sleeve(*v) for v in [(.111,.046),(.151,.06),(.18,.075),(.222,.086),(.262,.084),(.316,.087,-.004),(.377,.097,-.012),(.431,.105,-.021)]]
    grid(outer,red,rev=s>0)
    grid([outer[-1],sleeve(.434,.105,-.021),sleeve(.434,.101,-.021),sleeve(.361,.088,-.01),sleeve(.346,.045)],lining,rev=s>0)
    for j in [3,14,21]:
        grid([[sleeve(.27,.085)[j]]*2,[sleeve(.379,.099,-.012)[k%24] for k in [j,j+1]],
              [sleeve(.431,.106,-.021)[k%24] for k in [j,j+1]]],fold,False,s>0)
    part='Suit'
# Long wrap robe, split beneath the hips so it follows each stride.
profile=[(.277,.291,.211,-.015),(.292,.289,.21,-.014),(.36,.281,.203,-.012),(.45,.271,.195,-.01),
         (.56,.261,.181,-.009),(.65,.249,.176,-.007),(.74,.24,.17,-.006),(.835,.226,.159,-.004),
         (.94,.213,.15,-.003),(1.03,.202,.145,-.003),(1.135,.191,.137,-.003),(1.235,.192,.136,-.005),
         (1.323,.204,.137,-.008),(1.398,.207,.127,-.01),(1.438,.183,.111,-.012),(1.463,.141,.094,-.012),
         (1.48,.087,.07,-.012),(1.487,.054,.047,-.012)]
def robe(a,y,pad=0):
    w,d,z=interp(profile,y)
    flare=sat((1.135-y)/.86)
    r=.003*flare*(cos(12*a)+.57*cos(17*a))
    return ((w+pad+r)*sin(a),y+.005*flare*cos(6*a),z+(d+pad+r)*cos(a))
def fabric(p):
    x,y,z=p
    if y>=1.125:return wt('C_Spine','C_Chest',(y-1.125)/.17)
    if y>=.94:return wt('C_Hips','C_Spine',(y-1.01)/.115)
    weight=sat((.94-y)/.21)
    knee=.41*sat((.59-y)/.31)
    return (joints['C_Hips'],joints[side+'_UpperLeg'],joints[side+'_LowerLeg'],0),(1-weight,weight*(1-knee),weight*knee,0)
def slit(y):return sat((.94-y)/.66)*.13
rows=sorted([r[0] for r in profile]+[.405,.5,.605,.7,.78,.865,.905,1.09,1.18,1.28,1.36,1.42])
for side,s in [('L',1),('R',-1)]:
    bone=fabric
    def half(y,pad):
        return [robe(s*(a-slit(y)*cos(a)),y,pad) for a in [pi*i/25 for i in range(26)]]
    grid([half(y,0) for y in rows],cream,False,s<0)
    grid([half(y,-.004) for y in rows if y<.95],shade,False,s>0)
    grid([half(.277,-.014),half(.277,.001),half(.281,.001)],seam,False,s<0)
    for angle in [.77,1.32,2.01,2.6]:
        grid([[robe(s*(angle+t*sat((.79-y)/.51)),y,.002) for t in [-.056,.038]] for y in rows if y<=.78],shade,False,s<0)
    if s<0:
        grid([[robe(-.696+d,y,.0025) for d in [-.004,.004]] for y in rows if y<=.94],seam,False,True)
    part='Mantle'
    def coat(a,y,pad=0):
        gap=.415+.24*sat((y-1.38)/.1)
        return robe(s*(gap+(pi-gap)*a),y,.017+pad)
    ys=[.808,.816]+[y for y in rows if .82<y<=1.48]
    grid([[coat(i/25,y) for i in range(26)] for y in ys],red,False,s<0)
    grid([[coat(0,y,.002),coat(.004,y,.002)] for y in ys],lining,False,s<0)
    grid([[coat(i/25,.808,-.014) for i in range(26)],[coat(i/25,.808,.001) for i in range(26)],
          [coat(i/25,.812,.001) for i in range(26)]],lining,False,s<0)
    for a in [.158,.68]:
        grid([[coat(a+t*sat((1.26-y)/.46),y,.002) for t in [-.02,.02]] for y in ys if y<1.28],fold,False,s<0)
    part='Suit'
bone='C_Neck'
oval([(1.44,.068,.055,-.014),(1.54,.059,.053,-.014),(1.61,.061,.064,-.014)],skin)
bone='C_Chest'
oval([(1.41,.087,.082,-.005),(1.483,.084,.078,-.004),(1.527,.073,.064,-.007)],cream,32)
# Overlapping diagonal bands cross the chest and rise to the high collar.
def collar(s,t,u):
    end=.084 if s>0 else 0
    x=s*((.072+.035*(u-.5))*(1-t)-end*t)
    y=1.51-(.221 if s>0 else .105)*t-.051*(u-.5)
    if y>1.46:
        z=.089-(y-1.46)*.45-abs(x)*.27
    else:
        w,d,o=interp(profile,y)
        z=o+d*sqrt(max(.01,1-(x/w)**2))
    pad=.005+(.007 if s==1 else 0)
    return (x,y,z+pad-.011*sat((t-.84)/.16))
for s in [-1,1]:
    ts=[i/24 for i in range(25)]
    grid([[collar(s,t,u) for u in [0,.25,.5,.75,1]] for t in ts],cream,False,s==1)
    for u in [0,1]:
        stroke([collar(s,t,u) for t in ts],.0011,edge,5)
# Sun-weathered face, silver eyebrows and tapered facial hair.
part='Face'
bone='C_Head'
face=[(1.505,.016,.027,.042),(1.519,.04,.045,.032),(1.542,.062,.064,.017),(1.577,.081,.087,-.002),
      (1.601,.095,.099,-.007),(1.63,.102,.11,-.015),(1.655,.104,.111,-.017),
      (1.69,.104,.111,-.018),(1.721,.1,.105,-.018),(1.775,.068,.071,-.018),(1.797,.001,.001,-.02)]
oval(face,skin,40)
def at(x,y,o=.002):
    w,d,z=interp(face,y)
    return (x,y,z+d*sqrt(max(.01,1-(x/w)**2))+o)
def line(points,r,c,off=.002):
    stroke([at(x,y,off) for x,y in points],r,c,5)
def disk(x,y,w,h,c,o):
    grid([[at(x+r*w*cos(a),y+r*h*sin(a),o) for a in [i*tau/20 for i in range(20)]] for r in [1,.001]],c)
for s in [-1,1]:
    ball(s*.104,1.613,-.012,.019,.035,.017,skin,12)
    ball(s*.109,1.614,.001,.009,.021,.007,'aa7458',10)
    stroke([(s*.11,1.6,.008),(s*.104,1.616,.009),(s*.11,1.627,.008)],[.0005,.0025,.0007],skin)
    def cheek(pts,rs,c='895c46',depth=.002):
        line([(s*x,y) for x,y in pts],rs,c,depth)
    cheek([(.01,1.665),(.007,1.65),(.014,1.644)],[.0004,.001,.0003])
    cheek([(.016,1.628),(.026,1.618),(.046,1.615),(.058,1.619)],[.0003,.0013,.0008,.0001])
    cheek([(.066,1.636),(.076,1.641),(.084,1.641)],[.0008,.001,.0001])
    cheek([(.064,1.631),(.073,1.627),(.083,1.618)],[.0001,.0012,.0002])
    cheek([(.018,1.601),(.022,1.586),(.043,1.564),(.053,1.54)],[.0001,.001,.0013,.0001])
    cheek([(.083,1.599),(.069,1.582),(.065,1.554),(.051,1.538)],[.0002,.00095,.00065,.0001])
    cheek([(.005,1.585),(.014,1.59),(.018,1.587)],[.0006,.0014,.0004],ink)
    for x,y,r in [(.058,1.595,.0031),(.067,1.604,.0024),(.075,1.6,.0014)]:
        disk(s*x,y,r,r*1.2,'9b6c52',.002)
    brow=[(.014,1.65),(.024,1.651),(.044,1.657),(.061,1.662),(.079,1.657)]
    cheek(brow,[.001,.004,.0044,.0034,.0005],'49342f',.004)
    cheek(brow,[.0006,.0032,.0036,.0027,.0003],silver,.006)
    part='Blink'
    high=[(.018,1.633),(.026,1.638),(.038,1.642),(.05,1.643),(.062,1.641),(.071,1.636)]
    low=[(.018,1.633),(.026,1.63),(.038,1.627),(.05,1.626),(.062,1.629),(.071,1.636)]
    grid([[at(s*x,y,.003) for x,y in row] for row in [low,high]],'fffaf2',False,s<0)
    cheek(high,[.0003,.0018,.0022,.0022,.002,.0004],ink,.004)
    cheek(low,[.0002,.0006,.0008,.0007,.0006,.0001],'55382e',.004)
    disk(s*.044,1.635,.0094,.0081,ink,.005)
    disk(s*.044,1.634,.0068,.0062,'575154',.0057)
    disk(s*.044,1.636,.0046,.0054,'1a191e',.0063)
    disk(s*.044-.003,1.639,.0016,.0016,'fffaf4',.007)
    part='Face'
for y in [1.675,1.685]:
    line([(-.058,y+.004),(-.025,y+.001),(0,y),(.025,y+.001),(.058,y+.004)],[.0001,.00065,.0008,.00065,.0001],'9b6951')
oval([(1.585,.006,.006,.1),(1.592,.016,.014,.099),(1.602,.013,.014,.094),(1.634,.004,.006,.095)],skin,14)
part='Smile'
line([(-.033,1.562),(-.014,1.564),(0,1.563),(.014,1.564),(.033,1.562)],[.0003,.0011,.0012,.0011,.0003],ink,.005)
part='Face'
line([(-.016,1.55),(0,1.548),(.016,1.55)],[.0002,.0016,.0002],'96634b')
def tuft(rows,c):
    rings(rows,c,10)
for s in [-1,1]:
    for i in range(4):
        tuft([(s*(.009+i*.013),1.567-.003*i,.091-.003*i,.0005,.0004),
              (s*(.009+i*.009),1.574-.0016*i,.094-.003*i,.012,.007),
              (s*(.003+i*.006),1.582,.095-.002*i,.007,.006),
              (s*.004,1.587,.096,.001,.001)],silver if i!=1 else 'c5c1bc')
    for i in range(6):
        a=.98+i*.34
        x=s*sin(a);z=cos(a)
        tuft([(x*.095,1.622 if i==0 else 1.536+.012*(i%2),z*.102-.022,.0005,.001),
              (x*.105,1.644,z*.108-.02,.014,.021),(x*.097,1.685,z*.106-.02,.021,.024),
              (x*.065,1.747,z*.079-.015,.019,.017)],'767073' if i%2 else '9c9492')
for i in range(-3,4):
    u=i/3
    tuft([(u*.033,1.461+abs(u)*.047,.109-abs(u)*.012,.0004,.001),
          (u*.029,1.508+abs(u)*.006,.097-abs(u)*.011,.013,.011),
          (u*.028,1.522,.083,.012,.014),
          (u*.029,1.54-.012*abs(u),.081,.001,.001)],silver if i%2==0 else 'bbb9b6')
# The veil curves around the back of the head, leaving the face open.
part='Veil'
def veil(a,t):
    k=t*t
    r=.15+.078*k+.011*cos(10*a)*t+.006*cos(17*a)*k
    return r*sin(a),1.728-.352*t+.04*k*sin(a)**2+.007*k*cos(8*a),-.021+r*cos(a)
angles=[.591+(tau-1.182)*i/76 for i in range(77)]
grid([[veil(a,t) for a in angles] for t in [1,.86,.64,.43,.22,0]],cream,False)
for a in [.591,tau-.591]:
    stroke([veil(a,t) for t in [0,.23,.43,.64,.86,1]],.0019,edge)
for a in [.84,1.47,2.21,2.6,3.72,4.08,4.81,5.44]:
    grid([[tuple(v+off for v,off in zip(veil(a+u*t,t),(.002*sin(a),0,.002*cos(a)))) for u in (-.04,.04)] for t in [.12,.38,.65,.94]],shade,False,True)
# Double surfaced hat. Only the Mantle mesh receives a village tint.
def hat(a,t,pad=0):
    r=.279*t
    return r*sin(a),1.869-.151*t-.023*t*t+.009*t*abs(sin(a))+.013*t*max(0,cos(a))**3+pad,-.015+r*cos(a)
part='Mantle'
circle=[tau*i/64 for i in range(64)]
grid([[hat(a,t) for a in circle] for t in [1,.84,.62,.4,.18,.002]],red)
grid([[hat(a,t,-.009) for a in circle] for t in [.002,.55,1]],lining)
part='Veil'
grid([[hat(a,t,p) for a in circle] for t,p in [(.984,-.009),(1,-.009),(1.005,-.005),(1,.001),(.985,.002)]],cream)
grid([[hat((i-12)*.039*(1-k),1-k*.54,.002) for i in range(25)] for k in [0,.19,.42,.63,.81,.998]],cream,False)
stroke([hat(a,1,-.009) for a in circle+[0]],.0016,edge,5)
stroke([hat(0,t,.001) for t in [.002,.12,.23,.36,.45]],.001,'6a393a',5)
# Blender computes the normals. Copy the skin and bind matrices exactly.
for name,(v,f,col,weights) in groups.items():
    if name in ('Face','Blink','Smile'):
        v=[(x*1.066,1.628+(y-1.628)*1.065,z*1.05) for x,y,z in v]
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
    primitive=dict(attributes=attr,material=int(name.startswith('Blink')),indices=asset.append([(i,) for tri in f for i in tri],'SCALAR',5123,34963))
    m=dict(name=name,primitives=[primitive])
    if name.startswith('Blink'):
        primitive['targets']=[dict(POSITION=asset.append([(0,(1.635-y)*.97,0) for x,y,z in v],'VEC3'))]
        m.update(weights=[0],extras={'targetNames':['Fcl_EYE_Close']})
    if name=='Smile':
        primitive['targets']=[dict(POSITION=asset.append([(0,min(0,(y-1.563)*5)*sat(1-abs(x)/.026),0) for x,y,z in v],'VEC3'))]
        m.update(weights=[0],extras={'targetNames':['Fcl_MTH_A']})
    attach(m)
    print(name,len(v),'vertices',len(f),'triangles')
out=root/'assets'/(slug+'.glb')
asset.save(out)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out),bone_heuristic='BLENDER')
armature=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
armature.show_in_front=False
armature.data.display_type='STICK'
armature.name=scene['name']+' • Sunburst'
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
    arm.matrix=pivot @ Matrix.Rotation(sign*1.26,4,'Y') @ pivot.inverted() @ arm.matrix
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


