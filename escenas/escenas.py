import sys
from kit import *
def stage(wall=(.10,.012,.012),floor=(.028,.012,.012)):
    s=reset(); world((.02,.006,.01),.6); M=palette()
    bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(mat('floor',floor,.22,coat=.4,bump=(3,.08)))
    bpy.ops.mesh.primitive_plane_add(size=60,location=(0,9,0),rotation=(math.radians(90),0,0)); bpy.context.object.data.materials.append(mat('back',wall,.7))
    area((-3.6,-5.2,5.4),(0,-.5,1),2.6,520,(1,.86,.72)); area((4.2,-2.6,3),(0,-.5,1),1.6,210,(1,.32,.12),sy=3)
    area((-4.2,2.4,6.4),(-.3,0,1),1.2,620,(1,.18,.05),sy=3.5); area((4.2,2.4,6.4),(.4,0,1),1.2,620,(1,.45,.16),sy=3.5)
    area((0,4.2,.6),(0,9,3),3,900,(1,.12,.04))
    return M
def text(t,size,depth,m,loc,rot,par=None,bev=.03):
    c=D.curves.new('tx','FONT'); c.body=t;c.size=size;c.extrude=depth;c.bevel_depth=bev;c.bevel_resolution=6;c.align_x='CENTER'
    c.font=D.fonts.load(FONT); o=D.objects.new('tx',c); bpy.context.collection.objects.link(o); c.materials.append(m); o.location=loc;o.rotation_euler=rot;o.parent=par; return o
FONT='/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
def precio():
    M=stage(); red=mat('num',(.92,.84,.70),.28,coat=1)
    text('20€',3.0,.36,red,(0,0,.06),(math.radians(90),0,0),bev=.07)
    r=empty('r',loc=(.18,.02,1.70),s=.80,rot=(0,0,math.radians(8))); C=character(r,M,'wave','edge','sit')
    C['head'].rotation_euler=(math.radians(5),math.radians(-6),math.radians(4))
    torus((0,3.2,2.3),2.6,.045,mat('ring',(1,.16,.03),emit=14),rot=(math.radians(90),0,0))
    cam((0,-12.2,2.2),(0,0,1.95),70,2.8); return (.8,)
def monedas():
    import random; random.seed(4)
    M=stage(); gold=mat('gold',(1,.70,.24),.27,1,coat=.3); gold2=mat('gold2',(1,.55,.13),.3,1)
    area((-.6,-7,7.5),(-1,0,.8),4,650,(1,.93,.8)); area((-6,-2,2),(-1.5,0,1),1.6,160,(1,.9,.7),sy=3)
    def coin(x,y,z,rot=(0,0,0),tag=True):
        e=empty('c',loc=(x,y,z),rot=rot); cyl((0,0,0),.46,.13,gold,.03,e); torus((0,0,.062),.40,.022,gold2,e); torus((0,0,-.062),.40,.022,gold2,e)
        text('$',.52,.012,gold2,(0,-.17,.065),(0,0,0),e,.008)
    n=0
    for i,(x,y,k) in enumerate(((-1.55,.1,14),(-.95,.75,11),(-2.2,.75,10),(-.75,-.45,5))):   # 40 monedas
        for j in range(k): coin(x+random.uniform(-.05,.05),y+random.uniform(-.05,.05),.066+j*.135,(0,0,random.uniform(0,6)))
    for j in range(4): coin(1.75+random.uniform(-.05,.05),-.15,.066+j*.135,(0,0,random.uniform(0,6)))  # 4
    r=empty('r',loc=(2.75,.25,0),s=.80,rot=(0,0,math.radians(-18))); C=character(r,M,'point','down','stand')
    C['head'].rotation_euler=(math.radians(6),0,math.radians(-14))
    cam((0,-12.2,2.9),(.35,0,1.12),66,2.8)
