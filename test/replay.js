// does a big fall play back in slow motion, and does the game carry on afterwards? node replay.js
const {chromium}=require('playwright'),assert=require('assert');(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:640,height:420}}),bad=[];p.on('pageerror',e=>bad.push(e.message));
await p.addInitScript(()=>{localStorage.eggfridge=JSON.stringify({splats:4,at:32,run:50,best:40,falls:[3,9]})});
await p.goto('http://localhost:8123/index.html');await p.waitForFunction(()=>!document.getElementById('go').disabled,null,{timeout:60000});
assert.equal(await p.textContent('#go'),'Keep climbing');
await p.click('#go');await p.waitForTimeout(2500);
assert.equal(await p.evaluate(()=>game.P.indexOf(game.S.on)),32,'an old save resumes on the same step');
await p.waitForTimeout(6000); // without a graphics card, the game needs a moment to pick its fast picture
await p.evaluate(()=>{game.S.vx=9;game.S.vz=9;game.S.vy=9;game.S.on=null});
await p.waitForFunction(()=>game.tape.on,null,{timeout:60000});await p.waitForTimeout(1500);await p.screenshot({path:__dirname+'/replay.png'});
await p.keyboard.press('x');await p.waitForFunction(()=>game.S.mode=='play'&&!game.tape.on,null,{timeout:20000});
assert.equal(await p.evaluate(()=>game.S.y<2),true,'back on the floor');
await p.keyboard.press('Escape');assert(await p.isVisible('#pause'));const t=await p.evaluate(()=>game.S.time);await p.waitForTimeout(700);assert.equal(await p.evaluate(()=>game.S.time),t,'paused means paused');await p.screenshot({path:__dirname+'/pause.png'});
await p.click('#quit');assert(await p.isVisible('#menu'));await p.click('#cups');await p.screenshot({path:__dirname+'/awards.png'});
const cups=await p.evaluate(()=>Object.keys(game.store.cups));console.log(cups);assert(cups.includes('egg')&&cups.includes('nap'));
assert.deepEqual(bad,[]);console.log('replay, pause, awards: ok');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
