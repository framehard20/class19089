import sys,os,time
from yiltec import *
import escenas as S, random
FPS=20
from inicio import BORDE
def yaw_to(cur,t,k): return lerp(cur,t,k)
# ---------- monedas: de lo que gastaba a lo que ahorra ----------
H=.084; LX=(-.25,-1.10,-1.95); RX=(2.55,1.75,.95); LANE=.62; FRONT=-.42
def monedas():
    random.seed(4); M=S.stage(); gold=mat('gold',(1,.70,.24),.27,1,coat=.3); gold2=mat('gold2',(1,.55,.13),.3,1)
    area((-.6,-7,7.5),(-.5,0,.8),4,600,(1,.93,.8)); area((-6,-2,2),(-1.5,0,1),1.6,150,(1,.9,.7),sy=3)
    def coin(par,j):
        e=empty('c',loc=(random.uniform(-.03,.03),random.uniform(-.03,.03),.046+j*H),rot=(0,0,random.uniform(0,6)),par=par)
        cyl((0,0,0),.38,.080,gold,.02,e); torus((0,0,.038),.33,.016,gold2,e); S.text('$',.42,.008,gold2,(0,-.14,.040),(0,0,0),e,.006); return e
    P=[];
    for x in LX: p=empty('pila',loc=(x,FRONT,0)); P.append((p,[coin(p,j) for j in range(12)]))
    p=empty('quedan',loc=(-2.85,FRONT,0)); [coin(p,j) for j in range(4)]
    y=Yiltec(M,.86); cam((0,-12.2,2.9),(0,0,1.12),64,2.8)
    # guion: (tipo, desde, hasta, pila, segundos)
    v=2.5; G=[]; pos=LX[0]
    for i in range(3):
        G.append(('coge',LX[i],LX[i],i,.5)); G.append(('lleva',LX[i],RX[i],i,(RX[i]-LX[i])/v+.15)); G.append(('deja',RX[i],RX[i],i,.45))
        if i<2: G.append(('vuelve',RX[i],LX[i+1],i,(RX[i]-LX[i+1])/v+.15))
    G.append(('celebra',RX[2],RX[2],2,1.5)); G.append(('fin',RX[2],LX[0],2,1.0))
    T=[]; t=0
    for g in G: T.append((t,g)); t+=g[4]
    N=round(t*FPS); home=[[c.location.copy() for c in cs] for _,cs in P]
    side=math.radians(62)
    def step(f):
        t=(f%N)/FPS
        t0,(k,a,b,i,d)=[x for x in T if x[0]<=t+1e-6][-1]; u=(t-t0)/d; order=[x[1] for x in T].index((k,a,b,i,d)); e=ease(u)
        for j,(p,cs) in enumerate(P):
            done=j<i or (j==i and k in('vuelve','celebra','fin')); p.location=(RX[j] if done else LX[j],FRONT,0); p.rotation_euler=(0,0,0)
            for c,h in zip(cs,home[j]): c.location=h; c.scale=(1,1,1)
        r=y.root; carry=0; sw=0; x=a; prevside=0
        if k in('coge','deja'):
            c=e if k=='coge' else 1-e          # 1 = en brazos
            y.root.rotation_euler.z=0; entry=(-side if i else -side) if k=='coge' else side; ex=side if k=='coge' else -side
            if k=='deja' and i==2: ex=0
            # gira hacia la camara, coge o deja, y se vuelve a girar
            yaw=lerp(entry,0,ease(u/.35)) if u<.35 else lerp(0,ex,ease((u-.7)/.3)) if u>.7 else 0
            r.location=(x,LANE,0); r.rotation_euler.z=yaw; y.walk(0,0,1,yaw)
            c=ease((u-.2)/.5) if k=='coge' else 1-ease((u-.2)/.5)
            y.body.rotation_euler.x=.30*math.sin(math.pi*u); y.body.location.z=-.10*math.sin(math.pi*u)
            m={'reach':1-c+.001,'hold':c+.001}
            if u<.2 and k=='coge': m={'down':1-u/.2+.001,'reach':u/.2+.001}
            if u>.75 and k=='deja': m={'reach':1-(u-.75)/.25+.001,'down':(u-.75)/.25+.001}
            for s in(-1,1): y.arms(s,m)
            y.head.rotation_euler=(.18*math.sin(math.pi*u),0,-yaw*.35)
            p,cs=P[i]; o=Vector((0,-.70,0)); o.rotate(Euler((0,0,yaw))); hold=Vector((x,LANE,.29))+o; p.location=Vector((x,FRONT,0)).lerp(hold,c)
        elif k in('lleva','vuelve') or (k=='fin'):
            x=lerp(a,b,lerp(u,e,.35)); tr=1 if b>a else -1; car=k=='lleva'
            amt=ease(min(u,1-u)*7); yaw=tr*side
            if k=='fin': yaw=lerp(0,-side,ease(u*5))
            ph=abs(x-a)/(1.2*.86)
            r.location=(x,LANE,0); r.rotation_euler.z=yaw; s0=y.walk(ph,amt,tr,yaw,1 if car else 0)
            for s in(-1,1): y.arms(s,{'hold':1} if car else {'down':1},0 if car else s*s0)
            y.head.rotation_euler=(0,0,-yaw*.35)
            if car:
                p,cs=P[i]; o=Vector((0,-.70,0)); o.rotate(Euler((0,0,yaw))); p.location=Vector((x,LANE,.29+.03*math.cos(4*math.pi*ph)*amt))+o
                for j,(c,h) in enumerate(zip(cs,home[i])): c.location=h+Vector((-tr*.0010*j*j*amt*(1+.5*math.sin(4*math.pi*ph)),0,0))
            if k=='fin':
                # el mes siguiente: vuelve a haber gasto a la izquierda
                for q,(p,cs) in enumerate(P):
                    p.location=(RX[q],FRONT,0) if u<.38 else (LX[q],FRONT,0)
                    for j,(c,h) in enumerate(zip(cs,home[q])):
                        if u<.38: g=1-ease((u-(11-j)*.018-.02)/.14); c.scale=(max(g,.001),)*3
                        else:
                            g=(u-.38-j*.034-q*.03)/.14; c.scale=(1,1,1) if g>0 else (.001,)*3; c.location=h+Vector((0,0,1.5*(1-min(1,max(0,g)))**2))
        else: # celebra
            r.location=(x,LANE,abs(math.sin(2*math.pi*u))*.22*(1 if u<.99 else 0)); r.rotation_euler.z=0; y.walk(0,0,1,0)
            w=ease(min(u,1-u)*6)
            for s in(-1,1): y.arms(s,{'cheer':w+.001,'down':1-w+.001},wave=.10*math.sin(6*math.pi*u)*w)
            y.head.rotation_euler=(-.12*w,.10*math.sin(4*math.pi*u),0)
        y.blink((f%53) in(20,21))
    return N,step,(832,520)
