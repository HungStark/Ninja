"""Generate Ha Ly, or Lien with -- --lien, from the Sunburst hero bind pose.
Run with blender --background --factory-startup --python tools/blender-family.py
Coordinates use the same Y-up convention as the game's GLB files.
"""
import bpy, runpy, math, sys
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
lien='--lien' in sys.argv
slug='me-lien' if lien else 'ha-ly-lilac'
scene['name']='Lien' if lien else 'HaLy'
ink='211c29'
skin='f9d5be'
cream='efe5d9' if not lien else 'f8efe9'
tunic='405747' if lien else 'b7a5c3'
shade='26392d' if lien else '8d789e'
pants='3f3b45' if lien else '484963'
hair='af293e' if lien else '333143'
dark='73182b' if lien else '201e2c'
light='c33a4c' if lien else '43415a'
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
    rings([(x,y,z,r,r*1.07) for y,z,r in [(.083,-.03,.048),(.113,-.025,.051),(.16,-.021,.049),(.18,-.023,.048)]],'393542',14)
    rings([(x,y,-.021,r,r*1.05) for y,r in [(.123,.05),(.127,.056),(.164,.057),(.17,.052)]],pants,14)
    rings([(x,y,z,r,r*d) for y,z,r,d in [
        (.153,-.021,.046,1.03),(.169,-.021,.052,1.03),(.178,-.021,.058,1.1),(.194,-.02,.052,1.08),
        (.208,-.02,.058,1.05),(.29,-.024,.054,1.07),(.389,-.023,.063,1.15),(.47,-.019,.059,1.16),
        (.536,-.012,.057,1.07),(.565,-.01,.065,1.12),(.59,-.007,.063,1.14),(.639,-.005,.071,1.15),
        (.78,-.004,.084,1.16),(.874,-.006,.088,1.12),(.904,-.005,.084,1.08),(.954,-.005,.068,1.07),(.993,-.008,.041,1.03)
    ]],pants,16)
    # Gauntlet-free sleeves from the neutral outstretched arm to the wrist.
    bone=lambda p:wt(side+'_UpperArm',side+'_LowerArm',(abs(p[0])-.32)/.116)
    def sleeve(rows,c):
        grid([[(x*s,1.416+r*sin(tau*i/14),-.03+r*cos(tau*i/14)) for i in range(14)] for x,r in rows],c,rev=s>0)
    sleeve([(.34,.04),(.439,.042),(.505,.041),(.61,.03),(.674,.026)],skin)
    start=[(.105,.025),(.145,.049),(.178,.056),(.21,.064),(.247,.06),(.3,.058),(.374,.055),(.39,.059),(.404,.054),(.43,.057)]
    sleeve(start+([(.492,.055),(.499,.056),(.502,.041)] if lien else [(.53,.052),(.608,.049),(.65,.048)]),cream)
    if not lien:
        sleeve([(.597,.048),(.6,.054),(.653,.053),(.657,.05),(.657,.03)],tunic)
        sleeve([(.651,.053),(.656,.052)],shade)
    else:sleeve([(.495,.056),(.501,.055)],'c6b6ad')
# Torso and skirt share the hips and spine. The split follows both upper legs.
profile=[(.55,.243,.174,-.012),(.56,.242,.173,-.012),(.65,.231,.161,-.01),(.76,.22,.15,-.008),(.84,.209,.142,-.006),
         (.902,.207,.143,-.006),(.927,.204,.141,-.005),(.99,.186,.126,-.005),(1.075,.16,.11,-.003),(1.121,.148,.099,-.004),
         (1.14,.156,.103,-.003),(1.16,.149,.101,-.002),(1.226,.153,.107,-.003),(1.267,.161,.118,.002),
         (1.307,.165,.128,.009),(1.35,.163,.124,.006),(1.4,.168,.112,-.003),(1.434,.174,.096,-.01),(1.461,.139,.076,-.014),(1.483,.064,.053,-.017)]
