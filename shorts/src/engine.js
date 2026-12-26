import * as THREE from 'three';
export {THREE};
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,u)=>a+(b-a)*u;
export const ease=u=>{u=clamp(u);return u*u*(3-2*u)};
export const seg=(u,a,b)=>ease((u-a)/(b-a));
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)};
export const fbm=(x,y)=>vn(x,y)*.5+vn(x*2.1,y*2.1)*.25+vn(x*4.3,y*4.3)*.15+vn(x*9,y*9)*.1;
// ---------- textures
function cv(n,draw){const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);return c}
function tex(c,r=1,ry=r,srgb=true){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(r,ry);t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}
function noiseCanvas(n,f,lo,hi,extra){return cv(n,(g)=>{const d=g.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=x/n,b=y/n;let v=lerp(lerp(fbm(a*f,b*f),fbm((a-1)*f+99,b*f),ease((a-.8)*5)),.5,.0);v=lo+(hi-lo)*clamp((v-.25)*2);if(extra)v=extra(v,x,y);const i=(y*n+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=v*255;d.data[i+3]=255}g.putImageData(d,0,0)})}
export const N={};
export function initTex(){
 N.plaster=noiseCanvas(256,7,.45,1);N.cloth=noiseCanvas(256,10,.4,.9,v=>v);
 N.skin=noiseCanvas(256,26,.55,.95);N.sand=noiseCanvas(256,18,.4,1);N.wood=noiseCanvas(256,5,.4,1,(v,x,y)=>.55*v+.45*vn(x/3,y/60));
 N.scale=cv(256,(g,n)=>{g.fillStyle='#222';g.fillRect(0,0,n,n);for(let j=17;j>=0;j--)for(let i=-1;i<17;i++){g.beginPath();g.arc(i*16+(j%2?8:0),j*16,11,0,7);const l=g.createRadialGradient(i*16+(j%2?8:0),j*16+6,1,i*16+(j%2?8:0),j*16,11);l.addColorStop(0,'#fff');l.addColorStop(1,'#444');g.fillStyle=l;g.fill()}});
 N.stripe=cv(128,(g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);g.fillStyle='#8a93a8';for(let i=0;i<n;i+=16)g.fillRect(i,0,3,n)});
 N.check=cv(128,(g,n)=>{g.fillStyle='#f4efe6';g.fillRect(0,0,n,n);g.fillStyle='#b3202a';for(let j=0;j<8;j++)for(let i=0;i<8;i++)if((i+j)%2)g.fillRect(i*16+2,j*16+2,12,12)});
 N.sadu=cv(256,(g,n)=>{g.fillStyle='#8c1a1c';g.fillRect(0,0,n,n);const B=['#141014','#e9dcc0','#d98a1e'];for(let k=0;k<4;k++){const y=k*64;g.fillStyle=B[0];g.fillRect(0,y,n,10);g.fillStyle=B[1];g.fillRect(0,y+10,n,4);for(let i=0;i<8;i++){g.fillStyle=B[1+k%2];g.beginPath();g.moveTo(i*32,y+58);g.lineTo(i*32+16,y+22);g.lineTo(i*32+32,y+58);g.fill();g.fillStyle=B[0];g.beginPath();g.moveTo(i*32+9,y+56);g.lineTo(i*32+16,y+38);g.lineTo(i*32+23,y+56);g.fill()}}});
 N.flower=cv(256,(g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=i*64+32+(j%2?0:-16),y=j*64+32;g.fillStyle='#e8a92e';for(let k=0;k<5;k++){g.beginPath();g.arc(x+11*Math.cos(k*1.257),y+11*Math.sin(k*1.257),8,0,7);g.fill()}g.fillStyle='#7a1f10';g.beginPath();g.arc(x,y,6,0,7);g.fill()}});
 N.tile=cv(256,(g,n)=>{g.fillStyle='#777';g.fillRect(0,0,n,n);for(let j=0;j<4;j++)for(let i=0;i<4;i++){const v=200+hash(i,j)*45|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(i*64+2,j*64+2,60,60)}});
 N.road=noiseCanvas(256,60,.5,1);
}
export function mat(color,o={}){const m=new THREE.MeshStandardMaterial({color,roughness:o.rough??.92,metalness:o.metal??0,side:o.double?THREE.DoubleSide:THREE.FrontSide});
 if(o.map)m.map=tex(N[o.map],o.rep??1,o.repY??o.rep??1);if(o.bump){m.bumpMap=tex(N[o.bump],o.brep??3,o.brepY??o.brep??3,false);m.bumpScale=o.bs??2}
 if(o.emis){m.emissive=new THREE.Color(o.emis);m.emissiveIntensity=o.ei??1}if(o.op!=null){m.transparent=true;m.opacity=o.op}return m}
