# 银行门口的物证照片。相机朝北；太阳：2005-7-19 16:20，高度 37.6°、方位 273.8°
import bpy,sys,math,json,os
from mathutils import Vector
out,spp,pct=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
src=open('scene2.py').read(); PH='ph'
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=spp; S.cycles.use_denoising=True
exec(src[src.index("def mat("):src.index("w=bpy.data.worlds.new('w')")].replace("PH=os.path.join(os.path.dirname(os.path.abspath(__file__)),'ph')",''))
S.view_settings.view_transform='AgX'; S.view_settings.exposure=1.0; S.render.resolution_x,S.render.resolution_y,S.render.resolution_percentage=1600,1200,pct
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.55,.72,1,1); bg.inputs[1].default_value=.42
conc=tex('concrete_floor_worn_001',.45,(.95,.92,.86)); wall=tex('grey_plaster_02',.35,(1,.97,.88)); tile=mat('tile',(.62,.60,.54),.35,(60,(.52,.50,.45)),.05)
def text(t,loc,s,m,ext=.012,al='CENTER'):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.size=s; c.extrude=ext; c.align_x=al; c.align_y='CENTER'
    import glob; c.font=bpy.data.fonts.load([p for p in glob.glob('/usr/share/fonts/**/*.ttc',recursive=True) if 'NotoSansCJK-Bold' in p][0])
    o=bpy.data.objects.new('t',c); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(math.pi/2,0,0); c.materials.append(m)
def tube(pts,r,m,cyc=False):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=cyc
    for p,q in zip(s.points,pts): p.co=(*q,1)
    o=bpy.data.objects.new('c',c); S.collection.objects.link(o); c.materials.append(m); return o
box((0,0,-.05),(16,9,.1),conc,bev=0); box((0,2.6,.06),(9,1.0,.12),conc,bev=.02); box((0,3.2,2.2),(14,.3,4.6),wall,bev=0); box((0,3.0,.5),(14,.12,.9),tile,bev=.01)
sign=mat('sign',(.42,.03,.03),.35,coat=.3); gold=mat('gold',(.85,.62,.2),.35,metal=.6); al=mat('al',(.62,.63,.63),.35,metal=.8); dark=mat('dark',(.02,.025,.03),.08,coat=.7)
box((0,2.96,3.0),(6.4,.14,.78),sign,bev=.01); text('城关储蓄所',(0,2.86,3.0),.66,gold)
box((-.1,3.02,1.28),(1.9,.12,2.35),al,bev=.01)
for x in(-.56,.36): box((x,2.98,1.24),(.82,.10,2.18),dark,bev=.005); box((x+(.33 if x<0 else -.33),2.9,1.25),(.03,.05,.5),al)
for x in(-2.6,2.5):
    box((x,3.0,1.75),(1.7,.10,1.3),al,bev=.01); box((x,2.97,1.75),(1.56,.10,1.16),dark,bev=0)
    for k in range(9): tube([(x-.75+k*.1875,2.86,1.12),(x-.75+k*.1875,2.86,2.38)],.011,al)
    for z in(1.12,1.75,2.38): tube([(x-.8,2.86,z),(x+.8,2.86,z)],.013,al)
plate=mat('pl',(.75,.74,.70),.4); box((1.22,2.97,1.75),(.34,.03,.46),plate); 
ink=mat('ink',(.05,.05,.05),.6)
for i,t in enumerate(['营业时间','8:30-17:00']): text(t,(1.22,2.95,1.86-i*.16),.062,ink,.001)
# 路牌立杆：影子就看它。高 1.5 米
P=Vector((.55,.55,0)); hh=1.5; st=mat('st',(.55,.56,.56),.45,metal=.5,noise=(18,(.32,.22,.14))); tube([P,P+Vector((0,0,hh))],.028,st); box((P.x,P.y,.015),(.22,.22,.03),st)
# 二八自行车
blk=mat('blk',(.012,.012,.014),.22,coat=.6); chr_=mat('chr',(.72,.72,.72),.14,metal=1); rub=mat('rub',(.02,.02,.02),.8); lea=mat('lea',(.09,.04,.02),.5)
bx,by,lean=-1.55,.75,.0; R=.345
def B(x,z,y=0): return (bx+x,by+y+z*.10,z)
def ring(cx,r,rad,m,y=0,a0=0,a1=360,n=64): tube([B(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),R+r*math.sin(math.radians(a0+(a1-a0)*i/n)),y) for i in range(n+(0 if a1-a0==360 else 1))],rad,m,a1-a0==360)
for cx in(0,1.12):
    ring(cx,R-.018,.018,rub); ring(cx,R-.045,.009,chr_)
    for k in range(28): a=math.radians(k*360/28); tube([B(cx+.02*math.cos(a+1.3),R+.02*math.sin(a+1.3),(-.03 if k%2 else .03)),B(cx+(R-.05)*math.cos(a),R+(R-.05)*math.sin(a))],.0012,chr_)
    tube([B(cx,R,-.05),B(cx,R,.05)],.014,chr_)
