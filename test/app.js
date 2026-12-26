// starts the desktop app, checks that it loads offline, plays and saves: node test/app.js [path to the built app]
const {_electron}=require('playwright');(async()=>{let bad=0;const ok=(n,v)=>{console.log(v?'ok  ':'FAIL',n);bad|=!v};
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist',...(process.platform=='linux'?['--no-sandbox']:[])],exe=process.argv[2];
const a=await _electron.launch(exe?{executablePath:exe,args}:{args:['.',...args]}),p=await a.firstWindow();p.on('pageerror',e=>{bad=1;console.log('PAGEERROR',e.message)});
const web=[];p.on('request',r=>/^https?:/.test(r.url())&&web.push(r.url()));
await p.waitForFunction(()=>document.getElementById('go')&&!document.getElementById('go').disabled,null,{timeout:90000});ok('game loads',1);
await p.waitForTimeout(1500);await p.screenshot({path:__dirname+'/app.png',timeout:60000});
ok('both fonts load',await p.evaluate(()=>document.fonts.check('40px "Titan One"')&&document.fonts.check('600 16px Fredoka')));
await a.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(480,400)); // fewer pixels, so machines without a graphics card draw more frames
await p.evaluate(()=>document.getElementById('go').click());await p.waitForTimeout(500);const x=await p.evaluate(()=>[game.S.x,game.S.z]);
const until=(f,a)=>p.waitForFunction(f,a,{timeout:60000}).then(()=>true,()=>false);
await p.keyboard.down('w');ok('W key moves the egg',await until(a=>Math.hypot(game.S.x-a[0],game.S.z-a[1])>.3,x));await p.keyboard.up('w');
await p.evaluate(()=>game.reset());await p.keyboard.down('Space');ok('landing a jump saves progress',await until(()=>!!localStorage.eggfridge));await p.keyboard.up('Space');
if(bad)console.log(await p.evaluate(()=>({y:game.S.y,mode:game.S.mode,on:game.S.on?.t,time:game.S.time,save:localStorage.eggfridge})));
ok('nothing comes from the internet',!web.length);
await a.close();process.exit(bad)})();
