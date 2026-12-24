"""Yiltec con fondo transparente (PNG con alfa), con la luz de la web.
python3 transparente.py <gesto> <carpeta> [fotogramas] [ancho] [alto] [muestras] [giro en grados]
  gesto: quieto, saluda, celebra, camina, salta | fotogramas: all o 0,12,24 | 30 fps, en bucle
python3 transparente.py modelo <carpeta>   guarda yiltec.blend y yiltec.glb"""
import sys,os
from yiltec import *
import escenas as S
FPS=30; TAU=2*math.pi
LARGO=dict(quieto=90,saluda=72,celebra=60,camina=30,salta=30)
def monta(w,h,giro=0):
    M=S.stage()
    for o in [o for o in D.objects if o.type=='MESH' and o.data.materials and o.data.materials[0].name in('floor','back')]: D.objects.remove(o)
    y=Yiltec(M,.86); y.giro=math.radians(giro)
    cam((0,-12.2,1.75),(0,0,1.32),138 if h>=w else 138*h/w)
    s=bpy.context.scene; s.render.film_transparent=True; s.cycles.use_animated_seed=False; s.render.use_persistent_data=True; s.render.fps=FPS
    s.render.image_settings.color_mode='RGBA'
    return y
def posa(y,g,f):
    u=(f%LARGO[g])/LARGO[g]; a=TAU*u; r=y.root; r.location=(0,0,0); r.rotation_euler=(0,0,y.giro)
    respira=.012*math.sin(a); y.walk(0,0,1,0); y.body.location.z=respira
    y.head.rotation_euler=(.03*math.sin(a),math.radians(-5),.05*math.sin(a))
    for k in(-1,1): y.arms(k,{'down':1},wave=.012*math.sin(a))
    if g=='saluda':
        w=ease(min(u,1-u)*6); y.arms(-1,{'wave':w+.001,'down':1-w+.001},wave=.12*math.sin(3*a)*w); y.head.rotation_euler=(0,-.12*w,.05*math.sin(a))
    if g in('celebra','salta'):
        w=1 if g=='salta' else ease(min(u,1-u)*6); n=1 if g=='salta' else 2
        r.location.z=.20*abs(math.sin(n*math.pi*u))*w
        for k in(-1,1): y.arms(k,{'cheer':w+.001,'down':1-w+.001},wave=.08*math.sin(2*a)*w)
        y.head.rotation_euler=(-.12*w,.08*math.sin(a),0)
    if g=='camina':   # en el sitio; en el montaje hay que desplazarlo
        yaw=math.radians(62); r.rotation_euler.z=yaw+y.giro; b=y.walk(u,1,1,yaw)
        for k in(-1,1): y.arms(k,{'down':1},k*b)
        y.head.rotation_euler=(0,0,-yaw*.35)
    y.blink(g in('quieto','saluda') and f%LARGO[g] in(40,41,42))
if __name__=='__main__':
    A=sys.argv[1:]; g,out=A[0],A[1]; os.makedirs(out,exist_ok=True)
    w,h,n=int(A[3]) if len(A)>3 else 1080,int(A[4]) if len(A)>4 else 1350,int(A[5]) if len(A)>5 else 48
    y=monta(w,h,float(A[6]) if len(A)>6 else 0)
    if g=='modelo':
        posa(y,'quieto',0); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out+'/yiltec.blend'))
        bpy.ops.export_scene.gltf(filepath=os.path.abspath(out+'/yiltec.glb'),export_apply=True); sys.exit()
    F=range(LARGO[g]) if len(A)<3 or A[2]=='all' else [int(x) for x in A[2].split(',')]
    for f in F:
        p='%s/%s_%04d.png'%(out,g,f)
        if not os.path.exists(p): posa(y,g,f); shoot(p,w,h,n)
