// a game controller: Start begins, the stick walks, A jumps, Start pauses. node pad.js
const {chromium}=require('playwright'),assert=require('assert');(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:320,height:200}});
await p.addInitScript(()=>{self.g={axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};navigator.getGamepads=()=>[null,self.g]});
await p.goto('http://localhost:8123/index.html');await p.waitForFunction(()=>!document.getElementById('go').disabled,null,{timeout:60000});
const press=async i=>{await p.evaluate(i=>g.buttons[i].pressed=true,i);await p.waitForTimeout(250);await p.evaluate(i=>g.buttons[i].pressed=false,i);await p.waitForTimeout(250)};
await press(9);assert.equal(await p.evaluate(()=>game.S.mode),'play');await p.waitForTimeout(500);
const x=await p.evaluate(()=>[game.S.x,game.S.z]);await p.evaluate(()=>g.axes[0]=1);await p.waitForTimeout(400);await p.evaluate(()=>g.axes[0]=0);
assert(await p.evaluate(([a,b])=>Math.hypot(game.S.x-a,game.S.z-b)>.2,x),'stick walks');
await p.evaluate(()=>{g.buttons[0].pressed=true});await p.waitForFunction(()=>game.S.vy>0,null,{timeout:5000});await p.evaluate(()=>{g.buttons[0].pressed=false});
await p.waitForTimeout(1500);await press(9);assert(await p.isVisible('#pause'),'Start pauses');await press(9);assert(!await p.isVisible('#pause'),'Start resumes');
console.log('controller: ok');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
