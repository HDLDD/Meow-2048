const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
await p.goto('https://meow-honeycomb-2048.maple-park-7814.chatgpt.site/?v=reset-board');
const menu=()=>p.locator('nav [data-act=levels]').tap();
const restart=()=>p.locator('dialog [data-act=restart]').tap();
await menu();
await p.locator('[data-act=choose][data-value="1"]').tap();
await p.keyboard.press('d');
await p.waitForFunction(()=>Number(document.querySelector('#score').textContent)>0);
await menu();await restart();
await p.locator('dialog .actions [data-act=close]').tap();
assert.equal(await p.locator('#score').textContent(),'4');
await menu();await restart();await p.locator('dialog [data-act=new]').tap();
assert.equal(await p.locator('#score').textContent(),'0');
assert.deepEqual(await p.locator('.tile b').allTextContents(),['2','2']);
await p.reload();
assert.deepEqual(await p.locator('.tile b').allTextContents(),['2','2']);
assert.equal(await p.locator('#score').textContent(),'0');
assert.match(await p.locator('#level').textContent(),/2/);
console.log('Online phone viewport: level 2 reset, cancel, and persisted result passed')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})


