import sys
from kit import *
import random
def grad(n,stops,strength,axis='Y',z=(-1,1)):
    m=D.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear()
    tc=t.nodes.new('ShaderNodeTexCoord');sp=t.nodes.new('ShaderNodeSeparateXYZ');mr=t.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value,mr.inputs['From Max'].default_value=z
    cr=t.nodes.new('ShaderNodeValToRGB');e=t.nodes.new('ShaderNodeEmission');o=t.nodes.new('ShaderNodeOutputMaterial')
    cr.color_ramp.elements[0].position=stops[0][0];cr.color_ramp.elements[0].color=(*stops[0][1],1)
    cr.color_ramp.elements[1].position=stops[-1][0];cr.color_ramp.elements[1].color=(*stops[-1][1],1)
    for p,c in stops[1:-1]:
        x=cr.color_ramp.elements.new(p);x.color=(*c,1)
    t.links.new(tc.outputs['Object'],sp.inputs[0]);t.links.new(sp.outputs[axis],mr.inputs[0]);t.links.new(mr.outputs[0],cr.inputs[0]);t.links.new(cr.outputs[0],e.inputs[0]);e.inputs[1].default_value=strength;t.links.new(e.outputs[0],o.inputs[0]);return m
def build():
    s=reset(); world((.02,.006,.01),.6); M=palette()
    # suelo y fondo
    fl=mat('floor',(.028,.012,.012),.22,coat=.4,bump=(3,.08))
    bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(fl)
    # movil gigante
    ph=empty('phone',loc=(.12,.55,2.28),rot=(math.radians(90-3),0,math.radians(-20)))
    W,H=2.25,4.5
    frame=mat('frame',(.55,.52,.5),.22,1); black=mat('bl',(.004,.004,.005),.12,coat=1)
    poly(rounded(W,H,.36),.11,frame,.05,ph)
    poly(rounded(W-.03,H-.03,.35),.012,black,.006,ph,loc=(0,0,.155))
    scr=grad('scr',[(0,(1,.36,.03)),(.45,(1,.07,.005)),(1,(.30,.0,.02))],1.5,'Y',(-H/2,H/2))
    poly(rounded(W-.17,H-.17,.28),.002,scr,.0,ph,loc=(0,0,.18))
    poly(rounded(.52,.14,.07),.004,mat('isla',(0,0,0),.9),.0,ph,loc=(0,H/2-.24,.19))
    for y,l in((.9,.5),(.25,.32),(-.15,.32)): 
        box((W/2+.055,y+.6,0),(.05,l,.09),frame,.02,ph)
    # personaje saliendo
    r=empty('rig',loc=(-.05,-.62,.0),rot=(0,0,math.radians(10)),s=1.22)
    C=character(r,M,'wave','down','step')
    C['head'].rotation_euler=(math.radians(4),math.radians(7),math.radians(-6))
    # --- atrezzo flotante ---
    red=mat('red',(.9,.05,.01),.25,coat=1); cream=mat('cream',(.9,.85,.76),.4,coat=.4); dark=mat('dark',(.02,.02,.024),.35,coat=.5); yel=mat('yel',(1,.5,.04),.3,coat=.8); steel=frame
    P={}
    # play
    p=empty('play',loc=(1.72,-.75,3.35),rot=(math.radians(84),math.radians(2),math.radians(-18)),s=1.0);P['play']=p
    cyl((0,0,0),.46,.16,cream,.07,p); poly([(-.12,-.18),(.2,0),(-.12,.18)],.03,mat('rojo2',(.85,.03,.005),.6),.035,p,loc=(0,0,.10))
    # claqueta
    p=empty('clap',loc=(-1.72,-.35,1.05),rot=(math.radians(82),math.radians(14),math.radians(24)),s=.95);P['clap']=p
    box((0,-.12,0),(1.1,.72,.09),dark,.03,p)
    for j,(y,a) in enumerate(((.31,0),(.47,16))):
        b=empty('bar',loc=(-.52,y,0),rot=(0,0,math.radians(a)),par=p); P['claqueta']=b; box((.54,0,0),(1.1,.14,.10),dark,.02,b)
        for k in range(4): poly([(0,-.07),(.12,-.07),(.2,.07),(.08,.07)],.052,cream,.001,b,loc=(.08+k*.27,0,0))
    for y in(-.02,-.2): box((0,y,.05),(.92,.018,.006),cream,0,p)
    box((-.12,-.31,.05),(.012,.2,.006),cream,0,p)
    # barras (datos)
    p=empty('bars',loc=(1.72,-.55,.0),rot=(0,0,math.radians(-16)));P['bars']=p
    for i,(h,m) in enumerate(((.42,cream),(.72,yel),(1.15,red))): box((-.34+i*.34,0,h/2),(.26,.26,h),m,.05,p)
    # caja
    card=mat('card',(.50,.25,.09),.75,bump=(60,.3)); tape=mat('tape',(.78,.55,.28),.3)
    p=empty('box',loc=(-1.62,.25,.0),rot=(0,0,math.radians(22)));P['box']=p
    # navegador / codigo
    p=empty('web',loc=(-1.78,-.15,3.15),rot=(math.radians(84),math.radians(6),math.radians(24)),s=1.0);P['web']=p
    poly(rounded(1.15,.86,.12),.04,cream,.03,p); poly(rounded(1.15,.2,.09),.012,dark,.01,p,loc=(0,.33,.075))
    for i,c in enumerate((red,yel,cream)): ball((-.46+i*.11,.33,.10),.034,c,p,seg=24)
    for i,(w,c) in enumerate(((.5,red),(.8,dark),(.62,yel))): poly(rounded(w,.085,.042),.01,c,.008,p,loc=(-.46+w/2,.1-i*.17,.08))
    # luces
    area((-3.6,-5.2,5.2),(0,-.5,1.8),2.6,520,(1,.86,.72))           # principal
    area((4.2,-2.6,2.6),(0,-.5,1.6),1.6,210,(1,.32,.12),sy=3)         # lateral roja
    area((-4.2,2.4,6.6),(-.3,0,2),1.2,620,(1,.18,.05),sy=3.5)           # contra izq
    area((4.2,2.4,6.6),(.4,0,2.2),1.2,620,(1,.45,.16),sy=3.5)            # contra der
    # aro de luz detras
    ringm=mat('ring',(1,.16,.03),emit=14); torus((0,3.2,2.5),2.75,.045,ringm,rot=(math.radians(90),0,0))
    # fondo
    bpy.ops.mesh.primitive_plane_add(size=60,location=(0,9,0),rotation=(math.radians(90),0,0)); bpy.context.object.data.materials.append(mat('back',(.10,.012,.012),.7))
    area((0,4.2,.6),(0,9,3.4),3,900,(1,.12,.04))
    return C,P,r,ph
