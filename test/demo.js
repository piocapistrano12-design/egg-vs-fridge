// the "Watch a bot win" button: reaches the nest through the real frame loop, and hands back the player's own save
const {chromium}=require('playwright');(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let bad=0;const ok=(n,v)=>{console.log(v?'ok  ':'FAIL',n);bad|=!v};
const save='{"best":12.5,"splats":7,"run":99,"at":5,"falls":[10,11]}';
const mk=async o=>{const c=await b.newContext(o),p=await c.newPage();await p.addInitScript(s=>{localStorage.eggfridge??=s},save);p.on('pageerror',e=>{bad=1;console.log('PAGEERROR',e.message)});
await p.goto('http://localhost:8123/index.html');await p.waitForFunction(()=>!document.getElementById('watch').disabled,null,{timeout:60000});return p};
const click=(p,i)=>p.evaluate(i=>document.getElementById(i).click(),i);
const back=async(p,n)=>{const s=await p.evaluate(()=>[JSON.stringify(localStorage.eggfridge),game.S.best,game.S.splats,game.S.run,game.S.mode,document.getElementById('menu').hidden,document.body.className]);ok(n+': own save and score untouched, back on the menu',Object.entries(JSON.parse(save)).every(([k,v])=>JSON.stringify(JSON.parse(JSON.parse(s[0]))[k])==JSON.stringify(v))&&s[1]==12.5&&s[2]==7&&s[3]==99&&s[4]=='menu'&&!s[5]&&!/demo/.test(s[6]))};
const full=async()=>{const p=await mk({viewport:{width:160,height:110}});
 // skip the drawing itself: software rendering is far slower than a real screen, and every step still runs
 await p.evaluate(()=>{for(const k of['drawElements','drawArrays','drawElementsInstanced']){const f=WebGL2RenderingContext.prototype[k];WebGL2RenderingContext.prototype[k]=function(...a){if(self.show)f.apply(this,a)}}});await click(p,'watch');const tick=setInterval(()=>p.evaluate(()=>[game.S.run.toFixed(1),game.S.y.toFixed(1),game.S.splats].join(' ')).then(x=>console.log('run, height, splats:',x)).catch(()=>{}),15000);await p.waitForFunction(()=>!document.getElementById('won').hidden,null,{timeout:95000});clearInterval(tick);
 const s=await p.evaluate(()=>[game.S.splats,game.S.run,document.getElementById('won').innerText]);ok('bot reaches the nest first try, in '+s[1].toFixed(1)+' s',s[0]==0&&s[1]<80);
 await p.evaluate(()=>self.show=1);await p.setViewportSize({width:700,height:480});await p.waitForTimeout(1500);await p.screenshot({path:'d3.png'});await click(p,'again');await back(p,'after the win');
 await click(p,'go');await p.waitForTimeout(600);ok('own climb resumes where it was',await p.evaluate(()=>game.S.y>4&&game.S.y<9&&game.S.splats==7))};
const look=async()=>{const p=await mk({viewport:{width:1000,height:640}});await p.screenshot({path:'d0.png'});await p.click('#watch');await p.waitForTimeout(9000);await p.screenshot({path:'d1.png'});await p.click('#stop');await back(p,'stopped early');await p.close();
 const m=await mk({viewport:{width:390,height:700},hasTouch:true,isMobile:true});await m.screenshot({path:'d4.png'});await m.tap('#watch');await m.waitForTimeout(6000);await m.screenshot({path:'d2.png'})};
await(process.argv[2]=='look'?look:full)();await b.close();process.exit(bad)})();
