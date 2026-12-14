"""Model studies for the second guardian set, loaded by build-reference-guardians.py."""

def leg(model, side, front, hip, knee, ankle):
    name=('front' if front else 'back')+('-left' if side>0 else '-right')
    top=model.part(name,hip)
    shin=model.part(name+'-knee',knee,top)
    paw=model.part(name+'-foot',ankle,shin)
    return top,shin,paw


def shard(model, part, base, tip, width, palette, kind='crystal', sides=6):
    """Faceted stone and minerals with actual planar normals and shaded cuts."""
    a,b=Vector(base),Vector(tip)
    axis=(b-a).normalized()
    u=axis.cross(Vector((0,0,1)))
    if u.length<.05:u=axis.cross(Vector((1,0,0)))
    u.normalize();v=axis.cross(u)
    rings=[]
    for along,r in ((0,.7),(.48,1),(.78,.72)):
        rings.append([a.lerp(b,along)+width*r*(u*math.cos(j*math.tau/sides)+v*math.sin(j*math.tau/sides)) for j in range(sides)])
    for j in range(sides):
        k=(j+1)%sides
        for row in range(2):
            model.add(part,[rings[row][j],rings[row][k],rings[row+1][k],rings[row+1][j]],[(0,1,2,3)],palette[(j+row)%len(palette)],kind)
        model.add(part,[rings[2][j],rings[2][k],b],[(0,1,2)],palette[(j+1)%len(palette)],kind)
    model.add(part,list(reversed(rings[0])),[tuple(range(sides))],palette[0],kind)


def crest(model, part, center, radius, color, pattern='sun', side=False):
    x,y,z=center
    def point(a,r):
        return (x if side else x+math.sin(a)*r,y+math.cos(a)*r,z+math.sin(a)*r if side else z)
    if pattern=='snow':
        for j in range(6):
            angle=j*math.tau/6
            model.line(part,[center,point(angle,radius)],.018,color,'glow')
            for hand in (-1,1):model.line(part,[point(angle,radius*.59),point(angle+hand*.25,radius*.85)],.014,color,'glow')
    elif pattern=='leaf':
        for hand in (-1,1):
            model.line(part,[point(0,radius),point(hand*.84,radius*.72),point(hand*1.62,radius*.55),point(math.pi,radius)],.022,color,'glow')
        model.line(part,[point(math.pi,radius),point(0,radius*.65)],.018,color,'glow')
    elif pattern=='earth':
        model.line(part,[point(j*math.pi/2,radius) for j in range(5)],.024,color,'glow')
        model.line(part,[point(j*math.pi/2,radius*(.69-j*.095)) for j in range(6)],.018,color,'glow')
    else:
        model.line(part,[point(j*math.tau/28,radius*.55) for j in range(29)],.022,color,'glow')
        for j in range(8):
            angle=j*math.tau/8
            model.line(part,[point(angle,radius*.62),point(angle,radius)],.02,color,'glow')


def tree_on_shell(model,x,y,z,height):
    part='torso';bark='#6b4c32'
    model.strand(part,[(x,y,z),(x+.12,y+height*.43,z+.05),(x-.12,y+height,z)],height*.12,bark,segments=7)
    for j in range(5):
        a=j*2.399;dx=math.cos(a)*height*.66;dz=math.sin(a)*height*.66
        end=(x+dx,y+height*(.73+j*.035),z+dz)
        model.strand(part,[(x,y+height*.40,z),(x+dx*.52,y+height*.64,z+dz*.52),end],height*.068,bark,segments=6)
        for k in range(3):
            model.ell(part,(end[0]+math.cos(k*2.4)*.23,end[1]+.08,end[2]+math.sin(k*2.4)*.25),(.452,.154,.355),('#496d2e','#153e32','#b0bc39')[k],segments=7,rings=4)