export const glow=(c,op=1)=>new THREE.MeshBasicMaterial({color:c,transparent:op<1,opacity:op,fog:false});
export function mesh(g,m,p,parent,r){const o=new THREE.Mesh(g,m);if(p)o.position.set(...p);if(r)o.rotation.set(...r);o.castShadow=o.receiveShadow=true;parent&&parent.add(o);return o}
export const box=(w,h,d,m,p,par,r)=>mesh(new THREE.BoxGeometry(w,h,d),m,p,par,r);
export const cyl=(a,b,h,m,p,par,r,n=20)=>mesh(new THREE.CylinderGeometry(a,b,h,n),m,p,par,r);
export const sph=(r,m,p,par,s)=>{const o=mesh(new THREE.SphereGeometry(r,24,18),m,p,par);if(s)o.scale.set(...s);return o};
export const grp=(par,p)=>{const g=new THREE.Group();if(p)g.position.set(...p);par&&par.add(g);return g};
export function param(nu,nv,f,closed=false){const p=[],uv=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=f(i/nu,j/nv);p.push(...q);uv.push(i/nu,j/nv)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;ix.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
function place(m,a,b){m.position.copy(a).add(b).multiplyScalar(.5);const d=b.clone().sub(a);m.scale.y=d.length();m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}
// ---------- head
const HX=.17,HY=.215,HZ=.175;
const surf=(x,y)=>{const yn=clamp(y/HY,-.98,.98),tp=yn<0?1+.28*yn:1,xn=clamp(x/(HX*tp),-.98,.98);return HZ*Math.sqrt(Math.max(.02,1-xn*xn-yn*yn))};
function capGeo(k,edge){return param(40,14,(u,v)=>{const ph=u*Math.PI*2,e=edge(ph),th=v*Math.acos(clamp(e/(HY*k),-.99,.99)),w=1+.015*Math.sin(ph*9)*v;return[HX*k*w*Math.sin(th)*Math.sin(ph),HY*k*Math.cos(th),HZ*k*w*Math.sin(th)*Math.cos(ph)]})}
function drapeGeo(gap,len,flare,fold){return param(64,20,(u,v)=>{const ph=gap+u*(Math.PI*2-2*gap);const s=Math.sin(Math.PI*u);
  const r=lerp(1.13,1.0,seg(v,0,.45))+flare*seg(v,.45,1);const f=1+fold*v*Math.sin(ph*11+Math.sin(ph*3)*2);const y=.135-v*len*(.86+.14*s);
  return[HX*r*f*Math.sin(ph)*1.04,y,HZ*r*f*Math.cos(ph)*1.04-.03*v]})}
export function makeHead(o){
 const H=grp();const skinM=mat(o.skin??'#c98a5e',{bump:'skin',brep:2,bs:1.2,rough:.7});H.userData.skinM=skinM;
 const g=new THREE.SphereGeometry(1,40,30),P=g.attributes.position;for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const tp=y<0?1+.28*y:1;P.setXYZ(i,x*HX*tp,y*HY,z*HZ)}g.computeVertexNormals();
 mesh(g,skinM,null,H);
 if(o.kind==='donkey'){donkey(H,o);return H}
 // nose, ears
 sph(.028,skinM,[0,-.028,surf(0,-.028)+.004],H,[.95,1.0,1.0]);sph(.019,skinM,[0,.012,surf(0,.01)-.001],H,[.7,2,.8]);
 for(const s of[-1,1])sph(.038,skinM,[s*.168,-.01,-.005],H,[.45,1,.8]);
 // eyes
 H.userData.eyes=[];H.userData.lids=[];H.userData.brows=[];const er=o.eyeR??.043;
 for(const s of[-1,1]){const ex=s*.068,ey=.04;const E=grp(H,[ex,ey,surf(ex,ey)-.016]);
  sph(er*1.2,mat(o.evil?'#1d1210':'#5a3222',{}),[0,0,-.012],E,[1,1,.62]);const B=grp(E);
  sph(er,mat('#f3ead8',{rough:.25}),null,B);
  const cap=(r,a,m)=>{const c=mesh(new THREE.SphereGeometry(r,24,8,0,7,0,a),m,null,B,[Math.PI/2,0,0]);c.castShadow=false;return c};
  const iris=cap(er*1.012,.52,mat(o.iris??'#5b2f14',{rough:.2})),pup=cap(er*1.05,.27,mat('#050303',{rough:.1})),gl=sph(er*.13,glow('#fff'),[er*.28,er*.34,er*.93],B);
  B.userData={iris,pup,gl};H.userData.eyes.push(B);
  const L=mesh(new THREE.SphereGeometry(er*1.16,24,10,0,Math.PI*2,0,Math.PI/2),skinM,null,E);H.userData.lids.push(L);
  const br=mesh(new THREE.CapsuleGeometry(.0085,.062,4,8),mat(o.brow??'#120c0a'),[ex*1.04,ey+.066,surf(ex,ey+.066)+.008],H,[0,0,Math.PI/2]);H.userData.brows.push([br,s])}
 // mouths
 const M={};const Y0=-.098;
 const strip=(w,h,bend,m,off)=>mesh(param(24,6,(u,v)=>{const x=(u-.5)*2*w,e=Math.sqrt(Math.max(0,1-Math.pow(Math.abs(u-.5)*2,2.6))),y=Y0+bend*Math.pow(u*2-1,2)+(v-.5)*2*h*e;return[x,y,surf(x,y)+off]}),m,null,null);
 const dark=mat('#1a0505',{double:true,rough:.6}),lip=mat(o.lip??'#8a4a36',{double:true,rough:.55});
 M.flat=grp(H);M.flat.add(strip(.045,.011,.004,lip,.004));M.flat.add(strip(.04,.0022,.004,dark,.006));
 M.sad=grp(H);M.sad.add(strip(.045,.011,-.014,lip,.004));M.sad.add(strip(.04,.0022,-.014,dark,.006));
 M.smile=grp(H);M.smile.add(strip(.075,.009,.032,lip,.004));M.smile.add(strip(.072,.003,.032,dark,.006));
 M.open=grp(H);M.open.add(strip(.036,.044,0,lip,.003));M.open.add(strip(.029,.036,0,dark,.006));
 M.grin=grp(H);M.grin.add(strip(.122,.04,.056,mat('#3a0f0c',{double:true}),.003));M.grin.add(strip(.117,.034,.056,dark,.006));
 const tm=mat('#e6d5a4',{rough:.4});
 for(const row of[1,-1])for(let i=0;i<13;i++){const u=(i+.5)/13*2-1,x=u*.108,e=Math.sqrt(1-Math.pow(Math.abs(u),2.6)),y=Y0+.056*u*u+row*.0165*e,z=surf(x,y);const t=mesh(new THREE.CapsuleGeometry(.0066,(.021+.006*hash(i,row))*e,3,8),tm,[x,y,z+.006],M.grin,[0,Math.atan2(x*1.1,z),(hash(i,row+5)-.5)*.16+u*.25]);t.scale.z=.7}
 M.fish=grp(H);M.fish.add(strip(.125,.055,.03,mat('#20383a',{double:true}),.003));M.fish.add(strip(.118,.047,.03,dark,.006));
 for(const row of[1,-1])for(let i=0;i<17;i++){const u=(i+.5)/17*2-1,x=u*.11,e=Math.sqrt(1-Math.pow(Math.abs(u),2.6)),y=Y0+.03*u*u+row*.034*e;mesh(new THREE.ConeGeometry(.0062,.038*e+.006,6),mat('#efe9cf',{rough:.3}),[x,y,surf(x,y)+.008],M.fish,[0,0,row>0?Math.PI:0])}
 H.userData.M=M;
 // facial hair
 if(o.beard){const bm=mat(o.beard,{bump:'cloth',brep:5,bs:4});mesh(param(30,12,(u,v)=>{const ph=(u-.5)*2.7,y=-.075-v*(.15+.07*Math.cos(ph)),k=1.07+.05*Math.sin(ph*14)*v,yy=Math.max(y,-.2);const r=Math.sqrt(Math.max(.12,1-(yy/HY)**2));return[HX*k*r*Math.sin(ph)*.95,y-(Math.abs(ph)<.62?.055*(1-Math.abs(ph)/.62)*(1-v):0)*1,HZ*k*r*Math.cos(ph)+.012]}),Object.assign(bm,{side:THREE.DoubleSide}),null,H)}
 if(o.mous)for(const s of[-1,1])mesh(new THREE.CapsuleGeometry(.0095,.045,4,8),mat(o.mous),[s*.03,-.064,surf(.03,-.064)+.008],H,[0,s*.3,Math.PI/2-s*.25]);
 // headwear
 const w=o.wear;
 if(w==='hair'||w==='ghutra'&&0)mesh(capGeo(1.075,ph=>lerp(-.09,.14,Math.pow((Math.cos(ph)+1)/2,.8))+.012*Math.sin(ph*13)),mat(o.hair??'#17100d',{bump:'cloth',brep:6,bs:5,double:true,rough:.75}),null,H);
 if(w==='ghutra'||w==='shemagh'||w==='shayla'||w==='long'){
  const c=w==='shayla'?(o.shayla??'#15121a'):w==='long'?'#0f0b0b':'#efe8dc';const gap=w==='shayla'?.86:w==='long'?.95:1.02;
  const m=mat(w==='shemagh'?'#ffffff':c,{map:w==='shemagh'?'check':null,rep:5,repY:3,bump:'cloth',brep:7,bs:w==='long'?6:2.5,double:true,rough:w==='long'?.6:.95});
  mesh(capGeo(1.14,ph=>.125),m,null,H);mesh(drapeGeo(gap,w==='long'?.5:.42,w==='long'?.12:.38,w==='long'?.04:.055),m,null,H);
  if(w==='ghutra'||w==='shemagh'){const bk=mat('#0c0b0d',{bump:'cloth',brep:8,rough:.8});for(const k of[0,1]){const t=mesh(new THREE.TorusGeometry(.158,.0125,10,40),bk,[0,.145+k*.023,-.012],H,[Math.PI/2-.12,0,0]);t.scale.set(1.02-.05*k,1.06-.05*k,1)}}
 }
 if(o.batoola){const gm=mat('#d49a2a',{metal:.75,rough:.32,double:true,bump:'cloth',brep:4,bs:1});
  mesh(param(30,4,(u,v)=>{const x=(u-.5)*.3,y=.098+v*.036;return[x,y,surf(x,y)+.02]}),gm,null,H);mesh(param(8,16,(u,v)=>{const x=(u-.5)*(.03+.02*v),y=.115-v*.17;return[x,y,surf(x*.3,y)+.045-Math.abs(u-.5)*.03]}),gm,null,H);
  }
 if(o.gold){const gm=mat('#e0a631',{metal:.8,rough:.3});for(let i=0;i<11;i++){const a=(i-5)*.2;sph(.014,gm,[HX*1.17*Math.sin(a),.14-.004*Math.abs(i-5),HZ*1.2*Math.cos(a)],H,[1,1,.4])}}
 H.userData.o=o;return H}
