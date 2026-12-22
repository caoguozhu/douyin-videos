# 从真实全景照片取景（透视投影），再合成
import numpy as np,sys
from PIL import Image,ImageFilter,ImageDraw,ImageOps
Image.MAX_IMAGE_PIXELS=None
def view(n,u,pit,fov,W,H,roll=0):
    im=Image.open(f'hd/{n}.jpg').convert('RGB'); 
    if im.width>8192: im=im.resize((8192,4096),Image.LANCZOS)
    P=np.asarray(im).astype('f')/255; h,w=P.shape[:2]; f=W/2/np.tan(np.radians(fov/2)); X,Y=np.meshgrid(np.arange(W)-W/2,H/2-np.arange(H)); r=np.radians(roll); X,Y=X*np.cos(r)-Y*np.sin(r),X*np.sin(r)+Y*np.cos(r); p=np.radians(pit)
    y=Y*np.cos(p)+f*np.sin(p); z=f*np.cos(p)-Y*np.sin(p); lon=np.arctan2(X,z); lat=np.arctan2(y,np.hypot(X,z)); sx=((lon/(2*np.pi)+u)%1)*w-.5; sy=np.clip((.5-lat/np.pi)*h-.5,0,h-1.001); x0=np.floor(sx).astype(int); y0=np.floor(sy).astype(int); fx=(sx-x0)[...,None]; fy=(sy-y0)[...,None]; g=lambda a,b:P[np.minimum(b,h-1),a%w]
    return (g(x0,y0)*(1-fx)+g(x0+1,y0)*fx)*(1-fy)+(g(x0,y0+1)*(1-fx)+g(x0+1,y0+1)*fx)*fy
def noise(x,s,seed=1,blur=.6,q=1):
    im=Image.fromarray((np.clip(x,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(blur)); r=np.random.default_rng(seed); H,W=x.shape[:2]; return Image.fromarray((np.clip(np.asarray(im)/255+r.normal(0,s,(H,W,1))+r.normal(0,s*.6,(H,W,3)),0,1)*255).astype('u1'))
def warp(src,quad,W,H): # 把一张纸贴到四个角：左上 右上 右下 左下
    w,h=src.size; A=[];B=[]
    for (X,Y),(x,y) in zip(quad,((0,0),(w,0),(w,h),(0,h))): A+=[[X,Y,1,0,0,0,-x*X,-x*Y],[0,0,0,X,Y,1,-y*X,-y*Y]]; B+=[x,y]
    return src.convert('RGBA').transform((W,H),Image.PERSPECTIVE,np.linalg.solve(np.array(A,float),np.array(B,float)),Image.BICUBIC)
L=lambda x:x.mean(-1,keepdims=True)
def home():
    x=view('night_bridge',.945,9,34,1100,720,-2.5); x=x**1.5*1.25*np.array((1.02,.95,.88)); noise(x,.03,2,.8).save('r/home.jpg',quality=86)
def ward(U=.925,V=-13,F=66):
    W,H=1200,760; x=view('hospital_room_2',U,V,F,W,H,-1.5); l=L(x); x=(l+(x-l)*.75)**2.3*np.array((.40,.52,.50))*.85
    Y,X=np.mgrid[0:H,0:W]; x*=np.clip(1.2-np.hypot((X-560)/760,(Y-430)/520)[...,None],.18,1)
    m=Image.new('L',(W*2,H*2),0); d=ImageDraw.Draw(m); P=[(300,96),(2140,150),(2104,1470),(330,1420)]; d.polygon(P,fill=255); m=np.asarray(m.resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6)))[...,None]/255.
    e=Image.new('L',(W*2,H*2),0); d=ImageDraw.Draw(e); d.line(P+[P[0]],fill=255,width=30); e=np.asarray(e.resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.8)))[...,None]/255.
    door=np.array((.050,.056,.050))*(1.15-.7*(X/W))[...,None]
    man=Image.open('r/man.png'); man=man.crop((60,60,640,900)); man=man.resize((500,724)); c=Image.new('RGBA',(W,H)); c.paste(man,(590,110),man); lg=ImageOps.mirror(Image.open('tx/logo.png').convert('RGB')); lg=warp(lg,[(868,470),(964,484),(960,512),(866,497)],W,H); c.alpha_composite(lg); fx,fy=838,398
    r=np.hypot(X-fx,(Y-fy)); 
    for n,g,bl,fl in(('ward',.10,8,.30),('ward2',.34,2.4,1.0)):
        q=np.asarray(c.filter(ImageFilter.GaussianBlur(bl))).astype('f')/255; k=q[...,3:4]; base=x*(1-(.30 if n=='ward' else .80)*k); y=base+q[...,:3]*k*g*np.array((.50,.66,.66))
        f=fl*(1.25*np.exp(-(r/(26 if n=='ward' else 44))**2)+.40*np.exp(-(r/(80 if n=='ward' else 105))**1.3)+.10*np.exp(-(np.abs(Y-fy)/3.5))*np.exp(-(np.abs(X-fx)/190))+.05*np.exp(-((r-150)/10)**2)); y=y+f[...,None]*np.array((.86,.97,1.0))
        y=y*m+door*(1-m); y=y*(1-e)+e*np.array((.17,.19,.18))*(1.1-.4*(X/W))[...,None]
        noise(np.clip(y*1.45,0,1)**.92,.020,3,.7).save(f'r/{n}.jpg',quality=88)
