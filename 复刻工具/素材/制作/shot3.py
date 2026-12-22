# 真实全景照片当背景和光源，车放进去
import bpy,sys,math,json,os
sys.path.insert(0,os.getcwd())
from car import *
which,spp,pct=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
C=dict( # 全景, 朝向u, 相机高, 焦距, 车距, 横移, 车头角, 俯角, 全景亮度
 rain=('vignaioli_night',.47,1.75,36,6.3,.1,-66,-11.5,.8), club=('auto_service',.615,1.6,33,5.6,.15,-66,-9,1.0), boss=('camdeboo_road',.33,1.55,35,6.0,.1,-60,-6,1.0))[which]
if len(sys.argv)>4: C=list(C); [C.__setitem__(int(a.split('=')[0]),float(a.split('=')[1])) for a in sys.argv[4:]]
hd,u,h,lens,D,dx,yaw,pit,E=C
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=spp; S.cycles.use_denoising=True; S.view_settings.view_transform='AgX'; S.render.resolution_x,S.render.resolution_y,S.render.resolution_percentage=1200,720,pct
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; t=w.node_tree; bg=t.nodes['Background']; e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(os.path.abspath(f'hd/{hd}.hdr')); t.links.new(e.outputs['Color'],bg.inputs['Color']); bg.inputs[1].default_value=E
co=t.nodes.new('ShaderNodeTexCoord'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,(.5-u)*2*math.pi-math.pi/2); t.links.new(co.outputs['Generated'],mp.inputs['Vector']); t.links.new(mp.outputs['Vector'],e.inputs['Vector'])   # 相机永远朝 +Y
T=os.path.abspath('tx')+'/'; root,A=car(T+f'plate_{which}.png','横' if which=='boss' else '斜',which!='boss')
root.location=(dx,D,0); root.rotation_euler=(0,0,math.radians(yaw))
g=M('g',(.18,.17,.16),.16 if which=='rain' else .9); p=box((0,D,-.02),(40,40,.04),g,0); p.is_shadow_catcher=True
if which=='rain':
    dc=Vector((dx-1.2,D-2.35,.012)); go=M('coin',(.62,.40,.16),.35,.8); cy=cyl(dc,.105,.016,go,(0,0,0)); K=M('k',(.01,)*3); hq=box(dc,(.055,.055,.1),K,0); hq.hide_render=True; q=cy.modifiers.new('b','BOOLEAN'); q.object=hq; tube([dc+Vector((.07+.03*i,.03*math.sin(i*.8)+.012*i,.004)) for i in range(16)],.012,M('rope',(.5,.02,.02),.7)); A['drop']=dc
c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); S.collection.objects.link(o); S.camera=o; o.location=(0,0,h); o.rotation_euler=(math.pi/2+math.radians(pit),0,0); bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as w2c
q={}
for k,v in A.items(): v=v if k=='drop' else root.matrix_world@v; z=w2c(S,o,v); q[k]=[round(z.x,4),round(1-z.y,4)]
json.dump(q,open(f'r/{which}.json','w'))
S.view_settings.view_transform='Standard'; S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_depth='16'; import numpy as np; from PIL import Image
W,H=int(1200*pct/100),int(720*pct/100)
carobj=[o for o in S.objects if o.type in('MESH','CURVE') and o is not p]; vis={o:o.hide_render for o in carobj}; p.is_shadow_catcher=False
def R(n,sp):
    S.cycles.samples=sp; f=os.path.abspath(f'r/_{which}{n}.exr'); S.render.filepath=f; bpy.ops.render.render(write_still=True); im=bpy.data.images.load(f); a=np.empty(im.size[0]*im.size[1]*4,'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im); os.remove(f); return a.reshape(H,W,4)[::-1]
S.render.film_transparent=True; g1=R('a',max(12,spp//2)); p.visible_camera=False; car_=R('b',spp); p.visible_camera=True
for o in carobj: o.hide_render=True
g0=R('c',max(12,spp//2)); p.hide_render=True; S.render.film_transparent=False; S.cycles.use_denoising=False; bgp=R('d',4)
a=car_[...,3:4]; L=lambda x:x[...,:3].mean(-1,keepdims=True); k=(L(g1)+1e-4)/(L(g0)+1e-4); 
if which=='rain': k=k*.55+.45*(g1[...,:3]+1e-4)/(g0[...,:3]+1e-4)
k=np.where(g0[...,3:4]>.5,np.clip(k,0,2.5),1); x=bgp[...,:3]*(k*(1-a)+a*0)+car_[...,:3]
np.save(f'r/{which}.npy',x.astype('f'))
