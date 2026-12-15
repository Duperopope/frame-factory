const { chromium } = require('playwright');
const axe = require('axe-core');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.env.SITE_DIR || path.join(__dirname, '..', 'dist'));
assert.ok(fs.existsSync(path.join(root, 'index.html')), 'Run npm run build first');
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.woff2':'font/woff2', '.ttf':'font/ttf' };
const server = http.createServer((request, response) => {
  const file = path.resolve(root, '.' + new URL(request.url, 'http://localhost').pathname.replace(/\/$/, '/index.html'));
  if (!file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
  fs.readFile(file, (error, body) => {
    response.writeHead(error ? 404 : 200, {'Content-Type':mime[path.extname(file)] || 'application/octet-stream'});
    response.end(error ? 'Not found' : body);
  });
});

(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch();
 try{for(const width of [320,390,1440]){
 const page=await browser.newPage({viewport:{width,height:900}});
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 await page.goto(base);
 await page.waitForFunction(()=>document.querySelector('#contentType').options.length===5);
 await page.selectOption('#languageSelect','fr');
 await page.waitForFunction(()=>document.documentElement.lang==='fr' && document.querySelector('#openGuide').textContent==='Essai guidé');
 await page.fill('#optimizationSeed','mon-travail-personnel');
 await page.selectOption('#targetFaction','corpus');
 const before=await page.evaluate(()=>({seed:document.querySelector('#optimizationSeed').value,faction:document.querySelector('#targetFaction').value}));
 await page.locator('#openGuide').focus();await page.keyboard.press('Enter');
 assert(await page.locator('#guideDialog').isVisible());
 await page.selectOption('#guideFaction','infested');
 assert((await page.locator('#guideJson').innerText()).includes('infested'));
 const pending=page.waitForEvent('download');await page.locator('#guideDownload').click();
 const dl=await pending;const json=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));
 assert.equal(json.parameters.targetFaction,'infested');assert.equal(json.parameters.seed,'guided-example');
 assert.equal(json.calculatedResults,false);
 await page.addScriptTag({content:axe.source});
 assert.deepEqual(await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>v.id)),[]);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(process.env.SCREENSHOT_DIR){fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'guide-'+width+'.png')});}
 await page.keyboard.press('Escape');
 assert.equal(await page.locator('#guideDialog').isVisible(),false);
 assert(await page.locator('#openGuide').evaluate(e=>e===document.activeElement));
 assert.deepEqual(await page.evaluate(()=>({seed:document.querySelector('#optimizationSeed').value,faction:document.querySelector('#targetFaction').value})),before);
 await page.evaluate(()=>location.hash='demo');await page.locator('#guideDialog').waitFor();
 await page.locator('#closeGuide').click();await page.waitForFunction(()=>location.hash==='');assert.equal(new URL(page.url()).hash,'');
 await page.goto(base+'#demo');assert(await page.locator('#guideDialog').isVisible());
 await page.keyboard.press('Escape');
 console.log('PASS',width,'download, preservation, keyboard, replay, direct hash, axe');await page.close();
 }}finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
