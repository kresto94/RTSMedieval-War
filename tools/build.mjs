import { build } from 'esbuild'; import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.ts'], bundle: true, write: false, format: 'esm', target: 'es2022' });
const F = [['Grenze Gotisch', 'grenze-gotisch', 700], ['Alegreya Sans', 'alegreya-sans', 500], ['Alegreya Sans', 'alegreya-sans', 700]];
const R = { 'latin-ext': 'U+0100-02BA,U+1E00-1E9F,U+2C60-2C7F,U+A720-A7FF', latin: 'U+0000-00FF,U+2000-206F,U+20AC,U+2212' };
const css = F.flatMap(([n, p, w]) => Object.entries(R).map(([s, u]) => `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;unicode-range:${u};src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${p}/files/${p}-${s}-${w}-normal.woff2`).toString('base64')})}`)).join('\n');
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
mkdirSync('dist', { recursive: true });
const html = readFileSync('src/index.html', 'utf8').replace('/*FONTS*/', () => css).replace('/*ART*/', () => 'window.ART={' + readdirSync('assets').filter(f => f.endsWith('.webp')).map(f => `"${f.slice(0, -5)}":"data:image/webp;base64,${readFileSync('assets/' + f).toString('base64')}"`).join(',') + '}').replace('/*JS*/', () => js);
writeFileSync('dist/index.html', html); console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' kB');
