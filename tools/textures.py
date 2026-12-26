"""Makes the surface textures: one 512px seamless tile per material, no photos, no downloads.
out/surface.jpg  colour, 0.5 grey = leave the model's own colour alone (tile and floor carry their own colour)
out/relief.jpg   red/green = bump direction, blue = roughness"""
import numpy as np
from PIL import Image
N=512;rs=np.random.RandomState(7)
Y,X=np.mgrid[0:N,0:N]/N
fy=np.fft.fftfreq(N)[:,None]*N;fx=np.fft.fftfreq(N)[None]*N
def norm(a):return (a-a.mean())/(a.std()+1e-9)
def noise(beta=2,lo=1,hi=200,sx=1,sy=1,seed=None):
    """seamless 1/f noise between two spatial frequencies; sx,sy > 1 stretch it along that axis"""
    r=np.random.RandomState(rs.randint(1<<30) if seed is None else seed)
    k=np.hypot(fx*sx,fy*sy);w=np.where((k>=lo)&(k<=hi),np.maximum(k,1e-6)**(-beta/2),0)
    return norm(np.fft.ifft2(np.fft.fft2(r.randn(N,N))*w).real)
def warp(a,dx,dy):
    """seamless resample of a, moved by dx,dy (in tile widths)"""
    x=((X+dx)%1)*N;y=((Y+dy)%1)*N;x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);u=x-x0;v=y-y0
    g=lambda j,i:a[j%N,i%N]
    return (g(y0,x0)*(1-u)+g(y0,x0+1)*u)*(1-v)+(g(y0+1,x0)*(1-u)+g(y0+1,x0+1)*u)*v
def blur(a,s):return np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*(np.pi*s/N)**2*(fx**2+fy**2))).real
def worley(n,seed,jit=1,k=1):
    r=np.random.RandomState(seed);p=r.rand(n,2);d=np.full((k,N,N),9.)
    for q in p:
        dx=np.abs(X-q[0]);dy=np.abs(Y-q[1]);e=np.hypot(np.minimum(dx,1-dx),np.minimum(dy,1-dy))
        for i in range(k):
            m=e<d[i];e,d[i]=np.where(m,d[i],e),np.where(m,e,d[i])
    return d
def specks(n,rmin,rmax,seed):
    """soft round dots, returned as (mask, random value per dot)"""
    r=np.random.RandomState(seed);m=np.zeros((N,N));v=np.zeros((N,N))
    for _ in range(n):
        cx,cy=r.rand(2);s=r.uniform(rmin,rmax);val=r.rand();dx=np.abs(X-cx);dy=np.abs(Y-cy)
        e=np.hypot(np.minimum(dx,1-dx)*r.uniform(.7,1.3),np.minimum(dy,1-dy));k=np.clip((s-e)/(s*.35),0,1);v=np.where(k>m,val,v);m=np.maximum(m,k)
    return m,v
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rgb=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
S={}
def add(name,col,height,rough,bump):
    """col: HxW or HxWx3 multiplier (1 = neutral) or absolute sRGB; height in arbitrary units; bump scales the slope"""
    col=np.asarray(col,float);col=np.repeat(col[...,None],3,2) if col.ndim==2 else col
    gx=(np.roll(height,-1,1)-np.roll(height,1,1))*bump;gy=(np.roll(height,-1,0)-np.roll(height,1,0))*bump
    S[name]=(col,gx,gy,np.clip(np.broadcast_to(rough,(N,N)),.03,1))

# 0 wall plaster: roller stipple over slow blotches
h=noise(.6,24,120);b=noise(2.4,1,8)
add('plaster',1+.035*b+.02*h,h*.5+b*.8,.88+.05*h,.05)

# 1 glazed wall tiles, two across and four down, every other row shifted
def tiles(nx,ny,shift,gap,bev):
    v=Y*ny;row=np.floor(v).astype(int);u=X*nx+(row%2)*shift;col=np.floor(u).astype(int)%nx
    fu=u-np.floor(u);fv=v-row;eu=np.minimum(fu,1-fu)/nx;ev=np.minimum(fv,1-fv)/ny;e=np.minimum(eu,ev)
    return row*nx+col,smooth(gap,gap+bev,e),e,fu-.5,fv-.5
