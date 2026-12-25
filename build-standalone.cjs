const fs = require('node:fs');
const path = require('node:path');
const dir=__dirname;
function load(name){return fs.readFileSync(path.join(dir,name),'utf8');}
const html=load('index.html').replace('<link rel="stylesheet" href="style.css">','<style>\n'+load('style.css')+'\n</style>').replace('<script src="core.js"></script><script src="app.js"></script>',()=>'<script>\n'+load('core.js')+'\n</script>\n<script>\n'+load('app.js')+'\n</script>');
const out=process.argv[2]||path.join(dir,'Hindi-Reel-Subtitles.html');
fs.writeFileSync(out,html);
console.log('Standalone HTML written:',out);
