const {chromium}=require('playwright'), sharp=require('sharp'),jsqr=require('jsqr'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
const url='https://meow-honeycomb-2048.maple-park-7814.chatgpt.site/'
async function decode(src){
const {data,info}=await sharp(src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
assert.equal(jsqr(data,info.width,info.height).data,url);
}
await decode('喵喵2048-扫码玩.png');
const b=await chromium.launch({channel:'chrome',headless:true})
try{
for(const dest of [pathToFileURL(path.resolve('喵喵2048.html')).href,url]){
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,offline:dest.startsWith('file:')});
 p.setDefaultTimeout(12000)
 p.on('pageerror',console.error)
 const res=await p.goto(dest,{timeout:25000,waitUntil:'domcontentloaded'});
 console.log(res?.status(),await p.title(),new URL(p.url()).hostname)
 await p.locator('.tile').first().waitFor();
 await p.locator('[data-act=share]').tap();
 await decode(await p.locator('.qr').screenshot());
 assert.equal(await p.locator('#shareUrl').inputValue(),url)
 await p.screenshot({path:'dev/share.png',scale:'css'});
 await p.locator('[data-act=close]').tap();
 const cd=await p.context().newCDPSession(p);
 for(const [type,x] of [['touchStart',160],['touchMove',250],['touchEnd',0]])await cd.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:420}]:[]});
 await p.waitForTimeout(500);
 assert.equal(await p.locator('#score').textContent(),'4')
 await p.reload({timeout:20000});await p.waitForSelector('.tile');
 assert.equal(await p.locator('#score').textContent(),'4')
 console.log('QR + mobile swipe + resume passed');await p.close()
}
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,400));process.exitCode=1})