idx,face,e,tu,tv=tiles(2,4,.5,.007,.012)
r=np.random.RandomState(3);tone=r.uniform(-1,1,8)[idx];tx=r.uniform(-1,1,8)[idx];ty=r.uniform(-1,1,8)[idx]
glaze=noise(3,2,14);grit=noise(.5,60,250)
c1,c2=rgb('#2ba383'),rgb('#3fc49b');mix=(.5+.38*tone+.12*glaze)[...,None];tile=c1*(1-mix)+c2*mix
tile*=(1-.10*(1-smooth(.007,.035,e)))[...,None];grout=rgb('#e9dfc8')*(1+.05*grit)[...,None]
f=face[...,None];hh=face*3+(tx*tu+ty*tv)*1.1*face+glaze*.16*face+grit*.12*(1-face)
add('tile',grout*(1-f)+tile*f,hh,.9*(1-face)+(.10+.03*(glaze>0.8))*face,.5)

# 2 floor: marble checker, cream and charcoal, thin grout
idx,face,e,tu,tv=tiles(2,2,0,.0035,.005)
def marble(seed,lo,hi,vein,amt):
    w=noise(2.6,1,40,seed=seed);w2=noise(2.6,1,40,seed=seed+1);n=warp(noise(2.2,1,24,seed=seed+2),w*.05,w2*.05)
    v=np.exp(-np.abs(n)*9)*smooth(-.6,1.2,noise(2,1,6,seed=seed+3));v2=np.exp(-np.abs(warp(noise(2,3,60,seed=seed+4),w2*.03,w*.03))*14)*.45
    m=np.clip(.5+.22*n+.1*w,0,1)[...,None];v=np.clip(v+v2,0,1)[...,None]*amt
    return (lo*(1-m)+hi*m)*(1-v)+vein*v
light=marble(20,rgb('#e4d7be'),rgb('#f8efdf'),rgb('#b79f7d'),.55);dark=marble(30,rgb('#2e3a3b'),rgb('#465354'),rgb('#93a19c'),.45)
odd=((idx==1)|(idx==2))[...,None];r=np.random.RandomState(5);tone=r.uniform(-1,1,4)[idx];tx=r.uniform(-1,1,4)[idx];ty=r.uniform(-1,1,4)[idx]
c=np.where(odd,dark,light)*(1+.035*tone)[...,None];c*=(1-.12*(1-smooth(.0035,.02,e)))[...,None];f=face[...,None];smudge=noise(2,2,30)
add('floor',rgb('#a99a80')*(1+.05*grit)[...,None]*(1-f)+c*f,face*2+(tx*tu+ty*tv)*.5*face+noise(3,2,10)*.05*face,.85*(1-face)+np.clip(.17+.05*smudge,.08,.4)*face,.45)

# 3 wood: glued strips, long grain, dark pores
strip=8;v=Y*strip;row=np.floor(v).astype(int);fv=v-row;r=np.random.RandomState(9)
off=r.rand(strip)[row];hue=r.uniform(-1,1,strip)[row];w=noise(2.6,1,60,1,5);lw=noise(3,1,8,1,2)
ring=np.zeros((N,N))
for i in range(strip):
    m=row==i;cy=r.uniform(-1.5,2.5);wd=r.uniform(3.,6.);q=np.sin(((fv-cy)*wd+lw*.55+w*.10+.35*np.sin(2*np.pi*(X+r.rand())))*2*np.pi*1.05);ring=np.where(m,q,ring)
