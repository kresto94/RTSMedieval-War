// node tools/shot.cjs strona.html plik.png szer wys [skala]
const { chromium } = require('playwright');
(async () => { const [, , src, out, w, h, s] = process.argv, b = await chromium.launch(), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(s || 2) }); p.on('console', m => console.log(m.text())); await p.goto('file://' + require('path').resolve(src)); await p.waitForTimeout(500); await p.screenshot({ path: out }); await b.close(); })();
