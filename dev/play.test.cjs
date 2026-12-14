const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const {move}=require('../engine.js');
const key='meow.hex.v1';
const errors=[];
function watch(p){
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('requestfailed',r=>errors.push(r.url().slice(0,90)));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request '+r.url().slice(0,55))});
  p.setDefaultTimeout(4000);
}
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
const p=await b.newPage({viewport:{width:1280,height:768},offline:true});
watch(p);
const url=pathToFileURL(path.resolve(process.argv[2]||'喵喵2048.html')).href;
const act=(name,page=p)=>page.locator('[data-act="'+name+'"]').first().click();
const wait=(ms=360)=>p.waitForTimeout(ms);
const getState=(page=p)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const stateGame=async()=>{let state=await getState();return state.games[state.level]}
const setGame=async data=>{await p.evaluate(({key,data})=>{const state=JSON.parse(localStorage.getItem(key));Object.assign(state.games[state.level],data);localStorage.setItem(key,JSON.stringify(state))},{key,data});await p.reload()}
const readBoard=(page=p)=>page.evaluate(()=>{const board=Array(19).fill(0);for(const el of document.querySelectorAll('.tile'))board[el.dataset.i]=Number(el.textContent);return board});
const positions=page=>page.locator('.tile[data-i]').evaluateAll(els=>Object.fromEntries(els.map(el=>{
 const {x,y,width,height}=el.getBoundingClientRect();
 return [el.dataset.i,{x:x+width/2,y:y+height/2}];
})));
async function checkDrag(page,start,save,preview){
 await page.waitForTimeout(preview?85:280);
 const now=await positions(page);
 const shifts=Object.keys(start).map(i=>now[i].x-start[i].x);
 if(preview)assert.ok(Math.max(...shifts)>4,'dragging right moves a cat before release');
 else for(const i of Object.keys(start))assert.ok(Math.hypot(start[i].x-now[i].x,start[i].y-now[i].y)<1,'cancel restores tile '+i);
 assert.deepEqual(await readBoard(page),lobby);
 assert.equal(await page.locator('#score').textContent(),'0');
 assert.deepEqual(await getState(page),save,'preview and cancellation must leave the save intact');
}
const checkImages=async page=>{await page.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())));assert.equal(await page.locator('img').evaluateAll(els=>els.every(el=>el.naturalWidth>0)),true)}
await p.goto(url);await checkImages(p);
const lobby=await readBoard();
assert.equal(lobby.filter(Boolean).length,9);
await p.locator('.tile').first().click();
assert.equal(await p.locator('.tile.purr').count(),1)
await act('pet');assert.equal(await p.locator('.mascot.purr').count(),1);
await act('sound');assert.equal((await getState()).sound,false);
const area=await p.locator('#board').boundingBox();
await p.locator('.tile.purr').waitFor({state:'detached'});
const origin=await positions(p),initial=await getState(),center=origin[9];
async function dragRight(){
 await p.mouse.move(center.x,center.y);await p.mouse.down();
 await p.mouse.move(center.x+82,center.y,{steps:4});
 await checkDrag(p,origin,initial,true);
 assert.equal(await p.locator('.tile.pair').count(),2);
 assert.match(await p.locator('.hint').getAttribute('data-guide'),/\+4 分/);
}
await dragRight();
await p.mouse.move(center.x,center.y,{steps:3});await p.mouse.up();
await checkDrag(p,origin,initial,false);
assert.equal(await p.locator('.pair, .dragging, [data-guide]').count(),0);
assert.equal(await p.locator('.tile.purr').count(),0,'returning to the start is not a pet');
await dragRight();
await p.keyboard.press('Escape');await p.mouse.up();
await checkDrag(p,origin,initial,false);
await dragRight();
await p.mouse.move(center.x-50,center.y-87,{steps:6});await p.mouse.up();
await wait();
const redirected=await stateGame(),upLeft=move(lobby,4);
assert.equal(redirected.steps,1);assert.equal(redirected.score,upLeft.gain);
assert.equal(redirected.board.filter((v,i)=>v!==upLeft.board[i]).length,1,'switching direction commits only the last move and one spawn');
await act('undo');assert.deepEqual(await readBoard(),lobby);
console.log('live drag, return and Escape cancellation, redirection OK');
for(let i=0;i<6;i++){
 const x=area.x+area.width*.5,y=area.y+area.height*.5,angle=i*Math.PI/3;
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+100*Math.cos(angle),y+100*Math.sin(angle),{steps:3});await p.mouse.up();
 await wait(265);
 const expected=move(lobby,i),game=await stateGame();
 assert.deepEqual(await readBoard(),game.board);assert.equal(game.score,expected.gain);
 assert.equal(game.board.filter((v,j)=>v!==expected.board[j]).length,1);
 await act('undo');assert.deepEqual(await readBoard(),lobby);
}
console.log('6 drag directions, petting and undo OK');
for(const k of ['q','z','d'])await p.keyboard.press(k);
await wait(680);
const stored=await stateGame();assert.ok(stored.steps>1);
await p.reload();assert.deepEqual(await readBoard(),stored.board);
await act('levels');await p.locator('[data-act=choose][data-value="4"]').click();
assert.deepEqual(await readBoard(),lobby);
await act('levels');await p.locator('[data-act=choose][data-value="0"]').click();
assert.deepEqual(await readBoard(),stored.board);
await act('restart');await act('close');assert.deepEqual(await readBoard(),stored.board);
await act('restart');await act('new');assert.deepEqual((await readBoard()).filter(Boolean),[2,2]);
await p.reload();assert.deepEqual((await readBoard()).filter(Boolean),[2,2]);
assert.ok((await getState()).records[0]>0);
await act('scenes');await checkImages(p);await p.locator('[data-act=scene][data-value="2"]').click();
await p.reload();assert.equal((await getState()).scene,2);
await p.screenshot({path:'dev/test-night.png'});
await act('help');await p.keyboard.press('Escape');
await act('album');await checkImages(p);
await p.locator('[data-act=cat]').first().click();await p.locator('.locked').first().click();
await act('close');
console.log('rapid play, save, resume, stages, scenes, restart and collection OK');
const blocked=Array(19).fill(0);blocked[10]=2;blocked[11]=4;
await setGame({board:blocked});
const beforeBlocked=await getState();
await p.mouse.move(center.x,center.y);await p.mouse.down();
await p.mouse.move(center.x+75,center.y,{steps:3});
assert.match(await p.locator('.hint').getAttribute('data-guide'),/换个方向/);
await p.mouse.up();await wait(240);
assert.deepEqual(await getState(),beforeBlocked);
assert.equal(await p.locator('.pair, .dragging, [data-guide]').count(),0);
const near=Array(19).fill(0);near[0]=near[1]=16;near[4]=near[5]=32;
await setGame({board:near});await p.keyboard.press('a');await wait(300);
assert.ok((await getState()).found.includes(32));assert.ok((await getState()).found.includes(64));
near[0]=near[1]=64;
await setGame({board:near});await p.keyboard.press('a');
await p.waitForSelector('[data-act=next]');assert.ok((await getState()).cleared.includes(0));
await act('continue');assert.equal((await stateGame()).won,true);await act('undo');
assert.equal((await stateGame()).won,false);await p.keyboard.press('a');await p.waitForSelector('[data-act=next]');await act('next');
assert.equal((await getState()).level,1);
const stuck=Array.from({length:19},(_,i)=>2**(i+1));
await setGame({board:stuck});await p.waitForSelector('[data-act=new]');await act('new');
assert.deepEqual((await readBoard()).filter(Boolean),[2,2]);
await act('levels');await p.locator('[data-act=choose][data-value="5"]').click();
await setGame({steps:4});await p.keyboard.press('d');await wait();
assert.equal((await stateGame()).board.filter(Boolean).length,move(lobby,0).board.filter(Boolean).length+2);
console.log('unlock, goal, continue, next stage, game over, difficulty OK');
const m=await b.newPage({viewport:{width:390,height:844},offline:true,deviceScaleFactor:2,hasTouch:true,isMobile:true});
watch(m);await m.goto(url);await checkImages(m);
const touch=await m.context().newCDPSession(m);
const touchStart=await positions(m),mobileSave=await getState(m);
const finger=(type,x)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:430}]:[]});
await finger('touchStart',170);await finger('touchMove',210);await finger('touchMove',265);
await checkDrag(m,touchStart,mobileSave,true);
await finger('touchCancel');
await checkDrag(m,touchStart,mobileSave,false);
await m.locator('.tile').first().tap();assert.equal(await m.locator('.tile.purr').count(),1);
for (const [type,x] of [['touchStart',170],['touchMove',210],['touchMove',265],['touchEnd',0]])await finger(type,x);
await m.waitForTimeout(460);
assert.equal((await getState(m)).games[0].steps,1);
await act('album',m);await checkImages(m);await m.screenshot({path:'dev/test-album.png',scale:'css'});await act('close',m);
await act('levels',m);await m.screenshot({path:'dev/test-levels.png',scale:'css'});await act('close',m);
await act('scenes',m);await m.locator('[data-act=scene][data-value="1"]').click();await m.waitForTimeout(480);
await m.screenshot({path:'dev/test-mobile.png',scale:'css'});
assert.deepEqual(errors,[]);console.log('mobile touch screen OK; no network or runtime errors');
}finally{await b.close()}
})().catch(e=>{console.error(e,errors);process.exitCode=1});

