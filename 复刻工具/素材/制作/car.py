# 一辆虚构的三厢轿车（不是任何真实车型），多个场景共用
import bpy,math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def M(n,c,r=.4,metal=0,coat=0,em=0,emc=None,trans=0,noise=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.04
    if em: b.inputs['Emission Color'].default_value=(*(emc or c),1); b.inputs['Emission Strength'].default_value=em
    if trans: b.inputs['Transmission Weight'].default_value=trans
    if noise:
        t=m.node_tree; x=t.nodes.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=noise[0]; x.inputs['Detail'].default_value=8; q=t.nodes.new('ShaderNodeValToRGB'); q.color_ramp.elements[0].position=.38; q.color_ramp.elements[1].position=.66; q.color_ramp.elements[0].color=(*c,1); q.color_ramp.elements[1].color=(*noise[1],1); g=t.nodes.new('ShaderNodeTexCoord'); t.links.new(g.outputs['Object'],x.inputs['Vector']); t.links.new(x.outputs['Fac'],q.inputs['Fac']); t.links.new(q.outputs['Color'],b.inputs['Base Color'])
    return m
def IM(n,path,r=.4,em=0):
    m=M(n,(1,1,1),r); t=m.node_tree; i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(path); b=t.nodes['Principled BSDF']; t.links.new(i.outputs['Color'],b.inputs['Base Color'])
    if em: t.links.new(i.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=em
    return m
def mesh(n,v,f,mats,mi=None,sub=0,par=None,smooth=True):
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); o=bpy.data.objects.new(n,me); bpy.context.scene.collection.objects.link(o)
    for m in(mats if isinstance(mats,(list,tuple)) else [mats]): me.materials.append(m)
    for i,p in enumerate(me.polygons): p.use_smooth=smooth; p.material_index=mi[i] if mi else 0
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    if par: o.parent=par
    return o
def box(c,s,m,bev=.01,rot=(0,0,0),par=None):
    v=[(x*s[0]/2,y*s[1]/2,z*s[2]/2) for x in(-1,1) for y in(-1,1) for z in(-1,1)]; o=mesh('b',v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,smooth=False,par=par); o.location=c; o.rotation_euler=rot
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; [setattr(p,'use_smooth',True) for p in o.data.polygons]
    return o
def quad(c,w,h,m,rot,par=None):
    o=mesh('q',[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],m,par=par); u=o.data.uv_layers.new(); [setattr(u.data[i],'uv',p) for i,p in enumerate(((0,0),(1,0),(1,1),(0,1)))]; o.location=c; o.rotation_euler=rot; return o
def tube(pts,r,m,par=None,cyc=False):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=3; s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=cyc
    for p,q in zip(s.points,pts): p.co=(*q,1)
    o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); o.parent=par; return o
def ball(c,s,m,par=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,radius=1); o=bpy.context.object; o.scale=s; o.location=c; o.data.materials.append(m); [setattr(p,'use_smooth',True) for p in o.data.polygons]; o.parent=par; return o
def cyl(c,r,d,m,rot=(math.pi/2,0,0),par=None,bev=.0,n=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,vertices=n); o=bpy.context.object; o.location=c; o.rotation_euler=rot; o.data.materials.append(m); o.parent=par
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3
    [setattr(p,'use_smooth',True) for p in o.data.polygons]; return o
def lerp(tab,x):
    for (a,p),(b,q) in zip(tab,tab[1:]):
        if a<=x<=b: k=(x-a)/(b-a); return p+(q-p)*k
    return tab[0][1] if x<tab[0][0] else tab[-1][1]
