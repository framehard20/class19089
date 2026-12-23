"""Logo YILTEC en 3D: letrero (apagado, ojos, encendido) y foto de perfil.  python logo.py letrero|perfil salida.png W H muestras [estado]"""
import sys, math
from kit import *
que,sal,W,H,N=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]); estado=sys.argv[6] if len(sys.argv)>6 else 'on'
s=reset(); world((.10,.012,.004),.35)
OR=(1,.16,.03); CR=(1,.72,.42)
def linea(P,r,m,par=None,cerrada=False):
    c=D.curves.new('l','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.use_fill_caps=True
    k=c.splines.new('POLY'); k.points.add(len(P)-1); k.use_cyclic_u=cerrada
    for i,p in enumerate(P): k.points[i].co=(*p,1)
    o=D.objects.new('l',c); bpy.context.collection.objects.link(o); c.materials.append(m); o.parent=par
    if not cerrada:
        for p in(P[0],P[-1]): ball(p,r,m,par,seg=24)
    return o
if que=='letrero':
    U=60; X=lambda x:(x-256)/U; Z=lambda y:(50-y)/U
    pared=mat('pared',(.10,.010,.006),.62,bump=(3,.10)); box((0,.62,0),(30,.2,20),pared,0)
    todo=estado=='on'; ojos=estado in('on','ojos')
    letra=mat('letra',CR if todo else (.75,.68,.58),.25,emit=5.5 if todo else 0,coat=.6)
    detras=mat('detras',OR,emit=26 if todo else 0)
    luz=mat('ojo',(1,.86,.66) if ojos else (.05,.045,.04),.3,emit=7 if ojos else 0)
    capucha=mat('capucha',(.96,.90,.80),.45,emit=.28 if todo else 0,coat=.3); visor=mat('visor',(.004,.004,.006),.07,coat=1)
    T=[[(8,36),(40,71),(72,36)],[(40,71),(40,108)],[(97,36),(97,108)],[(125,36),(125,108),(160,108)],[(178,36),(232,36)],[(205,36),(205,108)],[(296,36),(257,36),(257,108),(296,108)],[(257,72),(290,72)],
       [(354+37*math.cos(math.radians(a)),72-37*math.sin(math.radians(a))) for a in range(38,323,4)]]
    for t in T:
        P=[(X(x+118),0,Z(y-22)) for x,y in t]
        for p in P[1:-1]:
            if len(t)<9: ball(p,.108,letra,seg=24)
        for i in range(len(P)-1 if len(t)<9 else 1):
            Q=P[i:i+2] if len(t)<9 else P
            linea(Q,.108,letra); linea([(x,.30,z) for x,_,z in Q],.05,detras)
    cab=empty('cab',loc=(X(50),0,0),rot=(0,math.radians(-8),0))
    ro=(math.radians(90),0,0); u=lambda v:v/U
    poly(rounded(u(92),u(86),u(41)),.10,capucha,.055,cab,(0,0,u(1)),ro)
    poly(rounded(u(76),u(59),u(29)),.05,visor,.03,cab,(0,-.13,u(2)),ro)
    B=rounded(u(88),u(82),u(39)); linea([(x,.32,z) for x,z in B],.055,detras,cab,True)
    for k in(-1,1): ball((u(15*k),-.205,u(6)),(u(6.6),.03,u(10.5)),luz,cab)
    q=[((1-t)**2*-9+2*t*(1-t)*1+t*t*12,(1-t)**2*-10.5+2*t*(1-t)*-19+t*t*-9.5) for t in [i/16 for i in range(17)]]
    linea([(u(x),-.215,u(z)) for x,z in q],u(3),luz,cab)
    area((-6.2,-6,3.2),(-3.4,0,0),2.2,34,(1,.86,.72),spread=50); area((6,-3,-3),(1,0,0),3,45,(1,.25,.08)); area((0,-3.5,4.5),(0,0,0),7,60,(1,.55,.35),sy=.6)
    cam((0,-14,.25),(0,0,0),50 if W/H>1.5 else 42)
else:
    M=palette(); r=empty('r',rot=(0,0,math.radians(9))); C=character(r,M,'down','down','stand')
    C['head'].rotation_euler=(math.radians(4),math.radians(-7),math.radians(-4))
    for e in C['eyes']: e.scale=(.07,.02,.115)
    box((0,2.6,0),(30,.2,20),mat('pared',(.15,.010,.005),.6),0)
    anillo=mat('aro',(1,.30,.09),emit=9); torus((0,.95,1.98),1.27,.04,anillo,rot=(math.radians(90),0,0))
    area((-3.2,-4.5,4.2),(0,0,1.8),2.4,105,(1,.88,.74),spread=70); area((3.4,-1.2,2.4),(0,0,1.8),1.6,190,(1,.22,.05)); area((-2.6,1.6,3.4),(0,0,2),1.4,150,(1,.35,.12)); area((0,1.6,1.7),(0,2.6,1.7),2.5,45,(1,.15,.04))
    cam((0,-9,2.1),(0,0,1.97),112)
shoot(sal,W,H,N)
