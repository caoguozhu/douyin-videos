# 铜钱挂件：掉在湿地上的特写、挂着的样子；玻璃里拍照的人影
import bpy,sys,math,os
sys.path.insert(0,os.getcwd())
from car import *; import random
k=sys.argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=40; S.cycles.use_denoising=True; S.view_settings.view_transform='AgX'
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; t=w.node_tree; bg=t.nodes['Background']; e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(os.path.abspath('hd/vignaioli_night.hdr' if k=='drop' else 'hd/auto_service.hdr')); t.links.new(e.outputs['Color'],bg.inputs['Color'])
def cam(l,to,f,dof=0):
    c=bpy.data.cameras.new('c'); c.lens=f; o=bpy.data.objects.new('c',c); S.collection.objects.link(o); S.camera=o; o.location=l; o.rotation_euler=(Vector(to)-Vector(l)).to_track_quat('-Z','Y').to_euler()
    if dof: c.dof.use_dof=True; c.dof.focus_distance=(Vector(to)-Vector(l)).length; c.dof.aperture_fstop=dof
def coin(par=None):
    B=[p for p in __import__('glob').glob('/usr/share/fonts/**/*.ttc',recursive=True) if 'NotoSerifCJK-Bold' in p or 'NotoSansCJK-Bold' in p][0]
    go=M('coin',(.42,.25,.09),.5,.85,noise=(2.5,(.13,.12,.06))); r=bpy.data.objects.new('r',None); S.collection.objects.link(r)
    o=cyl((0,0,0),1,.12,go,(0,0,0),r,.03,96); h=box((0,0,0),(.52,.52,1),go,0,par=r); h.hide_render=True; q=o.modifiers.new('b','BOOLEAN'); q.object=h; [setattr(p,'use_smooth',False) for p in o.data.polygons]
    for R in(.93,): tube([(R*math.cos(a*math.pi/48),R*math.sin(a*math.pi/48),.065) for a in range(96)],.045,go,r,True)
    tube([(-.29,-.29,.065),(.29,-.29,.065),(.29,.29,.065),(-.29,.29,.065)],.035,go,r,True)
    for c,x,y in(('平',0,.6),('安',0,-.6),('出',.6,0),('入',-.6,0)):
        d=bpy.data.curves.new('t','FONT'); d.body=c; d.size=.95; d.extrude=.05; d.align_x='CENTER'; d.align_y='CENTER'; d.font=bpy.data.fonts.load(B); u=bpy.data.objects.new('t',d); S.collection.objects.link(u); u.location=(x*1.02,y*1.02,.10); d.materials.append(go); u.parent=r
    return r
rope=M('rope',(.42,.012,.015),.75)
def cord(pts,rr): # 两股拧在一起
    P=[Vector(p) for p in pts]; Q=[]
    for a,b in zip(P,P[1:]): Q+=[a.lerp(b,i/14) for i in range(14)]
    for ph in(0,math.pi): tube([q+Vector((0,rr*.6*math.cos(i*.8+ph),rr*.6*math.sin(i*.8+ph))) for i,q in enumerate(Q)],rr,rope)
if k=='drop':
    S.render.resolution_x,S.render.resolution_y=900,600; bg.inputs[1].default_value=.55; S.view_settings.look='AgX - Medium High Contrast'
    m=M('g',(.05,)*3,.3); n=m.node_tree; b=n.nodes['Principled BSDF']; co=n.nodes.new('ShaderNodeTexCoord'); mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.09,)*3; n.links.new(co.outputs['Object'],mp.inputs['Vector'])
    for f,s in(('Diffuse','Base Color'),):
        i=n.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(os.path.abspath('tx/asphalt_02_Diffuse.jpg')); n.links.new(mp.outputs['Vector'],i.inputs['Vector']); h=n.nodes.new('ShaderNodeHueSaturation'); h.inputs['Value'].default_value=.42; n.links.new(i.outputs['Color'],h.inputs['Color']); n.links.new(h.outputs['Color'],b.inputs['Base Color']); bp=n.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=.22; n.links.new(i.outputs['Color'],bp.inputs['Height']); n.links.new(bp.outputs['Normal'],b.inputs['Normal'])
    b.inputs['Coat Weight'].default_value=.8; b.inputs['Coat Roughness'].default_value=.12
    o=quad((0,0,0),60,60,m,(0,0,0)); r=coin(); r.location=(0,0,.12); r.rotation_euler=(.05,-.04,.5)
    cord([(-.05,-.05,.0),(.2,.05,.2),(.5,.14,.22),(1.2,.35,.14),(2.0,.15,.12),(2.9,.6,.12),(3.7,.4,.12),(4.6,.9,.12)],.075)
    ga=random.Random(2); wd=M('drop',(1,1,1),.02,trans=1); [ball((ga.uniform(-3,3.5),ga.uniform(-2.6,2.6),.012),(q:=ga.uniform(.03,.09),q,q*.22),wd) for _ in range(0)]
    cam((-.9,-4.6,5.6),(.7,0,.1),50,.05 and 0)
