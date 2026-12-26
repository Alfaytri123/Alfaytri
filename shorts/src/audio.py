import numpy as np,json,subprocess,sys
SR=44100;rng=np.random.default_rng(7)
def env(n,a,d): t=np.arange(n)/SR;return np.minimum(1,t/a)*np.exp(-t/d)
def lp(x,f,o=1):
    X=np.fft.rfft(x);w=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(X/(1+(w/f)**(2*o)),len(x))
def bp(x,lo,hi):
    X=np.fft.rfft(x);w=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(X/(1+(w/hi)**4)*(1-1/(1+(w/lo)**4)),len(x))
def T(d): return np.arange(int(d*SR))/SR
def nz(d): return rng.standard_normal(int(d*SR))
def hit():
    t=T(2.2);f=42+60*np.exp(-t*14);return .95*np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.55)+.35*lp(nz(2.2),500)*np.exp(-t/.12)*3
def sting():
    t=T(2.0);o=0
    for f in (311,329.6,349.2,466,493.9,622):
        v=1+.006*np.sin(2*np.pi*6.5*t+f);o=o+sum(np.sin(2*np.pi*f*k*t*1.0+.6*np.sin(2*np.pi*6*t+k))/k for k in range(1,6))
    return .075*o*env(len(t),.012,.5)+.8*np.pad(hit(),(0,0))[:len(t)]
def riser(d=1.6):
    t=T(d);u=t/d;return (.5*bp(nz(d),400,4000)*u**3+.12*np.sin(2*np.pi*np.cumsum(120+500*u**2)/SR)*u**2)*.8
def whoosh():
    d=.5;u=T(d)/d;return bp(nz(d),300,2500)*np.sin(np.pi*u)**2*.7
def bell():
    o=np.zeros(int(2.2*SR))
    for st,f in((0,784),(.55,622)):
        t=T(1.6);s=(np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.01*t)+.25*np.sin(2*np.pi*f*3.02*t))*np.exp(-t/.45);i=int(st*SR);o[i:i+len(s)]+=s*.38
    return o
def ding():
    t=T(1.4);return .35*(np.sin(2*np.pi*1046*t)+.4*np.sin(2*np.pi*2093*t))*np.exp(-t/.4)
def knock(n=3,g=.2):
    o=np.zeros(int((n*g+.5)*SR))
    for i in range(n):
        t=T(.3);s=(np.sin(2*np.pi*130*t)*np.exp(-t/.04)+.6*lp(nz(.3),900)*np.exp(-t/.02));k=int(i*g*SR);o[k:k+len(s)]+=s*.85
    return o
def hoof():
    t=T(.2);return .75*(np.sin(2*np.pi*(620*np.exp(-t*9))*t)*np.exp(-t/.022)+.5*bp(nz(.2),700,3000)*np.exp(-t/.012))
def step(): 
    t=T(.25);return .5*lp(nz(.25),350)*np.exp(-t/.05)*3
def heart(d):
    o=np.zeros(int((d+1)*SR));k=0.
    while k<d:
        for q,a in((0,1),(.24,.7)):
            t=T(.3);s=a*np.sin(2*np.pi*52*t)*np.exp(-t/.07);i=int((k+q)*SR);o[i:i+len(s)]+=s
        k+=.82
    return o*.6
def splash():
    d=1.2;t=T(d);return bp(nz(d),300,5000)*env(len(t),.02,.28)*.8
def engine(d):
    t=T(d);f=62+30*np.minimum(1,t/d*1.3)+2*np.sin(t*3);p=2*np.pi*np.cumsum(f)/SR;return lp(sum(np.sin(p*k)/k for k in range(1,9)),500)*.22*np.minimum(1,t/.3)*np.minimum(1,(d-t)/.4)
def scream():
    d=.9;t=T(d);return .22*bp(nz(d),900,3500)*env(len(t),.02,.3)*2
def drone(d,root,seed):
    t=T(d);r=np.random.default_rng(seed);o=0
    for m in(1,1.5,2,2.997,1.0595*2):
        o=o+np.sin(2*np.pi*root*m*t+2*np.sin(2*np.pi*r.uniform(.03,.09)*t+r.uniform(0,6)))*(.55+.45*np.sin(2*np.pi*r.uniform(.04,.11)*t+r.uniform(0,6)))/m
    # oud-like sparse plucks in hijaz
    sc=[1,1.0595,1.26,1.335,1.498,1.587,1.782];k=1.5
    while k<d-3:
        f=root*4*sc[r.integers(0,7)];q=T(2.2);s=sum(np.sin(2*np.pi*f*h*q)*np.exp(-q*(1.6+h*1.1))/h for h in range(1,8))*.13;i=int(k*SR);o[i:i+len(s)]+=s;k+=r.choice([1.6,2.4,3.2])
    return o*.13
def amb(kind,d):
    t=T(d)
    if kind=='sea': return lp(nz(d),700)*(.55+.45*np.sin(2*np.pi*t/5.5))*.45+bp(nz(d),2000,6000)*np.clip(np.sin(2*np.pi*t/5.5-1),0,1)**2*.03
    if kind=='wind': return bp(nz(d),200,900)*(.5+.4*np.sin(2*np.pi*t/7)+.1*np.sin(t*2.1))*.32
    if kind=='cicada': return bp(nz(d),4200,6500)*(.5+.5*np.sign(np.sin(2*np.pi*27*t)))*(.6+.4*np.sin(2*np.pi*t/4))*.07+bp(nz(d),150,600)*.08
    if kind=='night': return np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*15*t)>0)*(np.sin(2*np.pi*.9*t)>.2)*.012+lp(nz(d),300)*.12
    if kind=='hum': return (np.sin(2*np.pi*60*t)+.5*np.sin(2*np.pi*120*t)+.25*np.sin(2*np.pi*181*t))*.05+lp(nz(d),220)*.2
