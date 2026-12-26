// joystick and jump button follow the press: mouse, then two fingers
const {chromium}=require('playwright');(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let bad=0;
const ok=(n,v)=>{console.log(v?'ok  ':'FAIL',n);bad|=!v};
const mk=async o=>{const c=await b.newContext(o),p=await c.newPage();p.on('pageerror',e=>{bad=1;console.log('PAGEERROR',e.message)});
await p.goto('http://localhost:8123/index.html');await p.waitForFunction(()=>!document.getElementById('go').disabled,{timeout:60000});return p};
// wait for two drawn frames first: input is read once per frame, and software rendering can take over half a second
const st=async p=>{await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));return p.evaluate(()=>{const c=i=>{const e=document.getElementById(i),r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,on:e.classList.contains('on'),o:+getComputedStyle(e).opacity}};return{stick:c('stick'),jump:c('jump'),in:Math.hypot(game.In.x,game.In.z),air:!game.S.on,buf:game.S.buf,vy:game.S.vy,mode:game.S.mode}})};
const near=(a,x,y)=>Math.hypot(a.x-x,a.y-y)<3;
// jumps are counted in the page because the software renderer is too slow to catch one in the air
const count=p=>p.evaluate(()=>{let v=0;self.hops=0;let b=game.S.buf;Object.defineProperty(game.S,'buf',{get:()=>b,set:n=>{if(n===.12)self.hops++;b=n}})});
const hops=p=>p.evaluate(()=>self.hops);
const mouse=async()=>{const p=await mk({viewport:{width:640,height:420}});await p.screenshot({path:'k0.png'});await p.click('#go');await count(p);await p.waitForTimeout(300);
 let s=await st(p);ok('mouse: stick hidden until pressed',s.stick.o==0&&s.jump.o==0);
 await p.mouse.move(420,250);await p.mouse.down();await p.waitForTimeout(500);s=await st(p);ok('mouse: stick appears at the click',s.stick.on&&near(s.stick,420,250));
 await p.mouse.move(420,215);await p.waitForTimeout(500);s=await st(p);ok('mouse: dragging steers',s.in>.5&&s.in<.8);
 await p.mouse.move(560,215);await p.waitForTimeout(700);s=await st(p);ok('mouse: stick trails a long drag',s.stick.x>490&&s.in>.95);
 await p.mouse.down({button:'right'});await p.mouse.up({button:'right'});ok('mouse: right click jumps while steering',await hops(p)==1);await p.screenshot({path:'k1.png'});
 await p.mouse.up();await p.waitForTimeout(500);s=await st(p);ok('mouse: letting go stops and hides it',!s.stick.on&&s.in==0);
 const h=await hops(p);await p.mouse.move(200,150);await Promise.all([p.mouse.down(),p.mouse.up()]);await p.waitForTimeout(150);s=await st(p);ok('mouse: quick click jumps, button lands there',await hops(p)==h+1&&near(s.jump,200,150));
 await p.keyboard.down('Space');await p.waitForTimeout(600);await p.keyboard.up('Space');ok('keyboard: space still jumps',await hops(p)==h+2);
 await p.keyboard.down('d');await p.waitForTimeout(500);ok('keyboard: D still moves',(await st(p)).in>.9);await p.keyboard.up('d')};
const phone=async()=>{const p=await mk({viewport:{width:390,height:700},hasTouch:true,isMobile:true});await p.screenshot({path:'k2.png'});await p.tap('#go');await count(p);await p.waitForTimeout(300);
 const c=await p.context().newCDPSession(p),t=(type,...q)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:q.map(([x,y,id])=>({x,y,id}))});
 await t('touchStart',[120,420,1]);await t('touchMove',[120,360,1]);await p.waitForTimeout(700);let s=await st(p);ok('touch: stick appears under the thumb and steers',s.stick.on&&s.in>.95&&Math.abs(s.stick.x-120)<3&&Math.abs(s.stick.y-412)<3);
 await p.evaluate(()=>addEventListener('pointerdown',e=>self.last=e.pointerId));await t('touchStart',[120,360,1],[90,560,2]);await p.waitForTimeout(100);s=await st(p);ok('touch: second finger jumps anywhere',await hops(p)==1&&near(s.jump,90,560)&&s.stick.on);
 await p.evaluate(()=>document.querySelector('canvas').dispatchEvent(new PointerEvent('pointerup',{pointerId:self.last,pointerType:'touch',bubbles:true})));await p.waitForTimeout(500);s=await st(p);ok('touch: steering survives the jump finger lifting',s.stick.on&&s.in>.95);
 await t('touchEnd');await p.waitForTimeout(500);s=await st(p);ok('touch: letting go stops',!s.stick.on&&s.in==0);
 await t('touchStart',[300,300,3]);await p.waitForTimeout(400);s=await st(p);ok('touch: right side jumps at once, button moves there',await hops(p)==2&&near(s.jump,300,300)&&!s.stick.on);await t('touchEnd');
 await p.waitForTimeout(600);s=await st(p);ok('touch: button stays where last tapped',near(s.jump,300,300)&&s.jump.o>.5);await p.screenshot({path:'k3.png'})};
await Promise.all([mouse(),phone()]);await b.close();process.exit(bad)})();
