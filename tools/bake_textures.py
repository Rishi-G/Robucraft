"""Bakes Robucraft's own surface textures. Everything here is generated from noise: no photos, no downloads.
Run: python3 tools/bake_textures.py   ->   assets/tex/color.jpg, assets/tex/detail.jpg
color:  RGB multiplier (mid grey = leave the colour alone)     detail: normal X, normal Y, roughness     height: displacement, 0 low to 1 high"""
import numpy as np
from PIL import Image
N=256; yy,xx=np.mgrid[0:N,0:N].astype(np.float32)/N; rs=np.random.RandomState
def vn(per,seed,px=None,py=None):                     # tileable value noise
    g=rs(seed).rand(per,per).astype(np.float32); x=(xx if px is None else px)*per; y=(yy if py is None else py)*per; i=np.floor(x).astype(int); j=np.floor(y).astype(int); f=x-i; h=y-j; f=f*f*(3-2*f); h=h*h*(3-2*h)
    a=g[j%per,i%per]; b=g[j%per,(i+1)%per]; c=g[(j+1)%per,i%per]; d=g[(j+1)%per,(i+1)%per]; return (a+(b-a)*f)*(1-h)+(c+(d-c)*f)*h
def fb(per,seed,o=5,px=None,py=None):
    s=0;a=.5;t=0
    for k in range(o): s=s+a*vn(per*2**k,seed+k*17,px,py); t+=a; a*=.5
    return s/t
def an(px,py,seed,o=4):                               # stretched noise for grain and strands
    s=0;a=.5;t=0
    for k in range(o):
        g=rs(seed+k).rand(py*2**k,px*2**k).astype(np.float32); X=xx*px*2**k; Y=yy*py*2**k; i=X.astype(int); j=Y.astype(int); f=X-i; h=Y-j; f=f*f*(3-2*f); h=h*h*(3-2*h); P,Q=px*2**k,py*2**k
        s=s+a*((g[j%Q,i%P]*(1-f)+g[j%Q,(i+1)%P]*f)*(1-h)+(g[(j+1)%Q,i%P]*(1-f)+g[(j+1)%Q,(i+1)%P]*f)*h); t+=a; a*=.5
    return s/t
def vor(n,seed,jit=.9,wx=0,wy=0):
    r=rs(seed); p=r.rand(n,n,2)*jit+(1-jit)/2; ids=r.rand(n,n); X=(xx+wx)*n; Y=(yy+wy)*n; ci=np.floor(X).astype(int); cj=np.floor(Y).astype(int); f1=np.full((N,N),9.); f2=f1.copy(); idd=np.zeros((N,N)); dx1=np.zeros((N,N)); dy1=np.zeros((N,N))
    for a in(-1,0,1):
        for b in(-1,0,1):
            i=ci+a; j=cj+b; q=p[j%n,i%n]; dx=X-(i+q[...,0]); dy=Y-(j+q[...,1]); d=np.hypot(dx,dy); m=d<f1; f2=np.where(m,f1,np.minimum(f2,d)); idd=np.where(m,ids[j%n,i%n],idd); dx1=np.where(m,dx,dx1); dy1=np.where(m,dy,dy1); f1=np.where(m,d,f1)
    return f1,f2,idd,dx1,dy1
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def blur(h,r=2):
    for _ in range(r): h=(h+np.roll(h,1,0)+np.roll(h,-1,0)+np.roll(h,1,1)+np.roll(h,-1,1))/5
    return h
L=[]; HM=[]
def out(name,h,col,rough,st):                         # h height, col greyscale or 3 multipliers
    if not isinstance(col,(tuple,list)): col=(col,col,col)
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*st; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*st; l=np.sqrt(gx*gx+gy*gy+1); cav=np.clip((h-blur(h,10))*1.6,-.35,.25)
    c=np.stack([np.clip((k+cav)*.5,0,1)*np.ones((N,N)) for k in col],-1); d=np.stack([-gx/l*.5+.5,-gy/l*.5+.5,np.clip(rough,0,1)*np.ones((N,N))],-1); q=(h-np.percentile(h,1))/max(1e-3,np.percentile(h,99)-np.percentile(h,1)); L.append((name,c,d)); HM.append(np.clip(q,0,1)*np.ones((N,N)))
