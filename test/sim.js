// the climb without a browser: node test/sim.js [take]   (wins, where it dies, and start times for TAKE)
const s=require('fs').readFileSync(__dirname+'/../index.html','utf8'),cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const g=new Function(`const {sin,cos,abs,hypot,min,max,PI,atan2,sign}=Math,clamp=(v,a,b)=>min(b,max(a,v));`+cut('/* ---------- course','/* ---------- drawing')+cut('function pilot()','// the bot')+'return{S,P,In,step,reset,pilot,TOP}')(),{S,P}=g;
const run=T=>{for(const q of P)q.fall0=0;S.time=T;S.held=false;g.reset();const me=g.pilot();let last;for(let t=0;t<200*120;t++){if(S.mode=='won')return{t:t/120};if(S.mode=='splat')return{die:me.path[me.k].t+me.k+'>'+me.path[me.k+1]?.t,last};if(S.on)last=S.time;me.think();g.step(1/120)}return{die:'stuck'+me.k+me.path[me.k].t}};
const R=[];for(let T=0;T<24;T+=.1)R.push([T,run(T)]);const h={};for(const[,r]of R)if(r.die)h[r.die]=(h[r.die]||0)+1;
const w=R.filter(r=>r[1].t);console.log('steps',P.length,'height',g.TOP.toFixed(1),'wins',w.length,'/',R.length);console.log(h);
if(process.argv[2]=='take')console.log(w.filter(([T])=>[-.03,-.02,-.01,.01,.02,.03].every(d=>run(T+d).t)).map(([T,r])=>T.toFixed(1)+':'+r.t.toFixed(1)).join(' '));
if(!w.length)process.exit(1);