function donkey(H,o){H.children[0].visible=false;const f=mat('#6f635a',{bump:'cloth',brep:6,bs:5}),lt=mat('#cfc3b2',{bump:'cloth',brep:5,bs:4}),dk=mat('#120c0a',{});
 sph(.17,f,[0,.02,0],H,[.95,1.12,1.05]);sph(.12,f,[0,-.06,.15],H,[.92,.95,1.45]);sph(.092,lt,[0,-.105,.30],H,[1.08,.88,1.0]);
 for(const s of[-1,1]){const e=grp(H,[s*.10,.19,-.03]);e.rotation.set(-.15,0,-s*.32);sph(.05,f,[0,.13,0],e,[.85,3.4,.5]);sph(.034,mat('#b98a7c'),[0,.125,.018],e,[.8,3.6,.35]);
  sph(.014,dk,[s*.036,-.075,.385],H,[1,1.4,.6]);}
 H.userData.eyes=[];H.userData.lids=[];H.userData.brows=[];
 for(const s of[-1,1]){const E=grp(H,[s*.098,.055,.128]);sph(.057,dk,[0,0,-.014],E,[1,1,.6]);const B=grp(E);sph(.048,mat('#f1dfb0',{rough:.2}),null,B);const p=sph(.0135,mat('#050000'),[0,0,.040],B);B.userData={pup:p,iris:p,gl:p};H.userData.eyes.push(B)}
 const tm=mat('#e2cf98',{rough:.4});for(const r of[1,-1])for(let i=0;i<9;i++){const a=(i-4)*.27;mesh(new THREE.CapsuleGeometry(.0088,.022,3,8),tm,[.098*Math.sin(a)*1.02,-.135+r*.017+.012*Math.abs(i-4)*.6,.298+.092*Math.cos(a)],H)}
 mesh(param(24,3,(u,v)=>{const a=(u-.5)*2.5;return[.0985*Math.sin(a)*1.02,-.172+v*.074+.0085*Math.abs(a)*3.6*.6,.297+.0915*Math.cos(a)]}),mat('#1a0505',{double:true}),null,H);
 for(let i=0;i<9;i++)mesh(new THREE.ConeGeometry(.02,.09,6),dk,[0,.21-.035*i*(i>3?1:.35),-.02-.022*i],H,[-.5-.13*i,0,0]);
 H.userData.M={}}
