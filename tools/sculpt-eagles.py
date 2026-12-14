"""Primary feathers, shoulder coverts and swept trains of the two eagles."""

def eagle(id):
    m=Sculpt(id);sun=id=='light'
    dark,mid,bright,glint,base=(
        ('#67202a','#e37619','#ffd251','#fff5a6','#ffedd0') if sun else
        ('#083c54','#008984','#5ef4bc','#abffdb','#effff8'))
    center=(0,5.028,.735);size=(.818,.729,.841)
    m.part(H,(0,4.96,.524));m.mouth=(0,4.759,1.94)
    m.sweep(T,[(0,1.55,-.523),(0,2.75,-.18),(0,3.713,.019),(0,4.273,.287),(0,5,.56)],
            [.35,.91,1.078,1.19,.959,.669,.55],[dark,mid,base],.901,steps=16,sides=14)
    m.ell(H,center,size,base,segments=20,rings=11)
    m.sweep(H,[(0,4.906,1.252),(0,4.882,1.61),(0,4.822,1.897),(0,4.569,1.951)],
            [.253,.27,.21,.147,0],[GOLD,'#ffaf2e','#763020'],1.01,'metal',12,10,(1,0,0))
    m.sweep(H,[(0,4.689,1.211),(0,4.719,1.59),(0,4.711,1.868)],
            [.181,.159,.063],[dark,'#d98b31'],1.469,'metal',6,8,(1,0,0))
    for s in (-1,1):
        def P(*pts):
            return reflected(s,pts)
        gaze(m,s,center,size,glint,dark,1.16)
        for k in range(4):
            plume(m,H,P((.171,5.462-k*.157,.972),(.534,5.644-k*.209,.289),
                        (.683+k*.21,6.312-k*.379 if sun else 6.141-k*.29,-.555-k*.119)),
                  .248,base,bright if k%2 else mid)
            plume(m,H,P((.323,5.08-k*.144,1.099),(.612,4.993-k*.161,.806),
                        (.96+k*.098,4.959-k*.243,.288)),.174,base,bright)
        plume(m,H,P((.046,5.254,1.563),(.454,5.435,1.456),(.923,5.683,.849)),
              .134,dark,mid,'metal')
        for k in range(5):
            plume(m,T,P((.363,4.439-k*.259,.636),(.77,4.31-k*.276,.845),
                        (1.23-.059*k,4.03-k*.397,.557)),.281,base,mid if k%2 else bright)
        for k in range(4):
            plume(m,T,P((.12,4.425-k*.316,.781),(.48,4.032-k*.333,1.126),
                        (.574,3.678-k*.439,1.159)),.335,base,bright if k%2 else base)
        wing=m.part('wing-'+('left' if s>0 else 'right'),(s*.779,3.873,-.095))
        # A raised, scythe-like leading edge for wind. A broad arch frames the sun.
        arc=P(*([( .65,3.73,-.122),(1.528,4.981,-.334),(2.92,5.815,-.522),
                  (4.18,5.688,-.652),(5.142,5.043,-.803)] if sun else
                [(.65,3.73,-.16),(1.836,4.26,-.324),(2.985,4.596,-.623),
                 (4.221,5.289,-.737),(5.124,6.291,-.958)]))
        m.sweep(wing,arc,[.341,.423,.382,.236,.052],[dark,mid,bright],.761,steps=22,sides=9)
        for j in range(16):
            t=j/15;p=curve(arc,.025+t*.957)
            if sun:
                end=Vector((s*(1.335+t*5.64),1.355+1.566*math.sin(t*math.pi)+t*.413,-1.176-t*.77))
            else:
                end=Vector((s*(1.29+5.574*math.sin(t*1.488)),1.525+2.051*t+4.093*t**3,-1.22-t*.876))
            midpt=p.lerp(end,.55)+Vector((s*(.268 if sun else .072),.246 if sun else -.369,.274))
            w=.385 if sun else .36
            m.sweep(wing,[p,midpt,end],[.211,w,w,.224,0],[dark,mid,bright,glint if j%2 else bright],
                    .269,steps=10,sides=6)
            plume(m,wing,[p+Vector((0,0,.091)),midpt+Vector((0,0,.102)),end],
                  .042,bright,glint,'glow',.51)
        for row in range(3):
            for j in range(13-row):
                t=j/(12-row)
                p=curve(arc,.026+t*(.913-row*.064))
                p.z+=.107+row*.137
                p.y+=-.78+row*.448
                lift=(1.56*t**3 if not sun else -.48*t)
                q=p+Vector((s*(.522+.624*t),-.96+lift-row*.056,.064))
                if not sun:q.y+=.232*t
                plume(m,wing,[p,p.lerp(q,.545)+Vector((s*.093,-.066,.162)),q],
                      .327, [dark,mid,base][row],[bright,base,bright][row],'fur',.381)
        for j in range(5):
            p=curve(arc,.052+j*.077)
            p.z+=.48
            plume(m,wing,[p,p+Vector((s*.262,-.063,.181)),p+Vector((s*.759,-.53,.111))],
                  .233,dark,GOLD if sun else glint,'metal')
        amulet(m,wing,(s*1.382,4.219 if sun else 3.958,.652),.285,.357,bright)
        top,shin,paw=leg(m,s,True,(s*.549,2.393,.009),(s*.623,1.119,.056),(s*.673,.246,.248))
        m.sweep(top,P((.563,2.55,.009),(.68,1.75,.037),(.62,1.026,.068)),
                [.361,.413,.309,.199],[dark,base,mid],1.02,steps=8,sides=8)
        m.sweep(shin,P((.618,1.178,.066),(.655,.707,.149),(.673,.246,.248)),
                [.21,.163,.167],[dark,GOLD],1,'metal')
        for j in range(3):
            plume(m,shin,P((.63,1.271-j*.243,.208),(.645,1.058-j*.242,.39),
                        (.675,.831-j*.216,.378)),.209,dark,GOLD,'metal')
            tx=.661+(j-1)*.319
            m.sweep(paw,P((.66,.264,.177),(tx,.251,.651),(tx+.047,.168,.967),(tx+.019,.013,1.053)),
                    [.124,.128,.089,.016],[GOLD,GOLD,INK],.94,'metal',8,7,(0,1,0))
        m.strand(paw,P((.67,.273,.199),(.741,.206,-.198),(.776,.062,-.47)),.11,GOLD,INK,kind='metal')
    for j in range(9):
        x=(j-4)/4
        tail=m.part('tail-'+str(j),(0,2.269,-.676))
        path=[(x*.428,2.596,-.566),(x*1.076,1.426,-1.968),
              (x*1.967,.457,-3.039),(x*2.91,.544+abs(x)*.375,-4.577),
              (x*3.373,1.514+abs(x)*.551,-5.057)]
        m.sweep(tail,path,[.196,.329,.401,.24,0],[dark,mid,bright,glint],.349,steps=18,sides=8)
    plume(m,T,[(0,4.52,.765),(0,3.66,1.034),(0,1.363,.677)],.795,base,bright)
    amulet(m,T,(0,3.639,1.563),.522,.731,bright)
    if sun:
        for j in range(12):
            a=j*math.tau/12
            def ray(r):
                return (math.sin(a)*r,3.642+math.cos(a)*r*1.3,1.522-r*.122)
            plume(m,T,[ray(.38),ray(.546),ray(.864 if j%2==0 else .688)],.098,mid,glint,'metal')
    if sun:
        corona(m,m.part('halo',(0,5.592,-1.41)),(0,5.592,-1.41),1.591,glint,20,True)
    else:
        for k in range(3):
            plume(m,H,[(0,5.307,1.143),(0,5.755,.414),(0,6.09+k*.224,-1.13+.54*k)],
                  .247,mid,glint)
    return m