# (line, word, offset, name, gain)
E={
'1_doorbell':('night',55,[(0,0,0,'bell',.8),(1,6,-.1,'sting',1),(3,1,0,'bell',1),(7,0,.0,'riser',.6),(7,5,-.05,'hit',1),(8,5,-.1,'sting',1),(9,2,-.1,'knock',.8),(10,0,0,'hit',.7),(11,2,-.1,'sting',.9),(12,3,0,'knock',1),(12,4,.1,'knock',1),(14,0,0,'heart',.9),(16,0,0,'hit',.6)]),
'2_mother':('hum',49,[(0,0,0,'hit',.7),(0,8,-.1,'sting',1),(2,3,0,'whoosh',.6),(3,0,0,'step',1),(3,0,.45,'step',1),(3,0,.9,'step',1),(4,3,-.1,'sting',1),(5,0,0,'hit',.5),(7,3,-.2,'riser',.7),(7,4,.9,'hit',.9),(8,0,0,'hit',.6),(9,2,0,'whoosh',.8),(10,1,0,'sting',.8),(12,3,-.1,'sting',1),(13,0,0,'heart',.9),(15,0,0,'hit',.7)]),
'3_umduwais':('wind',46,[(0,0,0,'engine',.8),(0,8,-.05,'sting',1),(1,7,0,'hit',.8),(2,0,0,'engine',.8),(4,3,0,'hit',.7),(6,2,0,'riser',.6),(7,4,-.1,'sting',1),(8,5,-.1,'sting',.9),(9,0,0,'engine',1.3),(9,0,.1,'scream',.8),(11,0,0,'hit',1),(11,3,-.1,'sting',.8),(13,6,-.1,'sting',.8),(14,0,0,'heart',.9),(16,0,0,'hit',.7)]),
'4_budarya':('sea',52,[(0,0,0,'splash',.7),(0,7,0,'splash',.9),(0,8,-.1,'sting',.9),(1,8,0,'hit',.9),(4,3,0,'splash',.6),(5,2,0,'splash',.8),(6,1,0,'hit',.7),(6,3,0,'sting',.7),(7,0,0,'splash',1),(7,7,-.1,'sting',1),(8,0,0,'hit',.5),(10,2,-.1,'sting',1),(10,5,-.05,'hit',.9),(12,0,0,'heart',.9),(14,0,0,'hit',.7)]),
'5_noon':('cicada',58,[(0,0,0,'hit',.6),(0,8,-.05,'sting',1),(1,6,0,'hit',.8),(2,0,.2,'hoof',.7),(2,0,.6,'hoof',.7),(2,0,1.0,'hoof',.7),(5,0,0,'step',1.4),(6,1,0,'riser',.6),(7,3,0,'hoof',1.3),(7,4,0,'hoof',1.3),(7,5,0,'hoof',1.3),(8,5,-.1,'sting',1),(9,0,0,'hit',.8),(9,2,0,'knock',1),(10,8,0,'hit',.8),(11,4,.2,'sting',1),(12,0,0,'hoof',1.2),(12,1,.1,'hoof',1.2),(12,2,0,'hoof',1.2),(13,0,0,'heart',.9),(15,0,0,'hit',.7)]),
'6_elevator':('hum',44,[(0,0,0,'ding',.9),(0,9,-.05,'sting',1),(2,3,0,'hit',.8),(4,0,.2,'step',1),(4,3,.1,'ding',1),(4,5,0,'hit',.7),(5,0,0,'ding',.6),(5,5,0,'hit',.6),(7,3,-.1,'sting',.9),(8,3,0,'ding',.5),(8,4,0,'ding',.5),(8,5,0,'ding',.5),(8,6,0,'riser',.8),(8,6,1.3,'hit',1),(10,0,.2,'hit',1),(10,3,-.05,'sting',1),(13,0,0,'ding',.8),(13,6,0,'sting',.9),(14,0,0,'heart',.9),(16,0,0,'hit',.7)])}
FN={'bell':bell,'sting':sting,'hit':hit,'riser':riser,'whoosh':whoosh,'ding':ding,'knock':knock,'hoof':hoof,'step':step,'heart':lambda:heart(7.5),'splash':splash,'engine':lambda:engine(3.6),'scream':scream}
for k in sys.argv[1:] or E:
    J=json.load(open(f'stories/{k}.json'));D=J['dur']+1.3;n=int(D*SR)
    v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'stories/{k}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32);v=np.pad(v,(0,max(0,n-len(v))))[:n]
    v=v/np.sqrt(np.mean(v[np.abs(v)>.02]**2))*.17
    a,root,ev=E[k];bed=drone(D,root,int(k[0]))+amb(a,D);fx=np.zeros(n)
    for l,w,o,name,g in ev:
        ws=J['lines'][l]['words'];t0=max(0,ws[w][1]+o) if (l or w) else 0;s=FN[name]()*g;i=int(t0*SR);e=min(n,i+len(s));fx[i:e]+=s[:e-i]
    en=np.sqrt(np.maximum(0,lp(v**2,3)));duck=1/(1+4*en)
    m=v+bed*.62*duck+fx*.33*(.55+.45*duck);f=np.ones(n);q=int(.5*SR);f[-q:]=np.linspace(1,0,q);m=np.tanh(m*1.15)*f
    L=m;R=m.copy();d=int(.011*SR);b=(bed*.2*duck+fx*.08)*f;L=L+np.roll(b,d);R=R-np.roll(b,d)
    st=np.stack([L,R],1).astype('f4').tobytes()
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-14:TP=-1.5:LRA=11','-ar','48000',f'stories/{k}.wav'],input=st,check=True);print(k,'ok',flush=True)
