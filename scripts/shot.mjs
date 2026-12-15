import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p = await b.newPage(); await p.setViewport({width:900,height:1000});
await p.goto(new URL('../examples/demo.html', import.meta.url).href);
await p.screenshot({path:'/tmp/demo.png',fullPage:true}); await b.close();