# ---------- precio: pasea por encima del 20 €, se sienta en el 0 y en el 2 ----------
def precio():
    M=S.stage(); num=mat('num',(.92,.84,.70),.28,coat=1)
    o=S.text('20€',3.0,.36,num,(0,0,.06),(math.radians(90),0,0),bev=.045); o.data.space_character=1.05
    torus((0,3.2,2.5),2.75,.045,mat('ring',(1,.16,.03),emit=14),rot=(math.radians(90),0,0))
    cam((0,-12.2,2.5),(0,0,2.18),72,2.8)
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); sc=bpy.context.scene
    n=241; X=[-3+6*i/(n-1) for i in range(n)]; Z=[]
    for x in X:
        z=0
        for yy in(-.15,.15):
            hit,p,*_=sc.ray_cast(dg,Vector((x,yy,8)),Vector((0,0,-1)))
            if hit: z=max(z,p.z)
        Z.append(z)
    B=[max(Z[max(0,i-9):i+10]) for i in range(n)]; B=[sum(B[max(0,i-7):i+8])/len(B[max(0,i-7):i+8]) for i in range(n)]
    def g(x):
        q=(x+3)/6*(n-1); q=max(0,min(n-1.001,q)); i=int(q); return lerp(B[i],B[i+1],q-i)
    top=max(B); xs=[x for x,b in zip(X,Z) if b>top-.45]; print('ALTURA',top,'X',xs[0],xs[-1],[round(z,2) for z in Z[::8]])
    a=xs[0]+.30; b=xs[-1]-.42; bb=o.bound_box; w=[v[0] for v in bb]; x0,x1=min(w),max(w)
    two=x0+(x1-x0)*.165; zero=x0+(x1-x0)*.49; print('dos',two,'cero',zero,'rango',a,b)
    y=Yiltec(M,.74); side=math.radians(62); v=1.45
    G=[]; 
    def go(p,q): G.append(('anda',p,q,abs(q-p)/v+.12))
    go(two,b); go(b,zero); G.append(('sienta',zero,zero,2.3)); go(zero,b); go(b,two); G.append(('sienta',two,two,2.3))
    T=[];t=0
    for x in G: T.append((t,x)); t+=x[3]
    N=round(t*FPS)
    def yw(i): _,p,q,_=G[i%len(G)]; return (side if q>p else -side) if G[i%len(G)][0]=='anda' else 0
    def step(f):
        t=(f%N)/FPS; i=max(j for j,x in enumerate(T) if x[0]<=t+1e-6); t0,(k,p,q,d)=T[i]; u=(t-t0)/d; r=y.root
        if k=='anda':
            x=lerp(p,q,lerp(u,ease(u),.35)); tr=1 if q>p else -1; amt=ease(min(u,1-u)*6); ph=abs(x-p)/(1.2*y.scale)
            yaw=yw(i)
            if u*d<.22: yaw=lerp((yw(i-1)+yw(i))/2,yaw,ease(u*d/.22))
            if (1-u)*d<.22: yaw=lerp((yw(i+1)+yw(i))/2,yaw,ease((1-u)*d/.22))
            z=g(x); r.location=(x,0,z); r.rotation_euler=(0,0,yaw)
            s0=y.walk(ph,amt,tr,yaw,0,lambda xx:g(xx)-z)
            for s in(-1,1): y.arms(s,{'down':1,'edge':.35},s*s0)
            y.head.rotation_euler=(0,.05*s0,-yaw*.35)
        else:
            s=ease(min(u*d,(1-u)*d)/.45); hop=math.sin(math.pi*min(1,min(u*d,(1-u)*d)/.45))
            e0=yw(i-1)/2; e1=yw(i+1)/2; yaw=(e0 if u<.5 else e1)*(1-s); x=p
            r.location=(x,-.13*s,g(x)+(-.44*y.scale)*s+.10*hop); r.rotation_euler=(0,0,yaw)
            y.body.location=(0,0,0); y.body.rotation_euler=(-.04*s,0,0); tt=u*d
            for m in(-1,1):
                kick=.16*math.sin(2*math.pi*tt*1.3+(0 if m<0 else math.pi))
                st=V(m*.22,0,.16); si=V(m*.26,-.62-kick*.8,.24+abs(kick)*.3); y.pose_leg(m,st.lerp(si,s),-.5*kick*s,s)
            w=ease((tt-.55)/.25)*ease((d-.55-tt)/.25)
            y.arms(-1,{'wave':w+.001,'edge':(1-w)*s+.001,'down':1-s+.001},wave=.13*math.sin(2*math.pi*tt*2.2)*w); y.arms(1,{'edge':s+.001,'down':1-s+.001})
            y.head.rotation_euler=(.06*s,.12*math.sin(2*math.pi*tt*1.1)*w,-yaw*.35)
        y.blink((f%47) in(20,21))
    return N,step,(600,600)