fine=noise(1.2,8,250,1,.06);pore=noise(1.,20,250,1,.05);pore=smooth(1.35,2.3,pore)
late=smooth(-.2,1,ring)
seam=1-smooth(0,.035,np.minimum(fv,1-fv))
g=1.06-.20*late+.05*fine-.30*pore+.07*hue-.35*seam;warm=np.stack([g*1.0,g*(1-.05*late-.05*pore),g*(1-.13*late-.08*pore)],2)
add('wood',warm,-late*.5+fine*.35-pore*1.6-seam*3,.50+.10*late+.1*pore+.03*fine,.10)

# 4 painted cabinet: faint brush strokes
b=noise(1.3,3,220,1,.05);s=noise(2.4,1,10)
add('paint',1+.012*b+.018*s,b*.5+s*.6,.36+.04*b,.045)

# 5 brushed steel
b=noise(.8,2,256,1,.012);sm=noise(2.4,1,14);scr=smooth(2.1,3,noise(.9,8,256,1,.03))
add('steel',1+.055*b+.03*sm-.12*scr,b*.7-scr*1.2,.30+.05*b+.07*np.clip(sm,-1,2),.045)

# 6 cast iron
p=noise(.7,20,200);w1=worley(420,11)[0];pit=1-smooth(.004,.02,w1);sm=noise(2.2,1,10)
add('iron',1+.05*p+.08*sm-.2*pit,p*.55-pit*1.5,.52+.05*p+.08*sm,.10)

# 7 enamel: orange peel and a few hairline scratches
p=noise(1.2,14,46);sm=noise(2.4,1,8);scr=np.maximum(smooth(2.5,3.1,warp(noise(.9,10,256,1,.02),lw*.05,lw*.09)),smooth(2.6,3.2,warp(noise(.9,10,256,.02,1),lw*.07,lw*.05)))
add('enamel',1+.012*sm+.10*scr,p*.55-scr,.15+.02*sm+.25*scr,.035)

# 8 ceramic: glaze ripples and iron specks
sp,_=specks(150,.0015,.0045,12);p=noise(2.6,3,24)
c=np.stack([1-.42*sp,1-.55*sp,1-.66*sp],2)*(1+.015*p)[...,None]
add('ceramic',c,p*.8-sp*.6,.10+.03*np.clip(p,0,2)+.2*sp,.03)

# 9 counter: speckled stone in the counter's own colour
c=np.ones((N,N,3))*(1+.03*noise(1.5,2,60))[...,None];hh=np.zeros((N,N))
for n,a,b_,cl,sd in[(420,.003,.010,(1.32,1.38,1.42),13),(300,.003,.009,(.55,.52,.5),14),(160,.004,.013,(1.55,1.75,1.9),15),(200,.002,.006,(.8,1.05,1.2),16)]:
    m,vv=specks(n,a,b_,sd);k=(m*(.55+.45*vv))[...,None];c=c*(1-k)+np.array(cl)*k;hh+=m*.12
add('counter',c,hh+noise(2.6,2,20)*.2,.20+.05*noise(2,2,30),.05)

# 10 toast crumb: bubbles of many sizes, browner on the ridges
hh=np.zeros((N,N))
for n,sd,dp in[(40,21,1.0),(160,22,.8),(700,23,.55)]:
    d=worley(n,sd);rad=.62/np.sqrt(n);hh-=dp*(1-smooth(rad*.25,rad,d[0]*(1+.25*noise(2,3,40))))
brown=smooth(-1.2,1.4,noise(2.2,1,9)+hh*.9);g=1.12+.12*hh
c=np.stack([g*(1.05-.16*brown),g*(1.03-.34*brown),g*(1-.52*brown)],2)
add('crumb',c,hh*2.6+noise(.8,30,200)*.16,.92,.22)

# 11 crust
p=noise(1.6,4,150);ck=np.exp(-np.abs(warp(noise(2,2,40),lw*.03,lw*.03))*16)
add('crust',np.stack([1+.10*p-.25*ck,1+.13*p-.32*ck,1+.15*p-.4*ck],2),p*.8-ck*1.2,.66+.06*p,.10)

