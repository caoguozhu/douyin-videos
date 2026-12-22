from PIL import Image,ImageDraw,ImageFont,ImageFilter
import glob,random
b=[p for p in glob.glob('/usr/share/fonts/**/*.ttc',recursive=True) if 'NotoSerifCJK-Bold' in p] or [p for p in glob.glob('/usr/share/fonts/**/*.ttc',recursive=True) if 'NotoSansCJK-Bold' in p]
b=b[0]; F=lambda s:ImageFont.truetype(b,s,index=2); random.seed(4)
# 剪报
im=Image.new('RGB',(1000,820),(214,203,176)); d=ImageDraw.Draw(im); K=(38,34,30)
d.text((40,24),'城关日报',font=F(54),fill=(120,24,20)); d.text((960,50),'2005年8月3日',font=F(24),fill=K,anchor='ra'); d.line((40,104,960,104),fill=K,width=4)
d.text((500,122),'储蓄所87万元不翼而飞',font=F(80),fill=K,anchor='ma'); d.text((500,230),'会计林建平认罪',font=F(60),fill=K,anchor='ma')
ph=Image.new('RGB',(400,300),(120,114,104)); q=ImageDraw.Draw(ph); q.rectangle((0,200,400,300),fill=(92,88,80)); q.rectangle((40,40,360,200),fill=(150,143,130)); q.rectangle((60,60,340,90),fill=(70,64,58)); q.rectangle((170,110,230,200),fill=(50,46,42)); [q.rectangle((x,110,x+50,165),fill=(60,58,56)) for x in(80,270)]
im.paste(ph.filter(ImageFilter.GaussianBlur(1.6)),(40,330))
t='本报讯昨日县检察院对城关储蓄所公款失踪一案提起公诉经查该所会计在任期间账目共涉及凭证一千余张其中二十余张收据均有本人签名'
for c in range(3):
    x0=470+c*168
    for r in range(17 if c else 17): d.text((x0,330+r*27),''.join(random.choice(t) for _ in range(7)),font=F(21),fill=(70,64,58))
for r in range(5): d.text((40,648+r*30),''.join(random.choice(t) for _ in range(19)),font=F(21),fill=(70,64,58))
im.save('r/news.png')
# 挂历 2008年7月，22号圈红
im=Image.new('RGB',(700,860),(238,234,224)); d=ImageDraw.Draw(im); d.rectangle((0,0,700,170),fill=(150,28,26)); d.text((350,30),'2008年7月',font=F(84),fill=(250,240,220),anchor='ma')
for i,w in enumerate('日一二三四五六'): d.text((65+i*95,200),w,font=F(38),fill=(170,30,26) if i in(0,6) else K,anchor='ma')
for n in range(1,32):
    k=n+1; x,y=65+k%7*95,285+k//7*108; d.text((x,y),str(n),font=F(50),fill=(170,30,26) if k%7 in(0,6) else K,anchor='ma')
    if n<21: d.line((x-26,y+12,x+26,y+58),fill=(60,70,120),width=4)
    if n==22:
        for j in range(3): d.ellipse((x-46-j*2,y-12+j*3,x+48+j,y+76+j*2),outline=(200,20,20),width=6)
im.save('r/cal.png')