def car(plate,tape='斜',chip=True,lights=0,paint=(.006,.007,.010),driver=False):
    root=bpy.data.objects.new('car',None); bpy.context.scene.collection.objects.link(root)
    P=M('paint',paint,.22,coat=1,metal=.25); K=M('blk',(.012,.012,.013),.55); C=M('chrome',(.75,.76,.78),.12,1); G=M('glass',(.012,.016,.018),.03,coat=1); G.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.86; RU=M('rub',(.018,.018,.018),.85); AL=M('alloy',(.5,.51,.53),.28,.9); RED=M('red',(.35,.01,.01),.15,coat=1); HL=M('hl',(.42,.44,.47),.16,.85,coat=1); LB=M('lb',(.9,.92,.95),.05,coat=1,em=lights or .25,emc=(1,.96,.88)); gap=M('gap',(.002,.002,.002),.9)
    top=[(-2.36,.80),(-2.30,.93),(-2.15,1.0),(-1.75,1.03),(-1.2,1.01),(0,.97),(.9,.955),(1.1,.93),(1.6,.875),(2.0,.80),(2.2,.735),(2.32,.66),(2.38,.58)]
    wid=[(-2.36,.70),(-2.30,.78),(-2.1,.855),(-1.6,.895),(0,.90),(1.3,.895),(1.8,.865),(2.05,.81),(2.22,.72),(2.32,.60),(2.38,.48)]
    bot=[(-2.36,.36),(-2.2,.25),(-1.9,.20),(2.0,.19),(2.25,.21),(2.38,.27)]
    xs=[-2.36,-2.31,-2.2,-2.0,-1.7,-1.35,-1.0,-.6,-.2,.2,.6,.95,1.15,1.45,1.75,1.98,2.14,2.25,2.33,2.38]; V=[];F=[]
    for x in xs:
        t,w,b=lerp(top,x),lerp(wid,x),lerp(bot,x); H=t-b
        half=[(0,b),(.55*w,b),(.90*w,b+.02),(.985*w,b+.10*H),(1.0*w,b+.36*H),(.985*w,b+.58*H),(.975*w,b+.72*H),(.945*w,b+.86*H),(.86*w,t-.022),(.62*w,t),(.3*w,t+.012),(0,t+.016)]
        V+= [(x,y,z) for y,z in half]+[(x,-y,z) for y,z in half[-2:0:-1]]
    n=22
    for i in range(len(xs)-1):
        for k in range(n): F.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    F+=[tuple(range(n-1,-1,-1)),tuple((len(xs)-1)*n+k for k in range(n))]
    body=mesh('body',V,F,P,sub=3,par=root); bpy.context.view_layer.update()
    ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get()); bv=BVHTree.FromObject(ev,bpy.context.evaluated_depsgraph_get()); 
    side=lambda x,z,s=-1,e=.0: (x,(lambda h:h[0].y if h[0] else s*.88)(bv.ray_cast(Vector((x,s*3,z)),Vector((0,-s,0))))+s*e,z)
    front=lambda y,z,e=.0: ((lambda h:h[0].x if h[0] else 2.3)(bv.ray_cast(Vector((4,y,z)),Vector((-1,0,0))))+e,y,z)
    upz=lambda x,y,e=.0: (x,y,(lambda h:h[0].z if h[0] else .9)(bv.ray_cast(Vector((x,y,3)),Vector((0,0,-1))))+e)
    for wx in(1.42,-1.36):
        for s in(-1,1):
            q=cyl((wx,s*.80,.335),.385,.5,K,n=64); q.hide_render=True; q.hide_set(True); b=body.modifiers.new('w','BOOLEAN'); b.object=q; b.operation='DIFFERENCE'; q.parent=root
            tire=[]; bpy.ops.mesh.primitive_torus_add(major_radius=.262,minor_radius=.075,major_segments=72,minor_segments=20); o=bpy.context.object; o.scale=(1,1,1.35); o.rotation_euler=(math.pi/2,0,0); o.location=(wx,s*.775,.335); o.data.materials.append(RU); [setattr(p,'use_smooth',True) for p in o.data.polygons]; o.parent=root
            cyl((wx,s*.80,.335),.225,.06,K,par=root); 
            bpy.ops.mesh.primitive_torus_add(major_radius=.222,minor_radius=.014,major_segments=64); o=bpy.context.object; o.rotation_euler=(math.pi/2,0,0); o.location=(wx,s*.852,.335); o.data.materials.append(AL); o.parent=root
            for k in range(10):
                a=k*math.pi/5+(.1 if k%2 else -.1); box((wx+.125*math.cos(a),s*.846,.335+.125*math.sin(a)),(.20,.028,.032),AL,.008,(0,-a,0),root)
            cyl((wx,s*.855,.335),.045,.03,AL,par=root,bev=.006)
    # 车厢：一圈圈往上收，按位置分给玻璃和立柱
    rings=[(.93,1.02,-1.80,.80,5),(1.02,.86,-1.66,.785,5),(1.18,.55,-1.45,.725,5.5),(1.33,.24,-1.20,.655,5.5),(1.415,.02,-1.02,.60,5),(1.455,-.12,-.90,.53,3.6),(1.472,-.3,-.7,.36,3)]; N=64; V=[];F=[];mi=[]
    for z,x0,x1,hw,p in rings:
        cx,hx=(x0+x1)/2,(x0-x1)/2
        for k in range(N): a=2*math.pi*k/N; c,s=math.cos(a),math.sin(a); V.append((cx+hx*math.copysign(abs(c)**(2/p),c),hw*math.copysign(abs(s)**(2/p),s),z))
    for i in range(len(rings)-1):
        for k in range(N):
            F.append((i*N+k,i*N+(k+1)%N,(i+1)*N+(k+1)%N,(i+1)*N+k)); a=(k+.5)*360/N; q=a%180; q=min(q,180-q) if 1 else q; fr=a<90 or a>270
            pil=(38<q<50 if fr else 34<q<52) or abs((a%180)-94)<3.0
            mi.append(1 if i>=3 or i==0 and 0 or pil else 0)
    F.append(tuple((len(rings)-1)*N+k for k in range(N))); mi.append(1); mesh('cab',V,F,[G,P],mi,par=root)
    for s in(-1,1):
        tr=[]
        for i in range(25):
            u=i/24; x=.70-2.2*u; z=.955+.0*u; tr.append((x,s*.806,z+.012))
        tube(tr,.008,C,root)
        tube([(.60,s*.79,1.0),(.40,s*.725,1.19),(.16,s*.655,1.335),(-.2,s*.632,1.375),(-.75,s*.625,1.37),(-1.12,s*.655,1.30),(-1.38,s*.72,1.16),(-1.5,s*.775,1.0)],.007,C,root)
    # 车头
    def patch(ys,z0,z1,m,e=.004,ny=14,nz=5,sk=0):
        V=[];F=[]
        for j in range(nz+1):
            for i in range(ny+1): y=ys[0]+(ys[1]-ys[0])*i/ny; z=z0+(z1-z0)*j/nz+sk*abs(y); V.append(front(y,z,e))
        for j in range(nz):
            for i in range(ny): a=j*(ny+1)+i; F.append((a,a+1,a+ny+2,a+ny+1))
        o=mesh('p',V,F,m,par=root); s=o.modifiers.new('t','SOLIDIFY'); s.thickness=.012; s.offset=1; return o
    patch((-.36,.36),.545,.655,K,.0)
    for i in range(5): z=.558+i*.021; tube([front(y/20*.35,z,.018) for y in range(-20,21)],.0045,C,root)
    tube([front(y/20*.37,.668,.014) for y in range(-20,21)],.009,C,root)
    patch((-.44,.44),.265,.345,K,.0); 
    for s in(-1,1):
        a,b=sorted((s*.43,s*.70)); patch((a,b),.565,.665,HL,.004,sk=.03); tube([front(s*(.43+.27*i/12),.556+.03*(.43+.27*i/12),.012) for i in range(13)],.006,C,root); [ball(front(s*q,.622,.006),(.014,.036,.036),k,root) for q,k in((.50,LB),(.60,C))]; tube([front(s*(.43+.27*i/12),.672+.03*(.43+.27*i/12),.010) for i in range(13)],.005,K,root); patch(tuple(sorted((s*.645,s*.70))),.575,.66,M('amb',(.75,.28,.04),.2,coat=1),.010,3,3,.03)
        cyl(front(s*.58,.32,.004),.042,.02,HL if 0 else C,(0,math.pi/2,0),root)
        # 门缝、把手、腰线、侧窗亮条
        for X in(.82,-.12,-1.02): tube([side(X-.02*(z-.3)*(1 if X>0 else 0)+(-.18*max(0,z-.7) if X<-1 else 0),z,s,.0005) for z in[.27+.05*i for i in range(14)]],.0035,gap,root)
        tube([side(-1.0+1.8*i/20,.27,s,.0005) for i in range(21)],.003,gap,root); tube([side(-2.0+3.6*i/30,.47,s,.001) for i in range(31)],.008,K,root)
        for X in(-.02,-.92): h=side(X+.12,.80,s,.018); box(h,(.17,.03,.028),P,.012,par=root)
        # 后视镜
        m=(.63,s*.955,1.02); box((.66,s*.86,.975),(.07,.12,.03),K,.01,par=root); o=ball(m,(.075,.125,.082),P,root)
        if s==-1 and tape: # 人坐在车里的右边；相机看过去在左侧
            for k in(-.035,.045):
                tl=.55 if tape=='斜' else 0; pts=[]
                for i in range(48): a=i*2*math.pi/48; u=k+tl*.08*math.sin(a); w=math.sqrt(max(.02,1-(u/.125)**2)); pts.append((m[0]+.078*w*math.cos(a),m[1]+u,m[2]+.085*w*math.sin(a)))
                V=[];F=[]
                for q in pts: V+=[(q[0],q[1]-.017,q[2]),(q[0],q[1]+.017,q[2])]
                for i in range(48): a=2*i;b=2*((i+1)%48); F.append((a,b,b+1,a+1))
                o=mesh('tape',V,F,M('tape',(.03,.03,.032),.38),par=root); q=o.modifiers.new('t','SOLIDIFY'); q.thickness=.004
        tube([upz(1.05+1.05*i/12,s*(.50-.12*i/12),.0005) for i in range(13)],.0022,gap,root)
    tube([upz(1.02,y/12*.52,.0) for y in range(-12,13)],.006,gap,root)
    for s in(-.32,.22): tube([(1.0,s,.965),(.86,s+.18,1.055),(.80,s+.42,1.085)],.006,K,root)
    if chip: # 左前杠掉漆（驾驶员的左边，相机看过去在右侧）
        import random; R=random.Random(4); V=[];c=[front(.40,.45,.012)]
        V=[c[0]]+[front(.40+(.055+.03*R.random())*math.cos(a*math.pi/8),.45+(.030+.022*R.random())*math.sin(a*math.pi/8),.012) for a in range(16)]; mesh('chip',V,[(0,1+i,1+(i+1)%16) for i in range(16)],M('chip',(.55,.54,.50),.8),par=root,smooth=False)
    p=front(0,.445,.02); box((p[0]-.006,0,.445),(.012,.455,.152),K,.004,par=root); quad((p[0]+.002,0,.445),.44,.14,IM('plate',plate,.45),(math.pi/2,0,math.pi/2),root)
    root['anchor']=1
    return root,dict(plate=Vector((p[0],0,.445)),mirror=Vector((.63,-.955,1.02)),chip=Vector(front(.40,.45)))