// ---------- character
export function makeChar(o={}){
 const G=grp();const U=G.userData;U.o=o;const R=G.userData.root=grp(G);
 const cm=mat(o.color??'#e9e4da',{map:o.pat,rep:o.rep??4,repY:o.repY??3,bump:'cloth',brep:8,bs:2.5});cm.side=THREE.DoubleSide;U.cm=cm;
 const w=o.wide??1,prof=[[.085,.285],[.3,.25],[.6,.215],[.85,.185],[1.02,.19],[1.18,.205],[1.27,.19],[1.33,.125],[1.37,.07]];
 const pr=y=>{for(let i=1;i<prof.length;i++)if(y<=prof[i][0]){const a=prof[i-1],b=prof[i];return lerp(a[1],b[1],(y-a[0])/(b[0]-a[0]))}return .07};
 U.body=mesh(param(56,30,(u,v)=>{const ph=u*Math.PI*2,y=lerp(1.37,.085,v),f=1+(.055*v*v)*Math.sin(ph*9+Math.sin(y*5)*1.2)+.02*Math.sin(ph*5+y*8);const r=pr(y)*w*f;return[r*1.12*Math.sin(ph),y,r*.82*Math.cos(ph)]}),cm,null,R);
 mesh(new THREE.TorusGeometry(.066,.014,8,28),cm,[0,1.365,0],R,[Math.PI/2,0,0]);
 if(o.sash)mesh(new THREE.TorusGeometry(.175*w,.02,8,36),mat(o.sash,{bump:'cloth'}),[0,.93,0],R,[Math.PI/2,0,0]).scale.set(1.12,.85,1);
 if(o.placket){for(let i=0;i<4;i++)sph(.0075,mat('#cfc7b8',{rough:.3}),[0,1.26-i*.055,.158*w+.006-(i===0?.02:0)],R)}
 const H=U.head=makeHead(o);const neck=U.neck=grp(R,[0,1.36,0]);neck.add(H);H.position.y=.25;const hs=o.hs??1.18;H.scale.setScalar(hs);
 cyl(.055,.065,.16,H.userData.skinM,[0,.03,0],neck);
 if(o.kind==='donkey'){cyl(.085,.11,.24,mat('#6f635a',{bump:'cloth',brep:5,bs:4}),[0,.06,-.01],neck)}
 // feet
 U.feet=grp(R);for(const s of[-1,1]){if(o.hoof){const lg=mat('#5d5148',{bump:'cloth',brep:4,bs:5}),hf=mat('#141111',{rough:.25});cyl(.05,.034,.34,lg,[s*.1,.27,0],U.feet);sph(.045,lg,[s*.1,.12,0],U.feet);cyl(.042,.062,.085,hf,[s*.1,.045,.01],U.feet);box(.012,.09,.03,mat('#000'),[s*.1,.045,.065],U.feet)}
  else{const sk=H.userData.skinM;sph(.055,sk,[s*.09,.04,.06],U.feet,[.85,.65,1.9]);cyl(.036,.04,.16,sk,[s*.09,.12,0],U.feet)}}
 // arms
 U.arm=[];for(const s of[-1,1]){const A={s};const ug=new THREE.CylinderGeometry(.062,.07,1,14),lg=new THREE.CylinderGeometry(.078*(o.sl??1),.06,1,14);
  A.u=mesh(ug,cm,null,R);A.l=mesh(lg,cm,null,R);A.e=sph(.064,cm,null,R);A.sh=sph(.072,cm,null,R);
  const h=A.h=grp(R),sk=H.userData.skinM,n=o.fingers?.[s<0?0:1]??5;
  if(o.sickle&&s>0){const im=mat('#aab2ba',{metal:.85,rough:.25,double:true});cyl(.02,.02,.12,mat('#4a2f1c',{bump:'wood'}),[0,.0,0],h);
    mesh(param(30,4,(u,v)=>{const a=-.5+u*3.5,r=.19-(v)*.05*Math.sin(Math.PI*Math.min(1,(1-u)*1.1+.0));return[.19-r*Math.cos(a)*1.0-.0,.10+r*Math.sin(a)+.08,0]}),im,null,h)}
  else{sph(.042,sk,[0,.045,0],h,[.95,1.15,.55]);cyl(.026,.03,.05,sk,[0,0,0],h);
   A.f=[];const nf=n-1,sp=.066;for(let i=0;i<nf;i++){const x=(i-(nf-1)/2)*sp/(3)*(nf>4?.95:1);const F=grp(h,[x,.085,0]);F.rotation.z=-(x)*4.2;const L=o.claw?.095:.056;mesh(new THREE.CapsuleGeometry(.0105,L,4,8),sk,[0,L/2,0],F);if(o.claw)mesh(new THREE.ConeGeometry(.009,.04,6),mat('#111'),[0,L+.02,0],F);A.f.push(F)}
   const T=grp(h,[-s*.035,.035,.005]);T.rotation.z=s*.85;mesh(new THREE.CapsuleGeometry(.0115,.04,4,8),sk,[0,.028,0],T)}
  U.arm.push(A)}
 G.traverse(m=>{if(m.isMesh)m.frustumCulled=false});
 G.scale.setScalar(o.scale??1);reset(G);return G}