# ---------- materias: bucles de ida y vuelta ----------
def tema(n):
    h=S.tema(n); N=30; L={k:(o.location.copy(),o.rotation_euler.copy(),o.scale.copy()) for k,o in h.items() if hasattr(o,'location')}
    def step(f):
        a=2*math.pi*(f%N)/N if False else math.pi*f/N; c=.5-.5*math.cos(a); s=c*2-1   # f de 0 a N: ida; el video lo repite al reves
        def rot(k,x=0,y=0,z=0): q=L[k][1]; h[k].rotation_euler=(q[0]+x,q[1]+y,q[2]+z)
        def loc(k,x=0,y=0,z=0): h[k].location=L[k][0]+Vector((x,y,z))
        if n=='animados':
            w=math.sin(3*a); rot('armR',0,.20*w,0); rot('head',0,.10*s,.06*s); loc('play',0,0,.07*s); rot('play',0,0,.16*s); rot('bar',0,0,.20*(.5-.5*math.cos(2*a))*1.4-.05); loc('clap',0,0,.03*s)
        if n=='codigo':
            loc('lt',-.10*c,0,.05*c); loc('gt',.10*c,0,.05*c); rot('sl',0,.12*s,0); loc('sl',0,-.05*c,.06*c); loc('play',0,0,.08*s); rot('play',0,0,.2*s)
        if n=='edicion': loc('ph',lerp(-1.15,.78,c)); rot('tl',0,0,.05*s)
        if n=='webs':
            rot('web',0,0,.16*s)
            for i,k in enumerate(('b0','b1','b2','b3')): loc(k,0,0,.10*max(0,math.sin(a*1.0+i*.35-.5))**2)
        if n=='metricas':
            for i,k in enumerate(('b0','b1','b2')):
                g=lerp(.45,1,ease(c*1.5-i*.2)); o=h[k]; H0=h['h'][i]; o.scale.z=g; o.location.z=.34+H0*g/2
            G=[lerp(.45,1,ease(c*1.5-i*.2)) for i in range(3)]; pts=[(-.8,-.4,1.35*lerp(.75,1,G[0])),(-.2,-.4,1.8*lerp(.6,1,G[1])),(.3,-.4,1.95*lerp(.62,1,G[2])),(.95,-.4,2.75*lerp(.62,1,G[2]))]
            Yiltec.bend(h['ln'],pts); h['dot'].location=pts[3]
        if n=='carrera': loc('cap',0,0,.10*s); rot('cap',.05*s,0,.28*s); h['tas'].rotation_euler=(.18*math.sin(2*a),.18*math.sin(2*a),0)
    return N+1,step,(480,480)
