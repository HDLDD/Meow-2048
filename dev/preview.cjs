const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
const p=await b.newPage({viewport:{width:1440,height:900}})
p.on('pageerror',console.error)
await p.goto(pathToFileURL(path.resolve('index.html')).href)
await p.evaluate(()=>document.fonts.ready)
for(let [width,height] of [[1440,900],[390,844],[1280,720],[768,1024],[360,640],[900,650]]){
  await p.setViewportSize({width,height})
  await p.screenshot({path:'dev/test'+width+'.png',animations:'disabled'})
}
await b.close()
})()