export function hand(G,i,p,o={}){const A=G.userData.arm[i],s=A.s,w=G.userData.o.wide??1;const S=V(s*.205*w,1.265,0),L1=.27,L2=.27;let T=V(...p);const d=T.clone().sub(S);let l=d.length();if(l>.535){d.multiplyScalar(.535/l);T=S.clone().add(d);l=.535}
 const a=(L1*L1-L2*L2+l*l)/(2*l),h=Math.sqrt(Math.max(0,L1*L1-a*a)),dn=d.clone().normalize();const hint=V(...(o.hint??[s*.6,-1,-.3]));hint.sub(dn.clone().multiplyScalar(hint.dot(dn))).normalize();
 const E=S.clone().add(dn.clone().multiplyScalar(a)).add(hint.multiplyScalar(h));place(A.u,S,E);place(A.l,E,T);A.e.position.copy(E);A.sh.position.copy(S);
 A.h.position.copy(T);const dir=o.dir?V(...o.dir).normalize():T.clone().sub(E).normalize();A.h.quaternion.setFromUnitVectors(V(0,1,0),dir);if(o.roll)A.h.rotateY(o.roll);const c=o.curl??.25;A.f&&A.f.forEach((F,j)=>F.rotation.x=o.point&&j!==(s<0?A.f.length-1:0)?2.3:o.point?0:c)}
