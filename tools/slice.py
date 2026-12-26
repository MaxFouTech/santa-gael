"""Découpe les planches générées (assets/src) en sprites détourés (assets/*.webp)."""
import numpy as np, os, sys
from PIL import Image
from collections import deque
R=os.path.join(os.path.dirname(__file__),'..','assets')
SHEETS={ # nom: (fichier, fond, lignes, colonnes, taille max, noms)
 'kart':('kart.png','m',2,2,420,['kart_back','kart_right','kart_dizzy','kart_win']),
 'kart_look':('kart_look.webp','m',2,3,460,['look_back','look_side','look_turn','look_boost','look_scared','look_fist']),
 'roadside':('roadside.webp','M',2,4,420,['tree','stand','mascot','flags','sign','tirewall','pylon','balloons']),
 'gifts':('gifts.webp','M',2,2,620,['gift_peak','gift_hill','gift_tower','gift_big']),
 'arch':('arch.webp','m',1,1,700,['arch']),
 'kart_props':('kart_props.webp','m',2,3,300,['cone','tires','oil','boost','coin','rival']),
 'expl_run':('expl_run.webp','m',2,3,380,['run0','run1','run2','run3','run4','run5']),
 'expl_act':('expl_act.webp','m',2,3,400,['ex_jump','ex_slide','ex_stumble','ex_look','ex_throw','ex_win']),
 'temple_props':('temple_props.webp','g',2,3,420,['boulder','spikes','beam','stump','torch','idol']),
 'hero':('hero.webp','g',2,3,420,['hero_up','hero_bank','hero_hit','hero_punch','hero_front','hero_throw']),
 'robot':('robot.webp','m',2,2,640,['robot','robot_ko','fist','hand']),
 'box':('box.webp','m',2,3,320,['box0','box1','box2','box3','box4','box_open']),
}
def key(im,bg):
    a=np.asarray(im.convert('RGB')).astype(np.float32); r,g,b=a[...,0],a[...,1],a[...,2]
    if bg in 'mM':
        k=np.minimum(r,b)-g*(3 if bg=='M' else 1);  # 'M' : clé stricte, préserve les roses
        ex=np.clip(k,0,None); r=r-ex; b=b-ex
    else:
        k=g-np.maximum(r,b); g=np.minimum(g,np.maximum(r,b))
    al=1-np.clip((k-35)/70,0,1)
    return np.dstack([r,g,b,al*255]).clip(0,255).astype(np.uint8)
def comps(mask):
    h,w=mask.shape; lab=np.zeros((h,w),np.int32); n=0; out=[]
    for y0,x0 in zip(*np.nonzero(mask)):
        if lab[y0,x0]: continue
        n+=1; q=deque([(y0,x0)]); lab[y0,x0]=n; pts=[]
        while q:
            y,x=q.popleft(); pts.append((y,x))
            for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
                yy,xx=y+dy,x+dx
                if 0<=yy<h and 0<=xx<w and mask[yy,xx] and not lab[yy,xx]: lab[yy,xx]=n; q.append((yy,xx))
        out.append(np.array(pts))
    return lab,out
for name,(f,bg,rows,cols,mx,names) in SHEETS.items():
    rgba=key(Image.open(os.path.join(R,'src',f)),bg); H,W=rgba.shape[:2]; s=4
    small=rgba[::s,::s,3]>128; lab,cs=comps(small)
    cell={}
    for i,p in enumerate(cs,1):
        if len(p)<6: continue
        cy,cx=p.mean(0)*s; c=(min(rows-1,int(cy*rows/H)),min(cols-1,int(cx*cols/W))); cell.setdefault(c,[]).append(i)
    for (r,c),ids in sorted(cell.items()):
        m=np.isin(lab,ids); m=np.kron(m,np.ones((s,s),bool))[:H,:W]
        # dilate mask by s px so soft edges survive
        mm=m.copy()
        for d in range(1,s+1):
            mm[d:]|=m[:-d]; mm[:-d]|=m[d:]; mm[:,d:]|=m[:,:-d]; mm[:,:-d]|=m[:,d:]
        im=rgba.copy(); im[...,3]=np.where(mm,im[...,3],0)
        ys,xs=np.nonzero(im[...,3]>20); im=Image.fromarray(im[ys.min():ys.max()+1,xs.min():xs.max()+1])
        k=min(1,mx/max(im.size)); im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
        n=names[r*cols+c]; im.save(os.path.join(R,n+'.webp'),quality=88,method=6); print(n,im.size)
def bg(src,dst,crop,size,q=78):
    im=Image.open(os.path.join(R,'src',src)).convert('RGB')
    if crop: im=im.crop(crop)
    im.resize(size,Image.LANCZOS).save(os.path.join(R,dst),quality=q,method=6)
bg('kart_bg.webp','kart_bg.webp',(0,0,1536,540),(1536,540))
bg('temple_bg.webp','temple_bg.webp',None,(1440,960))
bg('city_bg.webp','city_bg.webp',None,(720,1080))
bg('salon.webp','salon.webp',None,(720,1080))
