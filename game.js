(() => {
'use strict';
const $ = selector => document.querySelector(selector);
const board = $('#board'), tiles = $('#tiles'), mascot = $('.mascot'), modal = $('dialog');
const {cells, move, spawn, canMove} = HexGame;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const names = ['雪球','小橘','芝麻','三花','可可','芋圆','草莓','薄荷','月牙','雪糕','铃铛','蛋黄','彩虹'];
const cats = names.map((name,i) => ({name, value: 2**(i+1)}));
const levels = [128,256,512,1024,2048,4096].map((goal,i) => ({
  goal, extra: [0,0,12,9,7,5][i], difficulty: ['入门','轻松','进阶','困难','挑战','大师'][i]
}));
const scenes = [['meadow','晴日草甸'],['pink','樱花湖畔'],['night','星月山谷']];
const key = 'meow.hex.v1';
const catName = v => names[Math.min(12,Math.log2(v)-1)];
const asset = file => 'assets/'+file+'.webp';
const pic = (v,sleep=false) => asset((sleep?'s':'c')+Math.min(v,8192));
const icon = (v,cls='') => `<img class="${cls}" src="${pic(v)}" alt="">`;
const start = () => ({
  board: [0,4,0, 2,0,8,0, 0,4,16,2,0, 0,2,0,2, 0,0,8],
  score:0, steps:0, won:false, history:[]
});
const fresh = () => ({level:0, scene:0, sound:true, games:levels.map(start), records:levels.map(()=>0), cleared:[], found:[2,4,8,16], unread:false});
function restore(){
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if(levels[data?.level] && scenes[data.scene] && data.games.length===levels.length &&
        data.games.every(g=>g.board.length===19 && g.board.every(v=>v===0 || (v>=2 && Number.isInteger(Math.log2(v)))) && Array.isArray(g.history)) &&
        Array.isArray(data.found) && Array.isArray(data.records) && Array.isArray(data.cleared)) return data;
  } catch {}
  return fresh();
}
const state = restore();
let game = state.games[state.level], busy=false, queue=[], gesture, timer;
const save = () => { try{localStorage.setItem(key, JSON.stringify(state))}catch{} };
const level = () => levels[state.level];
const play = (name,v) => MeowAudio.play(name,v);
function preferences(){
  $('#landscape').style.backgroundImage='url("'+asset(scenes[state.scene][0])+'")';
  MeowAudio.enable(state.sound);
  const btn=$('[data-act=sound]');
  btn.title=state.sound?'关闭音效':'开启音效';
  btn.setAttribute('aria-label',btn.title);
  btn.querySelector('use').setAttribute('href',state.sound?'#on':'#off');
}
function info(){
  $('#level').textContent='第 '+(state.level+1)+' 关';
  const target=$('#targetCat');
  if(target.dataset.goal!==String(level().goal)){
    target.dataset.goal=level().goal;
    target.src=pic(level().goal);
  }
  $('#target').textContent=level().goal;
  $('#new').hidden=!state.unread;
  for (const [id,v] of [['score',game.score],['best',state.records[state.level]]]){
    const el=$('#'+id);
    el.textContent=v;
    el.classList.toggle('long',v>=100000);
  }
  $('[data-act=undo]').title=game.history.length?'撤回上一步 (U)':'还没有可撤回的移动';
}
const templates=new Map();
function makeCat(v){
  if(!templates.has(v)){
    const el=document.createElement('button');
    el.className='tile';
    el.setAttribute('aria-label',catName(v)+'，'+v+'，点击摸猫');
    el.innerHTML='<span class="fur"><span class="coat"><img alt=""><img class="face" alt=""><img class="face sleep" alt=""></span><b></b></span>';
    for(const img of el.querySelectorAll('img'))img.src=pic(v,img.classList.contains('sleep'));
    const badge=el.querySelector('b');
    badge.textContent=v;
    badge.dataset.size=String(v).length;
    templates.set(v,el);
  }
  return templates.get(v).cloneNode(true);
}
let nodes=[];
function draw(result){
  rest();
  delete guide.dataset.cheer;
  tiles.classList.remove('moving');
  const next=[];
  if(result){
    for(const {from,to} of result.slides){
      const el=nodes[from];
      if(result.merged.includes(to)){el.remove();continue}
      el.slide?.cancel();
      el.slide=null;
      el.style.transform='';
      el.style.zIndex='';
      el.classList.remove('pair','meeting','blink','purr');
      next[to]=el;
    }
    tiles.querySelectorAll('.particle,.burst').forEach(el=>el.remove());
  }else tiles.replaceChildren();
  game.board.forEach((v,i)=>{
    if(!v)return;
    const el=next[i]??makeCat(v);
    next[i]=el;
    if(el.dataset.i===String(i))return;
    const {x,y}=cells[i];
    el.dataset.i=i;
    el.style.cssText=`--x:${(288+100*x)/5.76}%;--y:${(250+100*y)/5.1}%;--breath:${3.2+i%5*.37}s;--phase:-${i*.81}s`;
    if(!el.parentNode)tiles.append(el);
  });
  nodes=next;
  info();
}
const tile = i => nodes[i];
function toast(html){
  const box=$('#notice');
  clearTimeout(timer);
  box.innerHTML=html;
  if(!html)return;
  if(!reduce.matches)box.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:200});
  timer=setTimeout(()=>box.replaceChildren(),1900);
}
function petHearts(el){
  if(reduce.matches)return;
  const parent=el.parentElement;
  const a=el.getBoundingClientRect(), b=parent.getBoundingClientRect();
  const r=a.width;
  for(let j=0;j<4;j++){
    const part=document.createElement('span');
    part.className='particle';
    part.setAttribute('aria-hidden','true');
    part.innerHTML='<svg viewBox="0 0 32 32"><path fill="currentColor" stroke="#fff6eb" stroke-width="2" d="M16 29 C-13 12 7 -5 16 7 C25 -5 45 12 16 29Z"/></svg>';
    part.style.cssText=`left:${a.left-b.left+.5*r}px;top:${a.top-b.top+a.height*.15}px;width:${r*(.12+Math.random()*.1)}px`;
    parent.append(part);
    const dx=(j-1.5)*.32,dy=-.85-Math.random()*.6;
    const frame=(k,s,o)=>({transform:`translate(-50%,-50%) translate(${dx*r*k}px,${dy*r*k}px) rotate(${dx*30}deg) scale(${s})`,opacity:o});
    part.animate([frame(.22,.6,0),frame(.54,1,1),frame(.88,.4,0)],{duration:750,delay:j*55,fill:'both',easing:'ease-out'}).onfinish=()=>part.remove();
  }
}
function react(el,duration=600){
  clearTimeout(el.rest);
  if(el.classList.contains('purr')){
    el.classList.remove('purr');
    void el.offsetWidth;
  }
  el.classList.add('purr');
  el.rest=setTimeout(()=>el.classList.remove('purr'),duration);
}
function pet(el,value){
  rest();
  play('pet',value);
  react(el);
  petHearts(el);
}
function blink(el,length=175){
  if(!el)return;
  el.classList.add('blink');
  setTimeout(()=>el.classList.remove('blink'),length);
}
// Idle play is visual only. One timer runs the scene, including the second
// kitten's reply, and a pointer press can interrupt it immediately.
const moods=['wave','nap','hello','knead','stretch'];
let idleTimer,replyTimer,lastActor,turn=0;
const pick=list=>list[Math.floor(Math.random()*list.length)];
function mood(el,name,duration){
  clearTimeout(el.moodTimer);
  el.dataset.mood=name;
  el.moodTimer=setTimeout(()=>delete el.dataset.mood,duration);
}
function rest(){
  tiles.classList.remove('resting');
  clearTimeout(idleTimer);
  clearTimeout(replyTimer);
  for(const el of tiles.querySelectorAll('[data-mood]')){
    el.arrival?.cancel();
    el.querySelector('.puff')?.remove();
    clearTimeout(el.moodTimer);
    delete el.dataset.mood;
  }
  if(!reduce.matches&&!document.hidden&&!modal.open)idleTimer=setTimeout(idlePlay,1450);
}
const atRest=()=>!document.hidden&&!modal.open&&!busy&&!gesture&&!reduce.matches;
function idlePlay(){
  idleTimer=setTimeout(idlePlay,2200+Math.random()*650);
  if(!atRest())return;
  tiles.classList.add('resting');
  const actors=[...tiles.querySelectorAll('.tile:not(.purr)')];
  if(!actors.length)return;
  const cat=pick(actors.filter(el=>el!==lastActor))||actors[0];
  lastActor=cat;
  const action=moods[turn++%moods.length];
  if(action==='hello'&&actors.length>1){
    const here=cells[cat.dataset.i];
    const distance=el=>Math.hypot(cells[el.dataset.i].x-here.x,cells[el.dataset.i].y-here.y);
    const friend=actors.filter(el=>el!==cat).sort((a,b)=>distance(a)-distance(b))[0];
    const side=Math.sign(cells[friend.dataset.i].x-here.x)||1;
    function greet(el,sign){
      el.style.setProperty('--gaze',sign*4+'%');
      el.style.setProperty('--lean',sign*8+'deg');
      mood(el,'hello',990);
    }
    greet(cat,side);
    replyTimer=setTimeout(()=>{if(atRest())greet(friend,-side)},620);
  }else{
    const name=action==='hello'?'wave':action;
    mood(cat,name,{wave:1500,nap:2480,knead:1870,stretch:1550}[name]);
  }
}
setInterval(()=>{
  if(atRest())blink(Math.random()<.3?mascot:pick([...tiles.querySelectorAll('.tile:not([data-mood])')]));
},1450);
document.addEventListener('visibilitychange',rest);
reduce.addEventListener('change',rest);
modal.addEventListener('close',rest);
function plus(gain){
  if(reduce.matches || !gain)return;
  const el=document.createElement('span');
  el.className='plus';el.textContent='+'+gain;
  $('#score').parentElement.append(el);
  el.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-180%)'}],{duration:780,easing:'ease-out'}).onfinish=()=>el.remove();
}
function undo(){
  const prev=game.history.pop();
  if(!prev)return toast('先滑动一步，再试试撤回吧');
  Object.assign(game,prev);
  play('undo');draw();save();toast('');
}
function end(){
  if(canMove(game.board))return false;
  show('猫窝满啦',icon(Math.max(...game.board),'reward')+
    `<p>本局得分 ${game.score}，已经没有可以合成的猫咪了。</p>`+
    actions(game.history.length?button('undo','撤回一步'):'',button('new','再来一局',true)));
  return true;
}
const guide = $('.hint');
let cheerTimer;
const arrows = ['→','↘','↙','←','↖','↗'];
const cellWidth = 100/5.76; // Center spacing in board-width percentages.
const shift = (x,y) => `translate(${x*cellWidth}cqw,${y*cellWidth}cqw)`;

