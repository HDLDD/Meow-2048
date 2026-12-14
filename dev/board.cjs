// Render a felt tray using signed distances to rounded regular hexagons.
const sharp = require('sharp');
const {cells}=require('../engine');
const K=Math.sqrt(.75);
function hex(y,x,R,r){
  x=Math.abs(x);y=Math.abs(y);
  const d=Math.min(-K*x+.5*y,0);
  x+=2*K*d;y-=d;
  const a=R-r, dx=x-Math.min(x,a/Math.sqrt(3)), dy=y-a;
  return Math.sqrt(dx*dx+dy*dy)*Math.sign(dy)-r;
}
const W=576,H=510,S=3;
const data=Buffer.alloc(W*H*S*S*4);
const clip=(n,max=1)=>Math.max(0,Math.min(max,n));
let seed=28044;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296}
const noise=Float32Array.from({length:W*H*S*S},()=>rand()-.5);
function grain(i){
  const off=W*S;
  return (noise[i]*20+(noise[i-1]+noise[i+off]+noise[i+off-1])*11+(noise[i-2]+noise[i+off*2]+noise[i+off*2-1])*6)||0;
}
const v=cells.map(c=>[100*c.x,100*c.y]);
const bell=(t,w)=>Math.exp(-(t*t)/(w*w));
for(let j=0;j<H*S;j++)for(let i=0;i<W*S;i++){
  const x=i/S-288,y=j/S-250,p=j*W*S+i;
  const f=(a,b)=>hex(b,a,248,29);
  const d=-f(x,y),e=-f(x,y-8);
  const a=clip((Math.max(e,d)+.25+noise[p]*.55)*2);
  if(!a)continue;
  const dir=(f(x-.4,y-1)-f(x+.4,y+1))/2;
  let color=[255,219,166],l=grain(p)*1.1;
  if(d<0){
    color=[191,116,61];l+=e*4+6*dir;
  }else{
    l+=18-12*y/250+26*dir*bell(d-5,6)-34*bell(d,2.7)-12*bell(d-16,3)+5*bell(d-11,1.8);
    if(d>15) {
      color=[250,209,157];
      l+=6*bell(d-20,4);
    }
    let slot=999,nx,ny;
    for(const [cx,cy] of v){
      const u=x-cx,w=y-cy;
      if(Math.abs(u)>65||Math.abs(w)>70)continue;
      const dist=hex(u,w,46.7,11);
      if(dist<slot){slot=dist; nx=u;ny=w}
    }
    if(slot<9){
      const n=(hex(nx-.25,ny-1,46.7,11)-hex(nx+.25,ny+1,46.7,11))/2;
      if(slot>0)l+=bell(slot-1.9,1.65)*(n*-25+7)-bell(slot,1)*15;
      else{
        color=[222,175,130];l=grain(p)*1.12+ny*.18+4-6*y/250;
        l-=Math.exp(slot/5)*(26+n*25)+6*bell(slot,1.5);
      }
    }
  }
  for(let c=0;c<3;c++)data[p*4+c]=clip(color[c]+l,255);
  data[p*4+3]=255*a;
}
const path='M166 11 H410 Q426 11 434 24.86 L556 236.14 Q564 250 556 263.86 L434 475.14 Q426 489 410 489 H166 Q150 489 142 475.14 L20 263.86 Q12 250 20 236.14 L142 24.86 Q150 11 166 11Z';
const stitches=`<svg width="${W*S}" height="${H*S}" viewBox="0 0 576 510" xmlns="http://www.w3.org/2000/svg"><g stroke-linecap="round" stroke-dasharray="4.9 5" fill="none">
<path d="${path}" stroke="#fff8dc" opacity=".8" transform="translate(0 1)" stroke-width="2.2"/>
<path d="${path}" stroke="#b66e37" opacity=".75" stroke-width="1.9"/></g>
${v.map(([x,y])=>`<g transform="translate(${288+x} ${250+y}) scale(.91)" opacity=".37"><g id="p${x+1000}${y+1000}" fill="#a56943">
<ellipse cx="-12" cy="-2.8" rx="3.5" ry="5" transform="rotate(-24 -12 -2.8)"/><ellipse cx="12" cy="-2.8" rx="3.5" ry="5" transform="rotate(24 12 -2.8)"/>
<ellipse cx="-4.8" cy="-8.5" rx="3.8" ry="5.5" transform="rotate(-10 -4.8 -8.5)"/><ellipse cx="4.8" cy="-8.5" rx="3.8" ry="5.5" transform="rotate(10 4.8 -8.5)"/>
<path d="M0 -1C-4 -1 -6 2 -9 6 C-13 11 -9 16 -4 14 Q0 12 4 14 C9 16 13 11 9 6 C6 2 4 -1 0 -1Z"/></g></g>`).join('')}</svg>`;
sharp(data,{raw:{width:W*S,height:H*S,channels:4}}).composite([{input:Buffer.from(stitches)}]).webp({quality:94}).toFile('assets/board.webp');



