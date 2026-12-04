// ../demo.html parcasini tam bir HTML belgesine sarip www/index.html uretir.
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '..', '..', 'demo.html');
const outDir = path.join(__dirname, '..', 'www');
const frag = fs.readFileSync(src, 'utf8');

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>[hidden]{display:none!important}</style>
</head>
<body>
${frag}
</body>
</html>
`;

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), html);
fs.cpSync(path.join(__dirname, '..', '..', 'assets'), path.join(outDir, 'assets'), { recursive: true });
console.log('www/index.html uretildi (' + html.length + ' bayt)');
