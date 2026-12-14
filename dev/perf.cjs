const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:process.argv.slice(2)})
try{
const p=await b.newPage({viewport:{width:1280,height:768},offline:true});
p.on('pageerror',console.error);
await p.addInitScript(()=>{let seed=2048;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)})
await p.goto(pathToFileURL(path.resolve('喵喵2048.html')).href)
await p.click('[data-act=sound]')
await p.evaluate(()=>{let s=JSON.parse(localStorage.getItem('meow.hex.v1'));s.games[0].board=[2,2,2,4,4,4,4,8,8,8,8,4,16,16,16,16,2,2,4];localStorage.setItem('meow.hex.v1',JSON.stringify(s))})
await p.reload();if(process.env.PERFCSS)await p.addStyleTag({content:process.env.PERFCSS});await p.waitForTimeout(Number(process.env.WAIT||350));
const c=await p.context().newCDPSession(p);await c.send('Performance.enable');
const metrics=async()=>Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(o=>[o.name,o.value]));
const start=await metrics();
const result=await p.evaluate(async()=>{
let long=[];new PerformanceObserver(r=>r.getEntries().forEach(e=>long.push([e.startTime,e.duration]))).observe({type:"longtask"});let spikes=[],phase="init";let last=performance.now(),dur=[],work=[],moves=0,run=true;
function frame(t){if(!run)return;if(t-last>25)spikes.push([phase,Math.round(t-last)]);if(t>last)dur.push(t-last);last=t;requestAnimationFrame(frame)}
requestAnimationFrame(frame)
const delay=t=>new Promise(r=>setTimeout(r,t));
for(let i=0;i<9;i++){
 phase="move"+i;const time=performance.now();
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'d'}));
 while(!document.querySelector('[data-mood=born]')&&performance.now()-time<900)await delay(5);
 work.push(Math.round(performance.now()-time));
 moves+=JSON.parse(localStorage.getItem('meow.hex.v1')).games[0].steps;
 phase="born"+i;await delay(265);phase="undo"+i;
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'u'}));await delay(100);
}
run=false;dur.sort((a,b)=>a-b);return {long,spikes,moves,work,frames:dur.length,p95:dur[Math.floor(dur.length*.95)],max:dur.at(-1),slow:dur.filter(d=>d>25).length}
})
const end=await metrics();console.log(result)
for(let k of ['LayoutCount','RecalcStyleCount','LayoutDuration','ScriptDuration','TaskDuration'])console.log(k,end[k]-start[k])
}finally{await b.close()}
})()



