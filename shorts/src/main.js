import {Stage,initTex,clamp,lerp,ease} from './engine.js';
import lal from '@fontsource/lalezar/files/lalezar-arabic-400-normal.woff2';import lalL from '@fontsource/lalezar/files/lalezar-latin-400-normal.woff2';import cai from '@fontsource/cairo/files/cairo-arabic-700-normal.woff2';
import * as test from './s_test.js';import * as s1 from './s1.js';import * as s2 from './s2.js';import * as s3 from './s3.js';import * as s4 from './s4.js';import * as s5 from './s5.js';import * as s6 from './s6.js';
const ST={test,s1,s2,s3,s4,s5,s6};const W=1080,H=1920;let S,st,D,out,g,b1,shots,cur;
window.boot=async(name,data,gw=720)=>{for(const[f,u]of[['Lalezar',lal],['LalezarL',lalL],['Cairo',cai]]){const F=new FontFace(f,`url(${u})`);await F.load();document.fonts.add(F)}
 initTex();S=new Stage(gw,gw*16/9);st=ST[name];D=data;out=document.createElement('canvas');out.width=W;out.height=H;g=out.getContext('2d');b1=document.createElement('canvas');b1.width=135;b1.height=240;
 st.setup(S,D);shots=st.shots.map(s=>({...s,start:s.at===0&&!s.w?0:(D.lines[s.at].words[s.w??0][1]-.08)}));shots.forEach((s,i)=>s.end=shots[i+1]?.start??D.dur+1.3);return shots.map(s=>[s.start,s.end])};
const rr=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
function card(y,col,letter,t1,t2,k){if(k<=0)return;g.save();const e=1-Math.pow(1-clamp(k),3);g.globalAlpha=e;g.translate((1-e)*120,0);const x=90,w=900,h=210;rr(x,y,w,h,34);g.fillStyle='rgba(8,8,16,.86)';g.fill();g.lineWidth=6;g.strokeStyle=col;g.stroke();
 g.beginPath();g.arc(x+w-110,y+h/2,74,0,7);g.fillStyle=col;g.fill();g.fillStyle='#0b0b12';g.font='104px Lalezar';g.textAlign='center';g.textBaseline='alphabetic';g.fillText(letter,x+w-110,y+h/2+(letter==='أ'?42:18));
 g.textAlign='right';g.fillStyle='#fff6e2';g.font='68px Lalezar';g.fillText(t1,x+w-215,y+98);g.fillStyle=col;g.font='700 40px Cairo';g.fillText(t2,x+w-215,y+164);g.restore()}
window.frameAt=(T,q=.92)=>{const s=[...shots].reverse().find(s=>T>=s.start)??shots[0];const u=clamp((T-s.start)/(s.end-s.start)),t=T-s.start;
 S.fx={};st.hide();s.f({S,u,t,T,d:s.end-s.start,line:i=>D.lines[i],since:(i,w=0)=>T-D.lines[i].words[w][1]});S.r.render(S.s,S.c);const c=S.r.domElement;
 g.globalCompositeOperation='source-over';g.globalAlpha=1;g.filter='none';g.imageSmoothingQuality='high';g.drawImage(c,0,0,W,H);
 const b=b1.getContext('2d');b.filter='brightness(.62) contrast(2.1) blur(5px)';b.drawImage(c,0,0,135,240);g.globalCompositeOperation='screen';g.globalAlpha=S.fx.bloom??.5;g.drawImage(b1,0,0,W,H);g.globalCompositeOperation='source-over';g.globalAlpha=1;
 if(S.fx.over)S.fx.over(g,W,H);
 const v=g.createRadialGradient(W/2,H*.46,H*.28,W/2,H*.5,H*.66);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,`rgba(0,0,0,${S.fx.vig??.72})`);g.fillStyle=v;g.fillRect(0,0,W,H);
 if(S.fx.flash){g.fillStyle=S.fx.flashC??'#fff';g.globalAlpha=S.fx.flash;g.fillRect(0,0,W,H);g.globalAlpha=1}
 // captions
 const words=D.lines.flatMap((l,li)=>l.words.map(w=>[...w,li]));let k=-1;for(let i=0;i<words.length;i++)if(T>=words[i][1]-.03)k=i;
 if(k>=0){const w=words[k],nx=words[k+1];if(T<Math.min(nx?nx[1]-.03:1e9,w[2]+.45)){const p=clamp((T-w[1]+.03)/.12),sc=lerp(.78,1,1-Math.pow(1-p,3));let cap=w[0];const hl=st.hl?.[cap];const abs=cap==='ألف'?'أ':cap==='باء'?'ب':cap;
  g.save();g.translate(W/2,H*(S.fx.capY??.70));g.scale(sc,sc);g.font='138px Lalezar';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=26;g.shadowOffsetY=8;g.lineWidth=20;g.strokeStyle='#0a070c';g.strokeText(abs,0,0);g.shadowColor='transparent';g.fillStyle=abs==='أ'||hl===1?'#ffc22e':abs==='ب'||hl===2?'#ff5a3c':'#fff8ea';g.fillText(abs,0,0);g.restore()}}
 const n=D.lines.length,ka=T-D.lines[n-3].words.find(w=>w[0]==='ألف')[1],kb=T-D.lines[n-2].words.find(w=>w[0]==='باء')[1];
 if(st.cards){card(250,'#ffc22e','أ',...st.cards[0],ka/.35);card(490,'#ff5a3c','ب',...st.cards[1],kb/.35)}
 g.textAlign='center';g.textBaseline='alphabetic';g.font='700 34px Cairo';g.fillStyle='rgba(255,248,234,.55)';g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=8;g.fillText('حكايات بعد نص الليل',W/2,190);g.shadowBlur=0;
 return out.toDataURL('image/jpeg',q)};
