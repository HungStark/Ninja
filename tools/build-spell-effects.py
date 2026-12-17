"""Build Cửu Ấn's cast sculptures in a fresh Blender scene, in game coordinates (+Y up, +Z forward)."""
import bpy, math, json, struct, base64
from math import sin,cos,pi,tau,sqrt
from pathlib import Path
from mathutils import Vector

OUT=Path(__file__).resolve().parents[1]/'assets'
# Dark, body, accent, incandescent core. All four are baked into the point colors.
PALETTE={
'fire':'981327 f23e0c ff9510 fff7ad',
'water':'063a97 008ce6 28e4ff e7ffff',
'lightning':'3f1895 844cff de91ff ffffff',
'wind':'005457 05b98b 65ffd5 f1fff0',
'earth':'4b2232 9e4b22 fda328 fff1a1',
'wood':'124532 43a33e b6f046 ffffbd',
'ice':'123da5 3e94ff 84eeff f3ffff',
'light':'b95816 ffad1c fff48b ffffff',
'dark':'230e46 6927ba ca5aff 7cffe6',
'nameless':'373452 927044 f3ce78 fffff0'}
ARCS=json.loads((OUT.parent/'src/guardian-arsenal.json').read_text(encoding='utf8'))
V=Vector
def rgb(s):
    return tuple(int(s[i:i+2],16) for i in (0,2,4))
def mix(a,b,t):
    return tuple(round(x+(y-x)*t) for x,y in zip(a,b))
def packed(values,fmt):
    return base64.b64encode(struct.pack('<'+str(len(values))+fmt,*values)).decode()
def polar(a,r,h=0):
    return V((sin(a)*r,h,cos(a)*r))