// The engine lists each lane from the leading edge. Keep paired cats
// far enough apart to read both numbers until the player lets go.
function planDrag(dir){
  const result=move(game.board,dir);
  const angle=dir*Math.PI/3, x=Math.cos(angle), y=Math.sin(angle);
  const front=new Map();
  const pieces=result.slides.map(({from,to})=>{
    const a=cells[from], b=cells[to];
    const lane=Math.round((a.y*x-a.x*y)/Math.sqrt(.75));
    const position=a.x*x+a.y*y;
    const ahead=front.get(lane);
    const limit=ahead ? ahead.stop-position-(ahead.to===to ? .76 : 1) : Infinity;
    const travel=Math.max(0,Math.min(limit,Math.hypot(b.x-a.x,b.y-a.y)*.86));
    front.set(lane,{stop:position+travel,to});
    return {el:tile(from),travel,pair:result.merged.includes(to)};
  });
  return {dir,x,y,result,pieces};
}
function direction(dx,dy,last){
  const sector=Math.atan2(dy,dx)*3/Math.PI;
  // A small margin at the sector edges prevents flickering between directions.
  if(last!==undefined && Math.abs((sector-last+9)%6-3)<.57)return last;
  return (Math.round(sector)+6)%6;
}
function previewDrag(g){
  if(busy||modal.open)return;
  if(g.distance<g.slop){
    if(g.plan)resetPreview(g);
    return;
  }
  if(!g.plan){
    tiles.classList.add('dragging');
    for(const el of tiles.querySelectorAll('.tile')){
      for(const anim of el.getAnimations())anim.cancel();
      el.classList.remove('purr','blink');
    }
  }
  if(g.dir!==g.plan?.dir)g.plan=planDrag(g.dir);
  const {x,y,result,pieces}=g.plan;
  const ready=g.distance>g.threshold;
  const pull=(g.distance-g.slop)/g.spacing;
  const message=!result.changed?'这边挤满啦，换个方向':!ready?'继续拖动':result.gain?
    `松开合成  +${result.gain} 分`:'松开移动';
  const label=arrows[g.dir]+'  '+message;
  if(guide.dataset.guide!==label)guide.dataset.guide=label;
  if(!reduce.matches)mascot.style.rotate=(x*Math.min(1,pull*2)*8)+'deg';
  for(const {el,travel,pair} of pieces){
    const distance=result.changed?Math.min(travel,pull):Math.min(.065,pull*.22);
    el.style.transform=shift(x*distance,y*distance);
    el.classList.toggle('pair',pair&&ready);
  }
}
function resetPreview(g){
  if(!g.plan)return;
  for(const {el} of g.plan.pieces){
    const start=el.style.transform;
    el.style.transform='';
    el.classList.remove('pair');
    if(start&&!reduce.matches)el.animate([{transform:start},{transform:'none'}],{duration:155,easing:'ease-out'});
  }
  g.plan=null;
  clearGuide();
}
function clearGuide(){
  tiles.classList.remove('dragging');
  mascot.style.rotate='';
  delete guide.dataset.guide;
}
function cancelDrag(){
  if(!gesture)return;
  const g=gesture;
  gesture=null;
  resetPreview(g);
  if(board.hasPointerCapture(g.id))board.releasePointerCapture(g.id);
}
// Each pair closes the last gap together. Offsets are in hex cell units,
// so a diagonal nuzzle lands at the same point as a horizontal one.
function bringTogether(result,dir,duration){
  const dx=Math.cos(dir*Math.PI/3),dy=Math.sin(dir*Math.PI/3);
  const leading=new Set();
  tiles.classList.add('moving');
  for(const {from,to} of result.slides){
    const el=tile(from),a=cells[from],b=cells[to];
    const x=b.x-a.x,y=b.y-a.y;
    const first={transform:el.style.transform||'none'};
    const pair=result.merged.includes(to);
    if(!pair&&from===to)continue;
    el.style.zIndex=pair?4:3;
    if(!pair){
      el.slide=el.animate([first,{transform:shift(x,y)}],{duration,easing:'cubic-bezier(.26,.7,.32,1)',fill:'forwards'});
      continue;
    }
    const front=!leading.has(to);
    leading.add(to);
    const tilt=(front?-1:1)*(dx>=0?1:-1);
    const pose=(distance,scale,angle)=>shift(x+dx*distance,y+dy*distance)+` rotate(${tilt*angle}deg) scale(${scale})`;
    el.classList.add('pair','meeting');
    el.animate([
      {...first,easing:'cubic-bezier(.22,.64,.4,1)'},
      {offset:.57,transform:pose(front ? .07 : -.7,.93,8),easing:'ease-in'},
      {offset:.82,transform:pose(front ? .14 : -.34,.76,13)},
      {transform:pose(0,.4,0)}
    ],{duration,fill:'forwards'});
  }
}
function welcome(i,order,count,rare){
  const el=tile(i);
  const side=(i+order)%2?1:-1;
  if(order>=2){
    el.animate([{transform:'scale(.65)'},{transform:'scale(1.08)'},{transform:'none'}],215);
    blink(el);
    return;
  }
  const delay=order*36;
  el.style.zIndex=2;
  const puff=document.createElement('i');
  puff.className='puff';
  el.prepend(puff);
  puff.animate([
    {transform:'scale(.34)',opacity:.95},
    {offset:.52,transform:'scale(1.08)',opacity:.74},
    {transform:'scale(1.28)',opacity:0}
  ],{duration:235,delay,fill:'both',easing:'ease-out'}).onfinish=()=>puff.remove();
  // A short hop, then a smaller rebound. Animate the inner layer only:
  // the tile's actual hitbox is already ready for the next swipe.
  const body=el.querySelector('.fur');
  const hop=(y,degrees,scale)=>`translateY(${y}%) rotate(${degrees*side}deg) scale(${scale})`;
  const jump=rare?22:count>1?17:12;
  el.arrival=body.animate([
    {transform:hop(1,18,.35),easing:'cubic-bezier(.2,.68,.34,1)'},
    {offset:.32,transform:hop(-jump,-9,1.13),easing:'ease-in'},
    {offset:.57,transform:hop(3,4,.95),easing:'ease-out'},
    {offset:.75,transform:hop(-4,-2,1.03),easing:'ease-in'},
    {transform:'none'}
  ],{duration:rare?490:365,delay,fill:'backwards'});
  blink(el,190+delay);
  mood(el,'born',670);
  const burst=document.createElement('span');
  burst.className='burst';
  burst.setAttribute('aria-hidden','true');
  burst.style.left=el.style.getPropertyValue('--x');
  burst.style.top=el.style.getPropertyValue('--y');
  burst.innerHTML=rare?heartRing:starRing;
  tiles.append(burst);
  burst.animate([{transform:'scale(.42)',opacity:0},{transform:'scale(.81)',opacity:1,offset:.36},
    {transform:'scale(1.2)',opacity:0}],{duration:355,delay,fill:'both',easing:'ease-out'}).onfinish=()=>burst.remove();
}
function ring(rare){
  const marks=Array.from({length:8},(_,j)=>{
    const x=64+53*Math.cos(j*Math.PI/4),y=64+53*Math.sin(j*Math.PI/4);
    return `<g transform="translate(${x-8} ${y-8})">`+(rare&&j%2?
      '<path fill="#ff6474" stroke="#fff6eb" d="M8 15 C-7 6 4 -3 8 3 C12 -3 23 6 8 15Z"/>':
      '<use href="#star" width="16" height="16"/>')+'</g>';
  });
  return '<svg viewBox="0 0 128 128">'+marks.join('')+'</svg>';
}
const starRing=ring(false),heartRing=ring(true);
function advance(dir,plan){
  if(modal.open)return;
  if(busy){if(queue.length<3)queue.push(dir);return}
  rest();
  const result=plan?.result??move(game.board,dir);
  if(!result.changed){
    if(!end()&&!reduce.matches){
      const angle=dir*Math.PI/3;
      tiles.animate([{transform:'none'},{transform:`translate(${Math.cos(angle)*5}px,${Math.sin(angle)*5}px)`},{transform:'none'}],175);
    }
    return;
  }
  busy=true;
  const {board:before,score,steps,won}=game;
  game.history.push({board:before,score,steps,won});
  if(game.history.length>30)game.history.shift();
  game.steps++;game.score+=result.gain;
  state.records[state.level]=Math.max(state.records[state.level],game.score);
  const freq=level().extra;
  const spawned=[];
  game.board=result.board;
  for(let i=0;i<(freq && game.steps%freq===0?2:1);i++){
    const added=spawn(game.board,.12);
    if(added.index!==-1)spawned.push(added.index);
    game.board=added.board;
  }
  const newCats=result.merged.map(i=>game.board[i]).filter(v=>v<=8192&&!state.found.includes(v));
  if(newCats.length){state.found=[...new Set([...state.found,...newCats])];state.unread=true}
  const win=!game.won&&Math.max(...game.board)>=level().goal;
  if(win){
    game.won=true;
    if(!state.cleared.includes(state.level))state.cleared.push(state.level);
  }
  save();
  const count=result.merged.length;
  const t=reduce.matches?0:count?(plan?135:155):(plan?105:128);
  play('slide');
  if(t)bringTogether(result,dir,t);
  setTimeout(()=>{
    draw(result);plus(result.gain);
    if(t){
      for(const i of spawned)tile(i).animate([{transform:'scale(.1)'},{transform:'scale(1.08)'},{transform:'none'}],185);
      const featured=[...result.merged].sort((a,b)=>game.board[b]-game.board[a]);
      featured.forEach((i,order)=>welcome(i,order,count,newCats.includes(game.board[i])));
    }
    if(result.gain){
      MeowAudio.play(win?'win':newCats.length?'unlock':'merge',Math.max(...result.merged.map(i=>game.board[i])),count);
      if(win||newCats.length||count>1)react(mascot);
    }
    if(newCats.length&&!win){
      const v=Math.max(...newCats);toast(icon(v)+'解锁新猫咪 · '+catName(v));
    }else if(count>1&&!win&&!queue.length){
      clearTimeout(cheerTimer);
      guide.dataset.cheer=`一次合成 ${count} 对！  +${result.gain} 分`;
      cheerTimer=setTimeout(()=>delete guide.dataset.cheer,1550);
    }
    if(win){
      toast('');queue=[];
      setTimeout(()=>{
        busy=false;
        show('第 '+(state.level+1)+' 关通过！',icon(level().goal,'reward')+
          `<p>合成了 ${level().goal} 的${catName(level().goal)}，得分 ${game.score}</p>`+
          actions(button('restart','重开本关'),button('continue','继续合成'),state.level+1<levels.length?button('next','下一关',true):button('album','查看图鉴',true)));
      },t?780:0);
    }else{
      busy=false;
      if(end())queue=[];
      else if(queue.length)advance(queue.shift());
      else if(gesture?.dragged)previewDrag(gesture);
    }
  },t);
}
const actions=(...buttons)=>'<div class="actions">'+buttons.join('')+'</div>';
const button=(act,text,primary=false)=>`<button class="action ${primary?'primary':''}" data-act="${act}">${text}</button>`;
function show(title,body){
  cancelDrag();
  $('#heading').textContent=title;$('#content').innerHTML=body;
  if(!modal.open)modal.showModal();
  rest();
  modal.scrollTop=0;
  $('.close').focus({preventScroll:true});
}
function select(i){
  state.level=i;game=state.games[i];save();draw();toast('');end();
}
const playURL=$('link[rel=canonical]').href;
async function handle(act,el){
  cancelDrag();
  if(act==='copyLink'||act==='sendLink'){
    try{
      if(act==='sendLink')await navigator.share({title:'喵喵2048',url:playURL});
      else{await navigator.clipboard.writeText(playURL);el.textContent='已复制';}
    }catch(error){
      if(error.name==='AbortError'||!$('#shareUrl'))return;
      $('#shareUrl').select();
      el.textContent='请手动复制链接';
    }
    return;
  }
  if(act==='sound'){
    state.sound=!state.sound;preferences();save();play('tap');return;
  }
  if(act==='pet'){pet(mascot,4);return}
  if(busy)return;
  if(act==='cat'){
    const v=Number(el.dataset.value);
    if(!state.found.includes(v)){
      $('#detail').textContent='合成两只 '+(v/2)+' 的猫咪就能解锁';return;
    }
    pet(el,v);$('#detail').textContent=catName(v)+' · '+v;return;
  }
  if(modal.open)modal.close();
  if(act!=='undo')play('tap');
  switch(act){
    case 'share':
      show('分享喵喵2048',$('#share-code').innerHTML+
        '<p>手机扫码直接玩，每个人的进度单独保存。</p><input id="shareUrl" aria-label="游戏链接" readonly>'+
        actions(button('copyLink','复制链接',true),navigator.share?button('sendLink','分享给朋友'):''));
      $('#shareUrl').value=playURL;
      $('#shareUrl').onclick=e=>e.target.select();
      break;
    case 'close':break;
    case 'continue':end();break;
    case 'undo':undo();break;
    case 'restart':
      show('重新开始本关？','<p>本局进度将清空，最高分、图鉴和其他关卡都会保留。</p>'+
        actions(button('close','取消'),button('new','重新开始',true)));break;
    case 'new':
      queue=[];
      state.games[state.level]={
        ...start(),
        board:spawn(spawn(Array(cells.length).fill(0),0).board,0).board
      };
      select(state.level);
      toast('本关已重新开始');
      break;
    case 'next':select(state.level+1);break;
    case 'levels':
      show('选择关卡','<div class="grid stages">'+levels.map(({goal,difficulty},i)=>
        `<button class="choice ${i===state.level?'selected':''} ${state.cleared.includes(i)?'cleared':''}" data-act="choose" data-value="${i}">
        第 ${i+1} 关${icon(goal)}<span>${goal}</span><small>${difficulty}</small></button>`).join('')+
        '</div><p>各关进度独立保存，随时可以回来继续。</p><p>第 3 至 6 关分别每 12、9、7、5 步多来一只猫。</p>'+
        actions(button('restart','重开第 '+(state.level+1)+' 关')));break;
    case 'choose':select(Number(el.dataset.value));break;
    case 'album':
      state.unread=false;info();save();
      show('猫咪图鉴  '+state.found.length+' / '+cats.length,'<div class="grid collection">'+cats.map(({name,value:v})=>{
        const got=state.found.includes(v);
        return `<button data-act="cat" data-value="${v}" class="choice ${got?'':'locked'}">${icon(v)}${got?`<img class="sleep" src="${pic(v,true)}" alt="">`:''}<b>${v}</b>${got?name:'未解锁'}</button>`;
      }).join('')+'</div><p id="detail" role="status">点点猫咪，摸摸它们的脑袋</p>');break;
    case 'scenes':
      show('更换背景','<div class="grid scenes">'+scenes.map(([key,name],i)=>
       `<button class="choice ${i===state.scene?'selected':''}" data-act="scene" data-value="${i}"><img src="${asset(key)}" alt="">${name}</button>`).join('')+'</div>');break;
    case 'scene':state.scene=Number(el.dataset.value);preferences();save();break;
    case 'help':
      show('怎么玩？',`<div class="demo">${icon(2)} + ${icon(2)} = ${icon(4)}</div>
      <p>在棋盘上拖动或滑动，所有猫块都会沿同一方向移动。相同的猫咪相遇时会合成一只新猫，数字翻倍。</p>
      <p>拖动时，能合成的猫咪会冒出爱心。松手确认，拖回起点取消。轻点猫咪可以摸摸它。</p>
      <div class="keys"><kbd>Q ↖</kbd><kbd>W ↗</kbd></div>
      <div class="keys"><kbd>A ←</kbd><kbd>D →</kbd></div>
      <div class="keys"><kbd>Z ↙</kbd><kbd>X ↘</kbd></div>
      <p>按 U 撤回，最多回退 30 步。</p>
      <p>${level().extra?'本关每 '+level().extra+' 步会多来一只猫。':'每次有效移动后会出现一只新猫。'}</p>`+actions(button('close','知道啦',true)));break;
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');
  if(el)handle(el.dataset.act,el);
  else if(e.target===modal)modal.close();
  else if(e.detail===0&&e.target.closest('.tile')&&!busy){
    const cat=e.target.closest('.tile');pet(cat,game.board[cat.dataset.i]);
  }
});
board.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||modal.open||gesture)return;
  rest();
  board.setPointerCapture(e.pointerId);
  const width=board.getBoundingClientRect().width;
  gesture={x:e.clientX,y:e.clientY,id:e.pointerId,cat:e.target.closest('.tile'),
    spacing:width/5.76,threshold:Math.max(13,width*.037),slop:Math.max(6,width*.012)};
});
function track(g,e){
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  g.distance=Math.hypot(dx,dy);
  g.dir=g.distance<g.slop?undefined:direction(dx,dy,g.dir);
  if(g.distance>g.threshold)g.dragged=true;
}
board.addEventListener('pointermove',e=>{
  if(gesture?.id!==e.pointerId)return;
  track(gesture,e);
  previewDrag(gesture);
});
for(const type of ['pointercancel','lostpointercapture']){
  board.addEventListener(type,e=>{if(gesture?.id===e.pointerId)cancelDrag()});
}
window.addEventListener('blur',cancelDrag);
window.addEventListener('resize',cancelDrag);
board.addEventListener('pointerup',e=>{
  if(gesture?.id!==e.pointerId)return;
  const g=gesture;
  track(g,e);
  gesture=null;
  if(g.distance>g.threshold){
    if(g.plan && g.plan.dir!==g.dir)previewDrag(g);
    if(g.plan&&!g.plan.result.changed){resetPreview(g);end();return}
    clearGuide();
    advance(g.dir,g.plan);
  }else{
    resetPreview(g);
    if(!g.dragged&&g.cat?.isConnected&&!busy)pet(g.cat,game.board[g.cat.dataset.i]);
  }
});
const keys={d:0,x:1,c:1,z:2,a:3,q:4,w:5,e:5,arrowright:0,arrowdown:1,arrowleft:3,arrowup:4};
document.addEventListener('keydown',e=>{
  if(modal.open||e.altKey||e.metaKey||e.ctrlKey)return;
  const k=e.key.toLowerCase();
  if(gesture){
    if(k==='escape')cancelDrag();
    if(Object.hasOwn(keys,k))e.preventDefault();
    return;
  }
  if(k==='u'&&!e.repeat){handle('undo');return}
  if(Object.hasOwn(keys,k)){e.preventDefault();if(!e.repeat)advance(keys[k])}
});
preferences();draw();end();
// Decode the next ranks before they first appear, outside the movement path.
const warmup = window.requestIdleCallback || (fn=>setTimeout(fn,40));
const ranks = cats.map(c=>c.value);
function preheat(){
  if(!busy&&!gesture){
    const el=makeCat(ranks.shift());
    for(const img of el.querySelectorAll('img.face'))img.decode().catch(()=>{});
  }
  if(ranks.length)warmup(preheat);
}
setTimeout(()=>warmup(preheat),700);
})();