def vista():
    # encuadre ancho: la escena queda a la derecha; en movil se recorta 4:5 alrededor
    c=cam((0,-12.2,2.3),(0,0,2.22),62,2.4); c.data.sensor_fit='VERTICAL'; c.data.sensor_height=36*650/520/1.0*.8; c.data.shift_x=-.27/1.0
def pose(C,P,f,N):
    """bucle: todo depende de cos(k*2pi*f/N), asi la segunda mitad es la primera al reves"""
    t=2*math.pi*f/N; c1=math.cos(t); c2=math.cos(2*t); c3=math.cos(3*t)
    C['armR'].rotation_euler=(0,math.radians(9*c3),0)
    C['head'].rotation_euler=(math.radians(4+1.5*c2),math.radians(7+3*c1),math.radians(-6-7*c1))
    C['body'].location.z=.018*c2
    C['armL'].rotation_euler=(0,math.radians(-3*c2),0)
    b=.08 if f in(N//4,) else (.45 if f in(N//4-1,N//4+1) else 1)
    for e in C['eyes']: e.scale.z=.092*b
    for i,(k,am) in enumerate((('play',.09),('clap',.08),('web',.09))):
        p=P[k]
        if 'z0' not in p: p['z0']=p.location.z; p['r0']=list(p.rotation_euler)
        c=c1 if i%2 else -c1
        p.location.z=p['z0']+am*c; p.rotation_euler=(p['r0'][0]+.05*c2,p['r0'][1]+.07*c1*(1 if i%2 else -1),p['r0'][2]+.07*c)
    P['claqueta'].rotation_euler.z=math.radians(16+10*c2)
if __name__=='__main__':
    C,P,r,ph=build(); vista(); import time
    s=bpy.context.scene
    q=sys.argv[1]; t=time.time()
    if q=='anim':
        N=96; A,B,ST=map(int,sys.argv[2:5]); s.render.use_border=True
        s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=.40,.92,.0,.90
        s.render.use_persistent_data=True; s.cycles.seed=3; s.cycles.use_animated_seed=False
        for f in range(A,B,ST):
            pose(C,P,f,N); shoot('salida/anim/%03d.png'%f,1280,800,56); print('F',f,time.time()-t,flush=True)
    else:
        pose(C,P,0,96)
        w,h,n={'lo':(800,500,40),'hi':(1920,1200,130)}[q]
        shoot('salida/hero_%s.png'%q,w,h,n);print('T',time.time()-t)
