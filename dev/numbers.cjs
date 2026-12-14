const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1280,height:768},offline:true,reducedMotion:'reduce'});
 await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href)
 await p.evaluate(()=>document.fonts.ready)
 await p.screenshot({path:'dev/clear-start.png'})
 await p.click('[data-act=sound]')
 await p.evaluate(()=>{const k='meow.hex.v1',s=JSON.parse(localStorage.getItem(k));s.games[0].board=[4,2,8,16,32,64,128,256,512,1024,2048,4096,8192,16384,32768,65536,2,2,8];localStorage.setItem(k,JSON.stringify(s))})
 await p.reload();await p.evaluate(()=>document.fonts.ready)
 for (const width of [1280,390,320]){
   await p.setViewportSize({width,height:width===1280?768:width===390?844:568})
   await p.locator('#board').screenshot({path:'dev/clear'+width+'.png'})
 }
 }finally{await b.close()}
})()
