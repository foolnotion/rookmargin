import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p = await b.newPage(); await p.setViewport({width:900,height:1000});
await p.goto(new URL('../examples/demo.html', import.meta.url).href);
const tips = await p.$$('g.tip');
console.log('tips on page:', tips.length);
// hover the first tip square in the lone diagram (e4)
const figs = await p.$$('figure.diag');
const target = (await figs[1].$$('g.tip > rect'))[0];
await target.hover();
await new Promise(r=>setTimeout(r,300));
const sy = await p.evaluate(()=>window.scrollY); const box = await figs[1].boundingBox(); box.y += sy;
await p.screenshot({path:'/tmp/hover1.png', clip:{x:box.x-40,y:box.y-60,width:box.width+80,height:box.height+120}});
await p.mouse.move(5,5); await new Promise(r=>setTimeout(r,300)); await figs[2].scrollIntoView(); const sy2 = await p.evaluate(()=>window.scrollY); const f2 = await figs[2].boundingBox(); f2.y += sy2;
await p.screenshot({path:'/tmp/styled.png', clip:{x:f2.x-40,y:f2.y-20,width:f2.width+80,height:f2.height+40}});
await b.close();