ring(0,R+.022,.012,blk,0,20,190); ring(1.12,R+.022,.012,blk,0,-20,150)
bb=(.46,.29); seat=(.30,.86); head=(.93,.90); hb=(.96,.72)
for a,b in((bb,seat),(seat,head),(bb,hb),(head,hb)): tube([B(*a),B(*b)],.0145,blk)
for y in(-.045,.045): tube([B(0,R,y),B(bb[0],bb[1],y*.5)],.009,blk); tube([B(0,R,y),B(seat[0],seat[1]-.03,y*.4)],.008,blk); tube([B(hb[0],hb[1],y*.8),B(1.03,.55,y),B(1.12,R,y)],.0105,blk)
tube([B(*seat),B(.285,.95)],.012,chr_); o=box(B(.25,.98),(.27,.17,.055),lea,bev=.025)
tube([B(head[0],head[1]),B(.91,1.02)],.012,chr_); tube([B(.80,1.04,-.27),B(.88,1.06,-.2),B(.93,1.03,-.05),B(.93,1.03,.05),B(.88,1.06,.2),B(.80,1.04,.27)],.0115,chr_)
for y in(-.27,.27): tube([B(.70,1.03,y),B(.81,1.04,y)],.016,rub)
ring(.46-0,.09,.006,chr_) if 0 else None
tube([B(.46+.09*math.cos(i/24*6.283),.29+.09*math.sin(i/24*6.283),-.05) for i in range(24)],.007,chr_,True); tube([B(bb[0],bb[1],-.07),B(.55,.15,-.07)],.008,chr_); box(B(.55,.145,-.12),(.09,.08,.02),rub); tube([B(bb[0],bb[1],.07),B(.37,.43,.07)],.008,chr_); box(B(.37,.435,.12),(.09,.08,.02),rub)
for y in(-.07,.07): tube([B(.22,.80,y),B(-.22,.80,y)],.007,blk); tube([B(-.18,.80,y),B(0,R,y)],.006,blk)
for x in(-.2,-.05,.1): tube([B(x,.80,-.07),B(x,.80,.07)],.006,blk)
tube([B(.10,R*.9,-.06),B(.02,.0,-.16)],.009,chr_)
box(B(-.33,.55),(.012,.11,.07),plate)
# 太阳
el,az=math.radians(37.6),math.radians(273.8); d=Vector((math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)))
l=bpy.data.lights.new('sun','SUN'); l.energy=6.5; l.angle=.009; l.color=(1,.86,.66); o=bpy.data.objects.new('sun',l); S.collection.objects.link(o); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
cam((.45,-5.3,2.5),(.30,1.5,1.0),35); bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as w2c
tip=P+Vector((-d.x,-d.y,0))*(hh/d.z); q={k:[round(p.x,4),round(1-p.y,4)] for k,p in((k,w2c(S,S.camera,v)) for k,v in dict(foot=P,top=P+Vector((0,0,hh)),tip=tip).items())}; q['ratio']=round((tip-P).length/hh,2); json.dump(q,open('r/yard.json','w')); print('YARD',q)
S.render.image_settings.file_format='PNG'; S.render.filepath=os.path.abspath(out); bpy.ops.render.render(write_still=True)