def surface(a,y,pad=0):
    w,d,z=interp(profile,y)
    k=sat((1.075-y)/.53)
    fold=.003*k*cos(12*a)
    ease=max(0,1-((y-1.31)/.088)**2)
    fullness=.02*ease*max(0,cos(a))*(1-.38*cos(5*a))
    return ((w+pad+fold)*sin(a),y,z+(d+pad+fold)*cos(a)+fullness)
def torso(p):
    y=p[1]
    return wt('C_Hips','C_Spine',(y-1.012)/.13) if y<1.142 else wt('C_Spine','C_Chest',(y-1.142)/.17)
def garment(p):
    x,y,z=p
    if y>.97:return torso(p)
    return wt('C_Hips',side+'_UpperLeg',(.97-y)/(.27 if lien else .108))
ys=[r[0] for r in profile if lien or r[0]>=.902]
for side,s in [('L',1),('R',-1)]:
    bone=garment
    def hem(y,pad):
        return [surface(s*(a-.12*sat((.97-y)/.42)*cos(a)),y,pad) for a in (i*pi/22 for i in range(23))]
    grid([hem(y,0) for y in ys],tunic,False,s<0)
    grid([hem(ys[0],-.022),hem(ys[0],.0005),hem(ys[0]+.004,.0005)],shade,False,s<0)
    if lien:
        for a in [.57,2.39]:
            grid([[surface(s*(a+v*sat((1.015-y)/.46)),y,.0018) for v in (-.049,.063)] for y in ys if y<=1.075],shade,False,s<0)
    else:
        for w,pad,c in [(.009,.004,'675371'),(.005,.006,'c5b3cf')]:
            grid([[surface(s*(.668-.16*i+j*w/.178),.967+i*.105,pad+.002) for j in (-1,1)] for i in (0,.3,.6,1)],c,False,s<0)
bone=torso
for s in [-1,1]:
    for y,angle in [(1.136,.94),(1.19,1.3)]:
        grid([[surface(s*(angle-.7*t),y-.047*sin(t*1.62)+v*.009*sin(t*pi),.003)
               for v in [-1,1]] for t in [0,.2,.4,.6,.8,1]],shade,False,s<0)
# Seat of the trousers closes the gap between the two upper thighs.
if not lien:
    bone='C_Hips'
    oval([(.847,.012,.037,-.005),(.875,.094,.083,-.005),(.91,.131,.096,-.005),(.968,.11,.086,-.005)],pants,18)
bone='C_Neck'
oval([(1.399,.054,.052,-.014),(1.482,.049,.046,-.016),(1.595,.049,.048,-.017)],skin)
bone=torso
if lien:
    # High cream collar and curved pinafore straps.
    oval([(1.433,.088,.077,-.013),(1.472,.062,.058,-.013),(1.53,.055,.056,-.014)],cream)
    for s in (-1,1):
        grid([[surface(s*i*.86/10,1.408+.04*(i/10)**4+v*(.074-.04*(i/10)**4),.004) for i in range(11)] for v in [0,.3,.55,.75,1]],cream,False,s<0)
        grid([[surface(s*(a+.26*j),y,.006) for j in (0,.5,1)] for y,a in [(1.403,.46),(1.435,.51),(1.461,.64),(1.475,.84)]],tunic,False,s<0)
        stroke([(s*.012,1.491,.045),(s*.021,1.49,.043),(s*.044,1.486,.027)],.0013,'b6a79b')
    grid([[(-w,y,z),(w,y,z)] for w,y,z in [(.0005,1.489,.045),(.009,1.53,.043)]],'805549',False)
