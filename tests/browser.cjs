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
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    const noJS = await browser.newPage({javaScriptEnabled:false});
    await noJS.goto(base);
    assert.ok(await noJS.locator('noscript p[lang="fr"]').isVisible());
    assert.ok(await noJS.locator('#startOptimization').isHidden());
    await noJS.close();
    for (const width of [320,375,1440]) for (const failure of [false,true]) {
      const context = await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
      if (width === 375 && !failure) await context.addInitScript(() => localStorage.setItem('warframe-language', 'ja'));
      const mutations = [], errors = [];
      await context.route('**/*', route => {
        const request = route.request(), url = new URL(request.url());
        if (!['GET','HEAD'].includes(request.method())) { mutations.push(request.url()); return route.abort(); }
        if (url.origin === new URL(base).origin) return route.continue();
        if (url.pathname === '/items') return failure ? route.fulfill({status:503,body:'Unavailable'}) : route.fulfill({json:[{name:'Catalogue test item',category:'Warframes',uniqueName:'fixture'}]});
        return route.abort();
      });
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', r => { if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.url()); });
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.styleSheets.length >= 3), true);
      assert.equal(await page.locator('#languageSelect option[value="ja"]').count(), 0);
      await page.waitForFunction(() => document.querySelector('#contentType').options.length === 5);
      await page.waitForFunction(f => document.querySelector('[data-api-state]').dataset.i18n === (f ? 'api_unavailable' : 'api_connected'), failure);
      assert.equal(await page.locator('#targetFaction option').count(),5);
      assert.equal(await page.locator('html').getAttribute('lang'),'en');
      assert.equal(await page.locator('#languageSelect option[value=ja]').count(),0);
      await page.selectOption('#contentType','general');
      await page.selectOption('#targetFaction','corpus');
      await page.selectOption('#languageSelect','fr');
      await page.waitForFunction(() => document.documentElement.lang === 'fr' && document.querySelector('#startOptimization').textContent.includes('démonstration'));
      assert.equal(await page.inputValue('#contentType'),'general');
      assert.equal(await page.inputValue('#targetFaction'),'corpus');
      await page.locator('#startOptimization').click();
      await page.getByRole('button',{name:'Arrêter la démonstration'}).click();
      assert.equal(await page.evaluate(() => window.optimizationManager.isOptimizing),false);
      await page.locator('#startOptimization').click();
      await page.waitForFunction(() => !window.optimizationManager.isOptimizing);
      assert.match(await page.locator('#optimizationResults').innerText(),/Aucune performance/);
      assert.doesNotMatch(await page.locator('#optimizationResults').innerText(),/98.7|2,847,291/);
      const downloadEvent=page.waitForEvent('download');
      await page.locator('#parallelSearch').click();
      const download = await downloadEvent;
      const data = JSON.parse(fs.readFileSync(await download.path(),'utf8'));
      assert.equal(data.calculatedResults,false);
      assert.equal(data.parameters.contentType,'general');
      assert.equal(data.top100Builds,undefined);
      assert.equal(data.parameters.targetFaction, 'corpus');
      await page.selectOption('#contentType','eso');
      const picker = page.waitForEvent('filechooser');
      await page.locator('#importSettings').click();
      await (await picker).setFiles(await download.path());
      await page.waitForFunction(() => document.getElementById('importStatus').textContent.includes('importés'));
      assert.equal(await page.inputValue('#contentType'), 'general');
      assert.equal(await page.inputValue('#optimizationSeed'), data.parameters.seed);
      await page.locator('#settingsFile').setInputFiles({
        name: 'invalid.json', mimeType:'application/json',
        buffer: Buffer.from(JSON.stringify({...data, parameters: {...data.parameters, contentType:'eso',enemyLevel:-1}}))
      });
      await page.waitForFunction(() => document.getElementById('importStatus').textContent.includes('impossible'));
      assert.equal(await page.inputValue('#contentType'),'general');
      assert.equal(await page.inputValue('#enemyLevel'),'150');
      assert.equal(await page.locator('[role="tab"]').count(),3);
      await page.locator('#tab-optimizer').focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.locator('#tab-codex').getAttribute('aria-selected'),'true');
      await page.waitForFunction(() => !!document.getElementById('catalogStatus').textContent);
      if (failure) {
        await page.waitForFunction(() => document.getElementById('catalogStatus').textContent.includes('indisponible'));
      } else {
        await page.locator('#itemsContainer').getByText('Catalogue test item', {exact:true}).first().waitFor({timeout:4000});
        await page.fill('#searchInput','absent-item');
        await page.waitForFunction(() => document.getElementById('catalogStatus').textContent.includes('Aucun'));
        await page.fill('#searchInput','');
      }
      await page.locator('#tab-codex').focus();
      await page.keyboard.press('End');
      assert.equal(await page.locator('#tab-settings').getAttribute('aria-selected'),'true');
      await page.keyboard.press('Home');
      assert.equal(await page.locator('#tab-optimizer').getAttribute('aria-selected'),'true');
      const overflowing = await page.locator('body *').evaluateAll(nodes=>nodes.filter(n=>n.getBoundingClientRect().right>innerWidth+2 && getComputedStyle(n).position!=='absolute').slice(0,8).map(n=>({tag:n.tagName,id:n.id,classes:n.className,width:n.getBoundingClientRect().width})));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+2),'No horizontal overflow '+JSON.stringify(overflowing));
      await page.addScriptTag({content:axe.source});
      const issues=await page.evaluate(async () => (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
      assert.deepEqual(issues,[],'Accessibility');
      for (const id of ['codex', 'settings']) {
        await page.locator('#tab-'+id).click();
        await page.mouse.move(0,0);
        const issues = await page.evaluate(async () => (await axe.run(document, {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n => n.target)]));
        assert.deepEqual(issues, [], id);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+2), id+' overflow');
      }
      await page.locator('#darkTheme').check();
      await page.locator('#tab-optimizer').click();
      const darkIssues = await page.evaluate(async () => (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
      assert.deepEqual(darkIssues,[],'Dark accessibility');
      await page.locator('#tab-settings').click();
      await page.locator('#lightTheme').check();
      await page.locator('#tab-optimizer').click();
      await page.mouse.move(0,0);
      assert.deepEqual(errors,[],'Runtime errors');
      assert.deepEqual(mutations,[],'No submissions');
      await page.locator('.notification').last().waitFor({state:'hidden',timeout:6500});
      if (process.env.SCREENSHOT_DIR && !failure) { fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true}); await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,`frame-demo-${width}.png`),fullPage:true}); }
      console.log(`PASS ${width}px API ${failure?'unavailable':'available'}, French, demo start/stop/end, JSON parameters, keyboard, accessibility, no submissions`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; }).finally(()=>server.close());
