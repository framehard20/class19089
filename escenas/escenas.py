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
def futuro():
    M=stage(); red=mat('red',(.9,.05,.01),.25,coat=1); cream=mat('cream',(.9,.85,.76),.4,coat=.4); dark=mat('dark',(.02,.02,.024),.35,coat=.5); yel=mat('yel',(1,.5,.04),.3,coat=.8)
    ped=mat('ped',(.05,.012,.010),.35,coat=.5); lit=mat('lit',(1,.16,.03),emit=9)
    for x in(-2.35,0,2.35): cyl((x,0,.17),.98,.34,ped,.05); torus((x,0,.30),.985,.018,lit)
    p=empty('web',loc=(-2.35,0,1.32),rot=(math.radians(84),0,math.radians(20)),s=1.35)
    poly(rounded(1.25,.95,.12),.05,cream,.03,p); poly(rounded(1.25,.2,.09),.012,dark,.01,p,loc=(0,.375,.085))
    for i,c in enumerate((red,yel,cream)): ball((-.5+i*.12,.375,.11),.036,c,p,seg=24)
    poly(rounded(.5,.46,.06),.012,red,.01,p,loc=(-.3,-.05,.09))
    for i,w in enumerate((.48,.38,.44)): poly(rounded(w,.08,.04),.01,dark if i!=1 else yel,.008,p,loc=(.06+w/2,.11-i*.16,.09))
    for i,(h,m) in enumerate(((.5,cream),(.95,yel),(1.45,red))): box((-.47+i*.47,0,.34+h/2),(.36,.36,h),m,.06)
    tube([(-.62,-.3,1.15),(-.12,-.3,1.5),(.25,-.3,1.62),(.72,-.3,2.25)],.035,mat('ln',(1,.8,.6),emit=3))
    card=mat('card',(.55,.27,.10),.75,bump=(60,.3)); tape=mat('tape',(.85,.10,.02),.3)
    b=empty('b',loc=(2.35,0,.34),rot=(0,0,math.radians(-24)))
    box((0,0,.48),(1.15,1.0,.96),card,.03,b); box((0,0,.483),(.2,1.01,.965),tape,.03,b)
    b2=empty('b2',loc=(2.3,.05,1.30),rot=(0,0,math.radians(14))); box((0,0,.29),(.7,.66,.58),card,.03,b2); box((0,0,.292),(.14,.67,.585),tape,.03,b2)
    cam((0,-12.2,3.0),(0,0,1.12),62,2.8)
if __name__=='__main__':
    n,q=sys.argv[1:3]; globals()[n]()
    w,h={'precio':(1200,1200),'monedas':(1600,1000),'futuro':(1600,900)}[n]
    if n!='precio':
        c=bpy.context.scene.camera
    k,sm=(.42,40) if q=='lo' else (1,110)
    shoot('salida/%s_%s.png'%(n,q),int(w*k),int(h*k),sm)