def mountain_turtle():
    m=Sculpt('earth');skin='#894727';ochre='#ffbb34';stone=('#412539','#9b5130','#c17a38','#523037')
    m.ell('torso',(0,2.09,-.43),(2.27,1.38,2.71),skin,segments=20,rings=10)
    m.ell('torso',(0,1.89,-.43),(2.25,1.02,2.64),'#594330')
    m.ell('torso',(0,2.65,-.45),(2.52,1.49,2.84),'#57483c',segments=24,rings=11)
    for ring in range(3):
        n=(14,11,7)[ring]
        for j in range(n):
            a=(j+ring*.5)*math.tau/n;r=(1,.79,.54)[ring]
            x=math.sin(a)*r;z=math.cos(a)*r
            shard(m,'torso',(x*2.16,3.31+ring*.59,z*2.47-.52),(x*3.12,2.48+ring*.77,z*3.40-.48),.76-ring*.09,stone,'rock',5)
            if (j+ring)%2==0:
                m.ell('torso',(x*2.45,3.28+ring*.47,z*2.74-.5),(.45,.14,.49),('#727044','#898244','#5b6140')[ring],segments=8,rings=5)
    for x,y,z,h,w in [(-.75,3.76,-1,2.07,.88),(.56,3.8,-.43,2.272,.96),(1.24,3.92,-1.77,1.72,.71),(-1.25,3.63,.36,1.45,.66),(.33,3.72,1.18,1.67,.70),(-.51,3.63,-2.07,1.54,.69)]:
        shard(m,'torso',(x,y,z),(x-.25,y+h,z-.23),w,stone,'rock',6)
        for i in range(3):
            px=x+.43+i*.19;py=y+.20+i*.19;pz=z+.33-i*.22
            shard(m,'torso',(px,py,pz),(px+.20+.10*i,py+.63+.20*i,pz+.14),.15+i*.035,('#d38535','#ffca73','#fff0bc'))
    for x,y,z,h in [(-1.51,3.99,-1.19,1.73),(1.813,3.942,.57,1.538),(-.921,4.54,.83,1.15)]:tree_on_shell(m,x,y,z,h)
    for side in (-1,1):
        x=side*1.91
        for j in range(2):
            dx=(j-.5)*.13
            points=[(x*.47+dx,5.14,-.05),(x*.77+dx,4.49,.33),(x*1.12+dx,3.91,.73),(x*1.45+dx,3.38,.94),(x*1.61+dx,2.37,1.02)]
            m.strand('torso',points,.061,'#4de2ec','#e6f3e9',depth=.24,segments=15,sides=5,kind='water',profile='line')
        crest(m,'torso',(side*3.011,2.952,-.45),.357,ochre,'earth',True)
        for front in (True,False):
            z=1.63 if front else -2.05
            hip=(side*1.82,2.43,z);knee=(side*2.04,1.23,z+.16);ankle=(side*2.17,.39,z+.40)
            top,shin,paw=leg(m,side,front,hip,knee,ankle)
            m.ell(top,hip,(.77,.88,.87),skin);m.ell(shin,(knee[0],.87,knee[2]),(.62,.87,.65),skin)
            m.ell(paw,ankle,(.72,.39,.83),'#422330',segments=14,rings=7)
            for j in range(3):
                tx=ankle[0]+(j-1)*.41
                m.strand(paw,[(tx,.42,z+.90),(tx,.33,z+1.17),(tx,.07,z+1.39)],.23,'#e68c29','#fff2ad',segments=7,sides=9)
            for j in range(5):
                a=(j-2)*.47;px=knee[0]+math.sin(a)*.49;pz=knee[2]+math.cos(a)*.59
                shard(m,shin,(px,1.38,pz),(px+math.sin(a)*.12,.45,pz+.09),.25,stone,'rock',5)
            crest(m,shin,(knee[0],.96,knee[2]+.83),.32,ochre,'earth')
    m.part(H,(0,3,2.793));m.mouth=(0,2.62,4.264)
    m.ell(T,(0,2.389,2.069),(1.062,1.097,1.22),skin)
    center=(0,3.021,3.121);size=(1.113,.907,1.047)
    m.ell(H,center,size,'#c38443',segments=20,rings=12)
    m.ell(H,(0,2.576,3.662),(.752,.27,.611),'#523232')
    m.ell(H,(0,2.439,3.57),(.721,.249,.632),'#e4ae71')
    m.sweep(H,[(0,2.913,3.66),(0,2.851,4.095),(0,2.719,4.331),(0,2.49,4.306)],
            [.369,.318,.201,.047],['#ffc466','#bd672a','#63402c'],1.83,'fur',10,10,(1,0,0))
    amulet(m,H,(0,3.626,3.954),.287,.385,ochre,GOLD,.67)
    for s in (-1,1):
        def P(*pts):
            return reflected(s,pts)
        gaze(m,s,center,size,'#ffe271','#5b2b12',.848)
        plume(m,H,P((.113,3.19,4.166),(.683,3.41,3.98),(1.419,3.881,3.059)),
              .206,IVORY,GOLD,depth=.76)
        m.ell(H,(s*.287,2.947,4.265),(.068,.046,.056),INK,segments=8,rings=5)
        for j in range(3):
            plume(m,H,P((.143+j*.148,2.583,4.071),(.298+j*.191,2.098,4.044-j*.09),
                         (.113+j*.491,1.426+j*.28,3.764),(.126+j*.538,1.091+j*.479,3.437)),.224,
                  '#ffd08b',IVORY)
            shard(m,H,(s*.844,3.516-j*.263,3.061),(s*(1.49+j*.147),3.899-j*.543,2.532),
                  .397,stone,'rock',5)
            plume(m,H,P((.684,2.941-j*.144,3.806),(.986,2.858-j*.184,3.477),
                         (1.433+j*.193,3.146-j*.312,2.924)),.181,'#ebb367',IVORY)
        for j in range(3):
            x=s*(1.43+j*.418)
            shard(m,T,(x,3.106,.742-j*.165),(x+s*(.72+j*.163),4.96-j*.347,.551-j*.341),
                  .296,('#ff8014','#ffe894','#ffbd28','#ba4a12'))
        m.sweep(T,P((.74,4.996,-.02),(1.637,4.424,.376),(2.521,3.639,.891),
                    (3.039,2.977,1.014),(3.206,1.921,1.159)),
                [.13,.314,.36,.265,.094],['#089696','#6ee8ff','#ecffff'],.226,'water',16,7)
    # Small vermilion sanctuary on the summit, with a stepped, upswept roof.
    for s in (-1,1):
        for z in (-1.335,-.37):
            m.line(T,[(s*.619,5.413,z),(s*.619,6.78,z)],.093,'#c13616','fur')
        for y,r in [(6.57,1.32),(7.066,.856)]:
            m.line(T,[(s*r,y+.159,-.07),(s*.62*r,y,-.07),(0,y-.028,-.07)],.06,GOLD)
    m.ell(T,(0,5.943,-.876),(.967,.176,.868),'#512823','metal',8,4)
    m.ell(T,(0,6.263,-.876),(.52,.325,.488),'#ff9920','glow',8,5)
    for y,r in [(6.59,1.31),(7.091,.856)]:
        for s in (-1,1):
            v=[(0,y+.704,-.847),(s*r,y+.169,-.064),(s*r*.61,y,-.064),(0,y-.04,-.064),
               (s*r,y+.169,-1.655),(s*r*.61,y,-1.655),(0,y-.04,-1.655)]
            m.add(T,v,[(0,1,2,3),(0,4,5,6),(0,1,4),(1,2,5,4),(2,3,6,5)],'#164350','metal','#0b182f')
    shard(m,T,(0,7.451,-.845),(0,8.201,-.845),.115,('#ffcd68','#ffac32','#fffaac'))
    return m