else:
    bone=torso
    for w,pad,c in [(.0048,.003,'514555'),(.0028,.005,'eee4d6')]:
        grid([[surface(j*w/interp(profile,y)[0],y,pad) for j in (-1,1)] for y in ys if y<=1.35]+[[surface(j*w/.167,1.388,pad) for j in (-1,1)]],c,False)
    # Soft hood behind the neck and two folded lapels meeting at the zip.
    oval([(1.366,.097,.079,-.056),(1.418,.165,.119,-.039),(1.46,.179,.107,-.065),(1.491,.137,.084,-.071),(1.501,.087,.063,-.047)],cream)
    for s in [-1,1]:
        grid([[surface(s*t*(.69*v),1.385+v*.099,.009) for t in [0,.3,.7,1]] for v in [0,.28,.55,.74,1]],skin,False,s<0)
        lapel=[[(0,1.38,.126),(.013,1.402,.124),(.039,1.439,.1),(.052,1.476,.067),(.058,1.496,.037)],
               [(.083,1.406,.104),(.096,1.425,.099),(.102,1.453,.077),(.106,1.474,.05),(.114,1.493,.016)],
               [(.152,1.425,.062),(.161,1.44,.054),(.162,1.456,.043),(.159,1.465,.023),(.145,1.473,.002)],
               [(.199,1.424,.029),(.198,1.437,.022),(.19,1.449,.018),(.182,1.454,.01),(.165,1.466,-.006)]]
        grid([[(s*x,y,z) for x,y,z in row] for row in lapel],cream,False,s>0)
        for i in [0,1]:
            stroke([(s*r[i][0],r[i][1],r[i][2]+.001) for r in lapel],.0017,'998a84')
    oval([(1.345,.008,.004,.157),(1.375,.007,.004,.14),(1.381,.005,.005,.136)],'f0e5d9',10)
    ball(0,1.35,.159,.003,.003,.002,'503d4d',8)
# Face and hand-painted eye geometry. The lids, lashes and irises blink together.
part='Face'
bone='C_Head'
face=[(1.529,.006,.019,.043),(1.535,.024,.034,.033),(1.548,.044,.052,.02),(1.568,.068,.078,.005),
      (1.594,.088,.092,-.003),(1.62,.098,.102,-.009),(1.643,.101,.109,-.014),(1.673,.106,.112,-.017),
      (1.71,.107,.11,-.02),(1.752,.092,.094,-.019),(1.79,.046,.05,-.018),(1.796,.001,.002,-.02)]
oval(face,skin,32)
def at(x,y,o=.002):
    w,d,z=interp(face,y)
    return (x,y,z+d*sqrt(max(.01,1-(x/w)**2))+o)
def line(points,r,c,off=.002):
    stroke([at(x,y,off) for x,y in points],r,c,5)
def disk(x,y,w,h,c,o):
    grid([[at(x+r*w*cos(a),y+r*h*sin(a),o) for a in [i*tau/20 for i in range(20)]] for r in [1,.001]],c)
for s in [-1,1]:
    ball(s*.102,1.619,-.019,.016,.029,.014,skin,8)
    line([(s*.003,1.597),(s*.008,1.598),(s*.011,1.6)],[.0002,.00094,.0002],'9b6154')
    brow=[(.016,1.655),(.027,1.661),(.044,1.666),(.059,1.667),(.076,1.663)] if lien else [(.016,1.659),(.026,1.665),(.042,1.666),(.06,1.664),(.074,1.66)]
    line([(s*x,y) for x,y in brow],[.0003,.0027,.003,.002,.0002],dark,.003)
    line([(s*.025,1.65),(s*.043,1.654),(s*.061,1.653),(s*.069,1.65)],[.00015,.0007,.0007,.00015],'b57f70')
    part='Blink'
    high=[(.019,1.634),(.024,1.642),(.032,1.647),(.044,1.649),(.055,1.649),(.064,1.646),(.07,1.639)]
    low=[(.019,1.634),(.024,1.627),(.032,1.625),(.044,1.624),(.055,1.625),(.064,1.628),(.07,1.639)]
    if lien:high=[(x,y+(x-.045)*.115) for x,y in high]
    grid([[at(s*x,y,.003) for x,y in points] for points in [low,high]],'fffaf8',False,s<0)
    line([(s*x,y) for x,y in high],[.0003,.0014,.002,.0025,.0029,.0033,.0015],ink,.004)
    line([(s*x,y) for x,y in low],[.0002,.0006,.0005,.0004,.0007,.0011,.0011],'634854',.004)
    for x,y in [(.061,1.647),(.066,1.644),(.069,1.64)]:
        line([(s*(x-.004),y-.001),(s*x,y),(s*(x+.009),y+.007)],[.0005,.002,.00018],ink,.005)
    disk(s*.044,1.636,.0141,.0121,'3e2c42' if lien else '645b71',.005)
    disk(s*.044,1.6355,.0121,.0111,'84679c' if lien else 'e4deee',.0058)
    disk(s*.044,1.6315,.009,.006,'bfa6d6' if lien else 'f0ecf6',.0062)
    if lien:disk(s*.044,1.637,.005,.007,'281b33',.0066)
    disk(s*.044-.005,1.641,.003,.0028,'fffaff',.007)
    part='Face'
