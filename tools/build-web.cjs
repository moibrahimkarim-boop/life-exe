// Builds dist/index.html: one self-contained page with every script and style inlined.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const parts = { '/*CSS*/': 'web/ui.css', '<!--BODY-->': 'web/ui.html', '/*ENGINE*/': 'src/engine.cjs', '/*ART*/': 'web/art.js', '/*BIO*/': 'web/bio.js', '/*SFX*/': 'web/sfx.js', '/*GUIDE*/': 'web/guide.js', '/*DEMO*/': 'web/demo-genome.js', '/*LABS*/': 'web/labs.js', '/*RENDER*/': 'web/render.js', '/*APP*/': 'web/app.js' };
let html = read('web/game.template.html');
for (const [k, f] of Object.entries(parts)) { if (!html.includes(k)) throw new Error('missing placeholder ' + k); html = html.replace(k, () => read(f).replace(/<\/script/gi, '<\\/script')); }
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/index.html'), html);
console.log('built dist/index.html', html.length, 'chars');
