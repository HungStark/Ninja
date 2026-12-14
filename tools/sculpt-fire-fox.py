"""Cửu Viêm Hồ. Loaded by build-reference-guardians.py in the shared Y-up workspace."""

def fire_fox():
    m=Sculpt('fire')
    ivory='#fff4df';cream='#ffdfbd';rose='#b87069';red='#d32b21'
    wine='#680e24';ink='#271729';gold='#ffaf37';hot='#fff4ae'
    torso='torso'
    head=m.part('head',(0,4.24,1.91))
    m.mouth=[0,3.94,3.42]

    sweep=m.sweep
    def lock(part,path,w,a=cream,b=ivory,kind='fur',depth=.68):
        sweep(part,path,[w*.46,w,w*.76,w*.34,0],[a,b],depth,kind,6,6)

    # Nine independent plumes. Vary the reach, curl and depth of each pair.
    # The lower pair wraps forwards, framing the paws in three-quarter view.
    for k in range(-4,5):
        j=abs(k);sign=-1 if k<0 else 1
        part=m.part('tail-'+str(k+4),(0,2.62,-1.8))
        angle=[0,.388,.796,1.198,1.649][j]
        reach=[6.38,6.08,5.86,5.43,5.14][j]
        bend=[.44,.42,.48,.56,.84][j]
        def plume(r,d,z):
            return (sign*(math.sin(angle)*r+math.cos(angle)*d),
                    2.62+math.cos(angle)*r-math.sin(angle)*d,z)
        def point(t,offset=0,front=0):
            d=bend*math.sin(t*math.tau*1.18-.95)*t**.64
            z=-1.8-1.85*math.sin(t*math.pi*.91)+[0,.4,1.06,1.91,3.45][j]*t**1.5
            return plume(t*reach,d+offset,z+front)
        width=[.18,.25,.38,.53,.66,.74,.73,.64,.43,.21,0]
        path=[point(q/10) for q in range(11)]
        sweep(part,path,width,[wine,'#9b1228','#eb3220','#ff661a','#ffa523','#fff4ac'],.73,steps=20,sides=12)
        # Trailing tongues detach from the outer contour near the hot tip.
        for hand,start,end,flare in [(-1,.36,.74,.85),(1,.46,.865,.86),(-1,.62,.937,.59)]:
            path=[point(start,hand*.21),point(start+(end-start)*.42,hand*.56,.08),
                  point(start+(end-start)*.76,hand*flare,.03),point(end,hand*(flare-.09),-.04)]
            lock(part,path,.24,'#e93514' if start<.6 else '#ff7b13','#ffdc51',depth=.95)
        # The inner flame and forked gold streaks sit on the curved surface.
        for face in [1,-1]:
            path=[point(t,d,face*f) for t,d,f in [
                (.28,-.08,.22),(.46,.04,.50),(.58,.16,.49),(.71,.06,.43),
                (.8,-.12,.284),(.91,.02,.14),(1,0,0)]]
            sweep(part,path,[.01,.091,.275,.286,.22,.1,0],['#ff5711','#ffab16',hot],.45,'glow',12,8)
            for side in [-1,1]:
                lock(part,[point(.48,0,face*.45),point(.65,side*.41,face*.39),
                           point(.76,side*.43,face*.24),point(.85,side*.32,face*.09)],
                     .134,'#ff7714','#fff08b','glow')
            # White-hot core over a vermilion outer tongue.
            lock(part,[point(.55,.14,face*.525),point(.682,.089,face*.569),
                       point(.793,-.108,face*.407),point(.91,0,face*.167)],
                 .109,'#ffbf23','#ffffec','eyes',.48)

    # Barrel chest, tucked waist, haunches, sloped neck and flaring ruff.
    sweep(torso,[(0,2.5,-2.36),(0,2.68,-1.6),(0,2.8,-.33),(0,2.65,1),(0,2.85,1.87)],
          [.12,.9,.99,.8,.87,1.12,1.13,.56,.08],[wine,red,wine],1.02,steps=16,sides=16,normal=(0,1,0))
    sweep(torso,[(0,2.31,.7),(0,3.05,1.06),(0,3.84,1.48),(0,4.37,1.97)],
          [.7,1.16,1.06,.74,.57],[rose,ivory,cream],.98,steps=10,sides=12)
    def mirror(points):
        return [(s*x,y,z) for x,y,z in points]

    for s in (-1,1):
        for i in range(4):
            z=1.1-.68*i
            lock(torso,mirror([(.73,3.1,z),(.94,2.8,z-.28),(1.04,2.45,z-.68)]),.38,red,wine)
        for i,(x,y,z) in enumerate([(1.64,4.05,.26),(1.78,3.49,.53),(1.63,2.95,.84),
                                   (1.44,2.46,1.18),(1.09,2.02,1.58),(.57,1.76,1.89)]):
            lock(torso,mirror([(.27,3.99,1.65),(.65+x*.24,3.59-i*.15,1.23+i*.19),(x,y,z)]),
                 .48-i*.023,rose if i<2 else cream,ivory)
        for i in range(3):
            lock(torso,mirror([(.13,3.79,1.82),(.76-i*.12,3.35-i*.22,1.89+i*.10),
                                (1.53-i*.39,3.28-i*.54,1.54+i*.33)]),.32,cream,ivory)
    lock(torso,[(0,3.77,1.76),(0,2.86,2.05),(0,1.51,2.02)],.68,cream,ivory)

    # Splayed forelegs, bent hocks, dark stockings and red-gold fire at the ankles.
    for s in (-1,1):
        for fore in (True,False):
            x=s*(1.01 if fore else .88);z=1.08 if fore else -1.55
            tag=('front' if fore else 'back')+('-left' if s>0 else '-right')
            kneeZ=z+(-.07 if fore else -.36)
            upper=m.part(tag,(x*.83,2.61,z))
            knee=m.part(tag+'-knee',(x,1.2,kneeZ),upper)
            foot=m.part(tag+'-foot',(x,.33,z+.38),knee)
            sweep(upper,[(x*.78,3.14,z-.18),(x*.96,2.38,z+(.16 if fore else .37)),
                         (x,1.74,z+(.08 if fore else .28)),(x,1.14,kneeZ)],
                  [.26,.53,.48,.32,.24] if fore else [.35,.64,.63,.4,.24],
                  [wine,red,'#521026',ink],1.08,steps=9,sides=10)
            sweep(knee,[(x,1.32,kneeZ),(x,.95,kneeZ),(x,.54,z+.2),(x,.22,z+.42)],
                  [.23,.255,.205,.24,.28],[ink,'#361632',wine],1.1,steps=7,sides=9)
            for h in (-1,1):
                lock(knee,[(x,.44,z+.21),(x+h*.24,.77,z+.11),(x+h*.42,1.01,kneeZ-.14),
                           (x+h*.38,1.4,kneeZ-.32)],.18,'#e01a0d','#ffc21c','glow')
            lock(knee,[(x,.41,z+.58),(x,.7,z+.37),(x,1.12,kneeZ+.23)],.119,gold,hot,'glow')
            m.ell(foot,(x,.26,z+.52),(.397,.266,.491),ink,segments=12,rings=6)
            for h in (-1,0,1):
                px=x+h*.23;tz=z+.8-abs(h)*.071
                m.ell(foot,(px,.19,tz),(.172,.184,.264),wine,segments=8,rings=5)
                sweep(foot,[(px,.255,tz+.16),(px,.20,tz+.31),(px,.06,tz+.42)],
                      [.092,.082,.04,0],[gold,hot],.92,steps=4,sides=6,normal=(0,1,0))

    # Fine muzzle under a broad mask. The eye markings follow the curvature of the brow.
    m.ell(head,(0,4.39,2.16),(.91,.82,.84),ivory,segments=24,rings=16)
    sweep(head,[(0,4.27,2.48),(0,4.13,2.84),(0,4.06,3.16),(0,4.07,3.42)],
          [.54,.49,.38,.24,.14],[ivory,ivory,cream],.63,steps=10,sides=12,normal=(0,1,0))
    m.ell(head,(0,3.895,3.01),(.3,.113,.387),cream,segments=12,rings=6)
    m.ell(head,(0,4.08,3.405),(.184,.118,.113),ink,segments=12,rings=6)
    for s in (-1,1):
        # Folded ears with dark backs, vermilion linings and snowy inner tufts.
        ear=mirror([(.29,4.79,2.11),(.91,4.51,2.03),(1.17,5.32,1.86),
                    (1.29,6.17,1.54),(.64,5.45,1.96),(.81,5.16,1.45)])
        m.add(head,ear,[(i,(i+1)%5,5) for i in range(5)],wine)
        inner=mirror([(.46,4.92,2.17),(.85,4.77,2.18),(1.047,5.33,1.98),
                      (1.22,5.98,1.66),(.74,5.37,2.11),(.88,5.25,1.88)])
        m.add(head,ear[:5]+inner,[(i,(i+1)%5,(i+1)%5+5,5+i) for i in range(5)],ink,'fur',red)
        m.add(head,inner,[(i,(i+1)%5,5) for i in range(5)],red,'fur',wine)
        for i in range(3):
            lock(head,mirror([(.65+i*.08,4.72,2.08),(.76+i*.07,4.96,2.21),
                             (.77+i*.12,5.22+.20*(i%2),2.12)]),.139,cream,ivory)
        # Swept cheek fur with a crimson outer layer.
        for i,(x,y,z) in enumerate([(1.51,4.91,1.48),(1.67,4.35,1.53),
                                    (1.46,3.87,1.49),(1.26,3.57,1.58)]):
            lock(head,mirror([(.45,4.59-i*.13,2.24),(.99,4.53-i*.18,2.05),(x,y,z)]),
                 .31,red, wine if i%2 else '#f4491d')
        for i in range(3):
            lock(head,mirror([(.39,4.44-i*.16,2.55),(.87-i*.07,4.33-i*.18,2.38),
                             (1.52-i*.17,4.57-i*.43,1.98-i*.06)]),.261,cream,ivory)
        def mask(points,color,layer,kind='fur'):
            v=[(s*x,y,2.16+.84*math.sqrt(max(.02,1-(x/.91)**2-((y-4.39)/.82)**2))+layer)
               for x,y in points]
            cx=sum(x for x,y in points)/len(points)
            cy=sum(y for x,y in points)/len(points)
            v.append((s*cx,cy,2.16+.84*math.sqrt(1-(cx/.91)**2-((cy-4.39)/.82)**2)+layer))
            n=len(points)
            m.add(head,v,[(i,(i+1)%n,n) for i in range(n)],color,kind)
        mask([(.115,4.47),(.37,4.72),(.65,4.77),(.716,4.8),(.595,4.57),(.34,4.49)],red,.084)
        mask([(.14,4.396),(.39,4.55),(.62,4.61),(.79,4.71),(.67,4.39),(.43,4.25),(.235,4.28)],ink,.081)
        mask([(.224,4.38),(.41,4.467),(.63,4.52),(.533,4.365),(.408,4.294),(.30,4.313)],'#ffb319',.117,'eyes')
        mask([(.36,4.47),(.452,4.49),(.411,4.30)],ink,.139)
        mask([(.284,4.207),(.62,4.32),(.831,4.46),(.65,4.213),(.54,4.079)],red,.091)
        m.line(head,mirror([(.02,3.97,3.42),(.22,3.944,3.192),(.34,3.99,2.951),
                           (.436,4.06,2.8)]),.021,ink,'fur')
        lock(head,mirror([(.16,4.87,2.58),(.32,5.035,2.25),(.63,5.08,1.33)]),.182,ivory,cream)
        m.line(torso,mirror([(.18,2.966,2.357),(.48,3.04,2.381),(.67,3.12,2.29),(1.12,3.39,1.86),
                             (1.22,3.46,1.11),(.88,3.67,.65)]),.095,wine)
        # Small knotted tassels hang from the shoulder cord.
        m.line(torso,mirror([(1.09,3.38,1.84),(1.26,3.03,1.67),(1.35,2.74,1.59)]),.034,gold)
        m.ell(torso,(s*1.35,2.73,1.59),(.106,.112,.106),gold,'metal',10,6)
        sweep(torso,mirror([(1.35,2.64,1.59),(1.34,2.42,1.56),(1.39,2.16,1.49)]),
              [.076,.103,.168],[wine,red,'#ff7426'],.71,steps=6,sides=8)
        for i in range(3):
            m.ell(torso,(s*(.54+i*.223),3.089+i*.118,2.395-i*.176),(.128,.128,.128),
                  gold if i!=1 else red,'metal',10,6)

    def jewel(part,center,w,h):
        x,y,z=center
        tilt=.63 if part==head else 0
        def ring(size,d):
            return [(x+dx*w*size,y+dy*h*size,z+d-dy*h*size*tilt)
                    for dx,dy in [(0,1),(1,.05),(0,-1),(-1,.05)]]
        prev=ring(.85,-.19)
        for size,d,col,kind in [(1,0,ink,'fur'),(.86,.055,gold,'metal'),
                                (.68,.057,wine,'fur'),(.49,.091,'#ff4614','glow'),
                                (.23,.139,'#ff9a0a','glow'),(0,.159,hot,'glow')]:
            edge=ring(size,d)
            m.add(part,prev+edge,[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],col,kind)
            prev=edge
    jewel(torso,(0,2.95,2.473),.427,.536)
    jewel(head,(0,4.881,2.849),.166,.309)
    for s in (-1,1):
        lock(head,mirror([(.036,4.61,2.956),(.235,4.86,2.84),(.36,5.10,2.49)]),.078,red,wine)
    return m