if __name__=='__main__':
    n,which,samples,out=sys.argv[1],sys.argv[2],int(sys.argv[3]),sys.argv[4]
    N,step,(w,h)=(globals()[n]() if n in('monedas','precio') else tema(n)); print('FOTOGRAMAS',N,flush=True)
    s=bpy.context.scene; s.render.use_persistent_data=True; s.cycles.max_bounces=5; s.cycles.use_animated_seed=False; s.cycles.adaptive_threshold=.05
    k=float(sys.argv[5]) if len(sys.argv)>5 else 1
    # lo que no cambia (borde de arriba y de abajo) se genera una sola vez, con mas calidad
    if which=='cartel':   # imagen fija con el mismo encuadre que el primer fotograma del bucle
        from inicio import INICIO
        s.cycles.max_bounces=8; step(INICIO.get(n,0)); shoot(out+'.png',int(w*k),int(h*k),samples); sys.exit()
    if which=='fondo':
        step(0); shoot(out+'.png',int(w*k),int(h*k),96); sys.exit()
    if k>=1:
        s.render.use_border=True; x0,x1,y0,y1=BORDE.get(n,(0,1,.24,.96))
        s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=x0,x1,y0,y1
    F=range(N) if which=='all' else [int(x) for x in which.split(',')] if ':' not in which else range(*[int(x) for x in which.split(':')])
    os.makedirs(out,exist_ok=True)
    for f in F:
        if f>=N: continue
        p='%s/%04d.png'%(out,f)
        if os.path.exists(p) and which!='test': continue
        t=time.time(); step(f); shoot(p,int(w*k),int(h*k),samples); print('F',f,round(time.time()-t,1),flush=True)
