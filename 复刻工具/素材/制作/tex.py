# 贴图：车牌、小票、缴费单。人名、单位都是虚构
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import glob,random
B=[p for p in glob.glob('/usr/share/fonts/**/*.ttc',recursive=True) if 'NotoSansCJK-Bold' in p][0]; R=B.replace('Bold','Regular')
f=lambda s,b=0: ImageFont.truetype(B if b else R,s,index=2)
for n,t in(('rain','临A·765M2'),('boss','临A·415M2'),('club','临A·765M2')):
    im=Image.new('RGB',(880,280),(14,52,150)); d=ImageDraw.Draw(im); d.rounded_rectangle((10,10,869,269),22,outline=(235,240,250),width=7); d.text((440,136),t,font=f(134,1),fill=(240,244,252),anchor='mm')
    if n=='rain': # 第二位被反光糊住
        g=Image.new('L',im.size,0); ImageDraw.Draw(g).ellipse((462,5,560,275),fill=255); g=g.filter(ImageFilter.GaussianBlur(14)); im.paste((205,215,232),mask=g)
    im.save(f'tx/plate_{n}.png')
im=Image.new('RGB',(620,900),(240,237,228)); d=ImageDraw.Draw(im); y=60
for t,s,c in(('青石服务区加油站',44,1),('—— 消费凭条 ——',32,1),('',10,0),('油品：92#汽油',34,0),('升数：38.62 L',34,0),('金额：￥300.00',34,0),('时间：2012-12-  23:18',34,0),('流水号：20121215-0388',34,0),('',10,0),('谢谢惠顾  一路平安',34,1)):
    d.text((310 if c else 50,y),t,font=f(s,c and s>40),fill=(45,45,52),anchor='ma' if c else 'la'); y+=int(s*1.9)
g=Image.new('L',im.size,0); ImageDraw.Draw(g).ellipse((258,404,322,458),fill=235); im.paste((222,217,205),mask=g.filter(ImageFilter.GaussianBlur(7))); im.save('tx/receipt.png')
im=Image.new('RGB',(900,1240),(243,241,234)); d=ImageDraw.Draw(im); d.text((450,80),'临港市第二人民医院',font=f(44),fill=(40,40,44),anchor='ma'); d.text((450,150),'住院患者预缴费用通知单',font=f(54,1),fill=(30,30,34),anchor='ma'); d.line((70,245,830,245),fill=(60,60,60),width=3); y=290
for t in('患者姓名：陈小满    性别：女    年龄：17岁','科    室：心胸外科    床号：9','拟行手术：心脏瓣膜修复','已缴金额：￥8,000.00'): d.text((80,y),t,font=f(34),fill=(50,50,54)); y+=72
d.text((80,y+20),'需补缴：￥150,000.00',font=f(58,1),fill=(190,24,20)); d.text((80,y+125),'请于 72 小时内缴清',font=f(48,1),fill=(40,40,44)); d.text((820,1010),'2012年12月17日',font=f(34),fill=(50,50,54),anchor='ra')
s=Image.new('RGBA',im.size,(0,0,0,0)); e=ImageDraw.Draw(s); e.ellipse((540,820,800,1080),outline=(205,30,30,190),width=9); e.text((670,950),'收费专用',font=f(44,1),fill=(205,30,30,190),anchor='mm'); s=s.rotate(9,center=(670,950)); im.paste(s,mask=s); im.save('tx/bill.png')
im=Image.new('RGB',(600,150),(28,40,66)); ImageDraw.Draw(im).text((300,72),'鼎盛建材',font=f(118,1),fill=(235,238,242),anchor='mm'); im.save('tx/logo.png')
