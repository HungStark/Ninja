"""Blender --background --factory-startup --python tools/build-village-ninja.py
Build the patrol, training and story uniforms on the Sunburst rest skeleton.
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
scene['name']='VillageNinja'
slug='village-ninja'
navy='353649';shade='252538';edge='202030';skin='f6b592'
khaki='808b73';hem='535e4c';piping='424b3f';trim='96a086'
# Preserve hand articulation, but keep the two surfaces separate for the seal rig.
def extract(source,keep):
    prim=source['primitives'][0]
    a={k:asset.read(i) for k,i in prim['attributes'].items()}
    pos=a['POSITION']
    idx=[i[0] for i in asset.read(prim['indices'])]
    faces=[idx[i:i+3] for i in range(0,len(idx),3) if all(keep(pos[j]) for j in idx[i:i+3])]
    lut={i:k for k,i in enumerate(sorted({i for f in faces for i in f}))}
    mesh([pos[i] for i in lut],[[lut[j] for j in f] for f in faces],
         [a['COLOR_0'][i][:3] for i in lut],weights=[(a['JOINTS_0'][i],a['WEIGHTS_0'][i]) for i in lut])
extract(suit,lambda p:p[1]<.171)
# Curved panels, with a rolled edge and the front following the chest.
def panel(x,y,w,h,z,depth,r,c,angle=0,flap=0):
    def row(t,d):
        pts=[]
        for i in range(4):
            for j in range(4):
                a=pi*(i+j/3)/2
                u=t*((w/2-r)*(1 if i in (0,3) else -1)+r*cos(a))
                v=t*((h/2-r)*(1 if i<2 else -1)+r*sin(a))
                if v<0:v-=flap*sat(1-abs(u)*2/w)
                X=x+u*cos(angle)-v*sin(angle)
                Y=y+v*cos(angle)+u*sin(angle)
                pts.append((X,Y,(z(X,Y) if callable(z) else z)+d))
        return pts
    grid([row(1,0),row(1,depth*.7),row(.94,depth),row(.52,depth),row(.001,depth)],c)

oval([(.805,.01,.01,0),(.834,.115,.08,0),(.866,.161,.106,0),(.946,.179,.12,0),(1.022,.157,.11,0)],navy)
for side,s in [('L',1),('R',-1)]:
    part='NinjaNativeHand_'+side
    extract(hand,lambda p:p[0]*s>0)
    part='Suit'
    x=.0994*s
    bone=side+'_LowerLeg'
    rings([(x,y,-.031,r,r*1.04) for y,r in [(.131,.048),(.162,.047),(.25,.054),(.334,.064)]],'eee7e3',24)
    for j in range(6):
        grid([[(x+r*sin(a),y,-.031+r*1.04*cos(a)) for a in [i*tau/24 for i in range(24)]
               for y in [.169+j*.027+sin(a+.75*j)*.006+h] for r in [.048+.10*(y-.16)]] for h in [0,.002]],'91878a')
    rings([(x,y,-.032,r,r*1.06) for y,r in [(.112,.051),(.12,.058),(.162,.06),(.17,.051)]],navy,20)
    rings([(x,y,-.028,r,r*1.04) for y,r in [(.298,.061),(.301,.076),(.318,.082),(.329,.084)]],shade,20)
    bone=lambda p:wt(side+'_LowerLeg',side+'_UpperLeg',(p[1]-.517)/.146)
    rings([(x*w,y,z,r,d) for y,z,r,d,w in [
        (.315,-.027,.08,.084,1),(.328,-.027,.095,.096,1),(.35,-.025,.093,.091,1),
        (.39,-.023,.084,.085,1),(.483,-.012,.078,.082,1),(.548,-.006,.075,.078,1),
        (.575,-.004,.08,.082,1),(.601,0,.077,.082,1),(.638,0,.081,.087,1),
        (.681,0,.087,.097,1),(.775,0,.093,.105,1),(.862,0,.095,.109,1),
        (.923,0,.096,.11,.87),(.975,0,.085,.105,.78)]],navy,24)
    for y,z in [(.341,.066),(.58,.077),(.875,.107)]:
        stroke([(x-s*.056,y+.035,z-.023),(x-s*.038,y+.02,z-.009),(x,y,z)],[.0002,.003,.0003],shade)
    if side=='R':
        bone='R_UpperLeg'
        rings([(x,y,0,r,r*1.13) for y,r in [(.738,.093),(.741,.097),(.779,.098),(.782,.094)]],'584c56',24)
        # Pouch at the outside of the right thigh, opening outwards.
        def pouch(y,w,h,d,e,c):
            k=len(groups[part][0])
            panel(0,y,w,h,d,e,.009,c)
            v=groups[part][0]
            v[k:]=[(-.186-z,y,u+.025) for u,y,z in v[k:]]
        pouch(.75,.093,.148,0,.044,'332c39')
        pouch(.75,.087,.142,.043,.008,'554956')
        pouch(.793,.091,.054,.05,.008,'685a63')
        ball(-.246,.78,.025,.005,.008,.008,'b6adb2')
    # Horizontal rest pose. Blend across the shoulder, elbow and wrist.
    def sleeve(x,r):
        return [(s*x,1.416+r*sin(a),-.03+r*cos(a)) for a in [i*tau/20 for i in range(20)]]
    def arm(p):
        t=abs(p[0])
        if t<.18:return wt('C_Chest',side+'_UpperArm',(t-.095)/.085)
        return wt(side+'_UpperArm',side+'_LowerArm',(t-.316)/.11)
    bone=arm
    grid([sleeve(x,r) for x,r in [(.112,.021),(.147,.064),(.18,.079),(.217,.082),(.278,.072),(.31,.069),(.35,.073),(.366,.068),(.388,.062),(.413,.07),(.478,.066),(.558,.059),(.578,.061),(.592,.05)]],navy,rev=s>0)
    grid([sleeve(x,r) for x,r in [(.586,.051),(.593,.051),(.642,.043),(.646,.037)]],shade,rev=s>0)
    grid([sleeve(.59,.052),sleeve(.594,.052)],edge,rev=s>0)
    grid([sleeve(.64,.044),sleeve(.645,.043),sleeve(.646,.032)],edge,rev=s>0)
    grid([sleeve(x,r) for x,r in [(.636,.034),(.664,.03),(.685,.026)]],skin,rev=s>0)

def torso(p):
    y=p[1]
    if y<1.13:return wt('C_Hips','C_Spine',(y-1.01)/.12)
    return wt('C_Spine','C_Chest',(y-1.13)/.16)
bone=torso
oval([(.96,.175,.12,0),(1.12,.15,.11,0),(1.32,.18,.127,0),(1.438,.168,.106,-.009),(1.465,.096,.08,-.015),(1.529,.076,.076,-.013),(1.534,.056,.056,-.013)],navy)
bone='C_Neck'
oval([(1.49,.053,.054,-.02),(1.597,.056,.054,-.02)],skin)
bone=torso
part='Vest'
coat=[(.969,.171,.12,0),(.975,.188,.13,0),(.987,.194,.135,0),(1.034,.191,.133,0),(1.05,.185,.13,0),
      (1.057,.192,.136,0),(1.079,.191,.133,0),(1.146,.179,.126,0),(1.221,.184,.133,0),
      (1.313,.194,.139,0),(1.368,.203,.139,0),(1.423,.207,.125,-.005),(1.454,.176,.109,-.01),(1.482,.108,.09,-.014),(1.484,.077,.074,-.014)]
oval(coat,khaki,40)
def surface(x,y):
    w,d,z=interp(coat,y)
    return z+d*sqrt(max(.01,1-(x/w)**2))
for i in [0,4]:
    oval([(y+h,w+.0015,d+.0015,z) for y,w,d,z in [coat[i]] for h in [-.004,.004]],hem,40)
for s in (-1,1):
    # Padded shoulder yokes with contrasting piping front and back.
    for w,h,pad,c in [(.147,.14,.006,piping),(.143,.135,.009,trim),(.126,.121,.013,hem),(.122,.117,.015,khaki)]:
        def yoke(t,a):
            x=.143+t*w
            y=1.415+.067*sin(a)-.27*(x-.14)+pad*sin(a)
            return (s*x,y,-.011+(.124+pad-.51*(x-.14)-.014*max(0,cos(a)))*cos(a))
        grid([[yoke(t/12,a) for t in range(-6,7)] for i in range(21)
              for a in [-.6-(h-.12)*9+(pi+1.2+(h-.12)*18)*i/20]],c,False,s<0)
    # Stitched chest pockets and pentagonal flaps.
    def pocket(x,y):return surface(x,y)+.001
    for k in [0,1]:
        panel(s*.094,1.234,.108-.004*k,.129-.004*k,lambda x,y:pocket(x,y)+.005*k,.007,.008,[piping,khaki][k])
        panel(s*.094,1.277,.113-.005*k,.045-.004*k,lambda x,y:pocket(x,y)+.012+.005*k,.006,.005,[piping,trim][k],flap=.006)
    part='Suit'
    ball(s*.094,1.268,pocket(.094,1.268)+.024,.008,.008,.005,'29262d')
    ball(s*.094,1.268,pocket(.094,1.268)+.026,.0065,.0065,.005,'b5adb0')
    part='Vest'
# Split, padded stand collar, dark at the opening.
def collar(y,w,d):
    return [(w*sin(a),y,-.013+d*cos(a)) for a in [.525+(tau-1.05)*i/44 for i in range(45)]]
rows=[collar(*r) for r in [(1.432,.104,.114),(1.447,.12,.126),(1.519,.119,.123),(1.539,.114,.118),(1.543,.097,.105),(1.531,.087,.088),(1.45,.086,.088)]]
grid(rows,khaki,False)
for k in [0,-1]:
    lip=[r[k] for r in rows]
    grid([lip,[(x*.86,y,z-.019) for x,y,z in lip]],hem,False,k<0)
    stroke(lip,.0018,piping)
stroke(rows[4],.002,piping)
part='Suit'
for w,d,c in [(.0055,.0025,edge),(.003,.004,'ede1cb')]:
    grid([[(s*w,y,r+d+z) for s in [-1,1]] for y,_,r,z in coat[:-2]],c,False)
panel(0,1.424,.011,.03,.125,.005,.002,'bfb6ae')
# Sleeve insignia and back patch use one cached atlas per village.
badgeUV={}
def patch(name,center,radius,front):
    global part
    part=name
    uv=badgeUV.setdefault(part,[])
    rows=[]
    for j in range(9):
        row=[]
        for i in range(9):
            u=i/8;v=j/8
            x=center+(u-.5)*radius*2*(1 if front else -1)
            y=(1.211 if front else 1.307)+(.5-v)*radius*2
            z=surface(x,y) if front else 2*interp(coat,y)[2]-surface(x,y)
            row.append((x,y,z+(.018 if front else -.005)))
            uv.append((u,v))
        rows.append(row)
    grid(rows,'ffffff',False,True)
patch('NinjaVillageBadgeFront',.094,.031,True)
patch('NinjaVillageBadgeBack',0,.081,False)

part='Face'
bone='C_Head'
face=[(1.533,.012,.022,.043),(1.54,.034,.046,.023),(1.559,.061,.07,.007),(1.582,.082,.09,-.003),
      (1.608,.096,.102,-.01),(1.635,.102,.107,-.015),(1.663,.104,.111,-.018),
      (1.701,.103,.108,-.019),(1.742,.092,.096,-.018),(1.773,.067,.067,-.02),(1.79,.007,.01,-.02)]
oval(face,skin,44)
def at(x,y,o=.002):
    w,d,z=interp(face,y)
    return (x,y,z+d*sqrt(max(.01,1-(x/w)**2))+o)
def line(points,r,c,off=.002):
    stroke([at(x,y,off) for x,y in points],r,c,5)
def disk(x,y,w,h,c,o):
    grid([[at(x+r*w*cos(a),y+r*h*sin(a),o) for a in [i*tau/24 for i in range(24)]] for r in [1,.52,.001]],c)
for s in [-1,1]:
    ball(s*.101,1.623,-.018,.019,.033,.019,skin,14)
    ball(s*.105,1.624,-.002,.009,.021,.004,'c47a5a')
    stroke([(s*.101,1.64,.002),(s*.109,1.632,.002),(s*.103,1.617,.003)],.0026,skin)
    line([(s*x,y) for x,y in [(.014,1.652),(.024,1.658),(.043,1.665),(.063,1.67),(.078,1.667)]],
         [.0006,.0037,.0045,.0034,.0004],'382320')
    part='Blink'
    eye=[(.017,1.633),(.023,1.642),(.035,1.647),(.049,1.649),(.062,1.646),(.073,1.64),
         (.067,1.628),(.057,1.621),(.043,1.62),(.03,1.622),(.022,1.627)]
    grid([[at(s*(.045+(x-.045)*r),1.634+(y-1.634)*r,.0024) for x,y in eye] for r in [1,.56,.001]],'fffaf6',rev=s>0)
    line([(s*x,y) for x,y in eye[:6]]+[(s*.078,1.643)],[.0006,.0017,.0024,.0027,.0028,.0025,.0002],'271d21',.0038)
    line([(s*x,y) for x,y in eye[5:]],[.0007,.0012,.001,.0007,.0007,.0002],'703e32',.0035)
    x=s*.045
    disk(x,1.634,.0135,.014,'281c23',.0046)
    disk(x,1.633,.0116,.012,'714631',.0054)
    disk(x,1.628,.009,.006,'a16a42',.0061)
    disk(x,1.635,.006,.008,'241922',.007)
    disk(x-.005,1.641,.0037,.0038,'fffdf9',.008)
    disk(x+.006,1.628,.0016,.0016,'ffefe1',.008)
    part='Face'
line([(-.006,1.621),(-.006,1.604),(-.006,1.595)],[.0002,.001,.0001],'ad6651')
ball(0,1.59,.087,.007,.006,.006,'fab792')
line([(-.006,1.59),(0,1.587),(.005,1.589)],[.0003,.0013,.0002],'924c40',.005)
line([(-.033,1.566),(-.025,1.563),(-.012,1.562),(0,1.562),(.016,1.562),(.027,1.564),(.032,1.567)],[.0004,.0012,.001,.001,.001,.0013,.0003],'59312b')
line([(-.009,1.554),(0,1.553),(.009,1.554)],[.0002,.001,.0002],'d78665')

# Layered locks. Neutral vertex colors keep the same highlights across tints.
def lock(p,q,w,d,c,axis=(0,0,1)):
    p=Vector(p);q=Vector(q);t=(q-p).normalized()
    a=t.cross(Vector(axis)).normalized()
    b=t.cross(a)
    grid([[tuple(p.lerp(q,k)+r*(a*w*cos(j*tau/8)+b*d*sin(j*tau/8))) for j in range(8)] for k,r in [(0,.42),(.32,1),(.65,.62),(1,.006)]],c)
def hairCap():
    oval([(1.675,.11,.112,-.023),(1.7,.12,.121,-.023),(1.742,.115,.114,-.023),
          (1.778,.095,.091,-.024),(1.801,.062,.06,-.023),(1.81,.001,.001,-.023)],'50392e',32)
    ball(0,1.684,-.08,.113,.117,.083,'49332b',20)
    for i in range(17):
        a=1.26+(tau-2.52)*i/16
        lock((.087*sin(a),1.733,-.04+.075*cos(a)),(.112*sin(a),1.53+.084*abs(sin(a))+.013*cos(i*3),-.037+.112*cos(a)),.027,.034,'412e28',(sin(a),0,cos(a)))
def bang(x,y,tx,w,c):
    z=.099-.054*(abs(x)/.105)**2
    lock((x*.87,1.76,z-.017),(tx,y,z+.015),w,.021,c)
part='Hair'
hairCap()
for i in range(13):
    a=i*tau/13+.14
    lock((.038*sin(a),1.727,-.024+.03*cos(a)),(.129*sin(a)-.014,1.754+.025*cos(i*2.9),-.025+.134*cos(a)),.046,.042,'543d30',(sin(a),0,cos(a)))
for i in range(17):
    a=i*tau/17
    lock((.059*sin(a),1.72,-.036+.059*cos(a)),(.141*sin(a),1.706+.026*sin(i*3.4),-.033+.152*cos(a)),.04,.041,'49342c',(sin(a),0,cos(a)))
for i in range(7):
    x=(i-3)*.03
    lock((x*.67,1.738,-.025),(x-.028,1.826+.017*sin(i*2.2)-abs(x)*.43,-.035),.034,.04,'553e32')
for x,y,tx,w in [(-.102,1.625,-.108,.018),(-.081,1.655,-.096,.022),(-.061,1.673,-.079,.026),(-.034,1.682,-.064,.027),(-.007,1.675,-.034,.027),(.022,1.676,-.008,.03),(.049,1.674,.061,.023),(.073,1.658,.086,.024),(.096,1.626,.101,.022)]:
    bang(x,y,tx,w,'523b2f')
# Optional cuts for named characters. Only the selected hair mesh is drawn.
part='Sweep'
hairCap()
for i in range(9):
    x=(i-4)*.023
    bang(x,1.675-x*.19-.03*(abs(x)/.094)**5,x+.027 if x<.065 else x+.01,.032,'563c30')
    lock((x,1.727,-.028),(x+.046,1.792-.36*abs(x),-.115),.042,.05,'4d352c')
part='Tie'
hairCap()
for i in range(9):
    x=(i-4)*.023
    bang(x,1.691-.064*(abs(x)/.093)**2,x*1.11,.021,'493229')
ball(0,1.755,-.137,.052,.051,.045,'352729')
lock((0,1.769,-.145),(.016,1.55,-.212),.05,.046,'4c3529')
lock((0,1.761,-.152),(-.031,1.588,-.234),.035,.035,'553a30')
part='Long'
hairCap()
for i in range(-4,5):
    x=i*.021
    bang(x,1.68-.016*abs(i/4),x+.004,.023,'523c32')
for s in [-1,1]:
    lock((s*.095,1.72,.02),(s*.094,1.508,.055),.019,.028,'51392e')
    lock((s*.085,1.69,-.058),(s*.131,1.46,-.135),.04,.055,'523a2d')
for i in range(-4,5):
    x=i*.022
    lock((x,1.72,-.108),(x*1.3,1.325+abs(x)*.88,-.188),.033,.055,'4b352b')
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
    if name in badgeUV:attr["TEXCOORD_0"]=asset.append(badgeUV[name],"VEC2")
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
        if o.name in ('Sweep','Tie','Long') or o.name.startswith('NinjaVillageBadge'):
            o.hide_render=True
            o.hide_set(True)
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
