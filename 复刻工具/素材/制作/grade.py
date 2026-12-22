# 仿 2012 年手机/监控的成像：曝光、反差、轻微偏色、暗角、噪点、JPEG
import numpy as np,sys
from PIL import Image,ImageFilter
def grade(x,ev=0,tint=(1,1,1),noise=.012,blur=.5,vig=.25,seed=1,sat=1.,con=1.):
    x=np.clip(x*2**ev*np.array(tint),0,None); x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); x=np.clip(x,0,1)**(1/2.2); l=x.mean(-1,keepdims=True); x=l+(x-l)*sat; x=.5+(x-.5)*con
    H,W=x.shape[:2]; Y,X=np.mgrid[-1:1:H*1j,-1:1:W*1j]; x=x*(1-vig*(X**2+Y**2)[...,None]/2); im=Image.fromarray((np.clip(x,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(blur))
    r=np.random.default_rng(seed); n=r.normal(0,noise,(H,W,1))+r.normal(0,noise*.6,(H,W,3)); return Image.fromarray((np.clip(np.asarray(im)/255+n,0,1)*255).astype('u1'))
if __name__=='__main__':
    P=dict(rain=dict(ev=-.2,tint=(.86,1.0,1.08),noise=.02,sat=.8,vig=.5),club=dict(ev=.5,tint=(1.0,1.02,1.04),noise=.015),boss=dict(ev=.35,tint=(1.06,1,.93),noise=.012))
    for k in sys.argv[1:]: grade(np.load(f'r/{k}.npy'),**P[k]).save(f'r/{k}.jpg',quality=88)
