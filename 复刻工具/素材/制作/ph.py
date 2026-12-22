import json,urllib.request,os,concurrent.futures as cf,sys
H={'User-Agent':'asset-search/1.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=90).read()
def save(u,p):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p): open(p,'wb').write(get(u))
def files(a): return json.loads(get('https://api.polyhaven.com/files/'+a))
jobs=[]
hd=['oberer_kuhberg','golden_gate_hills','ehingen_hillside_02','alps_field','kloppenheim_05','spaichingen_hill','monte_scherbelino','green_point_park','rosendal_plains_1','ludwikowice_farmland','kloppenheim_03','flower_hillside']
for h in []: jobs.append((f'https://cdn.polyhaven.com/asset_img/primary/{h}.png?height=360',f'ph/thumb/{h}.png'))
for m in ['desk_lamp_arm_01','standing_picture_frame_01','stationery_supplies','book_encyclopedia_set_01']:
    g=files(m)['gltf']['1k']['gltf']; jobs.append((g['url'],f'ph/{m}/{m}.gltf'))
    for k,v in g['include'].items(): jobs.append((v['url'],f'ph/{m}/{k}'))
for t in ['wood_table_001','grey_plaster_02']:
    f=files(t)
    for k in f:
        if k in('Diffuse','nor_gl','Rough'): jobs.append((f[k]['2k']['jpg']['url'],f'ph/{t}/{k}.jpg'))
tm=None
def r(j):
    try: save(*j)
    except Exception as e: print(j[1],e)
list(cf.ThreadPoolExecutor(6).map(r,jobs))