class Art:
    def __init__(self,element):
        self.p=[];self.c=[];self.i=[];self.fx=[];self.element=element
        self.palette=list(map(rgb,PALETTE[element].split()))
    def color(self,c):
        return self.palette[c] if isinstance(c,int) else rgb(c)
    def tube(self,path,r,col=(1,3),sides=5,flat=1,mode=0,phase=0,axis=None):
        # Transport a perpendicular vector from ring to ring so curved ribbons cannot flip.
        path=list(map(V,path));n=len(path);base=len(self.p);u=None
        for j,p in enumerate(path):
            t=j/(n-1);d=(path[min(n-1,j+1)]-path[max(0,j-1)]).normalized()
            if axis is not None:u=d.cross(V(axis))
            if u is None or u.length<.001:u=d.orthogonal()
            u=(u-d*d.dot(u)).normalized()
            if u.length<.001:u=d.orthogonal().normalized()
            v=d.cross(u)
            w=max(.002,r(t) if callable(r) else r)
            f=t*(len(col)-1);k=min(int(f),len(col)-2)
            c=mix(self.color(col[k]),self.color(col[k+1]),f-k)
            for l in range(sides):
                a=tau*l/sides
                self.p.append(tuple(p+w*(cos(a)*u+sin(a)*flat*v)))
                self.c.append(c);self.fx.append((round(255*t),mode,round(255*(phase%1))))
                if j:
                    b=base+j*sides+l;q=base+j*sides+(l+1)%sides
                    self.i.extend([b-sides,q-sides,q,b-sides,q,b])
        for j in range(1,sides-1):
            last=base+(n-1)*sides
            self.i.extend([base,base+j+1,base+j,last,last+j,last+j+1])
    def petal(self,p,q,w,col=(1,3),bend=(0,0,0),mode=1,flat=.39,phase=0,facets=5):
        a,b=V(p),V(q)
        self.tube([a.lerp(b,i/5)+V(bend)*sin(i*pi/5) for i in range(6)],
                  lambda t:w*(sin(t*pi)**.76)*(1.32-.69*t),col,facets,flat,mode,phase)
    def gem(self,p,q,w,col=(0,1,2,3),mode=0,sides=5):
        a,b=V(p),V(q)
        self.tube([a,a.lerp(b,.22),a.lerp(b,.72),b],lambda t:w*(.28 if t==0 else 0 if t==1 else 1 if t<.5 else .74),col,sides,.87,mode)
    def orb(self,p,r,col=(0,1,2,3),mode=0):
        self.tube([V(p)+V((0,-r*cos(i*pi/8),0)) for i in range(9)],
                  lambda t:r*sin(t*pi),col,12,1,mode)
    def arc(self,r,h,w,start=0,length=tau,tilt=0,col=(1,2,3),mode=1,dy=0,offset=(0,0,0)):
        n=max(7,round(abs(length)*4.8))
        def pt(t):
            x,y,z=polar(start+t*length,r)
            return V((x,h+sin(tilt)*z+dy*t,cos(tilt)*z))+V(offset)
        self.tube([pt(i/n) for i in range(n+1)],lambda t:w*(1 if abs(length-tau)<.001 and dy==0 else sin(t*pi)**.66),
                  col,4,.48,mode,start/tau,(0,cos(tilt),-sin(tilt)))
    def flash(self,a,b,w,offset=.17,phase=0):
        p,q=V(a),V(b);d=q-p
        axis=d.orthogonal().normalized()
        side=axis.cross(d.normalized())
        pts=[p.lerp(q,i/8)+(axis*cos(4*i+phase)+side*sin(1.6*i))*offset*sin(i*pi/8) for i in range(9)]
        self.tube(pts,lambda t:w*(.16+sin(t*pi)),(1,3,2,3),4,.79,3,phase)
        self.tube([pts[3],pts[3]+d*.12+side*.24,pts[4]+side*.19,pts[5]+side*.38],
                  lambda t:.58*w*(1-t),(2,3),4,1,3,phase)
    def crown(self,n,r=1,h=1,kind='burst'):
        for j in range(n):
            a=tau*j/n;rise=h*(.67+.33*cos(2.4*j)**2)
            p=polar(a,r*.42,.025);q=polar(a+.19,r*.93,rise)
            if kind=='spikes':self.gem(p,q,.164*r,(0,1,2,3),1)
            elif kind=='storm':self.flash(p,q,.049,.126,j*.33)
            elif kind=='lotus':
                self.petal(p*.13,polar(a,r,rise*.48),.306*r,(1,'e84a89','ffbbcc'),polar(a,.11,-.082),1,.26,j/n)
            else:self.petal(p,q,.162*r,(0,1,2,3),polar(a+.92,.247*r,.012),1,.55,j/n)
        self.arc(r*.79,.048,.057,0,tau,0,(1,2,3,2,1))
    def wake(self,n,r=1,length=2):
        for j in range(n):
            a=tau*j/n
            def pt(t):
                b=a+t*1.89;d=r*(.37+.56*sin(pi*t))*(1-.28*t)
                return (sin(b)*d,cos(b)*d,.56*r-length*t)
            self.tube([pt(i/10) for i in range(11)],lambda t:r*.175*sin(t*pi)**.62,
                      (3,2,1,0),5,.49,2,j/n,(0,0,1))
    def star(self,r,n,offset=(0,0,0),angle=0,mode=1):
        # Front-facing cut metal sun or ice rosette.
        for j in range(n):
            a=tau*j/n+angle
            def pt(l,turn=0):
                return V(offset)+V((sin(a+turn)*r*l,cos(a+turn)*r*l,0))
            self.gem(pt(.12),pt(1 if j%2==0 or n==6 else .76),r*.078,(1,3,2,3),mode,4)
            if n==6:
                for s in (-1,1):self.gem(pt(.49),pt(.786,s*.254),r*.051,(2,3),mode,4)
    def crest(self,n,r=1):
        self.arc(.83*r,0,.038,0,tau,pi/2,(1,2,3,2,1))
        self.arc(.735*r,0,.021,0,tau,pi/2,(2,3,2))
        for j in range(n):
            a=tau*j/n
            self.gem((.64*r*sin(a),.64*r*cos(a),0),(r*sin(a),r*cos(a),0),r*.069,(1,3,2),1,4)
    def blades(self,n,r=1):
        for j in range(n):
            self.arc(r*(1-.117*j),.07*j,.141-.013*j,j*1.86,pi*1.434,.44*cos(j*2),(0,1,3,2),1,.4)
    def export(self):
        assert self.p and len(self.p)<65536 and len(self.i)%3==0
        return {'v':packed([x for p,c,f in zip(self.p,self.c,self.fx) for x in
                  (*[round(a*4096) for a in p],*[c[i]+256*f[i]-32768 for i in range(3)])],'h'),
                'i':packed(self.i,'H')}