ball(0,1.606,.091,.005,.01,.005,'f4c7b2',8)
line([(-.011,1.563),(0,1.562),(.011,1.563)],[.0002,.0012,.0002],'cc8c78')
part='Smile'
line([(-.026,1.579),(-.019,1.576),(0,1.574),(.019,1.576),(.026,1.579)],[.0003,.0011,.001,.0011,.0003],'663f41',.003)
# A continuous cap, tapered locks and separate highlights follow the head.
part='Hair'
cap=[(1.673,.117,.13,-.019),(1.714,.116,.126,-.019),(1.747,.11,.116,-.02),(1.776,.097,.103,-.019),
     (1.797,.078,.084,-.018),(1.811,.051,.057,-.016),(1.819,.026,.032,-.016),(1.821,.001,.001,-.016)]
if lien:
    grid([[(w*sin(a),y+.083*max(0,cos(a+.25))**3*sat((1.757-y)/.084),z+d*cos(a)-.025*max(0,cos(a+.25))**2*sat((1.757-y)/.084))
           for a in [tau*i/48 for i in range(48)]] for y,w,d,z in cap],hair)
else:oval(cap,hair,40)
def lock(rows,c,n=9):
    rings([(x,y,z,w,d) for x,y,z,w,d in rows],c,n)
def curtain(p):
    return wt('C_Chest','C_Head',(p[1]-1.385)/.206)
bone=curtain
# The full back falls in a fan. Tapered tips separate as the wearer moves.
lowest=.79 if lien else 1.022
for i in range(-5,6):
    f=i/5;k=abs(f)
    end=lowest+k**1.85*.143+(.023 if i%2 else 0)
    lock([(f*.167,end,-.194+.02*k,.0004,.0005),
          (f*.17,end+.125,-.196+.024*k,.04 if i==0 else .034,.022),
          (f*.156,1.255,-.189+.032*k,.039,.025),
          (f*.172,1.342,-.171+.025*k,.039,.032),
          (f*.126,1.462,-.164+.043*k,.034,.034),
          (f*.098,1.56,-.136+.071*k*k,.029,.033),
          (f*.092,1.687,-.128+.066*k*k,.027,.031),
          (f*.064,1.761,-.089+.035*k*k,.019,.026)],hair if i%2==0 else ('a42338' if lien else '2c2b3d'))
