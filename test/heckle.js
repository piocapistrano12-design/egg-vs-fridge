// what the narrator says while a bot climbs and falls, on a simulated clock: node heckle.js [print]
const {chromium}=require('playwright'),assert=require('assert');(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:160,height:110}}),bad=[];p.on('pageerror',e=>bad.push(e.message));
await p.goto('http://localhost:8123/index.html');await p.waitForFunction(()=>!document.getElementById('go').disabled,null,{timeout:60000});await p.evaluate(()=>document.getElementById('go').click());
const log=await p.evaluate(async()=>{const g=game,{S,P,In}=g;g.manual();const out=[],el=document.getElementById('say');let t=1e6;performance.now=()=>t;
 const o=Object.getOwnPropertyDescriptor(Node.prototype,'textContent');Object.defineProperty(el,'textContent',{get(){return o.get.call(this)},set(v){out.push([+((t-1e6)/1000).toFixed(1),+S.y.toFixed(0),v]);o.set.call(this,v)}});
 for(let r=0;r<14;r++){for(const q of P)q.fall0=0;S.time=r*.17+3;S.held=false;g.reset();const me=g.pilot(),stop=r%5==3?600:0;let was=S.splats;
  for(let i=0;i<90*120&&S.mode!='won'&&!(S.splats>was&&S.mode=='play');i++){t+=1000/120;if(stop&&i>600&&i<1500){In.x=In.z=0;In.jump=false;S.idle+=1/120}else{me.think();S.idle=0}g.step(1/120);if(S.mode=='play')g.heckleTime()}
  if(S.mode=='won')g.reset()}
 return out});
if(process.argv[2])for(const l of log)console.log(l.join('  '));
const L=JSON.parse(require('fs').readFileSync(__dirname+'/../index.html','utf8').match(/const LINES=(\{.*?\});\n/)[1]),id=Object.fromEntries(Object.entries(L).map(([k,v])=>[v,k])),n={};
for(const[,,v]of log){assert(id[v],'unknown line '+v);const k=id[v].replace(/\d+$/,'');n[k]=(n[k]||0)+1}
console.log(log.length,'comments in',log[log.length-1][0],'s',n);
for(const k of['climb','lofty','fall','spot','past','streak'])assert(n[k],'never heard: '+k);
assert.deepEqual(bad,[]);console.log('heckles: ok');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
