const {chromium}=require("playwright"),path=require("path"),{pathToFileURL}=require("url");
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});
try {
const p=await b.newPage({viewport:{width:1280,height:768},offline:true})
await p.goto(pathToFileURL(path.resolve("喵喵2048.html")).href)
await p.evaluate(()=>document.fonts.ready)
for(const w of [1280,390]){
 if(w===390){
 await p.setViewportSize({width:390,height:844})
 await p.click('[data-act=sound]')
 await p.evaluate(()=>{const k='meow.hex.v1',s=JSON.parse(localStorage.getItem(k));s.games[0].board=[2,4,8,16,32,64,128,256,512,1024,2048,4096,8192,16,32,64,2,2,8];localStorage.setItem(k,JSON.stringify(s))})
 await p.reload();await p.evaluate(()=>document.fonts.ready)
 }
 const {x,y,width,height}=await p.locator('#board').boundingBox();
 await p.mouse.move(x+width*.49,y+height*.49);await p.mouse.down();
 await p.mouse.move(x+width*.65,y+height*.49,{steps:8});await p.waitForTimeout(260)
 await p.screenshot({path:'dev/drag'+w+'.png'})
 await p.keyboard.press('Escape');await p.mouse.up()
}
}finally{await b.close()}
})()
