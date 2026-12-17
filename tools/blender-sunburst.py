"""Blender 5.2. Build the Sunburst hero and interchangeable equipment.
Run with --background --factory-startup --python tools/blender-sunburst.py
Bind coordinates are in metres, Y up, facing +Z. Keep the game's humanoid
hierarchy and hand weights. Static equipment lives in the second glTF scene.
"""
from pathlib import Path
import bpy, math, json, runpy, sys
from math import sin,cos,pi,tau,sqrt
from mathutils import Vector,Matrix,Quaternion
ROOT=Path(__file__).resolve().parents[1]
Asset=runpy.run_path(str(ROOT/'tools/character-blocks.py'))['Asset']
asset=Asset(ROOT/'assets/hero-ninja-simple.glb')
g=asset.data
nodes=g['nodes']
skin=g['skins'][0]
joints=skin['joints']
names=[nodes[i]['name'] for i in joints]
def joint(n):return names.index('J_Bip_'+n)
parents={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
def world(i):
    n=nodes[i];q=n.get('rotation',[0,0,0,1])
    m=Matrix.LocRotScale(Vector(n.get('translation',[0,0,0])),Quaternion((q[3],*q[:3])),Vector(n.get('scale',[1,1,1])))
    return world(parents[i])@m if i in parents else m
def at(n):return world(joints[joint(n)]).translation
def shift(n,delta):
    i=joints[joint(n)]
    nodes[i]['translation']=list(Vector(nodes[i]['translation'])+world(parents[i]).to_3x3().inverted()@Vector(delta))
for s,k in [('L',1),('R',-1)]:
    shift(s+'_UpperArm',(k*.051,0,0))
    shift(s+'_UpperLeg',(k*.014,0,0))
skin['inverseBindMatrices']=asset.append([tuple(v for row in world(i).inverted().transposed() for v in row) for i in joints],'MAT4')
g['bufferViews'][-1].pop('target',None)
base=g['meshes'][0]['primitives'][0]
for n in nodes:
    n.pop('mesh',None);n.pop('skin',None);n.pop('weights',None)
for key in ['images','textures','samplers','extensionsUsed','extensionsRequired']:g.pop(key,None)
g['materials']=[];g['meshes']=[]
g['scenes'].append(dict(name='Forge',nodes=[]))
g['scenes'][0]['name']='Sunburst'
meta=dict(version=4,style='sunburst',openFace=True,source='hero-ninja-simple.glb')
g['scenes'][0]['extras']={'heroReference':meta}
g['extras']={'heroReference':meta}
for label in ['Sunburst','Sunburst Eyes','Forge']:
    g['materials'].append(dict(name=label,doubleSided=True,pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],roughnessFactor=.8)))