def stamp(n,seed,ln,wd,ang,spread,drop=1.):           # many soft leaf/blade shapes laid over each other
    r=rs(seed); H=np.zeros((N,N),np.float32); T=np.zeros((N,N),np.float32)
    for k in range(n):
        cx,cy=r.rand(2)*N; a=ang+(r.rand()-.5)*spread; l=ln*(.6+r.rand()*.7); w=wd*(.7+r.rand()*.6); R=int(l+2); Y,X=np.mgrid[-R:R+1,-R:R+1]; u=(X*np.cos(a)+Y*np.sin(a))/l; v=(-X*np.sin(a)+Y*np.cos(a))/w; q=1-(u*u+(v/(1.02-np.abs(u)*.85).clip(.08))**2); m=q>0; hh=(k/n)*.75+np.sqrt(q.clip(0))*.25-np.exp(-(v*5)**2)*.04; iy=(Y+int(cy))%N; ix=(X+int(cx))%N; H[iy[m],ix[m]]=hh[m]; T[iy[m],ix[m]]=r.rand()*.7+(u[m]*.5+.5)*.3
    return H,T
n1=fb(4,1); n2=fb(8,2); fine=fb(32,3,3); sp=rs(9).rand(N,N)
out('plain',fb(24,5,3)*.05,1+(n1-.5)*.07+(fine-.5)*.05,.36+(fine-.5)*.16,3)
H,T=stamp(1500,11,17,3.1,-1.57,1.5); out('grass',H,(.62+T*.55+H*.2+(n1-.5)*.35,.68+T*.42+H*.26,.6+T*.2+H*.12),.82-H*.12,5)
f1,f2,i,_,_=vor(9,21); peb=S(.36,.2,f1)*(i>.45); h=n2*.55+peb*.5+fine*.15; out('dirt',h,(.72+n2*.42+peb*.18,.7+n2*.42+peb*.2,.7+n2*.38+peb*.26),.92,5)
wx=(fb(4,31)-.5)*.12; wy=(fb(4,32)-.5)*.12; f1,f2,i,_,_=vor(4,33,.8,wx,wy); e=S(.015,.13,f2-f1); h=e*(.5+i*.25)+fb(12,34,4)*.35; out('stone',h,.6+e*.24+i*.2+(fb(16,35)-.5)*.5,.95-e*(.16+i*.22)-S(.5,.75,n1)*.14+(fine-.5)*.2,5.5)
rip=np.sin((yy+(fb(3,41,3)-.5)*.35)*2*np.pi*9)*.5+.5; h=rip*.42+fine*.12+(sp>.985)*.1; out('sand',h,(.86+rip*.14+(sp-.5)*.09,.85+rip*.14+(sp-.5)*.09,.82+rip*.13),.88,4)
pl=np.floor(yy*4); fy=yy*4-pl; sh=rs(51).rand(4)[pl.astype(int)%4]; gr=an(3,40,52,4); knot=np.exp(-(((xx-.3-sh*.4)*7)**2+((fy-.5)*3)**2)); rg=np.sin((gr*5+knot*3+fy*2)*7)*.5+.5; gap=S(0,.05,fy)*S(1,.95,fy)*S(0,.012,np.abs(xx-sh)); h=gap*.65+rg*.14+gr*.2; out('wood',h,.5+gap*.18+rg*.14+gr*.32+sh*.16,.62+rg*.1,5)
b=an(10,3,61,5); f1,f2,_,_,_=vor(7,62); h=S(.32,.68,b)*.8+fine*.2; out('bark',h,.55+h*.6,.94,6)
H,T=stamp(560,71,19,8.5,0,6.28); out('leaves',H,(.55+T*.45+H*.32,.62+T*.36+H*.34,.52+T*.2+H*.24),.62-T*.1,5)
r_=np.floor(yy*6); bx=xx*3+(r_%2)*.5; c_=np.floor(bx); fx=bx-c_; fy=yy*6-r_; bid=rs(81).rand(6,4)[r_.astype(int)%6,c_.astype(int)%3]; e=S(.02,.09,fx)*S(.98,.91,fx)*S(.05,.17,fy)*S(.95,.83,fy); h=e*.75+fb(20,82,4)*.25; out('brick',h,(np.where(e>.5,.72+bid*.38,1.15)+(fine-.5)*.3,np.where(e>.5,.72+bid*.3,1.35)+(fine-.5)*.3,np.where(e>.5,.72+bid*.26,1.5)+(fine-.5)*.3),.97-e*(.08+bid*.16)+(fine-.5)*.2,5.5)
h=fb(5,91,5)*.7; out('snow',h,(.9+h*.13,.93+h*.11,1.0+h*.05),.55+(sp>.97)*-.35,3.5)
f1,f2,i,_,_=vor(5,101,.95,wx,wy); ck=1-S(.0,.035,f2-f1); h=fb(6,102)*.3-ck*.3; out('ice',h,(.78+n1*.3+ck*.5,.88+n1*.18+ck*.4,.98+ck*.2),.12+n2*.16+ck*.4,3)
br=an(2,90,111,4); u=xx*2%1; v=yy*2%1; ed=S(0,.03,u)*S(1,.97,u)*S(0,.03,v)*S(1,.97,v); riv=0
for a in(.1,.9):
    for c in(.1,.9): riv=riv+S(.045,.02,np.hypot(u-a,v-c))
