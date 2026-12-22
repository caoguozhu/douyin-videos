import json
r={k:json.load(open(f'r/{k}.json')) for k in('rain','boss','club')}; D={}
for 名,k in(('雨夜车','rain'),('老板车','boss'),('车主车','club')):
    a=r[k]; D[名]={'车牌':a['plate']+[.13,.10],'后视镜':a['mirror']+[.09,.11],'保险杠':a['chip']+[.07,.11]}
    if 'drop' in a: D[名]['掉落物']=[a['drop'][0]+.05,a['drop'][1],.19,.10]
D['病房倒影']={'人影':[.70,.60,.30,.62],'闪光':[.698,.523,.10,.15],'胸口':[.762,.647,.10,.09],'角落':[.11,.72,.12,.30]}
json.dump(D,open('/home/user/douyin-videos/复刻工具/程序/照片点.json','w'),ensure_ascii=False,indent=1)
