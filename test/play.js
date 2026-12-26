// Bot playtest: climbs the whole course with real inputs, then checks the traps bite.
const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const mk=async(o)=>{const c=await b.newContext(o),p=await c.newPage();p.on('pageerror',e=>console.log('PAGEERROR',e.message));
await p.goto('http://localhost:8123/index.html');await p.waitForFunction(()=>!document.getElementById('go').disabled);return p};
if(!process.argv[2]){
const p=await mk({viewport:{width:1100,height:700}});
await p.waitForTimeout(1500);await p.screenshot({path:'menu.png'});
await p.click('#go');
const res=await p.evaluate(()=>{const g=game,{S,P,In,step}=g;g.manual();
 const run=(phase,mode)=>{ // returns furthest step
  for(const q of P)q.fall0=0;
  for(let i=0;i<phase*120;i++)step(1/120);
  g.reset();S.splats=0;const me=g.pilot();let last='',t=0,k=0;
  while(t<240){t+=1/120;
   if(S.mode=='won')return{won:true,t:+t.toFixed(1)};
   if(S.mode=='splat')return{won:false,k,from:me.path[k].t,type:me.path[k+1]?.t,last,t:+t.toFixed(1)};
   me.think();k=me.k;if(S.on)last=[S.on.t,...g.local(me.path[k],S.x,S.z).map(v=>+v.toFixed(1)),'t',+(S.time%10).toFixed(1)].join(' ');
   step(1/120)}
  return{won:false,k,type:'timeout'}};
 return Array.from({length:+location.hash.slice(1)||40},(_,i)=>run(i*.17))});
console.log('wins',res.filter(r=>r.won).length,'/40',JSON.stringify(res.filter(r=>r.won).slice(0,3)));
const h={};res.filter(r=>!r.won).forEach(r=>{const k=r.k+'>'+r.type;h[k]=(h[k]||0)+1});console.log('deaths',h);console.log(res.filter(r=>!r.won).slice(0,12).map(r=>r.k+' '+r.last+' '+r.t).join('\n'));await b.close();return}


const sim=(pg,i,secs)=>pg.evaluate(([i,secs])=>{const g=game,p=g.P[i];g.manual();g.reset();g.In.x=g.In.z=0;g.In.jump=false;Object.assign(g.S,{x:p.x,y:p.y+.5,z:p.z,on:null,peak:p.y+.5});for(let k=0;k<secs*120&&g.S.mode=='play';k++)g.step(1/120);return{y:g.S.y,mode:g.S.mode,on:g.S.on?.t}},[i,secs]); // instant: no waiting on the screen
const ok=(n,v)=>console.log(v?'ok  ':'FAIL',n);
if(process.argv[2]=='shots'){const q=await mk({viewport:{width:760,height:480}});await q.waitForTimeout(1200);await q.screenshot({path:'menu.png'});
await q.click('#go');await q.waitForTimeout(700);const x0=await q.evaluate(()=>[game.S.x,game.S.z]);
await q.keyboard.down('w');await q.waitForTimeout(1500);await q.keyboard.up('w');ok('W key moves the egg',await q.evaluate(a=>Math.hypot(game.S.x-a[0],game.S.z-a[1])>.3,x0));
ok('SAFE plate is a lie',(await sim(q,6,2)).on=='floor');
ok('second SAFE plate is honest',(await sim(q,24,2)).on=='plate');
ok('toast crumbles',(await sim(q,17,3)).on!='toast');await q.evaluate(()=>{const g=game;g.reset();Object.assign(g.S,{x:0,y:20,z:22,on:null,peak:20,miss:.31});while(g.S.mode=='play')g.step(1/120)});
await q.waitForTimeout(500);await q.screenshot({path:'splat.png'});
ok('resting gets you evicted',(await sim(q,16,3.2)).on!='board');
ok('fake nest drops you',(await sim(q,35,1.6)).on=='nest'&&(await sim(q,35,4)).on!='nest');
ok('splat resets save',await q.evaluate(()=>{game.reset();return JSON.parse(localStorage.eggfridge).splats>0}));
await sim(q,22,1);await q.waitForTimeout(300);await q.reload();await q.waitForFunction(()=>!document.getElementById('go').disabled);
ok('save resumes on the glass shelf',await q.textContent('#go')=='Keep climbing');await q.click('#go');await q.waitForTimeout(2500);ok('resumed height',await q.evaluate(()=>game.S.y>18));await q.screenshot({path:'glass.png'});
await sim(q,13,.3);await q.waitForTimeout(2500);await q.screenshot({path:'whisk.png'});
await q.evaluate(()=>{const S=game.S;game.reset();Object.assign(S,{x:0,y:game.TOP,z:3,peak:game.TOP,on:null});for(let i=0;i<4000&&S.mode=='play';i++){const D=Math.hypot(S.nx-S.x,S.nz-S.z)||1;game.In.x=(S.nx-S.x)/D;game.In.z=(S.nz-S.z)/D;game.step(1/120)}});
await q.waitForTimeout(3000);await q.screenshot({path:'win.png'});ok('win card shows',await q.isVisible('#won'));
}
if(process.argv[2]=='phone'){const m=await mk({viewport:{width:390,height:800},hasTouch:true,isMobile:true});await m.waitForTimeout(1200);await m.screenshot({path:'m1.png'});await m.tap('#go');await sim(m,7,.3);await m.waitForTimeout(2500);await m.screenshot({path:'m2.png'});}
await b.close()})();