def sculpt(m,kind,n=5):
    if kind in ('ember','meteor','bubble','seed','snow','sphere','sun','prison'):
        radius=.73 if kind in ('meteor','snow') else .54
        m.orb((0,0,0),radius,(0,1,2,3))
        if kind in ('meteor','snow'):
            for j in range(12):
                p=polar(j*2.4,.601*cos(j*.243),.601*sin(j*.243))
                m.gem(p*.738,p*1.421,.231,(0,1,0 if kind=='meteor' else 3))
            m.wake(5,1,2.99)
            if kind=='snow':m.star(.731,6,(0,0,.711))
        elif kind in ('bubble','prison','sphere','sun'):
            for j in range(3):m.arc(.71+j*.089,0,.043,j*2,tau,pi*.28+j*.47,(1,2,3,2,1))
            if kind=='sun':m.star(1.215,14)
            if kind=='prison':m.wake(4,.824,1.976)
            if kind=='bubble':
                for j in range(5):m.orb(polar(j*2.4,.86,.438*sin(j)),.052+j*.011,(1,2,3),1)
        else:m.wake(n,.927,2.205)
    elif kind=='dragon':
        # A curling mane, two branching antlers and luminous whiskers.
        for s in (-1,1):
            for j in range(5):
                m.petal((s*.22,.16-j*.069,.603),(s*(.68+j*.079),.978-.32*j,-1.323),
                        .246,(3,2,1,0),(s*.221,.186,-.311),2,.52,j/5)
            m.flash((s*.253,.41,.294),(s*.74,1.253,-.33),.079,.076)
            m.tube([(s*.18,.05,.911),(s*.744,-.084,1.246),(s*1.12,.16,.63),(s*1.3,.354,.114)],.038,(3,2,1),5,1,2)
        m.wake(4,.812,2.572)
    elif kind in ('firewall','wall','mirror'):
        for i in range(-4,5):
            x=i*.217
            if kind=='firewall':
                m.petal((x,-.66,0),(x+.11,.625+.22*cos(i*2.31),0),.189,(0,1,2,3),(.128,.068,.066),1,.49,i/9)
            elif kind=='wall':
                m.gem((x,-.754,0),(x,.689+.15*cos(i*2.64),0),.152,(0,1,0,2))
                m.flash((x,-.482,.137),(x,.47,.131),.017,.055)
        if kind=='mirror':
            m.crest(n)
            for j in range(4):m.arc(.947,0,.09,j*pi*.5,1.389,pi/2)
    elif kind=='ship':
        # Twin foaming wakes and a gold prow run along the existing hull.
        for s in (-1,1):
            for j in range(3):
                m.petal((s*.169,0,1.061),(s*(.822+.13*j),.122*j,-1.59+.311*j),
                        .139,(3,2,1,3),(s*.24,.109+j*.12,0),2,.59,j*.32)
                m.petal((s*.04,.166,1.042),(s*(.17+.09*j),.71-j*.117,.613),.083,
                        ('98612c','ffc950','fffee8'),(0,.14,.012),1)
    elif kind in ('wave','foam'):
        for i in range(n):
            x=(i/(n-1)-.5)*1.771
            m.tube([(x,-.49,-.215),(x,.129,-.333),(x,.51+.119*sin(i),-.168),
                    (x+.093,.683,.224),(x+.156,.532,.536),(x+.243,.398,.592)],
                   lambda t:1.35/n*(1-.78*t),(0,1,2,3,3),5,.693,1,i/n)
            m.gem((x,.436,.481),(x+.121,.832,.68),.047,(2,3),1)
    elif kind in ('fork','storm','cage','thorns','spray','lotus','eruption'):
        m.crown(n,1,1.72 if kind in ('storm','cage') else 1.218,
                {'thorns':'spikes','storm':'storm','fork':'storm','lotus':'lotus'}.get(kind,'burst'))
        if kind=='cage':
            for j in range(3):m.arc(.908,.23+j*.57,.063,j*2,tau,0,(1,2,3,2,1))
        if kind=='fork':m.flash((0,.082,0),(0,2.556,.1),.083,.248)
    elif kind=='spear':
        m.gem((0,0,-1.42),(0,0,1.203),.27,(0,1,3,2))
        for i in range(3):m.flash(polar(i*2,.28,-.127)+(V((0,0,-1.189))),(0,0,.891),.065,.28,i*.27)
    elif kind=='bird':
        for s in (-1,1):
            for j in range(5):
                m.petal((.166*s,.09,.476),((1.572-.166*j)*s,.254-j*.076,-.43-.199*j),
                        .156,(3,2,1,2),(s*.31,.135,0),2,.418,j/5)
            m.flash((s*.22,0,.446),(s*1.312,.035,-1.115),.057,.127)
        m.wake(3,.419,2.72)
    elif kind in ('cut','claws','talon','bite'):
        for j in range(n):
            a=j-(n-1)*.5
            if kind=='bite':
                for sign in (-1,1):
                    m.petal((a*.399,sign*.694,-.183),(a*.319,sign*.068,.237),.157,
                            (0,1,3),(0,0,.159),1,.83)
            else:
                m.tube([((t-.5)*2.272,(.592*sin(pi*t)-.217)+a*.29,(t-.5)*a*.15) for t in [i/12 for i in range(13)]],
                       lambda t:.144*sin(t*pi)**.81,(0,2,3,2,1),5,.464,1,j/n,(0,0,1))
    elif kind in ('vortex','ward','fog','blizzard','weather','garden','field','dome'):
        for j in range(n):
            a=j*tau/n
            def helix(t):
                r={'dome':cos(t*pi*.5),'vortex':.16+.859*t,'ward':.93-.19*cos(t*tau)}.get(kind,.84+.16*sin(t*pi))
                h={'dome':sin(t*pi*.5),'garden':.322*t,'field':.216*t,'fog':.54*t,'blizzard':1.41*t}.get(kind,1.67*t)
                return polar(a+t*(3.33 if kind=='dome' else 6.259),r,h)
            m.tube([helix(i/18) for i in range(19)],lambda t:.088*sin(t*pi)**.7,(0,1,2,3),4,.375,1,j/n)
            if kind in ('blizzard','weather','fog'):
                p=helix(.25+.129*j)
                if kind=='weather' and m.element=='ice':m.star(.17,6,p)
                else:m.gem(p,p+V((.18,.129,0)),.086,(1,3),1)
            if kind=='garden':
                for k in range(3):
                    p=helix(.25+k*.281)
                    m.petal(p,p+polar(a+k,.292,.286),.108,(1,2,3),mode=1)
        m.arc(.981,.034,.031)
    elif kind in ('feather','spirit','leaf'):
        for s in (-1,1):
            for j in range(n):
                z=.67-j*1.36/n
                m.petal((0,0,z),(s*(.129+.351*sin((j+1)*pi/(n+1))),.178,z-.574),
                        .138,(0,1,2,3),(s*.133,.021,0),2,.416,j/n)
        m.gem((0,0,-1.067),(0,0,1.113),.067,(1,3,2))
        if kind=='spirit':m.orb((0,.136,.15),.277,(1,3,2));m.wake(3,.65,1.973)
    elif kind in ('quake','fault','tracks'):
        for j in range(n):
            a=tau*j/n
            pts=[polar(a+.085*sin(k*4.32+j),.109+.145*k,.04+.013*k) for k in range(7)]
            m.tube(pts,lambda t:.042*(1-.9*t),(3,2,1),4,.65,1,j/n)
            m.gem(pts[4],pts[5]+V((0,.22+.296*cos(j*2.38)**2,0)),.16,(0,1,0,2),1)
    elif kind in ('gravity','orbit','constellation'):
        for j in range(n):
            a=tau*j/n
            m.arc(.91,0,.05,a,4.014,j*.973)
            p=polar(a,.89,.42*cos(j))
            m.gem(p,p+polar(a,.15,.222),.122,(0,1,2,3),1)
        if kind=='gravity':m.orb((0,0,0),.51,(0,1,0))
    elif kind in ('ray','rainbow','pillar'):
        colors=['ff3b45','ff8d22','ffeb41','36ef63','2edbff','5866ff','ee61ff']
        for j in range(n):
            c=colors[j] if kind=='rainbow' else (2 if j%2 else 3)
            def pt(t):
                a=j*tau/n+t*4.3;r=.539+.186*sin(t*pi)
                return (sin(a)*r,cos(a)*r,t-.5)
            m.tube([pt(i/16) for i in range(17)],lambda t:.134*sin(t*pi)**.5,(c,c,3,c),4,.52,2,j/n)
        for z in (-.462,.462):m.arc(.846,0,.063,0,tau,pi/2,(2,3,2),1,0,(0,0,z))
    elif kind=='sword':
        m.gem((0,-.964,0),(0,.862,0),.194,(3,2,3,1),1)
        for s in (-1,1):
            m.petal((0,.481,0),(.512*s,.737,0),.119,(1,2,3),(0,-.131,0))
        m.gem((0,.55,0),(0,1.16,0),.099,(0,2,1))
    elif kind in ('shadow','dive','veil','thornbind','vine','bamboo','armor'):
        for j in range(n):
            a=tau*j/n
            if kind=='bamboo':
                q=polar(a,.653,1.612+.284*sin(j*3.72))
                m.gem(polar(a,.462),q,.094,(0,1,2,3))
                for s in (-1,1):m.petal(q*.61,q*.76+polar(a+s,.282),.085,(1,2))
            elif kind=='armor':
                m.petal(polar(a,.344,.12),polar(a,.643,1.581+.15*cos(j)),.314,
                        ('532416','b86025','ffac42','c1ff83'),polar(a,.531),1,.49,j/n)
            else:
                twist=2.53 if kind in ('vine','thornbind') else 1.427
                path=[polar(a+t*twist,.818-.31*t+.159*sin(t*tau+j),t*(1.77 if kind!='dive' else .559))
                      for t in [k/12 for k in range(13)]]
                m.tube(path,lambda t:.138*(1-t**2),(0,1,2,3),5,.465,1,j/n)
                if kind in ('vine','thornbind'):
                    for k in (3,7):m.petal(path[k],path[k]+polar(a+k,.34,.292),.105,(1,2,3))
        if kind in ('shadow','dive','veil'):m.arc(.983,.027,.071)
    elif kind in ('gate','sigil','flake','sunburst'):
        if kind=='flake':m.star(.986,6)
        elif kind=='sunburst':m.star(1.18,n)
        m.crest(n,.921 if kind=='flake' else 1)
        if kind=='gate':
            for s in (-1,1):m.petal((s*.12,0,0),(s*1.638,.898,.096),.177,(1,3,2),(0,-.316,.083))
    elif kind=='spin':m.blades(n)
    else:raise ValueError(kind)

