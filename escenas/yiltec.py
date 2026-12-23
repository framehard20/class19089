"""Yiltec articulado: brazos y piernas que se pueden mover fotograma a fotograma."""
from kit import *
def lerp(a,b,t): return a+(b-a)*t
def ease(t): t=max(0,min(1,t)); return t*t*(3-2*t)
def V(*a): return Vector(a)
class Yiltec:
    """pies en z=0 y mira a -Y; `root` lo coloca en la escena y `step` lo mueve"""
    def __init__(s,M,scale=.8):
        s.root=empty('yiltec',s=scale); s.scale=scale; C=character(s.root,M,'down','down','stand'); s.body,s.head,s.eyes=C['body'],C['head'],C['eyes']
        # se quitan los brazos y piernas fijos
        dead=[o for o in D.objects if o.name.startswith(('foot','arm')) or (o.type=='CURVE' and o.data.materials[0]==M['pant'])]
        dead+=[c for o in dead for c in o.children_recursive]
        for o in set(dead): D.objects.remove(o)
        s.arm={};s.hand={};s.fingers={};s.cuff={};s.leg={};s.foot={}
        for k in(-1,1):
            s.arm[k]=tube([(0,0,0),(0,0,-.2),(0,0,-.5)],.165,M['hood'],s.body,[1.05,1,.95]); ball((k*.42,0,1.33),.176,M['hood'],s.body)
            h=s.hand[k]=empty('hand',par=s.body); torus((0,0,-.17),.125,.055,M['hood2'],h)
            ball((0,0,0),(.155,.13,.165),M['skin'],h); ball((-k*.13,-.02,0),(.06,.06,.10),M['skin'],h,rot=(0,-k*.7,0))
            f=s.fingers[k]=empty('dedos',par=h)
            for x in(-.09,0,.09): ball((x,0,.15),(.052,.055,.11),M['skin'],f,rot=(0,x*2.6,0))
            s.leg[k]=tube([(0,0,.6),(0,0,.4),(0,0,.16)],.165,M['pant'],s.root,[1.1,1,.95])
            f=s.foot[k]=empty('foot',par=s.root)
            ball((0,0,.02),(.175,.27,.14),M['shoe'],f); box((0,-.01,-.06),(.36,.56,.09),M['sole'],.044,f); torus((0,.08,.10),.125,.04,M['sole'],f)
            for q in range(3): tube([(-.07,-.10-.055*q,.145-.018*q),(0,-.105-.055*q,.165-.018*q),(.07,-.10-.055*q,.145-.018*q)],.011,M['sole'],f)
    @staticmethod
    def bend(o,P):
        for b,p in zip(o.data.splines[0].bezier_points,P):
            b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
        o.data.update_tag()
    def pose_arm(s,k,elbow,hand,fingers=0):
        """codo y muñeca relativos al hombro; x hacia fuera"""
        sh=V(k*.42,0,1.33); e=sh+V(k*elbow[0],elbow[1],elbow[2]); w=sh+V(k*hand[0],hand[1],hand[2])
        s.bend(s.arm[k],(sh,e,w)); d=(w-e).normalized(); s.hand[k].location=w+d*.17; s.hand[k].rotation_euler=d.to_track_quat('Z','Y').to_euler()
        s.fingers[k].scale=(1,1,max(.35,fingers)); 
    def pose_leg(s,k,foot,pitch=0,sit=0):
        """foot: tobillo en el espacio de root"""
        hip=s.body.matrix_basis@V(k*.20,-.05*sit,lerp(.62,.60,sit)); f=Vector(foot); mid=(hip+f)/2; L=.27
        up=math.sqrt(max(.0004,L*L-min(L*L,((f-hip).length/2)**2)))
        knee=mid+V(0,-1,0)*up
        if sit: knee=knee.lerp(hip+V(k*.05,-.50,.0),sit)
        s.bend(s.leg[k],(hip,knee,f+V(0,.05,.02))); s.foot[k].location=f+V(k*.01,-.09,-.05); s.foot[k].rotation_euler=(pitch,0,0)
    ARMS={'down':((.23,-.02,-.28),(.24,-.16,-.58)),'wave':((.34,-.10,.06),(.50,-.20,.50)),'edge':((.32,-.03,-.10),(.52,-.10,-.22)),
          'hold':((.26,-.16,-.30),(.02,-.46,-.34)),'cheer':((.32,-.06,.12),(.42,-.12,.60)),'reach':((.24,-.22,-.24),(.02,-.56,-.44))}
    def arms(s,k,mix,swing=0,wave=0):
        """mix: {pose: peso}"""
        t=sum(mix.values()); e=V(0,0,0); h=V(0,0,0)
        for n,w in mix.items(): e+=V(*s.ARMS[n][0])*(w/t); h+=V(*s.ARMS[n][1])*(w/t)
        e.y+=swing*.12; h.y+=swing*.34; h.z+=abs(swing)*.05; h.x+=wave
        up=(mix.get('wave',0)+mix.get('cheer',0))/t
        s.pose_arm(k,e,h,up)
    def walk(s,phase,amt,travel,yaw,carry=0,ground=None):
        """phase en ciclos, amt 0..1, travel +1/-1 en X del mundo. Devuelve el balanceo"""
        A=.30*amt; d=Vector((travel,0,0)); d.rotate(Euler((0,0,-yaw)))
        bob=-.035*amt+.035*amt*math.cos(4*math.pi*phase+math.pi); s.body.location=(0,0,bob); s.body.rotation_euler=(0.09*amt*(1-carry)-.05*carry,.045*amt*math.sin(2*math.pi*phase),0)
        for k in(-1,1):
            p=(phase+(0 if k<0 else .5))%1
            if p<.5: x=A*(1-4*p); z=0
            else: q=(p-.5)*2; x=-A+2*A*ease(q); z=.15*amt*math.sin(math.pi*q)
            f=V(k*.22,0,.16+z)+d*x
            if ground: f.z+=ground(s.root.location.x+travel*x*s.scale)/s.scale
            s.pose_leg(k,f,pitch=(-.35*amt*math.sin(2*math.pi*p) if p>.5 else 0)*-1)
        return math.sin(2*math.pi*phase)*amt
    def blink(s,on):
        for e in s.eyes: e.scale=(.054,.02,.012 if on else .092)