export function face(G,o={}){const H=G.userData.head,U=H.userData;const e=o.eyes??'normal',lk=o.look??[0,0],op=o.open??1;
 U.eyes.forEach((B,i)=>{B.rotation.set(-lk[1],lk[0],0);const {iris,pup,gl}=B.userData;if(iris!==pup){iris.visible=pup.visible=e!=='white';gl.visible=e!=='white';const k=e==='evil'?.42:e==='wide'?.8:1;iris.scale.set(k,1.0+(1-k)*.13*.9,k);pup.scale.set(k,1+(1-k)*.04,k)}});
 U.lids.forEach(L=>{L.rotation.x=lerp(1.25,-.75,op)});
 U.brows.forEach(([b,s])=>{b.position.y=.106+(o.brow??0)*.009;b.rotation.z=Math.PI/2+s*(o.anger??0)*.3});
 for(const k in U.M)U.M[k].visible=k===(o.mouth??'flat')}
export function reset(G){G.visible=true;G.rotation.set(0,0,0);const U=G.userData;U.root.rotation.set(0,0,0);U.root.position.set(0,0,0);U.root.children.forEach(c=>c.visible=true);U.feet.position.y=0;U.neck.rotation.set(0,0,0);U.neck.scale.set(1,1,1);hand(G,0,[-.27,.76,.06]);hand(G,1,[.27,.76,.06]);face(G)}
export const pose=(G,x,z,ry=0,y=0)=>{reset(G);G.position.set(x,y,z);G.rotation.y=ry};
export const nod=(G,x=0,y=0,z=0)=>G.userData.neck.rotation.set(x,y,z);
export const walk=(G,t,a=1)=>{const r=G.userData.root;r.position.y=Math.abs(Math.sin(t*6))*.035*a;r.rotation.z=Math.sin(t*6)*.045*a;const s=Math.sin(t*6)*.16*a;hand(G,0,[-.27,.78,.05+s]);hand(G,1,[.27,.78,.05-s])};
// ---------- stage
export class Stage{
 constructor(W,H){this.W=W;this.H=H;const r=this.r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H,false);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.ACESFilmicToneMapping;
  this.s=new THREE.Scene();this.c=new THREE.PerspectiveCamera(40,W/H,.03,200);this.h=new THREE.HemisphereLight('#fff','#000',1);this.s.add(this.h);
  const k=this.k=new THREE.SpotLight('#fff',10,0,.7,.7,1.2);k.castShadow=true;k.shadow.mapSize.set(1024,1024);k.shadow.bias=-.0008;k.shadow.normalBias=.02;k.shadow.radius=4;this.s.add(k,k.target);
  this.p=[0,1,2].map(()=>{const p=new THREE.PointLight('#fff',0,0,1.6);this.s.add(p);return p});this.s.fog=new THREE.Fog('#000',5,30);this.s.background=new THREE.Color('#000');this.fx={}}
 light(o){this.h.color.set(o.sky??'#8090c0');this.h.groundColor.set(o.gnd??'#201008');this.h.intensity=o.amb??.5;const[p,t,c,i,a]=o.key;this.k.position.set(...p);this.k.target.position.set(...t);this.k.color.set(c);this.k.intensity=i;this.k.angle=a??.8;
  this.p.forEach((q,j)=>{const d=o.pts?.[j];q.intensity=0;if(d){q.position.set(...d[0]);q.color.set(d[1]);q.intensity=d[2]}});this.s.background.set(o.bg??'#05060c');this.s.fog.color.set(o.fog?.[0]??o.bg??'#05060c');this.s.fog.near=o.fog?.[1]??6;this.s.fog.far=o.fog?.[2]??30;this.r.toneMappingExposure=o.exp??1.15}
 cam(p,l,fov=40,sway=1,shake=0,T=0,roll=0){const c=this.c;c.fov=fov;c.updateProjectionMatrix();const a=.012*sway;c.position.set(p[0]+a*Math.sin(T*.9)+shake*Math.sin(T*61),p[1]+a*Math.sin(T*1.3+1)+shake*Math.sin(T*73+2),p[2]);c.lookAt(l[0]+shake*Math.sin(T*53),l[1],l[2]);c.rotateZ(roll+.004*sway*Math.sin(T*.7))}
}
export function cu(S,G,d,ang=0,T=0,o={}){const k=G.scale.x,U=G.userData;G.updateMatrixWorld(true);const p=new THREE.Vector3(0,.25,.05);U.neck.localToWorld(p);const a=G.rotation.y+ang;const D=d*k;
 S.cam([p.x+Math.sin(a)*D,p.y+(o.h??0)*k,p.z+Math.cos(a)*D],[p.x+(o.dx??0)*k,p.y-(o.low??.1)*k,p.z],o.fov??38,o.sway??1,o.shake??0,T,o.roll??0)}