# Each entry names the actual gameplay ID, silhouette and number of strokes.
SEALS={
'fire':'volley:ember:5 lance:dragon meteor:meteor barrier:eruption:11 reflect:firewall',
'water':'lance:prison volley:ship tsunami:wave:13 barrier:bubble reflect:mirror:8',
'lightning':'lance:spear volley:bird thunder:fork:6 barrier:storm:9 reflect:field:5',
'wind':'orb:cut:1 volley:vortex:4 lance:claws:4 barrier:ward:3 reflect:spirit:6',
'earth':'orb:thorns:6 lance:thorns:12 volley:quake:13 barrier:wall reflect:gravity:5',
'light':'orb:ray:4 barrier:rainbow:7 lance:dome:6 reflect:mirror:12 volley:gate:16',
'dark':'orb:shadow:5 lance:talon:3 volley:thornbind:6 domain:veil:9 reflect:dive:5',
'wood':'orb:lotus:9 lance:vine:4 volley:bamboo:7 barrier:armor:8 reflect:garden:6',
'ice':'orb:snow lance:flake:6 volley:fog:4 barrier:blizzard:6 reflect:weather:5'}
BOSSES={
'fire':'tail:cut:2 step:tracks:5 orbit:orbit:4 firewalls:firewall doubles:shadow:4 spiral:ember:3 absorb:sphere tail-rage:spin:4 suns:sun',
'water':'claws:claws:3 roaming-vortex:vortex:5 wave:foam:11 tail:cut:1 prison:prison submerge:spray:8 absorb:ray:5 sky-ocean:weather:5',
'lightning':'bite:bite:4 flash:spear claws:claws:3 swap:fork:3 plunge:storm:7 counter:sigil:6 hunt:talon:2 net:field:7 zigzag:fork:5 incarnate:storm:12',
'wind':'wing:cut:2 grab:talon:3 fan:feather:5 turn:spin:2 eye:vortex:3 eight:spin:4 triple:claws:3 tempest:blizzard:7',
'earth':'stomp:quake:7 headbutt:thorns:4 spin:spin:3 rockfall:meteor fissure:fault:5 fortify:armor:7 collapse:quake:15 labyrinth:thorns:10',
'light':'double:cut:2 fan:feather:6 hunt:sunburst:8 reflect:mirror:10 recall:constellation:4 spin:spin:4 array:gate:8 pierce:spear greatsword:sword',
'dark':'bite:bite:4 step:dive:4 illusions:shadow:6 claws:claws:3 swap:orbit:3 replay:cut:2 stalk:thornbind:4 counter:mirror:6 night:veil:11',
'wood':'charge:thorns:5 chase-vines:vine:3 bloom:lotus:7 transfer:orbit:4 trunk:thornbind:6 leaves:leaf:4 awaken:garden:5 sacrifice:eruption:8 worldtree:vine:9',
'ice':'swipes:claws:2 bite:bite:4 pounce:tracks:6 slide:cut:1 groundspikes:thorns:5 mirrors:mirror:6 roar:flake:6 shatter:thorns:9 rampage:claws:4 everwinter:weather:7',
'nameless':'slam:quake:9 columns:thorns:4 breath:ray:5 armor:dome:6 lanes:fault:6'}
PREFIX=dict(zip(BOSSES,'fox dragon wolf eagle turtle gold shadow stag tiger nameless'.split()))

