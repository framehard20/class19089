import bpy, math, sys
from mathutils import Vector, Euler
D=bpy.data
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.use_denoising=True
    s.cycles.max_bounces=8; s.cycles.sample_clamp_indirect=6; s.cycles.adaptive_threshold=.03
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    w=D.worlds.new('w'); s.world=w; w.use_nodes=True
    return s
def world(c,st):
    b=bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value=(*c,1); b.inputs[1].default_value=st
def mat(n,c,rough=.5,metal=0,emit=0,coat=0,sss=0,sheen=0,bump=None,trans=0,ior=1.5):
    m=D.materials.new(n); m.use_nodes=True; t=m.node_tree; p=t.nodes['Principled BSDF']; I=p.inputs
    I['Base Color'].default_value=(*c,1); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal
    I['IOR'].default_value=ior
    if emit: I['Emission Color'].default_value=(*c,1); I['Emission Strength'].default_value=emit
    if coat: I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.05
    if sss: I['Subsurface Weight'].default_value=sss; I['Subsurface Scale'].default_value=.05
    if sheen: I['Sheen Weight'].default_value=sheen
    if trans: I['Transmission Weight'].default_value=trans
    if bump:
        n_=t.nodes.new('ShaderNodeTexNoise'); n_.inputs['Scale'].default_value=bump[0]; n_.inputs['Detail'].default_value=6
        tc=t.nodes.new('ShaderNodeTexCoord'); t.links.new(tc.outputs['Object'],n_.inputs['Vector'])
        b=t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump[1]; b.inputs['Distance'].default_value=.01
        t.links.new(n_.outputs[0],b.inputs['Height']); t.links.new(b.outputs[0],I['Normal'])
    return m
def fin(o,m,par=None,smooth=True):
    if m: o.data.materials.append(m)
    if smooth and o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=True
    if par: o.parent=par
    return o
def empty(n,loc=(0,0,0),rot=(0,0,0),par=None,s=1):
    e=D.objects.new(n,None); bpy.context.collection.objects.link(e); e.location=loc;e.rotation_euler=rot;e.scale=(s,)*3; e.parent=par; return e
def ball(loc,s,m,par=None,rot=(0,0,0),seg=64):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,location=loc,rotation=rot); o=bpy.context.object; o.scale=s if hasattr(s,'__len__') else (s,)*3
    return fin(o,m,par)
def box(loc,dim,m,bev=.05,par=None,rot=(0,0,0),seg=6):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev;b.segments=seg; b.limit_method='NONE'
    o=fin(o,m,par); 
    o.modifiers.new('wn','WEIGHTED_NORMAL'); return o
def cyl(loc,r,h,m,bev=.02,par=None,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,vertices=96,location=loc,rotation=rot); o=bpy.context.object
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev;b.segments=5; b.angle_limit=.6
    fin(o,m,par); o.modifiers.new('wn','WEIGHTED_NORMAL'); return o
def torus(loc,R,r,m,par=None,rot=(0,0,0),scale=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=96,minor_segments=24,location=loc,rotation=rot); o=bpy.context.object;o.scale=scale
    return fin(o,m,par)
def tube(pts,r,m,par=None,radii=None):
    c=D.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=10; c.resolution_u=24; c.use_fill_caps=True
    s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for i,p in enumerate(pts):
        b=s.bezier_points[i]; b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
        if radii:b.radius=radii[i]
    o=D.objects.new('t',c); bpy.context.collection.objects.link(o); c.materials.append(m); o.parent=par; return o
def poly(pts,depth,m,bev=.05,par=None,loc=(0,0,0),rot=(0,0,0)):
    c=D.curves.new('p','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=depth; c.bevel_depth=bev;c.bevel_resolution=6
    s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,0,1)
    s.use_cyclic_u=True
    o=D.objects.new('p',c); bpy.context.collection.objects.link(o); c.materials.append(m); o.parent=par; o.location=loc;o.rotation_euler=rot; return o
def rounded(w,h,r,n=12):
    P=[]
    for cx,cy,a in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(n+1):
            t=math.radians(a+90*i/n); P.append((cx+r*math.cos(t),cy+r*math.sin(t)))
    return P
def aim(o,t):
    o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def area(loc,tgt,size,power,c,sy=None,spread=180):
    l=D.lights.new('a','AREA'); l.energy=power;l.color=c;l.size=size
    if sy:l.shape='RECTANGLE';l.size_y=sy
    l.spread=math.radians(spread)
    o=D.objects.new('a',l); bpy.context.collection.objects.link(o); o.location=loc; aim(o,tgt); return o
def spot(loc,tgt,ang,power,c,r=.2):
    l=D.lights.new('s','SPOT'); l.energy=power;l.color=c;l.spot_size=math.radians(ang);l.spot_blend=.4;l.shadow_soft_size=r
    o=D.objects.new('s',l); bpy.context.collection.objects.link(o); o.location=loc; aim(o,tgt); return o
def cam(loc,tgt,lens,fstop=None):
    c=D.cameras.new('c'); c.lens=lens; o=D.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=loc; aim(o,tgt); bpy.context.scene.camera=o
    if fstop: c.dof.use_dof=True;c.dof.focus_distance=(Vector(tgt)-Vector(loc)).length;c.dof.aperture_fstop=fstop
    return o
def shoot(path,w,h,samples):
    s=bpy.context.scene; s.render.resolution_x=w;s.render.resolution_y=h;s.cycles.samples=samples; s.render.filepath=path
    s.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)