h=ed*.7+riv*.35+br*.05; out('metal',h,.72+ed*.2+br*.16+(n2-.5)*.2,.3+br*.2+(1-ed)*.3,5)
f1,f2,i,dx,dy=vor(9,121,.8); h=S(0,.5,f1)*.7; out('gold',h,.84+h*.2+(n1-.5)*.12,.2+n2*.16,3)
f1,f2,i,_,_=vor(5,131,.55); e=S(.03,.16,f2-f1); h=e*.8+fb(16,132,3)*.16*e; out('paving',h,np.where(e>.35,.74+i*.34,.55)+(fine-.5)*.2,.96-e*(.14+i*.26)-S(.5,.75,n1)*.14+(fine-.5)*.2,5.5)
v=np.abs(np.sin((xx*1+yy*1+fb(3,141,5)*1.5)*np.pi*2)); vein=S(.16,0,v)*.8; h=-vein*.08; out('marble',h,(1.02-vein*.3+(n1-.5)*.12,1.01-vein*.27+(n1-.5)*.12,1.0-vein*.2+(n1-.5)*.1),.18+vein*.15,2)
U=xx*32; V=yy*32; o=(np.floor(U)+np.floor(V))%2; h=np.where(o>.5,np.sin((U%1)*np.pi),np.sin((V%1)*np.pi)); out('fabric',h*.5,.84+h*.13+(n2-.5)*.14,.9,3.5)
out('skin',fb(12,161,4)*.12,(1.02+(n1-.5)*.07,1+(n1-.5)*.07,.99+(n1-.5)*.06),.56,2)
st=an(46,3,171,3); h=st; out('hair',h,.6+st*.75,.42,4.5)
r_=np.floor(yy*6); bx=xx*6+(r_%2)*.5; fx=bx%1; fy=yy*6-r_; bid=rs(181).rand(6,6)[r_.astype(int)%6,np.floor(bx).astype(int)%6]; q=np.hypot((fx-.5)*1.05,(fy-.1)*.62); e=S(.56,.5,q); h=e*(.35+fy*.55)+.1*(1-e); out('tiles',h,.66+e*.16+bid*.24+fy*.1,.5,5)
u=(xx+yy)*4%1; v=(xx-yy)*4%1; g=np.minimum(np.minimum(u,1-u),np.minimum(v,1-v)); e=S(.1,.2,g); h=(1-e)*.8+fb(16,191)*.15; out('waffle',h,(.72+(1-e)*.36+(fine-.5)*.2,.68+(1-e)*.38+(fine-.5)*.2,.6+(1-e)*.36),.62,5)
h=fb(4,201,3)*.8; w=np.sin((yy*4+fb(3,202,3)*1.6)*np.pi*2)*.5+.5; spk=0
r=rs(203); spr=np.zeros((N,N)); hue=np.ones((N,N,3))
pal=[(1.5,.7,.8),(.75,1.3,1.5),(1.5,1.35,.5),(.8,1.45,.8),(1.6,1.6,1.6)]
for k in range(54):
    cx,cy=r.rand(2)*N; a=r.rand()*3.14; Y,X=np.mgrid[-9:10,-9:10]; m=(np.abs(X*np.cos(a)+Y*np.sin(a))<6)&(np.abs(-X*np.sin(a)+Y*np.cos(a))<1.9); iy=(Y+int(cy))%N; ix=(X+int(cx))%N; spr[iy[m],ix[m]]=1; hue[iy[m],ix[m]]=pal[k%5]
