"""Packs the KayKit models the game uses into models.json: quantised vertices, one record per line."""
import json,sys,base64,struct,io,os
from PIL import Image
src=sys.argv[1]
names='''cuttingboard plate plate_dirty crate_buns crate_cheese crate_tomatoes jar_A_large jar_C_large jar_D_large pan_A table_round_A food_ingredient_tomato
wall wall_window_closed wall_orderwindow_decorated kitchencounter_straight_A_decorated kitchencounter_straight_B_backsplash kitchencounter_sink_backsplash kitchencounter_innercorner_backsplash
stove_multi_decorated extractorhood kitchencabinet kitchencabinet_half shelf_papertowel_decorated oven food_burger ketchup mustard'''.split()
im=Image.open(src+'/restaurantbits_texture.png').convert('RGB').resize((512,512),Image.LANCZOS);b=io.BytesIO();im.save(b,'PNG',optimize=True)
out=[json.dumps({'n':'texture','src':'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()})]
F={5126:('f',4),5123:('H',2),5125:('I',4),5121:('B',1)};N={'SCALAR':1,'VEC2':2,'VEC3':3}
for n in names:
    d=json.load(open(f'{src}/{n}.gltf'));bufs=[base64.b64decode(x['uri'].split(',')[1]) if x['uri'].startswith('data:') else open(os.path.join(src,x['uri']),'rb').read() for x in d['buffers']]
    def acc(i):
        a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];c,s=F[a['componentType']];k=N[a['type']];st=v.get('byteStride',s*k);o=v.get('byteOffset',0)+a.get('byteOffset',0)
        return [struct.unpack_from('<%d%s'%(k,c),bufs[v['buffer']],o+j*st) for j in range(a['count'])]
    P,NN,U,I=[],[],[],[]
    for nd in d['nodes']:
        if 'mesh' not in nd: continue
        t=nd.get('translation',[0,0,0]);assert not any(abs(x)>1e-3 for x in nd.get('rotation',[0,0,0,1])[:3]),n
        for p in d['meshes'][nd['mesh']]['primitives']:
            A=p['attributes'];o=len(P);P+=[[a+b for a,b in zip(q,t)] for q in acc(A['POSITION'])];NN+=acc(A['NORMAL']);U+=acc(A['TEXCOORD_0']);I+=[i[0]+o for i in acc(p['indices'])]
    mn=[min(q[i] for q in P) for i in range(3)];mx=[max(q[i] for q in P) for i in range(3)]
    e=lambda f,x:base64.b64encode(struct.pack('<%d%s'%(len(x),f),*x)).decode()
    out.append(json.dumps({'n':n,'min':mn,'max':mx,'p':e('H',[round((q[i]-mn[i])/((mx[i]-mn[i]) or 1)*65535) for q in P for i in range(3)]),'m':e('b',[max(-127,min(127,round(v*127))) for q in NN for v in q]),'u':e('H',[max(0,min(65535,round(v*65535))) for q in U for v in q]),'i':e('H',I)}))
open('models.json','w').write('[\n'+',\n'.join(out)+'\n]\n')
print(len(names),os.path.getsize('models.json')//1024,'KB')