def cabin():
    W,H=900,640; x=view('yaris_interior_garage',.52,17,58,W,H,0); g=Image.open('r/hang.png'); g=g.resize((int(g.width*.40),int(g.height*.40)),Image.LANCZOS); c=Image.new('RGBA',(W,H)); c.paste(g,CABPOS,g); c=np.asarray(c.filter(ImageFilter.GaussianBlur(.6))).astype('f')/255; x=x*(1-c[...,3:4])+c[...,:3]*c[...,3:4]; x=np.clip(x,0,1)**1.35*np.array((.93,.95,.96))*.93; noise(x,.014,5,.8).save('r/cabin.jpg',quality=86)
CABPOS=(385,175)
def slip():
    W,H=1000,680; x=view('yaris_interior_garage',.60,-10,58,W,H,3); x=np.asarray(Image.fromarray((np.clip(x,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(5))).astype('f')/255; x=x**1.8*np.array((.95,.72,.48))*.8
    p=warp(Image.open('tx/receipt.png'),[(330,52),(676,30),(714,640),(322,655)],W,H); a=np.asarray(p).astype('f')/255; Y,X=np.mgrid[0:H,0:W]; sh=(1.0-.30*(Y/H)+.05*np.sin(X/37.+Y/90.)+.10*np.exp(-((Y-330-.05*X)/5.)**2)-.12*np.exp(-((Y-340-.05*X)/8.)**2))[...,None]
    s=np.asarray(p.getchannel('A').filter(ImageFilter.GaussianBlur(16)))[...,None]/255.; x*=1-.6*np.roll(s,(14,12),(0,1)); y=x*(1-a[...,3:4])+a[...,:3]*sh*np.array((1.0,.87,.66))*.86*a[...,3:4]; noise(y,.018,6,.8).save('r/slip.jpg',quality=88)
def bill():
    W,H=760,980; T=np.asarray(Image.open('tx/asphalt_02_Diffuse.jpg').convert('RGB').resize((1400,1400)).crop((0,0,W,H)).filter(ImageFilter.GaussianBlur(6))).astype('f')/255; x=T*np.array((.40,.27,.18))*.6
    p=warp(Image.open('tx/bill.png'),[(92,96),(650,70),(690,892),(66,908)],W,H); a=np.asarray(p).astype('f')/255; Y,X=np.mgrid[0:H,0:W]; s=np.asarray(p.getchannel('A').filter(ImageFilter.GaussianBlur(14)))[...,None]/255.; x*=1-.6*np.roll(s,(12,8),(0,1)); sh=(1.02-.42*(X/W)*.6-.28*(Y/H)+.05*np.exp(-((Y-485)/4.)**2)-.09*np.exp(-((Y-494)/7.)**2))[...,None]; y=x*(1-a[...,3:4])+a[...,:3]*sh*np.array((1,.94,.82))*.9*a[...,3:4]; noise(y,.014,7,.8).save('r/bill.jpg',quality=88)
if __name__=='__main__':
    for f in sys.argv[1:]: globals()[f]()
