// Build a self-contained HTML file for offline use. Run from the project directory.
const fs=require('node:fs');
const read=file=>fs.readFileSync(file,'utf8');
const data=file=>'data:'+(file.endsWith('woff2')?'font/woff2':file.endsWith('.png')?'image/png':'image/webp')+';base64,'+fs.readFileSync(file).toString('base64');
const assets=Object.fromEntries(fs.readdirSync('assets').filter(file=>/^(?:[cs]\d+|night|pink|meadow)\.webp$/.test(file)).map(file=>[file.slice(0,-5),data('assets/'+file)]));
const css=read('style.css').replace(/assets\/[\w.-]+/g,data);
const page=read('index.html').replace(/assets\/[\w.-]+/g,data)
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace(/<script src="(\w+\.js)"><\/script>/g,(_,file)=>{
    const js=read(file).replace("const asset = file => 'assets/'+file+'.webp';",()=> 'const library='+JSON.stringify(assets)+';const asset=file=>library[file];');
    return '<script>\n'+js+'\n</script>';
  }).replace('</body>',()=>'<script type="text/plain" id="baloo-license">'+read('assets/Baloo-License.txt')+'</script>\n</body>');
if(page.includes('assets/')) throw new Error('External dependency left in build');
fs.writeFileSync('喵喵2048.html',page);
console.log('Built 喵喵2048.html',fs.statSync('喵喵2048.html').size,'bytes');

