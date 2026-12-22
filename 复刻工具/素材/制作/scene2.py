# Blender: 三张图。clip=红发卡照片 room=摄像头房间 ; argv: 名字 输出 采样
import bpy,sys,math,random
name,out,spp=sys.argv[1],sys.argv[2],int(sys.argv[3])
random.seed(3)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=spp; S.cycles.use_denoising=True
S.view_settings.view_transform='AgX'
def mat(n,col,rough=.5,noise=None,bump=0,emit=None,coat=0,metal=0,stretch=(1,1,1)):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat
    if emit: b.inputs['Emission Color'].default_value=(*emit[0],1); b.inputs['Emission Strength'].default_value=emit[1]
    if noise:
        co=t.nodes.new('ShaderNodeTexCoord'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch
        nz=t.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=noise[0]; nz.inputs['Detail'].default_value=9; nz.inputs['Distortion'].default_value=.6
        r=t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.68
        r.color_ramp.elements[0].color=(*noise[1],1); r.color_ramp.elements[1].color=(*col,1)
        t.links.new(co.outputs['Object'],mp.inputs[0]); t.links.new(mp.outputs[0],nz.inputs['Vector']); t.links.new(nz.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs['Base Color'])
        if bump:
            bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.01; t.links.new(nz.outputs[0],bp.inputs['Height']); t.links.new(bp.outputs[0],b.inputs['Normal'])
    return m
def box(c,s,m,rot=(0,0,0),bev=.004):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=rot); o=bpy.context.object; o.scale=s
    bpy.ops.object.transform_apply(location=False,rotation=False)
    if bev: d=o.modifiers.new('b','BEVEL'); d.width=bev; d.segments=3
    o.data.materials.append(m); return o
def light(k,loc,e,col,size=.3,rot=(0,0,0)):
    l=bpy.data.lights.new(k,k); l.energy=e; l.color=col
    if k=='AREA': l.size=size
    elif k!='SUN': l.shadow_soft_size=size
    o=bpy.data.objects.new(k,l); o.location=loc; o.rotation_euler=rot; S.collection.objects.link(o); return o
def cam(loc,to,lens,fs=None,foc=None):
    from mathutils import Vector
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=lens; S.camera=o
    if fs: c.dof.use_dof=True; c.dof.aperture_fstop=fs; c.dof.focus_distance=(Vector(foc)-Vector(loc)).length
import os
PH=os.path.join(os.path.dirname(os.path.abspath(__file__)),'ph')
def tex(n,scale,tint=None,split=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; co=t.nodes.new('ShaderNodeTexCoord'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3; t.links.new(co.outputs['Object'],mp.inputs[0])
    def im(k,cs):
        i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f'{PH}/{n}/{k}.jpg'); i.image.colorspace_settings.name=cs; i.projection='BOX'; i.projection_blend=.1; t.links.new(mp.outputs[0],i.inputs[0]); return i.outputs[0]
    c=im('Diffuse','sRGB')
    if tint:
        x=t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; t.links.new(c,x.inputs[6]); x.inputs[7].default_value=(*tint,1); c=x.outputs[2]
    t.links.new(c,b.inputs['Base Color']); t.links.new(im('Rough','Non-Color'),b.inputs['Roughness'])
    nm=t.nodes.new('ShaderNodeNormalMap'); t.links.new(im('nor_gl','Non-Color'),nm.inputs['Color']); t.links.new(nm.outputs[0],b.inputs['Normal']); return m
def model(n,loc,rot,sc=1):
    old=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}/{n}/{n}.gltf'); new=[o for o in bpy.data.objects if o not in old]
    e=bpy.data.objects.new('m',None); S.collection.objects.link(e)
    for o in new:
        if not o.parent: o.parent=e
    e.location=loc; e.rotation_euler=(0,0,rot); e.scale=(sc,)*3
    bpy.context.view_layer.update(); print(n,[tuple(round(v,2) for v in o.dimensions) for o in new])
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; S.view_settings.exposure=1.7 if name=='clip' else .35
bars=mat('bars',(.16,.17,.16),.6,(30,(.25,.11,.05)),.3)
wood=mat('wood',(.30,.15,.07),.38,(3,(.11,.05,.02)),.15,stretch=(1,14,14),coat=.25)
if name=='clip':
    S.render.resolution_x,S.render.resolution_y=1600,1200
    bg.inputs[0].default_value=(.02,.03,.06,1); bg.inputs[1].default_value=.35
    box((0,0,-.02),(1.6,1.0,.04),tex('wood_table_worn',1.6))
    red=mat('red',(.55,.008,.012),.16,coat=1); steel=mat('steel',(.75,.75,.75),.25,metal=1)
    # 蝴蝶结发卡
    # 布面蝴蝶结 + 金属鸭嘴夹：两片绸带鼓起，中间打结
    import mathutils
    cloth=mat('ribbon',(.42,.006,.012),.42,(260,(.30,.004,.009)),.25); cloth.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.5
    objs=[]
    def sheet(f,nu,nv,m,th=.0011):
        vs=[f(u/nu,v/nv) for u in range(nu+1) for v in range(nv+1)]; fs=[(a*(nv+1)+b,(a+1)*(nv+1)+b,(a+1)*(nv+1)+b+1,a*(nv+1)+b+1) for a in range(nu) for b in range(nv)]
        me=bpy.data.meshes.new('s'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('s',me); S.collection.objects.link(o); me.materials.append(m)
        for p in me.polygons: p.use_smooth=True
        d=o.modifiers.new('t','SOLIDIFY'); d.thickness=th; d=o.modifiers.new('u','SUBSURF'); d.levels=d.render_levels=1; objs.append(o)
    for s_ in(-1,1):
        def loop(u,v,s_=s_):      # 绸带绕成一个扁圈，根部收紧有褶
            a=u*2*math.pi; x=.024*(1-math.cos(a)); k=min(1,x/.03); w=.006+.0125*k**.8
            z=.009+.0085*math.sin(a)*k; vv=v*2-1
            pl=.0016*(1-k)*math.sin(vv*11)+.0007*math.sin(vv*5+x*160)
            return (s_*(x+.002),vv*w*(1+.06*math.sin(a)),z+pl+.0012*vv*vv)
        sheet(loop,64,20,cloth)
        def tail(u,v,s_=s_):
            vv=v*2-1; x=.004+.036*u; return (s_*(x*.8+.004*vv*u),-.004-.034*u+.009*vv*(.4+.6*u)*s_*.8,.0065-.005*u+.0014*math.sin(vv*4+u*7))
        sheet(tail,30,14,cloth)
    def knot(u,v):
        a=u*2*math.pi; vv=v*2-1; return (.0068*math.cos(a)*(1-.12*vv*vv)+.0004*math.sin(9*a),vv*.0085,.0105+.0078*math.sin(a)*(1-.15*vv*vv))
    sheet(knot,40,10,cloth)
    objs.append(box((.004,.001,.0016),(.062,.0075,.0012),steel,bev=.0005))
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e)
    for o in objs: o.parent=e
    e.rotation_euler=(0,0,.38); e.scale=(1.3,)*3
    light('POINT',(.03,-.42,.40),3.2,(1,.95,.88),.01)      # 闪光灯
    light('AREA',(-.8,.5,1.1),3.5,(1,.72,.42),.3,(.5,-.6,0))
    cam((-.01,-.24,.21),(.004,.004,.006),46,4,(0,-.005,.01))