elif k=='hang':
    S.render.resolution_x,S.render.resolution_y=360,900; S.render.film_transparent=True; bg.inputs[1].default_value=.8
    r=coin(); r.rotation_euler=(math.pi/2,.12,.35); cord([(0,0,6.4),(.03,0,3.6),(0,0,.95)],.06); cord([(0,0,-.95),(.02,0,-1.5)],.09)
    for i in range(16): tube([(0,0,-1.5),(.10*math.cos(i),.10*math.sin(i),-2.0),(.16*math.cos(i),.16*math.sin(i),-3.3)],.022,rope)
    cam((0,-18,1.4),(0,0,1.45),63)
else:
    S.render.resolution_x,S.render.resolution_y=700,900; S.render.film_transparent=True; bg.inputs[1].default_value=.55
    sk=M('skin',(.45,.27,.18),.55); jk=M('jk',(.022,.032,.06),.8,noise=(14,(.035,.047,.08))); cp=M('cap',(.018,.018,.022),.85)
    ball((0,0,1.66),(.083,.10,.125),sk); ball((0,.01,1.735),(.095,.112,.075),cp); o=box((0,-.12,1.712),(.15,.13,.014),cp,.006,(.12,0,0)); cyl((0,0,1.53),.06,.14,sk,(0,0,0))
    pts=[(.86,.20,.13),(1.0,.215,.135),(1.15,.225,.14),(1.30,.235,.135),(1.40,.215,.115),(1.46,.13,.09),(1.52,.075,.075)]; V=[];F=[]
    for z,rx,ry in pts: V+=[(rx*math.copysign(abs(math.cos(q))**.8,math.cos(q)),.02+ry*math.sin(q),z) for q in(i*2*math.pi/32 for i in range(32))]
    for i in range(len(pts)-1): F+=[(i*32+j,i*32+(j+1)%32,(i+1)*32+(j+1)%32,(i+1)*32+j) for j in range(32)]
    mesh('torso',V,F,jk,sub=1); tube([(0,-.118,.88),(0,-.125,1.2),(0,-.10,1.44)],.006,M('zip',(.4,.4,.42),.3,1))
    for s in(-1,1): tube([(s*.21,.0,1.36),(s*.255,-.02,1.26),(s*.27,-.06,1.14),(s*.25,-.13,1.12),(s*.17,-.25,1.22),(s*.07,-.32,1.36)],.054,jk); ball((s*.05,-.335,1.385),(.036,.032,.045),sk); [tube([(s*.05,-.345,1.36+.02*i),(s*.012,-.37,1.365+.02*i)],.0095,sk) for i in range(4)]
    box((0,-.36,1.42),(.075,.012,.14),M('ph',(.01,)*3,.2,coat=1),.006); tube([(.058+.0125*math.cos(a/12*6.283),-.352,1.40+.0125*math.sin(a/12*6.283)) for a in range(12)],.003,M('ring',(.9,.9,.92),.1,1),None,True)
    quad((-.115,-.131,1.31),.12,.03,IM('logo',os.path.abspath('tx/logo.png'),.7),(math.pi/2-.05,0,-.22))
    l=bpy.data.lights.new('l','POINT'); l.energy=1.2; l.color=(.7,.85,1); l.shadow_soft_size=.03; o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=(0,-.30,1.50)
    cam((0,-2.7,1.42),(0,0,1.36),62)
S.render.filepath=os.path.abspath(f'r/{k}.png'); bpy.ops.render.render(write_still=True)
