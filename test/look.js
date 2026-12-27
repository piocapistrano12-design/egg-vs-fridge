// screenshots of chosen spots: node look.js name:step[:w:h] ...
const {chromium}=require('playwright');(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1000,height:640}});p.on('pageerror',e=>console.log('PAGEERROR',e.message));p.on('console',m=>m.type()!='log'&&console.log(m.text().slice(0,1500)));
await p.addInitScript(`localStorage.eggfridge=JSON.stringify({v:2,cups:{win:1},hat:+'${process.env.HAT||0}',life:99,set:{pic:'high',music:0}})`);
await p.goto('http://localhost:8123/index.html');await p.waitForFunction(()=>!document.getElementById('go').disabled,{timeout:60000});
await p.waitForTimeout(3000);
for(const a of process.argv.slice(2)){const[n,i]=a.split(':');
 if(i!=null){await p.evaluate(i=>{const g=game,q=g.P[i];if(g.S.mode=='menu')document.getElementById('go').click();g.manual();for(const x of g.P)x.fall0=0;g.reset();g.In.x=g.In.z=0;Object.assign(g.S,{x:q.x,y:q.y+.3,z:q.z,on:null,peak:q.y+.3});for(let k=0;k<24;k++)g.step(1/120)},+i);await p.waitForTimeout(4500)}
 await p.screenshot({path:`${__dirname}/${n}.png`})}
await b.close()})();