else:
    fr=name=='room2'
    S.render.resolution_x,S.render.resolution_y=640,480
    bg.inputs[0].default_value=(.05,.07,.12,1); bg.inputs[1].default_value=.12
    wall=tex('worn_plaster_wall',.45); low=tex('worn_plaster_wall',.45,(.22,.42,.33)); fl=tex('concrete_floor_worn_001',.5)
    cloth=mat('cloth',(.35,.32,.30),.95,(8,(.24,.2,.2)),.4); dark=mat('dark',(.02,.02,.022),.85); hall=mat('hall',(0,0,0),emit=((.35,.5,.75),.10)); door=mat('door',(.20,.12,.07),.55,(3,(.09,.05,.03)),.2,stretch=(12,12,1))
    box((0,0,-.05),(4,5,.1),fl); box((0,2.4,1.4),(4,.1,2.8),wall); box((-1.9,0,1.4),(.1,5,2.8),wall); box((1.9,0,1.4),(.1,5,2.8),wall); box((0,0,2.85),(4,5,.1),wall)
    box((0,2.34,.5),(4,.02,1.0),low); box((-1.84,0,.5),(.02,5,1.0),low); box((1.84,0,.5),(.02,5,1.0),low)
    # 铁床
    box((-1.0,1.35,.50),(.84,1.86,.13),cloth,bev=.05); box((-1.0,2.02,.62),(.6,.34,.12),mat('pil',(.5,.48,.42),.95),bev=.06)
    for x in():
        for y in(.6,2.28): box((x,y,.42),(.04,.04,.84),bars)
    for i in range(0): box((-1.65+i*.24,2.28,.65),(.02,.02,.42),bars,bev=0)
    model('old_bed_frame',(-1.0,1.35,0),0)
    # 门：第二张里门开了一条缝，门外站着人
    a=1.35 if fr else 0
    box((.95,2.335,1.0),(.95,.02,2.1),hall,bev=0)
    hx=.52; L=.86
    box((hx+L/2*math.cos(a),2.29-L/2*math.sin(a),1.0),(L,.04,2.0),door,rot=(0,0,-a))
    for x in(.48,1.42): box((x,2.31,1.02),(.07,.08,2.08),bars)
    box((.95,2.31,2.08),(1.0,.08,.07),bars)
    if fr:
        o=[];b=dark
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.115,location=(1.18,2.12,1.66)); h=bpy.context.object; h.scale=(.85,.95,1.15); h.data.materials.append(b); bpy.ops.object.shade_smooth()
        box((1.18,2.12,1.18),(.46,.24,.66),b,bev=.1); box((1.18,2.12,.5),(.34,.22,.95),b,bev=.07); box((.93,2.08,1.12),(.11,.13,.62),b,bev=.05); box((1.42,2.12,1.12),(.11,.13,.62),b,bev=.05); box((1.18,2.12,1.52),(.13,.13,.16),b,bev=.04)
        light('SPOT',(1.2,3.6,1.9),0,(1,1,1))
    # 椅子上的发卡、灯泡
    model('painted_wooden_chair_01',(.08,1.25,0),-.35); box((.06,1.2,.475),(.085,.035,.03),mat('rb',(.5,.005,.01),.5),rot=(0,0,.4),bev=.01)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.045,location=(.15,1.2,2.25)); bpy.context.object.data.materials.append(mat('bulb',(1,1,1),emit=((1,.62,.28),22)))
    box((.15,1.2,2.55),(.008,.008,.6),dark,bev=0)
    light('POINT',(.15,1.2,2.15),26,(1,.62,.28),.05)
    light('AREA',(0,-1.6,1.0),5,(.45,.6,1),.5,(math.pi/2,0,0))
    S.render.resolution_percentage=100; cam((-.05,-1.7,1.35),(.1,2.2,1.0),23)
S.render.image_settings.file_format='PNG'; S.render.filepath=out; bpy.ops.render.render(write_still=True)