export class Kit{constructor(S){this.S=S;this.a={}}
 set(n,f){const g=grp(this.S.s);f(g);this.a[n]=g;return g}
 char(n,o){const c=makeChar(o);this.S.s.add(c);this.a[n]=c;return c}
 hide(){for(const k in this.a)this.a[k].visible=false}
 show(...n){n.forEach(k=>this.a[k].visible=true)}}
export function wallWithHole(g,m,w,h,z,x0,x1,y1,t=.12){box(x0+w/2,h,t,m,[(-w/2+x0)/2,h/2,z],g);box(w/2-x1,h,t,m,[(w/2+x1)/2,h/2,z],g);box(x1-x0,h-y1,t,m,[(x0+x1)/2,(h+y1)/2,z],g)}
export function door(g,p,ry=0,c='#5a3820'){const D=grp(g,p);D.rotation.y=ry;const w=mat(c,{bump:'wood',brep:1,brepY:1,bs:5,rough:.7}),d2=mat(c,{rough:.6,bump:'wood',brep:1});box(1,2.1,.06,w,[0,1.05,0],D);for(const y of[.55,1.5])for(const x of[-.23,.23])box(.34,.75,.03,d2,[x,y,.035],D);const b=mat('#d2a03a',{metal:.85,rough:.3});sph(.035,b,[.41,1.02,.075],D);cyl(.045,.045,.02,b,[.41,1.02,.04],D,[Math.PI/2,0,0]);return D}
export function bed(g,p,ry=0,c='#33507e',pat){const B=grp(g,p);B.rotation.y=ry;const w=mat('#4a2e1b',{bump:'wood',bs:4});box(1.2,.3,2.1,w,[0,.2,0],B);box(1.2,1,.1,w,[0,.5,-1.08],B);box(1.14,.2,2,mat('#d8d2c6',{bump:'cloth'}),[0,.44,0],B);sph(.3,mat('#ece6da',{bump:'cloth',bs:3}),[0,.58,-.78],B,[1.35,.3,.75]);
 B.userData.blanket=mesh(param(30,20,(u,v)=>{const a=(u-.5)*Math.PI*.98,x=Math.sin(a)*.62,y=.38+.42*Math.pow(Math.max(0,Math.cos(a)),.5)*(1-.25*v)+.02*Math.sin(u*30+v*9);return[x,y,-.28+v*1.28]}),mat(c,{map:pat,rep:3,bump:'cloth',brep:5,bs:4,double:true}),null,B);return B}
