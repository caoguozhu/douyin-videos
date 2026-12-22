import struct,sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
def pcf(p):
    d=open(p,'rb').read(); n=struct.unpack('<I',d[4:8])[0]; T={}
    for i in range(n): t,f,s,o=struct.unpack('<4I',d[8+i*16:24+i*16]); T[t]=o
    def fmt(o): f=struct.unpack('<I',d[o:o+4])[0]; return f,('>' if f&4 else '<')
    o=T[4]; f,e=fmt(o); M=[]
    if f&0x100:
        c=struct.unpack(e+'H',d[o+4:o+6])[0]; M=[tuple(b-128 for b in d[o+6+i*5:o+11+i*5]) for i in range(c)]
    else:
        c=struct.unpack(e+'I',d[o+4:o+8])[0]; M=[struct.unpack(e+'5h',d[o+8+i*12:o+18+i*12]) for i in range(c)]
    o=T[8]; f,e=fmt(o); c=struct.unpack(e+'I',d[o+4:o+8])[0]; off=struct.unpack(e+f'{c}I',d[o+8:o+8+4*c]); base=o+8+4*c+16; pad=1<<(f&3); msb=bool(f&8)
    o=T[32]; f,e=fmt(o); a,b,r1,r2,_=struct.unpack(e+'5H',d[o+4:o+14]); E={}
    k=o+14
    for hi in range(r1,r2+1):
        for lo in range(a,b+1):
            g=struct.unpack(e+'H',d[k:k+2])[0]; k+=2
            if g!=0xffff: E[hi<<8|lo]=g
    def glyph(g):
        l,r,w,asc,desc=M[g]; W=r-l; st=((W+7)//8+pad-1)//pad*pad; R=[]
        for y in range(asc+desc):
            row=d[base+off[g]+y*st:base+off[g]+(y+1)*st]; R.append([(row[x>>3]>>(7-(x&7) if msb else x&7))&1 for x in range(W)])
        return l,w,asc,R
    return E,glyph
def build(src,px,out,name):
    E,G=pcf(src); want=set(range(32,127))|set(map(ord,'·…—‘’“”×→←↑↓↻✓✻○●◀▶　、。〃〈〉《》「」『』【】〔〕！（），：；？～＋－％·℃□■☆★›'))
    for a in range(0xA1,0xF8):
        for b in range(0xA1,0xFF):
            try: want.add(ord(bytes([a,b]).decode('gb2312')))
            except: pass
    U=64; cm={}; gl={}; hm={}; pen=TTGlyphPen(None); gl['.notdef']=pen.glyph(); hm['.notdef']=(px*U//2,0); order=['.notdef']
    for u in sorted(want):
        if u not in E: continue
        l,w,asc,R=G(E[u]); pen=TTGlyphPen(None); xs=[]; done=set()
        for y,row in enumerate(R):
            x=0
            while x<len(row):
                if row[x] and (x,y) not in done:
                    x2=x
                    while x2<len(row) and row[x2] and (x2,y) not in done: x2+=1
                    y2=y+1
                    while y2<len(R) and all(R[y2][k] for k in range(x,x2)) and (x==0 or not R[y2][x-1]) and (x2>=len(row) or not R[y2][x2]): y2+=1
                    for yy in range(y,y2):
                        for k in range(x,x2): done.add((k,yy))
                    X0,X1,Y0,Y1=(l+x)*U,(l+x2)*U,(asc-y)*U,(asc-y2)*U; xs.append(X0)
                    pen.moveTo((X0,Y1)); pen.lineTo((X0,Y0)); pen.lineTo((X1,Y0)); pen.lineTo((X1,Y1)); pen.closePath(); x=x2
                else: x+=1
        n=f'u{u:04X}'; order.append(n); cm[u]=n; gl[n]=pen.glyph(); hm[n]=(w*U,min(xs) if xs else 0)
    fb=FontBuilder(px*U,isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cm); fb.setupGlyf(gl); fb.setupHorizontalMetrics(hm)
    A=round(px*.86)*U; fb.setupHorizontalHeader(ascent=A,descent=A-px*U); fb.setupNameTable(dict(familyName=name,styleName='Regular',copyright='WenQuanYi Bitmap Song, (C) 2004-2007 WenQuanYi Board of Trustees and Qianqian Fang. GPLv2 with font embedding exception',licenseDescription='GPLv2 with font embedding exception'))
    fb.setupOS2(sTypoAscender=A,sTypoDescender=A-px*U,usWinAscent=A,usWinDescent=px*U-A); fb.setupPost(); fb.font.flavor='woff2'; fb.save(out); print(out,len(order))
D='font/x/usr/share/fonts/X11/misc/'
build(D+'wenquanyi_9pt.pcf',12,'font/song12.woff2','Song12'); build(D+'wenquanyi_12pt.pcf',16,'font/song16.woff2','Song16')
