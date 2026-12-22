import bpy,sys,math,json,random
from mathutils import Vector
light_,out,spp,pct=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); PH='ph'
src=open('scene2.py').read(); a=src.index("def mat("); b=src.index("w=bpy.data.worlds.new('w')")
import os; bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=spp; S.cycles.use_denoising=True; S.cycles.sample_clamp_indirect=4
code=src[a:b].replace("PH=os.path.join(os.path.dirname(os.path.abspath(__file__)),'ph')",''); exec(code)
S.view_settings.view_transform='Standard'
S.render.resolution_x,S.render.resolution_y,S.render.resolution_percentage=2304,1296,pct
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0
beige=mat('beige',(.50,.47,.39),.42,(180,(.46,.43,.35)),.05); beige2=mat('beige2',(.36,.34,.28),.5); black=mat('blk',(.012,.012,.014),.35); key=mat('key',(.56,.54,.47),.45); rub=mat('rub',(.02,.02,.022),.8)
desk=tex('wood_table_001',.9,(.75,.68,.6)); box((0,-.1,-.02),(2.2,1.0,.04),desk,bev=.006)
wall=tex('grey_plaster_02',.8,(.78,.80,.70)); box((0,.62,.8),(4,.04,3.2),wall,bev=0); 
# 显示器：前框 + 往后收窄的机身
C=Vector((0,0,.285)); W,H=.372,.279; tilt=math.radians(-3)
par=bpy.data.objects.new('mon',None); S.collection.objects.link(par); parts=[]
def fr(c,s,m,bev=.008): o=box(c,s,m,bev=bev); parts.append(o); return o
o=fr((0,.0,-.010),(W+.088,.06,H+.118),beige,0); cut=box((0,0,0),(W+.006,.3,H+.006),black,bev=.012)
bpy.context.view_layer.objects.active=o; m=o.modifiers.new('b','BOOLEAN'); m.object=cut; m.operation='DIFFERENCE'; bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(cut)
d=o.modifiers.new('v','BEVEL'); d.width=.011; d.segments=5; d.limit_method='ANGLE'; bpy.ops.object.shade_smooth_by_angle(angle=.6)
for s in(-1,1): fr((s*(W/2+.003),.004,0),(.012,.03,H+.012),black,.003); fr((0,.004,s*(H/2+.003)),(W+.012,.03,.012),black,.003)
fr((0,.12,0),(W+.05,.2,H+.05),beige2,.04); fr((0,.27,0),(W*.72,.2,H*.75),beige2,.05)
for i in range(5): fr((.085+i*.022,-.031,-H/2-.044),(.012,.006,.006),beige2,.002)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.0028,location=(.075-.02,-.031,-H/2-.044)); o=bpy.context.object; o.data.materials.append(mat('led',(0,0,0),emit=((.1,1,.2),6 if light_=='screen' else 0))); parts.append(o)
# 屏幕玻璃：微微外凸
n=24; vs=[];fs=[]
for j in range(n+1):
    for i in range(n+1):
        u,v=i/n*2-1,j/n*2-1; vs.append((u*W/2,.006-.007*(1-(u*u+v*v)/2),v*H/2))
for j in range(n):
    for i in range(n): k=j*(n+1)+i; fs.append((k,k+1,k+n+2,k+n+1))
me=bpy.data.meshes.new('scr'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('scr',me); S.collection.objects.link(o); parts.append(o)
for p in me.polygons: p.use_smooth=True
me.materials.append(mat('glow',(0,0,0),emit=((.78,.88,1),7)) if light_=='screen' else mat('glass',(.012,.014,.014),.07,coat=.6))
for o in parts: o.parent=par
par.location=C; par.rotation_euler=(tilt,0,0)
box((0,.10,.03),(.16,.16,.05),beige2,bev=.02); box((0,.08,.010),(.30,.26,.02),beige,bev=.01)
# 键盘
kb=bpy.data.objects.new('kb',None); S.collection.objects.link(kb); ks=[box((0,0,.010),(.45,.155,.02),beige,bev=.006)]
random.seed(1)
for r in range(6):
    x=-.212; ws=[1]*15
    if r==5: ws=[1.3,1.1,1.3,5.6,1.3,1.1,1.3,1.3]
    if r==4: ws=[2.2]+[1]*10+[2.4]
    if r==3: ws=[1.8]+[1]*11+[2]
    if r==2: ws=[1.5]+[1]*13
    for q in ws:
        kw=.0191*q
        if x+kw>.093: break
        ks.append(box((x+kw/2,.058-r*.0225-(.004 if r else 0),.0235),(kw-.0022,.0165,.009),key if not(r in(0,) or q>1.2) else beige2,bev=.0025)); x+=kw
    for i in range(3): ks.append(box((.107+i*.0191,.058-r*.0225-(.004 if r else 0),.0235),(.0168,.0165,.009),beige2 if r<3 else key,bev=.0025))
    for i in range(3 if r else 0): ks.append(box((.172+i*.0191,.058-r*.0225-.004,.0235),(.0168,.0165,.009),key,bev=.0025))
for o in ks: o.parent=kb
kb.location=(-.03,-.30,0); kb.rotation_euler=(math.radians(4),0,.03)
# 鼠标、垫子、杯子
box((.36,-.30,.002),(.22,.19,.004),mat('pad',(.03,.05,.12),.9),rot=(0,0,-.08),bev=.002)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.03,location=(.35,-.29,.012),segments=48,ring_count=24); o=bpy.context.object; o.scale=(1.0,1.75,.95); o.data.materials.append(beige); bpy.ops.object.shade_smooth(); box((.35,-.325,.036),(.002,.05,.012),beige2,bev=0)
cup=mat('cup',(.55,.56,.52),.18,coat=.5); bpy.ops.mesh.primitive_cylinder_add(radius=.04,depth=.095,location=(-.40,-.20,.0475),vertices=96); o=bpy.context.object; bpy.ops.object.shade_smooth_by_angle(); o.data.materials.append(cup)
bpy.ops.mesh.primitive_cylinder_add(radius=.036,depth=.004,location=(-.40,-.20,.094),vertices=64); bpy.context.object.data.materials.append(mat('tea',(.05,.018,.006),.05))
bpy.ops.mesh.primitive_torus_add(location=(-.443,-.215,.05),major_radius=.025,minor_radius=.006,rotation=(math.pi/2,0,.35)); bpy.context.object.data.materials.append(cup); bpy.ops.object.shade_smooth()
random.seed(8); z=0; pap=mat('pap',(.72,.68,.56),.9,(260,(.60,.56,.45)),.2)
for k in range(6): # 一摞卷宗
    h=random.uniform(.022,.045); rz=random.uniform(-.09,.09); x=.50+random.uniform(-.012,.012); kr=mat('kraft',(.36+random.random()*.06,.23,.11),.8,(40,(.28,.17,.08)),.1)
    box((x,.17,z+.0015),(.225,.31,.003),kr,rot=(0,0,rz),bev=.001); box((x,.17,z+h/2),(.212,.297,h-.004),pap,rot=(0,0,rz+random.uniform(-.02,.02)),bev=.001); box((x,.17,z+h),(.225,.31,.003),kr,rot=(0,0,rz),bev=.001)
    box((x-.03,.17-.158,z+h/2),(.06,.002,h*.62),mat('lab',(.8,.78,.7),.9),rot=(0,0,rz),bev=0); z+=h+.003