for s in [-1,1]:
    for i in range(4):
        a=1.05+i*.32
        x=sin(a)*s; z=cos(a)
        lock([(x*.228,lowest+.06+i*.019,-.128+.04*z,.0006,.0005),
              (x*.185,1.3,-.117+.037*z,.026,.023),
              (x*.145,1.408,-.093+.084*z,.037,.038),
              (x*.116,1.529,-.036+.126*z,.028,.036),
              (x*.104,1.684,-.02+.119*z,.022,.038),
              (x*.088,1.744,-.019+.088*z,.026,.032),
              (x*.047,1.795,-.017+.049*z,.016,.016)],dark if i==1 else hair)
    # Slim front strands rest over the shoulders and collar.
    lock([(s*.096,1.285 if lien else 1.392,.16,.0004,.0006),
          (s*.096,1.393 if lien else 1.45,.127,.009,.011),
          (s*.089,1.475,.108,.018,.021),
          (s*.089,1.552,.073,.02,.021),
          (s*.09,1.636,.065,.019,.024),
          (s*.086,1.708,.065,.018,.024),
          (s*.064,1.772,.056,.018,.021),
          (s*.02,1.803,.023,.006,.006)],hair)
    lock([(s*.108,1.453,.052,.0001,.0002),(s*.107,1.539,.045,.012,.023),
          (s*.106,1.649,.035,.015,.029),(s*.098,1.736,.028,.016,.028),(s*.061,1.79,.008,.006,.008)],hair)
bone='C_Head'
def fringe(a,y,pad=.002):
    w,d,z=interp(cap,y)
    return ((w+pad)*sin(a),y,z+(d+pad)*cos(a))
if not lien:
    for i in range(-3,4):
        # Flat blunt bangs with small breaks between sections.
        a=i*.244
        end=1.677-.003*(i*i)
        grid([[fringe(a+j*.121*(1-t*.15),end+t*(1.743-end),.002+.002*cos(j*1.6)) for j in [-1,-.5,0,.5,1]]
              for t in [0,.13,.5,1]],hair,False)
        stroke([fringe(a+j*.12,end,.003) for j in [-1,0,1]],.0011,dark)
    for j in range(32):
        a=tau*j/32
        grid([[fringe(a+u*.079,y,.0045) for u in (-1,0,1)] for y in [1.74,1.752,1.765]],'646581' if j%3 else '595b77',False)
else:
    # Side-swept overlapping fringe, arcing from the part to the right temple.
    for layer in range(2):
        def sweep(t,u):
            a=-.39+1.27*t+layer*.13+.18*u*sin(pi*t)
            y=1.783-.119*t+.052*sin(pi*t)*u+layer*.008
            return fringe(a,y,.006+layer*.003+.005*sin(pi*u))
        grid([[sweep(i/22,j/6) for i in range(23)] for j in range(7)],hair if layer==0 else 'b32a40',False)
        stroke([sweep(i/20,0) for i in range(21)],.0012,dark)
    lock([(-.089,1.615,.076,.0004,.001),(-.081,1.676,.075,.018,.02),(-.067,1.739,.078,.023,.023),(-.042,1.795,.045,.012,.01)],hair)
    for s in [-1,1]:
        stroke([fringe(s*a,y,.006) for a,y in [(.8,1.712),(.72,1.745),(.64,1.774),(.5,1.796)]],[.0003,.0016,.001,.0001],dark)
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
    primitive=dict(attributes=attr,material=int(name.startswith('Blink')),indices=asset.append([(i,) for tri in f for i in tri],'SCALAR',5123,34963))
    m=dict(name=name,primitives=[primitive])
    if name.startswith('Blink'):
        primitive['targets']=[dict(POSITION=asset.append([(0,(1.637-y)*.97,0) for x,y,z in v],'VEC3'))]
        m.update(weights=[0],extras={'targetNames':['Fcl_EYE_Close']})
    if name=='Smile':
        primitive['targets']=[dict(POSITION=asset.append([(0,min(0,(y-1.574)*6)*sat(1-abs(x)/.026),0) for x,y,z in v],'VEC3'))]
        m.update(weights=[0],extras={'targetNames':['Fcl_MTH_A']})
    if name=='Hair':
        primitive['targets']=[dict(POSITION=asset.append([(0,.042*sat((1.47-y)/.45)**2,-.18*sat((1.47-y)/.45)**2) if z<-.075 else (0,0,0) for x,y,z in v],'VEC3'))]
        m.update(weights=[0],extras={'targetNames':['Trailing']})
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
    arm.matrix=pivot @ Matrix.Rotation(sign*1.34,4,'Y') @ pivot.inverted() @ arm.matrix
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