groups={}
label='Suit'
bone='C_Chest'
def rgb(c):
    a=[int(c[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in a)
def mix(a,b,t):
    t=max(0,min(1,t))
    return ([joint(a),joint(b),0,0],[1-t,t,0,0])
def mesh(v,f,c,rev=False,weights=None):
    vert,faces,colors,weights0=groups.setdefault(label,([],[],[],[]))
    offset=len(vert);vert.extend(v)
    faces.extend(tuple(offset+j for j in (reversed(tri) if rev else tri)) for tri in f)
    colors.extend([rgb(c)]*len(v))
    if weights is not None:weights0.extend(weights)
    elif bone is not None:
        weights0.extend(bone(p) if callable(bone) else ([joint(bone),0,0,0],[1,0,0,0]) for p in v)
def strip(n,rows,closed=True):
    f=[]
    for r in range(rows-1):
        for i in range(n if closed else n-1):
            a=r*n+i;b=r*n+(i+1)%n
            f.extend([(a,b,b+n),(a,b+n,a+n)])
    return f
def lathe(rows,c,n=24,xf=None,rev=False):
    v=[]
    for x,y,z,w,d in rows:
        for i in range(n):
            a=tau*i/n
            p=(x+w*sin(a),y,z+d*cos(a))
            v.append(xf(*p) if xf else p)
    mesh(v,strip(n,len(rows)),c,rev)
def oval(rows,c,x=0,z=0,n=24,xf=None,rev=False):
    lathe([(x,y,z,w,d) for y,w,d in rows],c,n,xf,rev)
def band(y,w,d,h,c,x=0,z=0,n=20,xf=None,rev=False):
    b=min(h*.2,.0035)
    oval([(y-h/2,w-b,d-b),(y-h/2+b,w,d),(y+h/2-b,w,d),(y+h/2,w-b,d-b)],c,x,z,n,xf,rev)
def ball(p,size,c,n=14,m=8):
    x,y,z=p;w,h,d=size
    lathe([(x,y+h*sin(a),z,w*cos(a),d*cos(a)) for a in [-1.567+3.134*i/m for i in range(m+1)]],c,n)
def tube(points,r,c,n=7):
    vs=[]
    prev=None
    for i,p in enumerate(points):
        d=(Vector(points[min(i+1,len(points)-1)])-Vector(points[max(i-1,0)])).normalized()
        a=(d.orthogonal() if prev is None else prev-d*prev.dot(d)).normalized()
        b=d.cross(a);prev=a
        for j in range(n):
            u=tau*j/n
            vs.append(tuple(Vector(p)+(a*cos(u)+b*sin(u))*(r[i] if type(r)==list else r)))
    mesh(vs,strip(n,len(points)),c)
def patch(points,c,depth=0):
    v=[Vector(p) for p in points]
    if (v[1]-v[0]).cross(v[2]-v[1]).z<0:
        area=sum(a.x*b.y-b.x*a.y for a,b in zip(v,v[1:]+v[:1]))
        if area<0:v.reverse()
    center=sum(v,Vector())/len(v);center.z+=depth
    mesh([tuple(p) for p in v+[center]],[(i,(i+1)%len(v),len(v)) for i in range(len(v))],c)
def flat(x,y,z,w,h,c):
    patch([(x-w/2,y-h/2,z),(x+w/2,y-h/2,z),(x+w/2,y+h/2,z),(x-w/2,y+h/2,z)],c)
def spike(p,q,w,d,c,axis=(0,0,1),n=7):
    direction=(Vector(q)-Vector(p)).normalized()
    a=direction.cross(Vector(axis)).normalized()
    if a.length<.01:a=direction.orthogonal().normalized()
    b=direction.cross(a);v=[]
    for t,k in [(0,.78),(.24,1),(.66,.49),(1,.015)]:
        for i in range(n):
            u=tau*i/n
            v.append(tuple(Vector(p).lerp(Vector(q),t)+k*(a*(w*cos(u))+b*(d*sin(u)))))
    mesh(v,strip(n,4),c)
# Tailored jacket, ribbed stand collar, zip and seams.
ink='231e2d';navy='383542';shade='292736';edge='494655'
orange='ff852f';fire='d9571c';skincolor='f6b592';cream='fff6e7';gold='ffdc37'
def torso(p):
    y=p[1]
    if y<1.13:return mix('C_Hips','C_Spine',(y-1.01)/.12)
    return mix('C_Spine','C_Chest',(y-1.13)/.16)
bone=torso
oval([(.945,.14,.095),(.964,.17,.118),(1.005,.172,.124),(1.02,.177,.122)],navy)
band(.973,.174,.122,.011,ink)
jacket=[(1.007,.167,.117),(1.017,.189,.133),(1.042,.199,.14),(1.074,.197,.142),(1.107,.182,.132),(1.16,.168,.117),(1.216,.17,.119),(1.265,.176,.126),(1.302,.187,.132)]
oval(jacket,orange,n=36)
yoke=[jacket[-1],(1.351,.202,.137),(1.398,.209,.128),(1.425,.192,.116),(1.45,.157,.101),(1.473,.095,.087),(1.478,.06,.062)]
oval(yoke,navy,n=36)
for k in (-1,1):
    tube([(k*x,y,d+.001) for y,x,d in [(1.11,.003,.135),(1.094,.052,.131),(1.089,.096,.114),(1.092,.125,.095)]],[.0005,.004,.006,.0003],fire)
    tube([(k*.018,y,d) for y,w,d in jacket],.005,ink)
for w,c,off in [(.018,shade,.001),(.0045,'b5b3b2',.003)]:
    v=[(s*w,y,d+off) for y,_,d in [(.967,.17,.121),(.997,.17,.125)]+jacket+yoke[1:-1] for s in [-1,1]]
    mesh(v,strip(2,len(v)//2,False),c)
bone='C_Chest'
oval([(1.451,.086,.082),(1.465,.099,.095),(1.509,.096,.094),(1.524,.093,.092),(1.529,.077,.077),(1.51,.06,.056)],shade,z=-.012)
for i in range(26):
    a=tau*i/26
    tube([(.092*sin(a),y,.089*cos(a)-.012) for y in [1.459,1.469,1.509,1.524]],[.003,.008,.008,.002],navy,8)
tube([(0,1.45,.104),(0,1.507,.089)],.004,'ded5be')
ball((0,1.501,.098),(.006,.013,.005),'dad8cd')
bone='C_Neck'
oval([(1.49,.053,.053),(1.597,.056,.054)],skincolor,z=-.02)
# Hip and individually weighted trousers.
bone='C_Hips'
oval([(.807,.004,.006),(.834,.108,.084),(.86,.159,.101),(.933,.181,.119),(.986,.167,.11)],orange,n=32)
for side,s in [('L',1),('R',-1)]:
    u=side+'_UpperLeg';l=side+'_LowerLeg';ft=side+'_Foot'
    x=.0994*s
    bone=lambda p:mix(l,u,(p[1]-.519)/.145)
    lathe([(x,.296,-.027,.074,.082),(x,.321,-.027,.091,.09),(x,.379,-.019,.086,.082),(x,.482,-.015,.081,.086),(x,.535,-.009,.078,.081),(x,.57,-.006,.073,.074),(x,.596,0,.079,.083),(x,.623,0,.075,.085),(x,.675,0,.087,.094),(x,.763,0,.092,.107),(x,.862,0,.095,.11),(x*.83,.93,0,.097,.109),(x*.78,.966,0,.086,.105)],orange)
    bone=l
    oval([(.28,.034,.034),(.282,.084,.088),(.289,.088,.089)],fire,x,-.027)
    band(.306,.093,.095,.047,'ff9546',x,-.027)
    band(.284,.09,.09,.006,fire,x,-.027)
    oval([(.116,.043,.045),(.24,.047,.045),(.303,.055,.054),(.328,.056,.051)],skincolor,x,-.031)
    for i in range(3):band(.137+i*.041,.055+i*.002,.061,.04,navy if i!=1 else shade,x,-.032)
    bone=ft
    lathe([(x,.005,.027,.064,.13),(x,.011,.027,.071,.136),(x,.03,.027,.073,.137),(x,.037,.027,.071,.134),(x,.039,.027,.062,.123)],ink,28)
    for i in range(5):
        tx=x+s*(i-2)*.023
        ball((tx,.052,.131-i*.004),(.016-i*.0012,.02-i*.0016,.029),skincolor,10,6)
        ball((tx,.068-i*.0016,.141-i*.004),(.009-i*.001,.003,.009),'ffd5b2',8,4)
    lathe([(x,.032,.006,.07,.116),(x,.071,.004,.068,.117),(x,.09,.002,.064,.104),(x,.119,-.021,.055,.078),(x,.16,-.034,.052,.056)],navy)
    bone=u
    for yy in (.615,.86):
        tube([(x-s*.064,yy+.04,.062),(x-s*.04,yy+.02,.09),(x,yy,.105 if yy>.8 else .086)],[.001,.003,.0002],fire)
    if side=='R':
        band(.761,.096,.111,.109,cream,x)
        band(.761,.097,.112,.036,shade,x)
        for y in [.718,.804]:band(y,.0968,.1116,.003,'b9aaa6',x)
    # Sleeves use a horizontal bind. The elbow bends independently.
    def arm(a,b,c):return (s*b,1.416+a,c-.03)
    bone=lambda p:mix(side+'_UpperArm',side+'_LowerArm',(abs(p[0])-.321)/.096)
    oval([(.111,.001,.001),(.122,.034,.043),(.144,.062,.065),(.161,.071,.075),(.185,.082,.086),(.206,.087,.088),(.231,.085,.085),(.288,.078,.078),(.325,.083,.082),(.343,.074,.075),(.378,.067,.071),(.406,.076,.072),(.484,.069,.068),(.548,.065,.062),(.568,.069,.067),(.587,.057,.057),(.61,.045,.045)],navy,n=20,xf=arm,rev=s==1)
    bone=side+'_LowerArm'
    band(.602,.051,.05,.047,shade,n=16,xf=arm,rev=s==1)
    band(.624,.048,.047,.008,ink,n=16,xf=arm,rev=s==1)
    oval([(.611,.033,.034),(.645,.032,.034),(.675,.027,.031),(.69,.021,.029),(.702,.009,.022)],skincolor,n=16,xf=arm,rev=s==1)
    label='Hands'
    ball((s*.683,1.416,-.0295),(.026,.024,.029),skincolor)
    label='Suit'
    if s==1:
        bone='L_UpperArm'
        ball((.252,1.491,-.03),(.052,.018,.052),'764530')
        ball((.252,1.502,-.03),(.042,.012,.042),'e3d7bc')
        pts=[]
        for i in range(40):
            a=i*.3;r=.002+.00078*i
            pts.append((.252+r*cos(a),1.515-r*.1,-.03+r*sin(a)))
        tube(pts,.0027,'4b3c36',5)
# Original hand topology and skin clusters preserve finger articulation.
label='Hands'
pos=asset.read(base['attributes']['POSITION'])
ids=asset.read(base['attributes']['JOINTS_0']);wt=asset.read(base['attributes']['WEIGHTS_0'])
ind=[v[0] for v in asset.read(base['indices'])]
hands=[ind[i:i+3] for i in range(0,len(ind),3) if min(abs(pos[j][0]) for j in ind[i:i+3])>.609]
hi=sorted(set(j for face in hands for j in face));reindex={j:i for i,j in enumerate(hi)}
mesh([(pos[j][0]+math.copysign(.051,pos[j][0]),*pos[j][1:]) for j in hi],[tuple(reindex[i] for i in f) for f in hands],skincolor,weights=[(ids[i],wt[i]) for i in hi])

label='Face'
bone='C_Head'
face=[(1.535,.011,.019,.043),(1.542,.033,.044,.024),(1.558,.059,.066,.009),(1.582,.082,.087,-.003),(1.609,.097,.099,-.009),(1.635,.102,.106,-.015),(1.663,.104,.111,-.018),(1.701,.103,.108,-.019),(1.742,.092,.096,-.018),(1.773,.067,.067,-.02),(1.79,.007,.01,-.02)]
lathe([(0,y,z,w,d) for y,w,d,z in face],skincolor,48)
def faceZ(x,y):
    for a,b in zip(face,face[1:]):
        if b[0]>=y:
            t=(y-a[0])/(b[0]-a[0])
            w,d,z=[a[i]+t*(b[i]-a[i]) for i in [1,2,3]]
            return z+d*sqrt(max(.01,1-(x/w)**2))
    return 0
def pen(path,c,r=.001,depth=.002):
    tube([(x,y,faceZ(x,y)+depth) for x,y in path],r,c,6)
def dot(x,y,w,h,c,dep):
    pts=[(x+w*cos(a),y+h*sin(a)) for a in [tau*i/28 for i in range(28)]]
    patch([(a,b,faceZ(a,b)+dep) for a,b in pts],c,.00025)
for s in [-1,1]:
    ball((s*.101,1.624,-.018),(.019,.033,.019),skincolor,16)
    ball((s*.105,1.625,-.002),(.009,.021,.004),'c47a5a')
    tube([(s*.101,1.64,.002),(s*.109,1.632,.002),(s*.103,1.617,.003)],.0026,'f9b58c')
    for i in range(3):
        x=s*(.052-.003*i);y=1.612-.013*i
        pen([(x+s*(.036-.002*i)*j/10,y+(.003-i*.006)*j/10) for j in range(11)],'42242a',[.0003+.0007*sin(pi*j/10)**.5 for j in range(11)],.00115)
    pen([(s*.012,1.658),(s*.03,1.666),(s*.052,1.673),(s*.072,1.674),(s*.081,1.671)],'5a381f',[.001,.0037,.0034,.002,.0004])
    pen([(s*.018,1.661),(s*.052,1.673),(s*.075,1.673)],'f5c22b',[.0004,.002,.0004],.0049)
    label='Blink'
    shape=[(.017,1.639),(.023,1.648),(.034,1.653),(.048,1.655),(.062,1.652),(.073,1.646),(.067,1.633),(.057,1.624),(.044,1.621),(.03,1.624),(.022,1.631)]
    patch([(s*x,y,faceZ(x,y)+.0023) for x,y in shape],'fffaf6',.0016)
    pen([(s*x,y) for x,y in shape[:6]]+[(s*.079,1.65)],ink,[.0006,.0018,.0027,.0028,.0031,.0028,.0003],.004)
    pen([(s*x,y) for x,y in shape[5:]],'62372c',[.0006,.0012,.001,.00065,.0007,.0001],.004)
    x=s*.044;y=1.638
    dot(x,y,.0148,.0167,'171f32',.0053)
    dot(x,y-.0007,.0123,.0145,'3076aa',.0065)
    dot(x,y-.005,.0107,.009,'58b4e9',.0074)
    dot(x,y+.0008,.006,.0092,'102642',.0084)
    dot(x-.005,y+.007,.0039,.004,'fffdf9',.0096)
    dot(x+.007,y-.007,.0018,.0016,'eaffff',.0097)
    label='Face'
ball((0,1.595,.0855),(.007,.007,.005),'f9b792')
pen([(-.005,1.593),(0,1.59),(.005,1.592)],'a95c46',[.0001,.0013,.0003],.0049)
pen([(-.033,1.57),(-.028,1.567),(-.014,1.566),(0,1.565),(.016,1.566),(.029,1.568),(.032,1.571)],'64332b',[.0005,.0012,.001,.001,.001,.0012,.0005])
pen([(-.01,1.558),(0,1.557),(.01,1.558)],'d58363',[.0002,.001,.0002])
label='Hair'
# Crown and swept nape, then two staggered rows of pointed locks.
lathe([(0,1.671,-.028,.108,.104),(0,1.704,-.024,.123,.122),(0,1.745,-.022,.12,.12),(0,1.778,-.022,.101,.093),(0,1.801,-.022,.065,.06),(0,1.808,-.022,.001,.001)],gold,32)
ball((0,1.682,-.082),(.112,.124,.081),'f9c82b',24,14)
for i in range(12):
    a=i*tau/12+.09
    spike((.03*sin(a),1.726,-.018+.03*cos(a)),(.141*sin(a),1.826+.017*sin(i*3.8),-.018+.144*cos(a)),.049,.052,gold if i%3 else 'ffda32',(sin(a),0,cos(a)))
for i in range(16):
    a=i*tau/16
    spike((.064*sin(a),1.712,-.03+.071*cos(a)),(.163*sin(a),1.727+.024*cos(i*3),-.025+.155*cos(a)),.042,.052,'ffd62d',(sin(a),0,cos(a)))
for i in range(11):
    a=pi/2+pi*i/10
    spike((.083*sin(a),1.692,-.038+.084*cos(a)),(.148*sin(a),1.635+.022*cos(i*3),-.036+.153*cos(a)),.032,.046,'ffce22',(sin(a),0,cos(a)))
for i in range(13):
    a=pi/2+pi*i/12
    spike((.099*sin(a),1.66,-.048+.084*cos(a)),(.091*sin(a),1.523+.076*abs(sin(a))+.013*cos(i*2.5),-.061+.096*cos(a)),.024,.026,'f8bf1f',(sin(a),0,cos(a)))
for x,y,tx,w in [(-.105,1.627,-.108,.017),(-.087,1.654,-.089,.023),(-.066,1.675,-.076,.026),(-.044,1.66,-.051,.025),(-.021,1.672,-.025,.024),(.002,1.662,.006,.024),(.03,1.677,.044,.024),(.053,1.668,.065,.022),(.073,1.659,.083,.022),(.093,1.635,.107,.019)]:
    z=.099-.054*(abs(x)/.105)**2
    spike((x*.87,1.762,z-.036),(tx,y,z+.006),w,.024,gold)
spike((0,1.766,-.015),(.025,1.854,-.005),.044,.047,'ffdf3d')

# Modular forge. These meshes are in local standing coordinates, independently
# mounted to the torso, each upper arm, each knee and each forearm at runtime.
bone=None
# Enamel, shade, edge, enamel highlight
houses={
'nameless':('835638','4a342c','dda561','bf8353'),
'water':('208ba2','163450','97e0e2','42cecb'),
'fire':('bf392b','451928','ffb35a','fc6841'),
'lightning':('6747af','262044','fee98a','b37aff'),
'earth':('9d6d43','412e2d','e6bf7c','cd9252'),
'wind':('258a7f','123746','bdeccc','60cdb3'),
'light':('f1e7bf','85522f','ffcd4c','fffcdb'),
'ice':('68b9e8','294876','e1faff','bdeffc'),
'wood':('498342','253827','d3bb78','a4d358'),
'dark':('473652','201932','c494ff','944ab0'),
'mythic':('295544','112829','f6cb60','ac352a')}
# Emblems are real raised metal outlines, including on the back.
def emblem(x,y,z,size,front=1):
    def point2(p,d=0):return (x+p[0]*size,y+p[1]*size,z+front*d*size)
    def trace(pts,clr=None,r=.085):
        tube([point2(p,.035) for p in pts],size*r,clr or trim,5)
    def gem(pts,clr):
        patch([point2(p,.05) for p in pts],clr,front*.18*size)
    if region=='nameless':
        for i in (-1,1):trace([(-.75,.26*i),(.75,-.26*i)],trim,.14)
        trace([(-.25,.7),(-.25,-.7)],bright)
    elif region=='water':
        trace([(0,.95),(-.56,.04),(-.57,-.33),(-.32,-.64),(0,-.73),(.32,-.64),(.57,-.33),(.56,.04),(0,.95)])
        gem([(0,.34),(-.26,-.2),(0,-.45),(.26,-.2)],bright)
    elif region=='fire':
        for s in (-1,1):trace([(s*.77,.38),(s*.6,-.38),(0,-.85)],trim,.11)
        gem([(0,1),(-.31,0),(0,-.51),(.31,0)],trim)
    elif region=='lightning':
        trace([(.44,.85),(-.29,.03),(.3,.03),(-.47,-.92)],trim,.155)
    elif region=='earth':
        trace([(0,.8),(-.74,0),(0,-.8),(.74,0),(0,.8)],trim,.14)
        gem([(0,.36),(-.35,0),(0,-.36),(.35,0)],bright)
    elif region=='wind':
        for i in range(3):trace([(-.75+i*.11,.36-i*.42),(.39-i*.13,.36-i*.42),(.76-i*.14,.65-i*.42)],trim,.09)
    elif region=='light':
        for i in range(8):
            a=pi*i/4;trace([(.6*cos(a),.6*sin(a)),(.9*cos(a),.9*sin(a))])
        gem([(.41*sin(i*pi/4),.41*cos(i*pi/4)) for i in range(8)],bright)
    elif region=='ice':
        for i in range(3):
            a=pi*i/3+pi/2;trace([(-.86*cos(a),-.86*sin(a)),(.86*cos(a),.86*sin(a))])
        gem([(0,.5),(-.4,0),(0,-.5),(.4,0)],trim)
    elif region=='wood':
        trace([(-.5,-.64),(-.45,.2),(.12,.62),(.65,.73),(.45,-.24),(-.5,-.64),(.22,.27)])
    elif region=='dark':
        trace([(.38+.84*cos(a),.82*sin(a)) for a in [pi*(.5+i/14) for i in range(15)]],trim,.14)
        gem([(.35,.35),(.14,0),(.35,-.35),(.56,0)],bright)
    else:
        trace([((.09+.028*i)*cos(i*.44),(.09+.028*i)*sin(i*.44)) for i in range(27)],trim,.1)
def tile(cx,cy,z,w,h,clr,slant=0,tip=.45,front=1):
    def part(scale,dist,color,thick):
        outline=[(-.94,.6),(-1,.07),(-.76,-.29),(0,-tip),(.76,-.29),(1,.07),(.94,.6)]
        patch([(cx+x*w*scale,cy+(y+x*slant)*h*scale,z+front*dist) for x,y in outline],color,front*thick)
    part(1,0,trim,.003);part(.91,.003,clr,.009)
def flange(y,w,d,h,clr,peak=0,lobes=1,tilt=0,n=24,z=0):
    def form(x,b,v):
        a=math.atan2(x/w,(v-z)/d)
        return (x,b-peak*(.5+.5*cos(a*lobes))+tilt*x,v)
    oval([(y-h,w,d),(y-h+.006,w+.003,d+.003),(y,w-.009,d-.009)],clr,z=z,n=n,xf=form)
    oval([(y-h-.003,w+.001,d+.001),(y-h+.002,w+.004,d+.004)],trim,z=z,n=n,xf=form)
def stud(x,y,z,c):ball((x,y,z),(.006,.006,.005),c,7,4)
for region,(plate,shadow,trim,bright) in houses.items():
    for elite in ([True] if region=='mythic' else [False,True]):
        key=region+('_elite' if elite else '_guard')
        trim='ffd179' if elite and region not in ('ice','mythic','light') else houses[region][2]
        count=dict(water=4,fire=4,wood=5,earth=2,nameless=2,lightning=3,wind=3,ice=3,dark=3,light=4,mythic=5)[region]
        teeth=dict(water=12,fire=4,wood=10,earth=6,nameless=2,lightning=6,wind=4,ice=8,dark=2,light=8,mythic=12)[region]
        label=key+'_body'
        oval([(1.006,.178,.14),(1.046,.211,.154),(1.1,.207,.155),(1.18,.192,.144),(1.296,.2,.15),(1.368,.218,.154),(1.415,.219,.146),(1.455,.143,.116),(1.473,.105,.103)],shadow,n=24)
        band(1.035,.216,.16,.039,ink)
        band(1.02,.215,.161,.008,trim)
        tile(0,1.038,.163,.049,.045,plate,tip=.56)
        for j in range(count):
            y=1.128+j*.178/count
            flange(y,.216-.013*sin(j*pi/count),.169-.007*sin(j*pi/count),.2/count,plate if j%2==0 else shadow,.014,teeth,.08 if region in ('dark','wind') else 0,32)
        for sign in [-1,1]:
            for s in [-1,1]:
                path=[(.077,1.404,.149),(.126,1.433,.124),(.155,1.4,.108),(.184,1.353,.084),(.172,1.317,.094),(.112,1.298,.136),(.064,1.321,.155)]
                patch([(s*x,y,sign*z) for x,y,z in path],plate,sign*.019)
                tube([(s*x,y,sign*(z+.003)) for x,y,z in path[3:]],.006,trim)
                if elite:
                    for j in range(3):
                        x=.101+j*.024
                        stud(s*x,1.329+j*.013,sign*(.168-j*.016),trim)
            if region in ('wind','dark','nameless'):
                for j in range(2 if region=='nameless' else 1):
                    s=-1 if j or region=='dark' else 1
                    path=[(-.161*s,1.094,sign*.117),(-.10*s,1.191,sign*.154),(0,1.26,sign*.178),(.08*s,1.327,sign*.159),(.164*s,1.422,sign*.107)]
                    tube(path,.019,bright if region=='wind' else ink,8)
                    tube([(x,y+.015,z+sign*.009) for x,y,z in path],.003,trim)
            if region in ('water','wood','fire','mythic'):
                for s in [-1,1]:
                    for j in range(4):
                        x=s*(.147-.005*j)
                        if region in ('fire','mythic'):stud(x,1.115+j*.044,sign*.133,trim)
                        else:tile(x,1.122+j*.045,sign*.135,.035,.063,plate if j%2 else bright,s*.2,.8 if region=='wood' else .45,sign)
            if region=='dark' and sign<0:
                for j in range(4):
                    tile(.113-j*.067,1.318,-.146,.078,.274,plate if j==0 else shadow,.22,.86-.13*j,-1)
            if region=='light':
                for i in range(12):
                    a=tau*i/12
                    spike((.06*sin(a),1.35+.06*cos(a),sign*.158),(.118*sin(a),1.35+.105*cos(a),sign*.173),.015,.01,trim,n=5)
            if region not in ('wind','light','water','dark'):
                tile(0,1.355,sign*.158,.107,.15,plate,tip=.72,front=sign)
            else:
                for s in (-1,1):
                    tube([(s*.14,1.41,sign*.13),(s*.07,1.35,sign*.164),(0,1.3,sign*.163)],.011,trim)
            N=8 if region in ['water','dark','light','mythic'] else 4
            for r,d,c in [(.068,.173,trim),(.059,.178,shadow)]:
                patch([(sin(i*tau/N)*r,1.356+cos(i*tau/N)*r,d*sign) for i in range(N)],c,sign*.002)
            emblem(0,1.356,.185*sign,.052,sign)
            if elite:
                for s in [-1,1]:
                    tube([(s*.073,1.35,.173*sign),(s*.116,1.388,.148*sign),(s*.152,1.443,.115*sign)],.007,trim)
                    tube([(s*.126,1.084,.143*sign),(s*.111,1.175,.146*sign),(s*.13,1.25,.134*sign)],.009,bright)
        if region=='ice':
            for i in range(18):
                a=i*tau/18;ball((.13*sin(a),1.455,.113*cos(a)),(.035,.027,.031),'e9faff',8,5)
        elif region=='dark':
            for i in range(3):band(1.439+i*.019,.167-.018*i,.122-.009*i,.031,shadow if i!=1 else plate)
        elif region in ('mythic','light','earth'):
            band(1.457,.144,.127,.028,plate);band(1.47,.144,.127,.008,trim)
        for side,s in [('L',1),('R',-1)]:
            label=key+'_shoulder'+side
            wide=.114+(.019 if region in ('earth','mythic') else 0)+(.011 if elite else 0)
            tiers=(2 if region in ('nameless','earth') else 3)+int(elite)
            if region=='dark' and s<0:tiers=1
            ball((s*.014,-.012,0),(wide*.95,.075,.114),shadow,14,7)
            for j in range(tiers):
                flange(.047-j*.044,wide+j*.004,.118+j*.002,.063,plate if j%2==0 else shadow,.012,teeth,-s*(.32 if region in ('light','fire','wind','mythic') else .08),24)
            if region in ('wind','wood','ice','lightning','fire','mythic','light'):
                for j in range(3 if elite else 2):
                    h={'wind':.062,'fire':.085,'ice':.121,'lightning':.103,'wood':.043,'mythic':.088,'light':.073}[region]
                    spike((s*.06,.014-j*.024,.053-j*.051),(s*(wide+.022+.014*j),h-j*.019,.081-j*.076),.028,.022,bright if j!=1 else trim,n=5)
            if region=='earth':
                for j in range(3):tile(s*(.041*j-.035),.008+j*.006,.117,.032,.068,bright if j==1 else plate)
            if region=='nameless':
                for j in range(6):tube([(s*(-.035+j*.016),-.011,.124),(s*(-.03+j*.016),-.025,.124)],.0028,trim,4)
            if elite:
                tile(0,-.015,.127,.044,.088,shadow)
                emblem(0,-.01,.142,.03)
            if region=='mythic':
                for j in range(3):
                    x=.139*s;z=(j-1)*.041
                    tube([(x,-.06,z),(x,-.101,z),(x+s*.011,-.195,z)],[.004,.006,.014],bright,6)
                    stud(x,-.109,z,trim)
        label=key+'_hip'
        for s in (-1,1):
            for j in range(2+int(elite)):
                tile(s*.073,-.034-j*.043,.091,.027,.072,shadow,s*.19,.72)
        for j in range(2+int(elite)):
            tile(0,-.036-j*.051,.122,.087,.084,plate if j%2==0 else shadow,tip=.44+.02*teeth)
        label=key+'_shin'
        for j in [0,1]:
            band(-.092-j*.121,.091,.101,.028,shadow,n=14)
        tile(0,-.151,.102,.062,.192,plate,tip=.58)
        tile(0,-.043,.11,.079,.111,shadow,tip=.52)
        if elite:emblem(0,-.043,.126,.042)
        label=key+'_wrist'
        oval([(-.239,.042,.039),(-.244,.059,.055),(-.19,.078,.076),(-.094,.083,.079),(-.025,.087,.086)],shadow,n=14)
        for j in range(3+int(elite)):
            flange(-.015-j*.052,.091-.004*j,.09-.003*j,.061,plate if j%2==0 else shadow,.01,teeth,n=16)
        band(-.232,.069,.067,.018,trim,n=16)
        tile(0,-.113,.092,.059,.152,shadow,tip=.67)
        emblem(0,-.11,.106,.041)
        if elite:
            for s in [-1,1]:
                spike((s*.057,-.17,.061),(s*.081,.019,.092),.014,.012,trim)

# Build indexed Blender meshes and export Y-up glTF. Copying the bind matrices
# keeps the skeleton's axes stable and avoids any importer bone-axis heuristics.
stats={}
for name,(v,f,col,weights) in groups.items():
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(v,[],f)
    geo.update()
    normals=[tuple(p.normal) if p.normal.length>.5 else (0,1,0) for p in geo.vertices]
    positions=[tuple(p.co) for p in geo.vertices]
    bpy.data.meshes.remove(geo)
    attr={'POSITION':asset.append(positions,'VEC3'),'NORMAL':asset.append(normals,'VEC3')}
    attr['COLOR_0']=asset.append([tuple(round(v*65535) for v in rgb)+(65535,) for rgb in col],'VEC4',5123)
    g['accessors'][-1]['normalized']=True
    if weights:
        attr['JOINTS_0']=asset.append([w[0] for w in weights],'VEC4',5121)
        attr['WEIGHTS_0']=asset.append([w[1] for w in weights],'VEC4')
    primitive=dict(attributes=attr,material=(1 if name=='Blink' else 0) if weights else 2,
                   indices=asset.append([(k,) for tri in f for k in tri],'SCALAR',5123,34963))
    item=dict(name=name,primitives=[primitive])
    if name=='Blink':
        morph=[(0,(1.639-y)*.97,0) for x,y,z in positions]
        primitive['targets']=[dict(POSITION=asset.append(morph,'VEC3'))]
        item.update(weights=[0],extras={'targetNames':['Fcl_EYE_Close']})
    n=dict(name=name,mesh=len(g['meshes']))
    if weights:n['skin']=0
    g['scenes'][0 if weights else 1]['nodes'].append(len(nodes));nodes.append(n)
    g['meshes'].append(item);stats[name]=len(f)
if not g['scenes'][1]['nodes']:g['scenes'].pop()
out=ROOT/'assets/hero-sunburst.glb'
asset.save(out)
print('Sunburst',len(stats),'meshes',sum(stats.values()),'triangles',out.stat().st_size,'bytes')

