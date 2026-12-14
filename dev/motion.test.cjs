const {chromium}=require('playwright');
const {pathToFileURL}=require('url');
const path=require('path'),fs=require('fs'), assert=require('assert/strict');
const capture=process.argv.includes('--record');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1000,height:690},offline:true});
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 const url=pathToFileURL(path.resolve('喵喵2048.html')).href;
 await p.addInitScript(()=>{
   let s=154; Math.random=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
   window.calls=[];
   window.events=[];
   new MutationObserver(changes=>{
    for(const change of changes){
     if(change.target.dataset.mood)window.events.push([change.target.dataset.mood,change.target.dataset.i]);
    }
   }).observe(document,{attributes:true,subtree:true,attributeFilter:['data-mood']});
 });
 await p.goto(url);
 await p.evaluate(async()=>{
   await document.fonts.ready;
   const old=MeowAudio.play;globalThis.MeowAudio={...MeowAudio,play(...args){calls.push(args);old(...args)}};
 });
 const session=await p.context().newCDPSession(p);
 const frames=[];
 if(capture){
   session.on('Page.screencastFrame',({data,metadata,sessionId})=>{
     frames.push({t:metadata.timestamp,data});
     session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
   });
   await session.send('Page.startScreencast',{format:'jpeg',quality:95,everyNthFrame:1});
 }
 const idle=await p.evaluate(()=>[localStorage.getItem('meow.hex.v1'),document.querySelector('#tiles').textContent]);
 for(const name of ['wave','nap','hello','knead','stretch']){
   await p.locator('[data-mood="'+name+'"]').first().waitFor({timeout:4800});
   const loc=p.locator('[data-mood="'+name+'"]').first();
   console.log('idle',name,await loc.getAttribute('data-i'));
   await p.waitForTimeout(name==='nap'?1100:550);
   if(!capture)await p.locator('#board').screenshot({path:'dev/mood-'+name+'.png'});
 }
 await p.waitForTimeout(780);
 assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('meow.hex.v1'),document.querySelector('#tiles').textContent]),idle);
 assert.deepEqual(await p.evaluate(()=>calls),[]);
 const {x,y,width:w,height:h}=await p.locator('#board').boundingBox();
 const swipe=async d=>{
   const angle=d*Math.PI/3;
   await p.mouse.move(x+w*.49,y+h*.5);await p.mouse.down();
   await p.mouse.move(x+w*(.49+.14*Math.cos(angle)),y+h*.5+w*.14*Math.sin(angle),{steps:15});
   await p.waitForTimeout(180);
   await p.mouse.up();
   await p.mouse.move(5,5);
   await p.waitForFunction(()=>document.querySelector('.meeting'),null,{timeout:700});
   await p.waitForFunction(()=>document.querySelector('.tile[data-mood=born]'),null,{timeout:900});
   await p.waitForTimeout(125);
   if(!capture)await p.locator('#board').screenshot({path:'dev/mood-born'+d+'.png'});
   await p.waitForTimeout(640);
 };
 await swipe(5);
 const choices=await p.evaluate(()=>[0,1,2,3,4,5].map(dir=>HexGame.move(JSON.parse(localStorage.getItem('meow.hex.v1')).games[0].board,dir).merged.length));
 console.log('merge options',choices);
 await swipe(choices.indexOf(Math.max(...choices)));
 const info=await p.evaluate(()=>({calls,events,state:JSON.parse(localStorage.getItem('meow.hex.v1')).games[0].steps}));
 console.log(info);assert.equal(info.state,2);assert.ok(info.events.filter(e=>e[0]==='hello').length>=2);
 assert.ok(info.calls.some(([name,v,n])=>name==='merge'&&n>=2));
 if(capture){
  await session.send('Page.stopScreencast');
  let first=frames[0].t,last=frames.at(-1).t,index=0;
  const fps=24,stream=fs.createWriteStream('dev/playback.mjpg');
  for(let t=first;t<=last;t+=1/fps){
    while(index+1<frames.length && frames[index+1].t<=t)index++;
    stream.write(Buffer.from(frames[index].data,'base64'));
  }
  stream.end();console.log(frames.length,'frames',last-first,'s');
 }
 await p.emulateMedia({reducedMotion:'reduce'});await p.reload();await p.waitForTimeout(2700);
 assert.equal(await p.locator('[data-mood]').count(),0);
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