export function palm(g,p,h=4){const P=grp(g,p),t=mat('#5b4630',{bump:'wood',brep:2,bs:8}),l=mat('#2f4a24',{double:true});cyl(.12,.19,h,t,[0,h/2,0],P);for(let i=0;i<11;i++){const a=i*.571,m=mesh(param(10,2,(u,v)=>{const r=u*1.9;return[r,h+.55*Math.sin(u*2.6)-u*u*1.0,(v-.5)*.36*Math.sin(Math.PI*Math.min(1,u+.08))]}),l,null,P);m.rotation.y=a}return P}
export function stars(g,n=260,r=60){const p=[];for(let i=0;i<n;i++){const a=hash(i,1)*6.283,e=.12+hash(i,2)*1.2;p.push(r*Math.cos(e)*Math.sin(a),r*Math.sin(e),r*Math.cos(e)*Math.cos(a))}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const m=new THREE.Points(G,new THREE.PointsMaterial({color:'#dfe6ff',size:.28,fog:false}));g.add(m);return m}
export const moon=(g,p,r=2.2)=>{const m=sph(r,glow('#fff3d2'),p,g);m.material.color.multiplyScalar(2.2);m.castShadow=m.receiveShadow=false;return m};
export function lie(G,x,y,z,ry=0){reset(G);G.position.set(x,y,z);G.rotation.set(-Math.PI/2,0,ry)}
export function solo(G,i){const U=G.userData;U.root.children.forEach(c=>c.visible=false);const A=U.arm[i];[A.u,A.l,A.e,A.h].forEach(c=>c.visible=true)}
