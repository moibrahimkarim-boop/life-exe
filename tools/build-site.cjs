// Builds site/: index.html + separate minified css/js files, for static hosting.
const fs = require('fs'), path = require('path');
const esb = require('esbuild');
const root = path.join(__dirname, '..'), out = path.join(root, 'site');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const js = [['engine.js', 'src/engine.cjs'], ['art.js', 'web/art.js'], ['bio.js', 'web/bio.js'], ['sfx.js', 'web/sfx.js'], ['guide.js', 'web/guide.js'], ['demo.js', 'web/demo-genome.js'], ['labs.js', 'web/labs.js'], ['render.js', 'web/render.js'], ['app.js', 'web/app.js']];
let html = read('web/game.template.html');
html = html.replace(/<style>\s*\/\*CSS\*\/\s*<\/style>/, '<link rel="stylesheet" href="/ui.css">');
html = html.replace('<!--BODY-->', () => read('web/ui.html'));
const tags = { 'engine.js': '/*ENGINE*/', 'art.js': '/*ART*/', 'bio.js': '/*BIO*/', 'sfx.js': '/*SFX*/', 'guide.js': '/*GUIDE*/', 'demo.js': '/*DEMO*/', 'labs.js': '/*LABS*/', 'render.js': '/*RENDER*/', 'app.js': '/*APP*/' };
for (const [name, src] of js) {
  const r = esb.transformSync(read(src), { minify: true, loader: 'js', target: 'es2020', charset: 'utf8' });
  fs.writeFileSync(path.join(out, name), r.code);
  html = html.replace(new RegExp('<script>\\s*' + tags[name].replace(/[/*]/g, '\\$&') + '\\s*</script>'), `<script src="/${name}"></script>`);
}
if (/\/\*[A-Z]+\*\//.test(html)) throw new Error('placeholder left');
fs.writeFileSync(path.join(out, 'ui.css'), esb.transformSync(read('web/ui.css'), { loader: 'css', minify: true, charset: 'utf8' }).code);
fs.writeFileSync(path.join(out, 'index.html'), html);
for (const f of fs.readdirSync(out)) console.log(f, fs.statSync(path.join(out, f)).size);
