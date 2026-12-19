"""Fabrique 60 photos inventées de documents, avec la position exacte des coins. pip install opencv-python numpy"""
import numpy as np,cv2,random,json,os
random.seed(7);np.random.seed(7); D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'scenes'); os.makedirs(D,exist_ok=True)
def page(w=1000,h=1414,fond=(250,250,248)):
    p=np.full((h,w,3),fond,np.uint8); y=90
    cv2.putText(p,'ATELIER DEMO',(80,y+30),cv2.FONT_HERSHEY_DUPLEX,1.6,(40,40,40),3); cv2.rectangle(p,(700,60),(920,160),(60,60,200),-1); y=230
    while y<h-120:
        x=80
        while x<w-140:
            l=random.randint(30,130); cv2.putText(p,''.join(random.choice('abcdeghmnorstu') for _ in range(l//16)),(x,y),cv2.FONT_HERSHEY_SIMPLEX,.75,(50,50,55),2); x+=l+18
        y+=random.choice([34,34,34,70])
    cv2.rectangle(p,(80,h-320),(w-80,h-180),(90,90,90),2); return p
def bruitfond(H,W,genre):
    if genre=='bois':
        y=np.linspace(0,60,W)[None,:]+np.random.randn(H,1).cumsum(0)*.15; b=(np.sin(y)*18+np.random.randn(H,W)*5)[...,None]+np.array([60,95,135]); return np.clip(b,0,255).astype(np.uint8)
    if genre=='blanc': return np.clip(np.full((H,W,3),(214,218,220),float)+np.random.randn(H,W,1)*3,0,255).astype(np.uint8)
    if genre=='sombre': return np.clip(np.full((H,W,3),(45,42,40),float)+np.random.randn(H,W,1)*5,0,255).astype(np.uint8)
    if genre=='carreaux':
        b=np.zeros((H,W,3),np.uint8); s=130
        for j in range(0,H,s):
            for i in range(0,W,s): b[j:j+s,i:i+s]=(150,150,150) if (i//s+j//s)%2 else (90,100,110)
        return b
    if genre=='beige': return np.clip(np.full((H,W,3),(170,200,220),float)+np.random.randn(H,W,1)*4,0,255).astype(np.uint8)
L=[]
for i in range(60):
    g=['bois','blanc','sombre','carreaux','beige'][i%5]; W,H=(1500,2000) if i%7 else (2000,1500); b=bruitfond(H,W,g)
    pg=page(*( (1000,1414) if i%4 else (1000,630) if i%8 else (520,1500)),fond=(250,250,248) if i%6 else (225,200,170))
    ph,pw=pg.shape[:2]; s=min(W*.82/pw,H*.82/ph)*random.uniform(.75,1); a=random.uniform(-.2,.2); c,n=np.cos(a),np.sin(a); cx,cy=W/2+random.uniform(-40,40),H/2+random.uniform(-40,40)
    q=[]
    for x,y in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]:
        x*=pw*s;y*=ph*s; z=1+(y/H)*random_t if (random_t:=[0,.25,-.2,.35][i%4]) else 1; X,Y=c*x-n*y,n*x+c*y; q.append([cx+X*z,cy+Y*z])
    q=np.float32(q); M=cv2.getPerspectiveTransform(np.float32([[0,0],[pw,0],[pw,ph],[0,ph]]),q); m=cv2.warpPerspective(np.full((ph,pw),255,np.uint8),M,(W,H)); f=cv2.warpPerspective(pg,M,(W,H),flags=cv2.INTER_AREA)
    # ombre portée légère de la feuille
    o=cv2.GaussianBlur(np.roll(m,(8,6),(0,1)),(0,0),9)[...,None]/255*.25; b=(b*(1-o)).astype(np.uint8); al=cv2.GaussianBlur(m,(0,0),1)[...,None]/255.; im=b*(1-al)+f*al
    if i%3==0: # ombre de la main
        sh=np.ones((H,W),np.float32); cv2.ellipse(sh,(int(W*.8),int(H*.75)),(int(W*.45),int(H*.3)),30,0,360,.55,-1); im*=cv2.GaussianBlur(sh,(0,0),60)[...,None]
    if i%5==4: cv2.ellipse(im,tuple(int(v) for v in q[2]),(90,60),40,0,360,(120,150,200),-1) # doigt sur un coin
    im=np.clip(im*random.uniform(.8,1.02)+np.random.randn(H,W,1)*4,0,255).astype(np.uint8); cv2.imwrite(f'{D}/{i}.jpg',cv2.resize(im,None,fx=1.5,fy=1.5),[cv2.IMWRITE_JPEG_QUALITY,90]); L.append(dict(i=i,fond=g,q=(q*1.5).tolist(),doigt=i%5==4,ratio=pw/ph))
json.dump(L,open(D+'/liste.json','w')); print(len(L))