# 12 butter
s=noise(2.2,1,60,1,.25);d=noise(2.6,2,16)
add('butter',1+.022*s+.02*d,s*.35+d*1.1,.24+.05*np.clip(s,-1,2),.055)

# 13 skins, cheese, fruit: soft mottling
m,_=specks(260,.003,.010,31);p=noise(2.2,2,60)
add('skin',1+.05*p-.07*m,p*.6-m*.5,.27+.05*p,.05)

# 14 straw and twigs: fibres along the length
b=noise(1.1,3,256,1,.05);k=smooth(1.2,2.2,noise(1.2,4,120,1,.12))
add('straw',np.stack([1+.16*b-.25*k,1+.16*b-.3*k,1+.15*b-.36*k],2),b*1.1-k,.82,.12)

# 15 paper
b=noise(1.1,20,220);cr=noise(2.8,1,12);cr=np.abs(warp(cr,cr*.03,-cr*.03))
add('paper',1+.018*b-.02*cr,b*.35+cr*1.4,.9,.07)

# 16 eggshell: pores and freckles
d=worley(1500,41)[0];pore=1-smooth(.002,.010,d);sp,vv=specks(170,.002,.0065,42);p=noise(1.8,3,90)
c=np.stack([1-.10*sp*vv*2,1-.21*sp*vv*2,1-.32*sp*vv*2],2)*(1+.012*p)[...,None]
add('shell',c,p*.5-pore*.9,.43+.05*p+.1*pore,.045)

# 17 cloth: plain weave
u=np.sin(X*2*np.pi*48);v=np.sin(Y*2*np.pi*48);wv=np.where((np.floor(X*96)+np.floor(Y*96))%2==0,np.abs(np.sin(X*np.pi*96)),np.abs(np.sin(Y*np.pi*96)));p=noise(2,1,40)
add('cloth',.86+.2*wv+.04*p,wv*1.6+p*.7,.95,.12)

names=list(S);C=np.zeros((N*len(names),N,3));R=C.copy()
for i,k in enumerate(names):
    c,gx,gy,ro=S[k];s=slice(i*N,i*N+N)
    # 'tile' and 'floor' hold real colours, the rest hold half the multiplier
    C[s]=c if k in('tile','floor') else c*.5
    l=np.sqrt(gx**2+gy**2+1);R[s]=np.stack([gx/l*.5+.5,gy/l*.5+.5,ro],2)
to=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
to(C).save('out/surface.jpg',quality=88,subsampling=0);to(R).save('out/relief.jpg',quality=90,subsampling=0)
print(names)
# contact sheet, lit from the top left
W=6;H=-(-len(names)//W);sh=np.zeros((H*300,W*300,3));tint={'plaster':'#fff0d8','wood':'#d9a561','paint':'#f6f6f2','steel':'#aab4b8','iron':'#3a3f44','enamel':'#35c394','ceramic':'#fbfaf4','counter':'#ee7c3a','crumb':'#e9b46a','crust':'#a5602b','butter':'#ffe07a','skin':'#d8322a','straw':'#c08f4c','paper':'#fff2c8','shell':'#fbe6cd','cloth':'#f7a8bf'}
for i,k in enumerate(names):
    c,gx,gy,ro=S[k];base=c if k in('tile','floor') else c*rgb(tint[k]);n=np.stack([-gx,-gy,np.ones_like(gx)],2);n/=np.linalg.norm(n,axis=2,keepdims=True);L=np.array([-.45,-.5,.74]);HV=L+np.array([0,0,1]);HV/=np.linalg.norm(HV)
    d=np.clip(n@L,0,1)/.74;sp=np.clip(n@HV,0,1)**(2/np.maximum(ro**4,1e-4))*.25*(1-ro);im=np.clip(base*(.35+.65*d)[...,None]+sp[...,None],0,1)
    sh[i//W*300:i//W*300+300,i%W*300:i%W*300+300]=np.asarray(to(im).resize((300,300),Image.LANCZOS))/255
to(sh).save('out/sheet.png')
