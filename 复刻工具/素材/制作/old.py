import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
im=Image.open(sys.argv[1]).convert('RGB').resize((1280,960),Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7)); a=np.asarray(im)/255.
a=a*np.array([1.16,1.06,.86]); a=np.clip((a-.05)*1.16,0,None); a=np.where(a>.7,.7+(1-np.exp(-(a-.7)*2.6))*.3,a)
y,x=np.mgrid[0:960,0:1280]; r=((x-640)/640)**2+((y-480)/480)**2; a*=(1-.16*np.clip(r-.4,0,None))[...,None]
g=np.random.default_rng(5); n=g.normal(0,1,(960,1280,1))*.018+np.asarray(Image.fromarray((g.random((320,427,3))*255).astype('u1')).resize((1280,960),Image.BILINEAR))/255*.03-.015; a+=n
im=Image.fromarray((np.clip(a,0,1)*255).astype('u1')); d=ImageDraw.Draw(im)
# 七段数码管字样
seg={'0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc','5':'afgcd','6':'afgedc','7':'abc','8':'abcdefg','9':'abcdfg'}
def dig(c,x,y,w=17,h=32,t=4):
    P=dict(a=(x+2,y,x+w-2,y+t),g=(x+2,y+h//2-t//2,x+w-2,y+h//2+t//2),d=(x+2,y+h-t,x+w-2,y+h),f=(x,y+2,x+t,y+h//2-1),e=(x,y+h//2+1,x+t,y+h-2),b=(x+w-t,y+2,x+w,y+h//2-1),c=(x+w-t,y+h//2+1,x+w,y+h-2))
    for s in seg[c]: d.rectangle(P[s],fill=(255,150,40))
x=905
for c in '2005  7 19  09:10':
    if c==' ': x+=12; continue
    if c==':': d.rectangle((x+3,896,x+7,900),fill=(255,150,40)); d.rectangle((x+3,908,x+7,912),fill=(255,150,40)); x+=14; continue
    dig(c,x,888); x+=24
im.save(sys.argv[2],quality=80)