def details(m,name):
    # Larger spells keep a recognisable profile even when seen head-on.
    if name=='fire-meteor':
        for i in range(11):
            a=tau*i/11
            base=V((.49*sin(a),.49*cos(a),.47))
            tip=V((1.034*sin(a),1.034*cos(a),-.37))
            m.gem(base,tip,.237,('ffad2d','5f1f23','331426','ff550f'),1)
            m.petal(tip,tip+V((.12*sin(a),.12*cos(a),-1.19-.35*sin(i*3.7))),.137,(3,2,1,0),mode=2)
        m.arc(.62,0,.046,0,tau,pi/2,(1,3,1,2),1,0,(0,0,.625))
    elif name in ('lightning-reflect','wolf-net'):
        for i in range(6):
            a=tau*i/6
            m.flash(polar(a,.93,.07),polar(a+tau/6,.93,.58),.036,.067,a)
            m.gem(polar(a,.93,.01),polar(a,.93,.61),.074,(1,3,2))
    elif name=='dark-domain':
        for j in range(6):
            a=tau*j/6
            m.arc(.83,.081,.064,a,.881,0,(1,3,2),1)
            m.gem(polar(a,.89),polar(a,1,1.316),.103,(0,1,2,0),1)
    elif name=='earth-lance':
        for i in range(5):
            a=tau*i/5
            m.gem(polar(a,.119),polar(a,.339,1.793-.426*sin(i)**2),.156,(0,1,2,3),1)
    elif name=='ice-barrier':
        for j in range(12):
            a=tau*j/12
            p=polar(a,.91,.22+.34*sin(a)**2)
            m.gem(p,p+polar(a+.39,.374,1.028+.28*sin(a*5)),.113,(1,2,3),1)
    elif name=='ice-volley':
        for j in range(17):
            a=j*2.41
            p=polar(a,.79,.36+.281*sin(j))
            m.petal(p,polar(a+1.06,1,.71+.491*cos(j)),.096,(1,2,3),polar(a,.26,.212),2,.29,j/17)
    elif name=='ice-reflect':
        m.star(.526,6,(0,.87,.145))
    elif name=='wolf-incarnate':
        m.star(.66,8,(0,.96,0))
        for sign in [-1,1]:m.flash((0,.85,0),(sign*1.321,1.741,0),.078,.2)
    elif name=='eagle-eight':
        for i in range(8):
            a=i*pi/4
            m.petal(polar(a,.489,.08),polar(a+.64,1.207,.231),.125,(1,2,3),polar(a,.185),2)
    elif name in ('fox-tail','dragon-tail','tiger-slide'):
        for i in range(7):
            p=V((.298*i-.94,.467*sin(i*pi/6)-.41,-.01))
            m.petal(p,p+V((-.19+i*.051,-.53-.21*cos(i*3),-.17)),.103,(3,2,1,0),(.09,0,0),2)
    elif name in ('shadow-bite','wolf-bite','tiger-bite'):
        for s in (-1,1):
            length={'shadow-bite':.66,'tiger-bite':.93,'wolf-bite':.42}[name]
            m.petal((s*.746,.739,-.06),(s*.639,-length,.347),.152,(0,2,3),(s*.086,.025,.29),1,.87)

