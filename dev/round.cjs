const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
const p=await b.newPage({viewport:{width:1366,height:820},offline:true,reducedMotion:'reduce'})
p.on('pageerror',console.error)
await p.goto(pathToFileURL(path.resolve('喵喵2048.html')).href)
await p.evaluate(()=>document.fonts.ready)
await p.screenshot({path:'dev/home.png'})
await p.click('[data-act=sound]')
const result=await p.evaluate(async()=>{
  let count=0;
  while(count<150&&!document.querySelector('dialog').open){
    const game=JSON.parse(localStorage.getItem('meow.hex.v1')).games[0];
    const moves=[3,4,2,5,1,0].map(dir=>({dir,...HexGame.move(game.board,dir)})).filter(m=>m.changed);
    const rank=m=>m.gain+m.merged.length*10+m.board[7]+m.board[3]*.3+m.board[12]*.3+m.board[0]*.15;
    const best=moves.sort((a,b)=>rank(b)-rank(a))[0];
    if(!best)break;
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'dxzaqw'[best.dir]}));
    count++;await new Promise(res=>setTimeout(res,14));
  }
  const state=JSON.parse(localStorage.getItem('meow.hex.v1'));
  return {moves:count,score:state.games[0].score,won:state.games[0].won,cats:state.found}
});
console.log(result);assert.ok(result.won);
await p.screenshot({path:'dev/win.png'})
await p.click('[data-act=continue]')
await p.evaluate(()=>{const k='meow.hex.v1',s=JSON.parse(localStorage.getItem(k));s.games[0].board=[0,4,0,2,64,8,0,0,4,16,2,0,0,8,256,4,0,0,2].map((v,i)=>[128,256,512,1024,2048,4096,8192][i]||v);localStorage.setItem(k,JSON.stringify(s))});
await p.reload();await p.evaluate(()=>document.fonts.ready)
await p.screenshot({path:'dev/digits.png'})
await p.setViewportSize({width:390,height:844})
await p.screenshot({path:'dev/digits-phone.png'})
}finally{await b.close()}
})()