out('frosting',w*.4+h*.3+blur(spr,1)*.4,tuple((.94+w*.08)*hue[...,c] for c in range(3)),.2+n2*.14,3.4)
f1,f2,i,_,_=vor(26,211); h=S(.5,.2,f1)*(.4+i*.6); out('asphalt',h,.7+h*.42+(n1-.5)*.3+(sp-.5)*.12,.97-h*.26-S(.52,.72,n1)*.2+(fine-.5)*.14,3.2)
f1,f2,i,_,_=vor(5,221,.9,wx,wy); e=S(.03,.2,f2-f1); h=e*.8+n2*.2; out('crust',h,.55+e*.5+(fine-.5)*.3,.85,5)
f1,f2,i,dx,dy=vor(5,231,.95); h=(dx*np.cos(i*6.28)+dy*np.sin(i*6.28))*.7; out('crystal',h,.8+i*.45+S(.03,0,f2-f1)*.5,.08+i*.1,4)
f1,f2,i,_,_=vor(11,241,.6); e=S(.0,.2,f2-f1); h=e*(.75-f1*.4); out('scales',h,.68+e*.2+i*.2+(n1-.5)*.2,.46,5)
h=fb(14,251,5)*.6+S(.6,.72,fb(5,252))*.12; out('plaster',h,.92+(n1-.5)*.24+(h-.35)*.3,.9,3)
X=xx*4*1.0; Y=yy*4; 
def hexd(X,Y):
    s=np.array([1,2.0]); a=np.stack([X%1-.5,Y%2-1],-1)/1; b=np.stack([(X-.5)%1-.5,(Y-1)%2-1],-1); m=(a**2).sum(-1)<(b**2).sum(-1); q=np.where(m[...,None],a,b); idn=np.where(m,np.floor(X)*7+np.floor(Y/2)*13,np.floor(X-.5)*11+np.floor((Y-1)/2)*17+5); q=np.abs(q); return .5-np.maximum(q[...,0],q[...,0]*.5+q[...,1]*.75*.6667*1.0+0),idn
d,idn=hexd(X*1,Y*2); rid=(np.sin(idn*12.9)*437.5)%1; e=S(.02,.07,d); h=e*.7+S(.2,.24,d)*.08; out('panel',h,.7+e*.22+(rid>.75)*.16+(n2-.5)*.1,.28+rid*.2+(1-e)*.3,5)
u=(xx*8+np.abs((yy*4)%1-.5)*1.2)%1; h=S(.18,.3,u)*S(.95,.83,u); out('rubber',h*.8,.8+h*.2,.82,4.5)
Image.fromarray((np.concatenate([c for _,c,_ in L])*255+.5).astype('uint8')).save('assets/tex/color.jpg',quality=90,subsampling=0)
Image.fromarray((np.concatenate([d for _,_,d in L])*255+.5).astype('uint8')).save('assets/tex/detail.jpg',quality=92,subsampling=0)
Image.fromarray((np.concatenate(HM)*255+.5).astype('uint8'),'L').save('assets/tex/height.jpg',quality=88)
print(len(L),[n for n,_,_ in L])
if __name__=='__main__':
    import sys
    if len(sys.argv)>1:                               # contact sheet, lit from the top left
        tint=dict(grass=(110,205,90),dirt=(165,110,65),stone=(150,156,170),sand=(250,220,150),wood=(200,140,82),bark=(125,82,52),leaves=(66,180,85),brick=(196,92,66),snow=(240,246,255),ice=(165,220,248),metal=(170,178,195),gold=(255,200,60),paving=(205,185,150),marble=(236,232,226),fabric=(60,150,220),skin=(225,165,120),hair=(90,55,35),tiles=(225,90,60),waffle=(230,160,85),frosting=(255,165,205),asphalt=(70,72,88),crust=(80,60,75),crystal=(110,230,225),scales=(160,100,250),plaster=(255,235,205),panel=(95,75,230),rubber=(60,60,72))
        o=Image.new('RGB',(7*200,4*200))
        for k,(n,c,d) in enumerate(L):
            nx=d[...,0]*2-1; ny=d[...,1]*2-1; nz=np.sqrt((1-nx*nx-ny*ny).clip(0)); l=(nx*-.45+ny*-.55+nz*.7).clip(0)*1.15+.15; s=((nx*-.25+ny*-.35+nz*.9).clip(0)**(2+60*(1-d[...,2])**2))*(1-d[...,2])*.5; im=(c*2*np.array(tint.get(n,(255,95,140)))/255*l[...,None]+s[...,None]).clip(0,1); im=np.tile(im,(2,2,1))[:400,:400]; o.paste(Image.fromarray((im*255).astype('uint8')).resize((200,200)),((k%7)*200,(k//7)*200))
        o.save(sys.argv[1],quality=90)