def build():
    scene=bpy.data.scenes.new('Cửu Ấn · Kỹ năng')
    data={};counts=[]
    mat=bpy.data.materials.new('Pháp thuật · màu đỉnh')
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    shader=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Color'
    for key in ['Base Color','Emission Color']:mat.node_tree.links.new(attr.outputs['Color'],shader.inputs[key])
    shader.inputs['Emission Strength'].default_value=.48
    for row,(el,skills) in enumerate(BOSSES.items()):
        collection=bpy.data.collections.new('VFX '+el);scene.collection.children.link(collection)
        entries=[(el,s) for s in SEALS.get(el,'').split()]+[(PREFIX[el],s) for s in skills.split()]
        for j,(base,s) in enumerate(entries):
            suffix,kind,*size=s.split(':');name=base+'-'+suffix
            m=Art(el);sculpt(m,kind,int(size[0]) if size else 5);details(m,name)
            data[name]={'kind':kind,'element':el,**m.export()}
            mesh=bpy.data.meshes.new(name)
            mesh.from_pydata([(x,-z,y) for x,y,z in m.p],[],[m.i[k:k+3] for k in range(0,len(m.i),3)])
            mesh.update()
            color=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
            for k,c in enumerate(m.c):color.data[k].color_srgb=(*[x/255 for x in c],1)
            mesh.materials.append(mat)
            obj=bpy.data.objects.new(name,mesh);collection.objects.link(obj)
            obj.location=((j%5-2)*4,row*20,(1-j//5)*4)
            obj['kind']=kind;obj['element']=el
            counts.append(len(m.i)//3)
        cam=bpy.data.cameras.new(el+' view');cam.type='ORTHO';cam.ortho_scale=23
        cam.passepartout_alpha=1;cam.clip_start=16;cam.clip_end=32
        camera=bpy.data.objects.new(el+' view',cam);collection.objects.link(camera)
        camera.location=(0,row*20-22,10);camera.rotation_euler=V((0,22,-10)).to_track_quat('-Z','Y').to_euler()
        scene.timeline_markers.new(el,frame=1+row*30).camera=camera
        if row==0:scene.camera=camera
    expected={skill['type'] for group in ARCS.values() for skill in group['skills']}
    assert not expected-data.keys(),expected-data.keys()
    assert len(data)==45+len(expected)+5
    scene.render.resolution_x=1600;scene.render.resolution_y=1080
    scene.frame_end=300;scene.frame_set(1)
    scene.world=bpy.data.worlds.new('Cửu Ấn · Indigo')
    scene.world.color=(.009,.014,.032)
    bpy.data.libraries.write(str(OUT/'spell-effects.blend'),{scene},fake_user=True,compress=True)
    (OUT/'spell-effects.json').write_text(json.dumps(data,separators=(',',':')),encoding='utf8')
    print('Blender',len(data),'artworks, max',max(counts),'triangles, total',sum(counts))
    return scene

if __name__=='__main__':
    build()
