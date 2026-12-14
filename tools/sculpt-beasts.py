"""Shared detailing and anatomical studies for the four predators. Axes are Y up, Z forward."""
T='torso'
H='head'
IVORY='#fff2dc'
GOLD='#ffc55d'
INK='#141327'

def reflected(s,path):
    return [(s*x,y,z) for x,y,z in path]

def plume(m,part,path,width,a,b,kind='fur',depth=.57,normal=(0,0,1),steps=6):
    m.sweep(part,path,[width*.5,width,width*.88,width*.42,0],[a,b],depth,kind,steps,6,normal)

def amulet(m,part,p,w,h,gem,trim=GOLD,tilt=0):
    x,y,z=p
    def ring(r,d):
        return [(x+dx*w*r,y+dy*h*r,z+w*d-tilt*dy*h*r)
                for dx,dy in [(0,1),(.86,.16),(.73,-.42),(0,-1),(-.73,-.42),(-.86,.16)]]
    prev=ring(.74,-.68)
    for size,offset,color,kind in [(1,0,INK,'fur'),(.79,.14,trim,'metal'),(.64,.15,INK,'fur'),
                                   (.34,.34,gem,'glow'),(0,.42,IVORY,'glow')]:
        edge=ring(size,offset)
        m.add(part,prev+edge,[(i,(i+1)%6,(i+1)%6+6,i+6) for i in range(6)],color,kind)
        prev=edge

def corona(m,part,p,r,light,rays,solar=False):
    x,y,z=p
    def polar(a,d,zoff=0):
        return (x+r*d*math.sin(a),y+r*d*math.cos(a),z+zoff)
    for d,width,mat in [(1,.027,'metal'),(.92,.012,'glow')]:
        m.line(part,[polar(i*math.tau/56,d) for i in range(57)],r*width,light,mat)
    for j in range(rays):
        a=j*math.tau/rays
        h=(1.43 if solar else 1.22) if j%2==0 else 1.09
        v=[polar(a,.84),polar(a-.057,1),polar(a,h),polar(a+.057,1),polar(a,1.01,.12)]
        m.add(part,v,[(i,(i+1)%4,4) for i in range(4)],GOLD,'metal',IVORY)
        m.ell(part,polar(a,1,.13),(r*.032,)*3,light,'glow',7,4)

def gaze(m,s,origin,size,iris,brow,slant=1,pupil=True):
    # Project eyelids and painted markings onto the ellipsoidal skull.
    x,y,z=origin;w,h,d=size
    def patch(shape,color,layer,kind='fur'):
        def pt(u,v):
            v+=slant*(u-.42)*.22
            return (x+s*u*w,y+v*h,z+d*math.sqrt(max(.01,1-u*u-v*v))+layer*w)
        center=[sum(c)/len(shape) for c in zip(*shape)]
        n=len(shape)
        m.add(H,[pt(*p) for p in shape]+[pt(*center)],[(i,(i+1)%n,n) for i in range(n)],color,kind)
    patch([(.16,.06),(.39,.23),(.67,.24),(.86,.32),(.69,-.06),(.41,-.156),(.23,-.09)],INK,.068)
    patch([(.235,.045),(.444,.142),(.698,.154),(.578,-.019),(.384,-.078)],iris,.11,'eyes')
    if pupil:
        patch([(.377,.133),(.474,.146),(.43,-.076)],INK,.139)
    patch([(.11,.13),(.36,.43),(.81,.42),(.563,.31),(.31,.225)],brow,.09)
    patch([(.36,-.198),(.64,-.114),(.84,.046),(.701,-.237),(.57,-.376)],brow,.066)

