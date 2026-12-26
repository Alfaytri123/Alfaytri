// node sheet.js story key gw t1,t2..|every:N out cols
const {chromium}=require('playwright');const fs=require('fs');const{execSync}=require('child_process');
(async()=>{const[,,st,key,gw,ts,out,cols='5',w='360']=process.argv;const D=JSON.parse(fs.readFileSync(`stories/${key}.json`));const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,400)));p.on('pageerror',e=>console.log(e.stack.slice(0,600)));
await p.goto('file://'+__dirname+'/index.html');const sh=await p.evaluate(([a,d,g])=>boot(a,d,g),[st,D,+gw]);
let T=ts==='shots'?sh.flatMap(([a,e])=>[a+(e-a)*.25,a+(e-a)*.85]):ts.split(',').map(Number);const dir=fs.mkdtempSync(require('os').tmpdir()+'/sh');const t0=Date.now();
for(let i=0;i<T.length;i++){const d=await p.evaluate(t=>frameAt(t),T[i]);fs.writeFileSync(`${dir}/${String(i).padStart(3,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
console.log('ms/frame',(Date.now()-t0)/T.length,'n',T.length);await b.close();execSync(`ffmpeg -v error -y -i ${dir}/%03d.jpg -vf scale=${w}:-1,tile=${cols}x${Math.ceil(T.length/cols)} -frames:v 1 ${out}`)})()
