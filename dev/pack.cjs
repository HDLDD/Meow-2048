// Export sprite atlas cells and responsive textures to web assets
const sharp=require('sharp'), files=require('./paths.json')
async function pack(){
  for(const [key,width] of Object.entries({meadow:1672,night:1672,pink:1672,mascot:490,happy:490,logo:960,paw:180})){
    await sharp(files[key]).resize(width).webp({quality:key==='logo'?95:89}).toFile('assets/'+key+'.webp')
  }
  for(const key of ['icons','hex','blink','royal','wink']){
    if(!files[key])continue
    const n=['hex','blink'].includes(key)?3:2
    const {width,height}=await sharp(files[key]).metadata()
    const w=Math.floor(width/n),h=Math.floor(height/n)
    for(let i=0;i<n*n;i++){
      const index=2**(1+i+(n===2?9:0))
      const name=key==='icons'?['levels','album','scenes','undo'][i]:((key==='blink'||key==='wink')?'s':'c')+index
      let tile=sharp(files[key]).extract({top:Math.floor(i/n)*h,left:i%n*w,width:w,height:h})
      if(key==='icons'){
        await tile.resize(210).webp({quality:93}).toFile('assets/'+name+'.webp')
      }else{
        const buf=await tile.ensureAlpha().raw().toBuffer()
        // Detect tile extents, ignoring flyaway hairs and empty gutters.
        const xs=Array(w).fill(0),ys=Array(h).fill(0)
        for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(buf[(y*w+x)*4+3]>158){xs[x]++;ys[y]++}
        const a=xs.findIndex(k=>k>h*.24),b=xs.findLastIndex(k=>k>h*.24),c=ys.findIndex(k=>k>w*.04),d=ys.findLastIndex(k=>k>w*.04)
        console.log(key,index,a,b,c,d)
        await sharp(buf,{raw:{width:w,height:h,channels:4}}).extract({left:a,top:c,width:b-a+1,height:d-c+1}).resize(264,305,{fit:'fill'}).webp({quality:94}).toFile('assets/'+name+'.webp')
      }
    }
  }
}
pack()