def predator(id):
    m=Sculpt(id)
    tiger=id=='ice';moon=id=='nameless';storm=id=='lightning';shadow=id=='dark'
    coat,mane,ruff,edge,trim,energy,eye={
        'nameless':('#424157','#fffbeb','#c2c6dc','#293155','#eeb959','#ffda74','#ffbd38'),
        'lightning':('#282455','#b691ff','#7042c0','#322054','#b3b5ff','#d566ff','#f8ffac'),
        'ice':('#d5f7ff','#fffaff','#88c2f1','#15417a','#98d7ff','#45caff','#00eaff'),
        'dark':('#231732','#442067','#8134b9','#180e2e','#c291eb','#b154ff','#63ffeb')
    }[id]
    w=1.19 if tiger else .9 if shadow else 1
    y=4.06 if tiger else 4.23 if shadow else 4.55 if storm else 4.69
    face=(0,y,2.12);size=(1.04 if tiger else .845,.817 if tiger else .771,.905)
    m.part(H,(0,y,1.81));m.mouth=(0,y-.47,3.27 if tiger else 3.53)
    m.sweep(T,[(0,2.51,-2.51),(0,2.65,-1.69),(0,2.75,-.26),(0,2.72,1.07),(0,2.82,1.83)],
            [.15,.87*w,.98*w,.81*w,.93*w,1.1*w,1.12*w,.2],[edge,coat,coat],1.04,steps=16,sides=14,normal=(0,1,0))
    m.sweep(T,[(0,2.18,.78),(0,3.04,1.08),(0,y-.49,1.43),(0,y,2.03)],
            [.66,1.1*w,1.02*w,.76,.66],[coat,ruff,mane],1,steps=12,sides=12)
    m.ell(H,face,size,mane if not shadow else coat,segments=24,rings=14)
    for s in (-1,1):
        def P(*pts):
            return reflected(s,pts)
        # Continuous shoulder, bent hock and separate foot using the combat pivots.
        for front in (True,False):
            z=1.13 if front else -1.6;x=s*(.945 if front else .86)*w
            hip=(x*.82,2.62,z);knee=(x,1.24,z-(.05 if front else .39));ankle=(x,.32,z+.32)
            top,shin,paw=leg(m,s,front,hip,knee,ankle)
            m.sweep(top,[(x*.84,3.18,z-.08),hip,(x,2,z+(.06 if front else .38)),knee],
                    [.2,.57*w,.53*w,.35*w,.248*w],[coat,coat,edge],1.03,steps=10,sides=10)
            m.sweep(shin,[knee,(x,1.01,knee[2]),(x,.63,z+.14),ankle],
                    [.25*w,.27*w,.20*w,.27*w],[edge,coat,edge],1.07,steps=7,sides=9)
            m.ell(paw,(x,.27,z+.5),(.413*w,.282,.521),coat,segments=12,rings=6)
            for k in (-1,0,1):
                px=x+k*.235*w;tz=z+.817-abs(k)*.08
                m.ell(paw,(px,.192,tz),(.175*w,.186,.276),mane if not storm else ruff,segments=9,rings=5)
                m.sweep(paw,[(px,.25,tz+.146),(px,.21,tz+.33),(px,.055,tz+.494)],
                        [.091*w,.094*w,.061*w,0],[edge,energy if shadow or storm else trim],.86,'fur',5,6,(0,1,0))
            for k in (-1,1):
                plume(m,shin,[(x,.48,z+.17),(x+.22*k,.87,z+.12),(x+k*.41,1.39,knee[2]-.17)],
                      .156,edge,trim,'metal')
            m.leaf(shin,(x,1.31,knee[2]+.295),(x,.43,z+.562),.14,trim,energy,'metal',bend=.12)
            if storm or shadow:
                m.line(shin,[(x,1.24,knee[2]+.34),(x+.05*s,.827,z+.458),(x,.54,z+.557)],.039,energy,'glow')
            if tiger:
                for i in range(2):
                    shard(m,shin,(x+s*.205,.66+i*.25,z+.15),(x+s*(.44+i*.09),1.21+i*.36,z-.15),.152,ICE,sides=5)
        # Layered chest and swept shoulder ruff instead of a flat sheet of fur.
        for k in range(5):
            angle=k*math.pi/9
            tipx=w*(.59+math.sin(angle)*1.03)
            tipy=1.89+(y-2.39)*(1-math.cos(angle))
            if storm:tipx+=.35*math.sin(angle);tipy+=.65*math.sin(angle)
            if shadow:tipy-=.37
            plume(m,T,P((.22,y-.43,1.49),(.68+.135*k,3.13+.128*k,1.92-.167*k),
                        (tipx,tipy,2.04-.375*k)),.459,mane,ruff if k%2 else mane)
        for k in range(4):
            plume(m,T,P((.38,y-.57,1.59),(.55+k*.21,3.42+k*.092,2.012-.16*k),
                        (.705+k*.29,2.48+.37*k,2.27-.22*k)),.34,ruff,mane)
        for k in range(4):
            z=.97-k*.71
            plume(m,T,P((.72*w,3.25,z),(.956*w,2.875,z-.17),(1.16*w,2.36,z-.65)),.37,coat,edge)
        gaze(m,s,face,size,eye,edge if not shadow else ruff,1.44 if storm else .87,not shadow)
        for k in range(4):
            tx=(1.43+.12*math.sin(k))*(1.17 if tiger else 1)
            plume(m,H,P((.45,y+.22-k*.145,2.41),(.96,y+.23-k*.19,2.19),
                        (tx,y+.59-.45*k+(k%2)*.11,1.48)),.304,mane,ruff if k%2 else mane)
        if tiger:
            m.ell(H,(s*.785,y+.613,1.889),(.356,.359,.217),edge,segments=12,rings=8)
            m.ell(H,(s*.794,y+.642,2.015),(.276,.24,.133),ruff,segments=10,rings=6)
            m.ell(H,(s*.29,y-.309,2.978),(.36,.253,.358),IVORY,segments=14,rings=8)
            for j in range(3):
                m.line(H,P((.457,y-.27-.055*j,3.207),(.817,y-.197-j*.094,3.037),
                           (1.12,y-.21-j*.153,2.865)),.012,IVORY,'fur')
            plume(m,H,P((.574,y-.38,3.156),(.58,y-.592,3.247),(.425,y-.993,3.269)),.121,IVORY,'#b7f7ff',depth=.93)
            for k in range(6):
                z=1.14-k*.56
                plume(m,T,P((.56,3.46,z),(.994*w,3.224,z-.197),(1.195*w,2.44,z-.15)),
                      .144,edge,'#2769a3',normal=(s,0,0))
            for k in range(4):
                shard(m,T,(s*(.67+k*.09),3.35,1.16-.64*k),
                      (s*(1.39+k*.31),4.86+.47*math.sin(k)-k*.125,.77-.81*k),.37,ICE)
                shard(m,T,(s*1.02,3.09,1.04-.64*k),(s*(1.88+k*.095),3.98,.42-.67*k),.25,ICE)
        else:
            end=(.94 if moon else 1.17,y+(1.27 if moon else 1.65),1.37)
            plume(m,H,P((.49,y+.197,1.99),(.767,y+.664,1.82),end),.362,ruff,edge,depth=.79)
            plume(m,H,P((.57,y+.45,2.115),(.777,y+.706,2.07),
                        (end[0]*.94,end[1]-.18,1.59)),.185,edge,energy)
            m.line(H,P((0,y-.51,3.489),(.299,y-.505,3.103),(.466,y-.41,2.788)),.026,INK,'fur')
            for k in range(3):
                plume(m,H,P((.59,y+.08-k*.16,2.357),(.98,y+.056-k*.156,2.32),
                            (1.364,y+.27-k*.293,1.964)),.127,edge,trim)
        if moon or storm:
            for i in range(3):
                plume(m,T,P((.793,3.439-.16*i,1.374),(1.231,3.371-.21*i,1.211),
                           (1.60+.11*i,3.683-.478*i,.368)),.261,edge,trim,'metal')
            amulet(m,T,(s*1.195,3.291,1.53),.21,.282,energy,trim)
        if shadow:
            # Black half-mask edged in amethyst. The teal eye remains exposed.
            plume(m,H,P((.121,y+.157,3.027),(.567,y+.269,2.933),
                        (1.019,y+.751,2.249)),.117,edge,trim,'metal')
            for i in range(2):
                plume(m,H,P((.51,y-.25,2.694),(.823,y-.364-i*.207,2.491),
                            (1.41,y-.869-i*.24,1.993)),.173,edge,ruff)
            m.line(H,P((1.159,y-.41,2.137),(1.202,y-1.139,2.073)),.024,trim)
            amulet(m,H,(s*1.2,y-1.127,2.073),.126,.221,eye,trim)
        if moon:
            # Gold branching antlers and pendant bells.
            antler=P((.43,y+.48,1.88),(.699,5.83,1.29),(1.49,6.41,.92),(1.85,7.01,.928),(1.63,7.767,1.01))
            m.sweep(H,antler,[.237,.197,.137,.103,0],[edge,GOLD,IVORY],.97,'metal',18,8)
            for i in (1,2,3):
                p=antler[i];dx=s*(-.54 if i==3 else .71)
                m.strand(H,[p,(p[0]+dx*.81,p[1]+.29,p[2]),(p[0]+dx,p[1]+.78,p[2]-.159)],.128,GOLD,IVORY,kind='metal',depth=.92)
            m.line(H,[(s*1.49,6.4,.93),(s*1.49,5.89,.93)],.024,GOLD)
            amulet(m,H,(s*1.49,5.766,.93),.148,.227,energy)
            part=m.part('spirit-ribbon-'+str(s),(0,3,-1.2))
            m.sweep(part,P((.6,3.6,-1.1),(2.59,3.512,-2.13),(3.343,4.72,-1.78),(3.11,5.69,-1.072),
                           (2.504,5.39,-.82)),[.061,.26,.189,.138,0],[IVORY,'#92abff',GOLD],.2,'spirit',26)
        if storm or shadow:
            # High lightning crest versus long drooping shadow streamers.
            for k in range(5):
                plume(m,T,P((.521,3.16+.147*k,1.02),(.982+.11*k,4.18,.475-.489*k),
                            (1.52+.252*k,5.7-k*.374 if storm else 3.34-k*.33,-.672-.56*k)),
                      .492,edge,ruff if k%2 else mane)
            if storm:
                part=m.part('electric-aura-'+str(s),(s*.87,3,.142))
                for k in (0,1):
                    path=P((1.02,2.12,-.39),(1.99+k*.51,2.86,-.58),(1.68+k*.53,3.14,-.65),
                           (2.86+k*.51,4.06,-.77),(2.31+k*.43,4.25,-.94),(3.41-k*.12,5.91-k*.96,-1.28))
                    bolt(m,part,path,.109-k*.035,energy)
            else:
                for j in range(3):
                    ribbon=m.part(f'spirit-ribbon-{s}-{j}',(s,3.26,-.73))
                    path=P((.85,3.19-j*.33,-.49),(1.82+j*.28,3.439-j*.46,-1.36),
                           (2.43+j*.46,4.58-j*.39,-2.17),(2.286+j*.36,5.604-j*.35,-2.01),
                           (1.939+j*.431,6.21-j*.51,-1.367))
                    m.sweep(ribbon,path,[.08,.36,.479,.216,0],[edge,ruff,'#ec9aff'],.25,'spirit',18)
                    plume(m,ribbon,path,.117,ruff,'#e69bff','glow',.4,steps=14)
    if tiger:
        m.ell(H,(0,y-.519,2.862),(.607,.334,.442),INK)
        m.ell(H,(0,y-.731,2.817),(.548,.194,.419),mane)
        m.ell(H,(0,y-.167,3.239),(.262,.152,.143),edge,segments=12,rings=7)
        for s in (-1,1):
            for j in range(3):
                plume(m,H,reflected(s,[(.073,y+.604-j*.108,2.757+j*.065),
                            (.389,y+.674-j*.119,2.558+j*.13),(.728,y+.608-j*.106,2.276+j*.086)]),
                      .087,edge,edge)
        plume(m,H,[(0,y+.779,2.282),(0,y+.623,2.748),(0,y+.171,3.035)],.163,edge,edge)
    else:
        m.sweep(H,[(0,y-.134,2.45),(0,y-.217,2.85),(0,y-.334,3.316),(0,y-.309,3.511)],
                [.58,.48,.387,.274,.17],[mane,mane,ruff],.69,steps=10,sides=12,normal=(0,1,0))
        m.ell(H,(0,y-.535,3.022),(.352,.15,.477),mane,segments=14,rings=7)
        m.ell(H,(0,y-.317,3.493),(.207,.143,.162),INK,segments=12,rings=7)
        amulet(m,H,(0,y+.481,2.89),.172,.29,energy,trim,.653)
    plume(m,T,[(0,y-.69,1.839),(0,2.98,2.167),(0,1.41,2.112)],.72,ruff,mane)
    amulet(m,T,(0,2.826 if tiger else 3.074,2.598),.492,.625,energy,trim)
    if storm:
        for s in (-1,1):
            bolt(m,T,reflected(s,[(.153,3.528,2.61),(.778,3.791,2.287),(.62,3.31,2.322),
                                  (1.091,3.533,2.131),(.553,2.596,2.288)]),.077,eye)
    if moon:corona(m,m.part('halo',(0,4.8,-1.49)),(0,4.8,-1.49),2.45,energy,16)
    tail=m.part('tail-0',(0,2.57,-1.96))
    if tiger:
        path=[(0,2.57,-1.96),(1.18,1.884,-3.15),(2.68,2.153,-3.608),(3.103,3.35,-3.27),(2.593,4.071,-2.767)]
        m.sweep(tail,path,[.273,.222,.198,.177,.21,.08],[coat,IVORY,edge],1,steps=26,sides=10)
        for j in range(6):
            t=.237+.124*j
            m.sweep(tail,[curve(path,t+d) for d in (0,.026,.05)],[.207,.244,.199],[edge,edge],1,steps=3,sides=10)
    else:
        path=[(0,2.51,-1.93),(1.11,2.13,-3.169),(2.314,2.38,-3.592),
              (2.9,3.713,-3.45),(2.39,4.627,-2.883),(1.714,5.291,-2.59)]
        m.sweep(tail,path,[.227,.409,.68,.664,.298,0],[coat,ruff,mane],.86,steps=26,sides=10)
        for k in range(5):
            p=curve(path,.235+k*.116)
            plume(m,tail,[p,(p.x+.452,p.y+.28,p.z+.18),(p.x+.327,p.y+1.081,p.z-.372)],.307,ruff,energy if storm else mane)
    return m

ICE=('#3cd8ff','#0c509d','#befbff','#378dda','#7ce5fa')

def bolt(m,part,path,w,color):
    for layer,size,shade in [(0,w,color),(.03,w*.34,IVORY)]:
        v=[]
        for k,(x,y,z) in enumerate(path):
            r=size*(.02 if k in (0,len(path)-1) else 1.26)
            v.extend([(x-r,y,z+layer),(x+r,y,z+layer)])
        m.add(part,v,[(i,i+1,i+3,i+2) for i in range(0,len(v)-2,2)],shade,'glow')