# ---------- personaje: muneco de vinilo con capucha y visor ----------
def character(par, M, armR='wave', armL='down', legs='stand', eyes='open'):
    """alto ~2.9, pies en z=0, mira a -Y"""
    C={}
    body=empty('body',par=par); C['body']=body
    # torso
    ball((0,0,1.02),(.50,.41,.56),M['hood'],body)
    torus((0,0,.60),.40,.075,M['hood2'],body,scale=(1.02,.86,1))
    # bolsillo
    ball((0,-.24,.84),(.30,.225,.17),M['hood2'],body)
    # cremallera / logo
    # cabeza
    head=empty('head',loc=(0,0,1.55),par=body); C['head']=head
    hood=ball((0,.03,.52),(.72,.68,.66),M['hood'],head)
    # punta trasera de capucha
    ball((0,.38,.62),(.42,.42,.40),M['hood'],head)
    # borde capucha
    torus((0,-.46,.50),.51,.10,M['hood2'],head,rot=(math.radians(90),0,0),scale=(1.04,.92,1))
    # visor
    ball((0,-.47,.50),(.50,.25,.44),M['visor'],head)
    C['eyes']=[]
    for x in(-.17,.17):
        e=ball((x,-.706,.53),(.054,.02,.092),M['eye'],head); C['eyes'].append(e)
    # sonrisa
    tube([(-.085,-.703,.375),(0,-.710,.335),(.085,-.703,.375)],.016,M['eye'],head)
    # cordones
    for x in(-.17,.17):
        tube([(x*.9,-.40,1.52),(x*1.1,-.47,1.36),(x*1.0,-.455,1.14)],.021,M['cord'],body)
        cyl((x*1.0,-.455,1.10),.028,.10,M['metal'],.006,body)
    def arm(side,pose):
        s=side; sh=Vector((s*.42,0,1.33))
        a=empty('arm',loc=sh,par=body)
        if pose=='wave': P=[(0,0,0),(s*.34,-.10,.06),(s*.50,-.20,.50)]; 
        elif pose=='down': P=[(0,0,0),(s*.23,-.02,-.28),(s*.24,-.16,-.58)]
        elif pose=='edge': P=[(0,0,0),(s*.32,-.03,-.10),(s*.52,-.10,-.22)]
        elif pose=='hold': P=[(0,0,0),(s*.24,-.18,-.30),(s*.02,-.50,-.28)]
        elif pose=='point': P=[(0,0,0),(s*.32,-.18,.0),(s*.62,-.40,.16)]
        tube(P,.165,M['hood'],a,[1.05,1,.95]); ball((0,0,0),.176,M['hood'],a)
        e=Vector(P[-1]); d=(e-Vector(P[-2])).normalized()
        q=d.to_track_quat('Z','Y').to_euler()
        torus(e,.125,.055,M['hood2'],a,rot=q)
        h=empty('hand',loc=e+d*.17,rot=q,par=a)
        ball((0,0,0),(.155,.13,.165),M['skin'],h)
        # pulgar y dedos
        ball((-s*.13,-.02,-.0),(.06,.06,.10),M['skin'],h,rot=(0,-s*.7,0))
        if pose in('wave',):
            for i,x in enumerate((-.09,0,.09)):
                ball((x,0,.15),(.052,.055,.11),M['skin'],h,rot=(0,x*2.6,0))
        return a
    C['armR']=arm(-1,armR); C['armL']=arm(1,armL)
    def leg(s):
        if legs=='stand': P=[(s*.20,0,.62),(s*.22,0,.36),(s*.23,0,.16)]; foot=(s*.24,-.09,.11); fr=0
        elif legs=='step' and s<0: P=[(s*.20,0,.62),(s*.26,-.34,.50),(s*.27,-.40,.17)]; foot=(s*.27,-.50,.11); fr=0
        elif legs=='step': P=[(s*.20,0,.62),(s*.23,.05,.38),(s*.24,.16,.18)]; foot=(s*.25,.07,.11); fr=0
        elif legs=='sit': P=[(s*.20,-.05,.60),(s*.25,-.55,.60),(s*.26,-.66,.22)]; foot=(s*.27,-.76,.10); fr=0
        tube(P,.165,M['pant'],body,[1.1,1,.95])
        f=empty('foot',loc=foot,par=body)
        ball((0,0,.02),(.175,.27,.14),M['shoe'],f)
        box((0,-.01,-.06),(.36,.56,.09),M['sole'],.044,f)
        torus((0,.08,.10),.125,.04,M['sole'],f)
        for k in range(3): tube([(-.07,-.10-.055*k,.145-.018*k),(0,-.105-.055*k,.165-.018*k),(.07,-.10-.055*k,.145-.018*k)],.011,M['sole'],f)
    leg(-1);leg(1)
    return C
def palette():
    return dict(
      hood=mat('hood',(.86,.80,.70),.85,sheen=.5,bump=(140,.35)),
      hood2=mat('hood2',(.74,.67,.57),.9,sheen=.5,bump=(170,.5)),
      visor=mat('visor',(.004,.004,.006),.06,coat=1),
      eye=mat('eye',(1,.93,.80),emit=9),
      cord=mat('cord',(.9,.13,.02),.5), metal=mat('metal',(.9,.9,.92),.2,1),
      skin=mat('skin',(.012,.012,.014),.42,coat=.3),
      pant=mat('pant',(.02,.022,.028),.85,sheen=.3,bump=(120,.4)),
      shoe=mat('shoe',(.88,.07,.012),.35,coat=.6), sole=mat('sole',(.93,.9,.85),.5),
    )