model('book_encyclopedia_set_01',(-.86,.35,0),0,1.0); model('desk_lamp_arm_01',(-.44,.24,.09),math.radians(200),.82)
# 墙上的寻人启事
def pmat(n):
    pm=bpy.data.materials.new('po'); pm.use_nodes=True; t=pm.node_tree; im=t.nodes.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.abspath(f'r/{n}.png')); bs=t.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value=.85; t.links.new(im.outputs[0],bs.inputs['Base Color']); return pm
def sheet(x,z,s,rot,seed,pm,asp):
    N=12; random.seed(seed); vs=[];uv=[];fs=[]
    for j in range(N+1):
        for i in range(N+1):
            u,v=i/N,j/N; vs.append(((u-.5)*s*asp,-.004-.012*((1-v)**3)*abs(u-.5)*2-.0015*math.sin(u*9+v*5),(v-.5)*s)); uv.append((u,v))
    for j in range(N):
        for i in range(N): k=j*(N+1)+i; fs.append((k,k+1,k+N+2,k+N+1))
    me=bpy.data.meshes.new('p'); me.from_pydata(vs,[],fs); l=me.uv_layers.new()
    for p in me.polygons:
        p.use_smooth=True
        for li in p.loop_indices: l.data[li].uv=uv[me.loops[li].vertex_index]
    me.materials.append(pm); o=bpy.data.objects.new('p',me); S.collection.objects.link(o); o.location=(x,.598,z); o.rotation_euler=(0,rot,0)
sheet(-.27,.595,.215,-.04,2,pmat('news'),1000/820); sheet(.50,.565,.34,.015,1,pmat('cal'),700/860)
# 右边一扇窗：夜里，防盗栏，远处灯火
night=mat('night',(0,0,0),emit=((.10,.18,.42),.13 if light_=='room' else 0)); fw=mat('fw',(.33,.36,.32),.6)
wx=.98; box((wx,.60,.75),(.42,.01,.7),night,bev=0)
for x in(-.21,0,.21): box((wx+x,.585,.75),(.03,.05,.74),fw)
for z in(-.36,.36): box((wx,.585,.75+z),(.46,.06,.035),fw)
random.seed(5)
for i in range(16):
    x,z=wx+random.uniform(-.18,.18),.5+random.random()**2*.3; c=random.choice([(1,.6,.25),(1,.75,.45),(.7,.85,1)])
    bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(.0015,.003),location=(x,.592,z)); bpy.context.object.data.materials.append(mat('l',(0,0,0),emit=(c,9 if light_=='room' else 0)))
for m in bpy.data.materials:
    if m.name.startswith('desk_lamp') and light_!='lamp': m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
if light_=='lamp':
    light('SPOT',(-.40,.02,.52),16,(1,.62,.30),.025,(math.radians(6),math.radians(30),0)); bpy.data.lights['SPOT'].spot_size=2.3; bpy.data.lights['SPOT'].spot_blend=.7
    light('POINT',(-.6,-1.6,2.2),16,(1,.66,.36),.25)
if light_=='room': light('AREA',(1.1,-.5,1.35),2,(.35,.5,1),.6,(0,math.radians(52),0)); light('AREA',(-.8,-1.8,1.6),.5,(.4,.5,.9),1,(math.radians(60),0,math.radians(-20)))
eye=Vector((.0,-1.20,.40)); cam(eye,(.02,0,.262),30,4,(0,-.0,.285))
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as w2c
q=[w2c(S,S.camera,par.matrix_world@Vector((sx*W/2,.006,sz*H/2))) for sx,sz in((-1,1),(1,1),(1,-1),(-1,-1))]; json.dump([[p.x,1-p.y] for p in q],open('r/quad.json','w')); print('QUAD',[(round(p.x*2304),round((1-p.y)*1296)) for p in q])
S.render.image_settings.file_format='PNG'; S.render.image_settings.color_depth='8'; S.render.filepath=os.path.abspath(out); bpy.ops.render.render(write_still=True)