def living_stag():
    m=Sculpt('wood');cream='#ffd694';green='#105838';leaf='#bce83e';gold=GOLD;rune='#c4ff72'
    m.ell('torso',(0,2.78,-.52),(.78,.88,1.99),cream,segments=20,rings=10)
    m.ell('torso',(0,2.95,.96),(.72,1.00,.75),cream)
    m.strand('torso',[(0,2.55,1.14),(0,3.84,1.38),(0,4.83,1.71)],.61,cream,'#f4e4c5',profile='limb',segments=15,sides=12)
    plume(m,T,[(0,4.702,1.669),(0,3.422,1.943),(0,1.568,1.92)],.622,cream,IVORY)
    amulet(m,T,(0,3.26,2.321),.377,.605,rune)
    for side in (-1,1):
        for k in range(5):
            plume(m,T,reflected(side,[(.204,4.548-.205*k,1.649),(.638,4.12-.279*k,1.791),
                                     (1.29-.169*k,3.853-.395*k,1.244+.173*k)]),
                  .363,green if k%2 else cream,leaf if k%2 else IVORY)
        for j in range(10):
            z=1.239-j*.341
            plume(m,T,reflected(side,[(.334,3.535,z),(.848,3.346,z-.093),(1.05,2.32+.149*(j%2),z-.554)]),
                  .307,green,leaf,normal=(side,0,.2))
        m.line(T,reflected(side,[(.821,3.402,1.014),(1.02,3.025,.292),(1.023,3.409,-.468),
                                 (.971,3.061,-1.081),(.762,3.302,-1.889)]),.052,gold)
        for front in (True,False):
            z=1 if front else -1.61
            hip=(side*.47,2.66,z);knee=(side*.57,1.21,z+(.08 if front else -.20));ankle=(side*.63,.25,z+.31)
            top,shin,paw=leg(m,side,front,hip,knee,ankle)
            m.strand(top,[hip,(side*.53,1.88,z-.19),knee],.31 if front else .388,cream,profile='limb',segments=10,sides=9)
            m.strand(shin,[knee,(side*.61,.68,z+.05),ankle],.159,cream,profile='limb',segments=9,sides=8)
            for j in (-1,1):
                x=ankle[0]+j*.077;m.ell(paw,(x,.15,z+.42),(.111,.19,.233),'#392634',segments=8,rings=5)
            points=[]
            for j in range(15):
                t=j/14;p=Vector(ankle).lerp(Vector(knee),t);a=t*math.tau*1.65
                points.append((p.x+math.sin(a)*.153,p.y,p.z+math.cos(a)*.173))
            m.line(shin,points,.038,'#758244','fur')
            for p in points[3::4]:m.leaf(shin,p,(p[0]+side*.23,p[1]+.17,p[2]+.05),.09,green,leaf)
    for k in range(24):
        a=k*2.4;x=math.cos(a)*(.32+(k%3)*.14);z=1-k*.137;y=3.57+(k%3)*.07
        m.ell('torso',(x,y,z),(.20,.10,.22),('#526b41','#6f8847','#8c9b52')[k%3],segments=7,rings=4)
        if k%3==0:
            m.ell('torso',(x,y+.13,z),(.036,.16,.036),'#d9c391',segments=7,rings=4)
            m.ell('torso',(x,y+.28,z),(.13,.064,.13),'#b9864b',segments=10,rings=5)
        if k%4==1:
            for j in range(5):
                a=j*math.tau/5;m.ell('torso',(x+math.sin(a)*.068,y+.14,z+math.cos(a)*.068),(.057,.023,.057),'#f0e6ca',segments=6,rings=4)
    m.part(H,(0,4.87,1.702));m.mouth=(0,4.482,2.926)
    center=(0,4.996,1.864);size=(.661,.717,.779)
    m.ell(H,center,size,cream,segments=20,rings=12)
    m.sweep(H,[(0,4.897,2.15),(0,4.726,2.493),(0,4.555,2.865)],
            [.471,.377,.254,.192],[cream,IVORY],1.02,steps=9,sides=10,normal=(0,1,0))
    m.ell(H,(0,4.573,2.886),(.195,.129,.108),'#392121',segments=12,rings=7)
    amulet(m,H,(0,5.369,2.56),.154,.297,rune,gold,.583)
    for s in (-1,1):
        def P(*pts):
            return reflected(s,pts)
        gaze(m,s,center,size,rune,green,.267)
        plume(m,H,P((.37,5.193,1.73),(.918,5.391,1.628),(1.472,5.832,1.273)),.323,cream,IVORY)
        plume(m,H,P((.564,5.237,1.941),(.95,5.399,1.84),(1.371,5.769,1.437)),.169,green,leaf)
        for k in range(3):
            plume(m,H,P((.284,5.012-.131*k,2.1),(.629,4.85-.137*k,2.007),
                        (1.066-.097*k,4.691-k*.253,1.385)),.206,green,leaf if k%2 else IVORY)
        limb=P((.249,5.367,1.417),(.826,5.992,1.287),(1.62,6.226,.924),(2.49,6.446,.734),
               (2.897,7.072,.341),(2.85,7.813,.16))
        m.sweep(H,limb,[.254,.191,.161,.149,.091,0],['#5e2c18','#c17430',GOLD],.94,'metal',22,8)
        for j,t in enumerate((.206,.35,.558,.711,.874)):
            p=curve(limb,t)
            dx=s*(-.321 if j in (0,3) else .547)
            tip=(p.x+dx,p.y+.928+(j%2)*.298,p.z+.113)
            m.strand(H,[p,(p.x+dx*.917,p.y+.452,p.z+.038),tip],.128,'#9b5325',gold,segments=9,sides=6)
            for k in range(5):
                start=Vector(p).lerp(Vector(tip),.343+k*.126)
                sign=s*(1 if k%2 else -1)
                plume(m,H,[start,(start.x+sign*.252,start.y+.159,start.z+.116),
                           (start.x+sign*.415,start.y+.496,start.z+.084)],.156,
                      green if k%2 else '#469436',leaf if k<4 else rune)
            if j%2==0:
                for k in range(5):
                    a=k*math.tau/5
                    m.ell(H,(tip[0]+.176*math.cos(a),tip[1]+.176*math.sin(a),tip[2]+.216),
                          (.147,.152,.069),'#ffa5bc',segments=7,rings=4)
                m.ell(H,(tip[0],tip[1],tip[2]+.289),(.108,.108,.077),gold,'glow',8,4)
        for t in (.446,.658):
            p=curve(limb,t)
            d=(p.x,p.y-(.81 if t>.5 else .569),p.z)
            m.line(H,[p,d],.029,gold)
            amulet(m,H,d,.153,.263,rune)
            plume(m,H,[d,(d[0],d[1]-.378,d[2]),(d[0]+s*.168,d[1]-.68,d[2]-.161)],
                  .105,green,leaf)
    for k in range(7):
        x=(k-3)*.2;tail=m.part('tail-'+str(k),(0,3,-1.91))
        m.sweep(tail,[(x*.28,3.34,-1.91),(x*1.587,3.132,-2.55),(x*2.31,2.38,-3.29),
                      (x*2.83,1.27+abs(x)*1.079,-3.811),(x*3.139,1.455+abs(x)*1.076,-4.067)],
                [.189,.346,.387,.251,0],[green,'#53b847',leaf],.349,steps=14,sides=6)
    return m