def tema(n):
    """una materia por escena: un pedestal iluminado con su objeto"""
    H={}; M=stage(); red=mat('red',(.9,.05,.01),.25,coat=1); cream=mat('cream',(.9,.85,.76),.4,coat=.4); dark=mat('dark',(.02,.02,.024),.35,coat=.5); yel=mat('yel',(1,.5,.04),.3,coat=.8)
    cyl((0,0,.17),1.25,.34,mat('ped',(.05,.012,.010),.35,coat=.5),.05); torus((0,0,.30),1.255,.02,mat('lit',(1,.16,.03),emit=9))
    if n=='animados':
        r=empty('r',loc=(-.12,.05,.34),s=.86,rot=(0,0,math.radians(10))); C=character(r,M,'wave','edge','stand'); H.update(armR=C['armR'],head=C['head'])
        C['head'].rotation_euler=(math.radians(4),math.radians(6),math.radians(-6))
        p=empty('play',loc=(1.18,-.1,2.2),rot=(math.radians(84),0,math.radians(-18)),s=.8); H['play']=p
        cyl((0,0,0),.46,.16,cream,.07,p); poly([(-.12,-.18),(.2,0),(-.12,.18)],.03,mat('r2',(.85,.03,.005),.6),.035,p,loc=(0,0,.10))
        p=empty('clap',loc=(1.0,-.35,.86),rot=(math.radians(84),math.radians(-10),math.radians(-16)),s=.78); H['clap']=p
        box((0,-.12,0),(1.1,.72,.09),dark,.03,p)
        for y,a in ((.31,0),(.47,16)):
            b=empty('bar',loc=(-.52,y,0),rot=(0,0,math.radians(a)),par=p); H['bar']=b; box((.54,0,0),(1.1,.14,.10),dark,.02,b)
            for k in range(4): poly([(0,-.07),(.12,-.07),(.2,.07),(.08,.07)],.052,cream,.001,b,loc=(.08+k*.27,0,0))
        for y in(-.02,-.2): box((0,y,.05),(.92,.018,.006),cream,0,p)
    if n=='codigo':
        g=empty('cod',loc=(0,0,.86),rot=(0,0,math.radians(10)))
        for k,c,x in(('lt','<',-.86),('sl','/',0),('gt','>',.86)): H[k]=text(c,1.75,.17,cream if k!='sl' else red,(x,0,0),(math.radians(90),0,0),g,.05)
        p=empty('play',loc=(1.05,-.55,2.35),rot=(math.radians(84),0,math.radians(-18)),s=.72); H['play']=p
        cyl((0,0,0),.46,.16,red,.07,p); poly([(-.12,-.18),(.2,0),(-.12,.18)],.03,cream,.035,p,loc=(0,0,.10))
    if n=='edicion':
        p=H['tl']=empty('tl',loc=(0,0,1.52),rot=(math.radians(84),0,math.radians(14)))
        poly(rounded(2.5,1.75,.16),.06,dark,.03,p)
        for y,cl in ((.48,((-1.08,.8,cream),(-.22,.55,red),(.39,.68,cream))),(0,((-1.08,.45,yel),(-.57,1.0,cream),(.49,.58,red))),(-.48,((-1.08,1.2,red),(.18,.4,yel),(.64,.43,cream)))):
            for x,w,m in cl: poly(rounded(w,.34,.07),.045,m,.02,p,loc=(x+w/2,y,.12))
        p=H['ph']=empty('ph',par=p); box((.28,0,.24),(.035,1.9,.035),mat('pl',(1,.8,.6),emit=8),.01,p); ball((.28,.98,.24),.085,mat('pl2',(1,.8,.6),emit=8),p)
    if n=='webs':
        p=H['web']=empty('web',loc=(0,0,1.52),rot=(math.radians(84),0,math.radians(14)),s=1.75)
        poly(rounded(1.25,.95,.12),.05,cream,.03,p); poly(rounded(1.25,.2,.09),.012,dark,.01,p,loc=(0,.375,.085))
        for i,c in enumerate((red,yel,cream)): ball((-.5+i*.12,.375,.11),.036,c,p,seg=24)
        H['b0']=poly(rounded(.5,.46,.06),.012,red,.01,p,loc=(-.3,-.05,.09))
        for i,w in enumerate((.48,.38,.44)): H['b%d'%(i+1)]=poly(rounded(w,.08,.04),.01,dark if i!=1 else yel,.008,p,loc=(.06+w/2,.11-i*.16,.09))
    if n=='metricas':
        H['h']=(.65,1.2,1.85)
        for i,(h,m) in enumerate(((.65,cream),(1.2,yel),(1.85,red))): H['b%d'%i]=box((-.58+i*.58,0,.34+h/2),(.44,.44,h),m,.07)
        H['ln']=tube([(-.8,-.4,1.35),(-.2,-.4,1.8),(.3,-.4,1.95),(.95,-.4,2.75)],.042,mat('ln',(1,.8,.6),emit=3)); H['dot']=ball((.95,-.4,2.75),.09,mat('ln2',(1,.8,.6),emit=3))
    if n=='carrera':
        p=H['cap']=empty('cap',loc=(0,0,1.55),rot=(math.radians(26),math.radians(6),math.radians(24)),s=1.15)
        cyl((0,0,-.22),.50,.42,dark,.05,p); box((0,0,.03),(1.62,1.62,.075),mat('tapa',(.05,.045,.05),.45,coat=.3),.03,p,rot=(0,0,math.radians(45))); cyl((0,0,.09),.07,.05,red,.015,p)
        tube([(0,0,.10),(.55,-.10,.10),(.98,-.18,.07)],.026,red,p); q=H['tas']=empty('borla',loc=(.98,-.18,.07),rot=(0,0,0),par=p)
        tube([(0,0,0),(.05,-.05,-.06),(.06,-.16,-.30)],.026,red,q); cyl((.065,-.20,-.42),.06,.24,red,.02,q,rot=(math.radians(-18),0,0)); torus((.062,-.165,-.31),.055,.02,yel,q,rot=(math.radians(-18),0,0))
    torus((0,3.2,1.9),2.1,.04,mat('ring',(1,.16,.03),emit=12),rot=(math.radians(90),0,0))
    cam((0,-12.2,2.7),(0,0,1.45),92,2.8); return H
if __name__=='__main__':
    n,q=sys.argv[1:3]
    if n in ('animados','codigo','edicion','webs','metricas','carrera'): tema(n); w,h=720,720
    else: globals()[n](); w,h={'precio':(1200,1200),'monedas':(1600,1000)}[n]
    k,sm=(.45,40) if q=='lo' else (1,110)
    shoot('salida/%s_%s.png'%(n,q),int(w*k),int(h*k),sm)
