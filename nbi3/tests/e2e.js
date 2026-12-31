// Drives the real app in a browser. Needs Playwright. Run: node nbi3/tests/e2e.js [folder for screenshots]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const APP = path.join(__dirname, '../app'), OUT = process.argv[2];
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  const f = path.join(APP, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(APP) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r);
});
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const errors = [];
async function visit(browser, base, opts = {}) {
  const c = await browser.newContext({ ...PHONE, locale: 'fr-DZ', ...opts }), p = await c.newPage();
  p.setDefaultTimeout(5000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await p.goto(base); await p.waitForSelector('#view > *');
  p.shot = async (n) => { if (OUT) { await p.waitForTimeout(350); await p.screenshot({ path: path.join(OUT, n + '.png') }); } };
  return p;
}
const text = (p, s) => p.locator(s).innerText().then((x) => x.replace(/[\u202F\u00A0]/g, ' '));
async function openShop(p) {
  await p.click('#view [data-do=open-new]'); await p.click('#sheet footer .btn');
  assert.equal(await p.locator('#sheet .err').count(), 3, 'empty shop form shows three errors');
  await p.fill('#c-name', 'Chez Test'); await p.fill('#c-phone', '+213 500 00 00 05'); await p.selectOption('#c-wilaya', '31'); await p.click('#sheet footer .btn');
}

const tests = {
  async 'a new seller opens a shop, adds a photographed product and gets a poster'(b, base) {
    const p = await visit(b, base); await openShop(p);
    await p.setInputFiles('#g-photo', path.join(APP, 'icons/icon-512.png')); await p.waitForSelector('#sheet .photo img');
    await p.fill('#g-name', 'Bougie <b>parfumée</b>'); await p.fill('#g-price', '1200'); await p.fill('#g-cost', '1500');
    assert.match(await text(p, '#g-gain'), /perdez.*300 DA/s);
    await p.fill('#g-cost', '700'); assert.match(await text(p, '#g-gain'), /gagnez.*500 DA/s);
    await p.fill('#g-stock', '3'); await p.click('#sheet footer .btn'); await p.waitForSelector('#a-canvas'); await p.waitForTimeout(400); await p.shot('poster-photo');
    assert.ok(await p.evaluate(() => { const d = document.getElementById('a-canvas').getContext('2d').getImageData(0, 0, 1080, 1350).data; return new Set(d.filter((_, i) => i % 4001 === 0)).size > 5; }), 'poster is drawn');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#sheet footer .btn')]); assert.equal(dl.suggestedFilename(), 'nbi3-poster.png');
    await p.click('[data-do=close-all]'); assert.equal(await p.locator('.card b b').count(), 0, 'names are text, not markup');
    await p.reload(); await p.click('#tabs [data-v=products]'); assert.match(await text(p, '.card'), /Bougie <b>parfumée<\/b>.*1 200 DA.*Reste 3/s);
  },
  async 'a customer orders from the shop link and the seller imports the message'(b, base) {
    const p = await visit(b, base); await p.click('[data-do=sample]'); await p.click('[data-do=open-link]'); await p.shot('link');
    const url = await p.locator('#l-url').innerText();
    const k = await visit(b, url, { locale: 'ar-DZ' }); await k.shot('store');
    assert.equal(await k.locator('[data-do=store-exit]').count(), 0, 'a customer cannot enter the seller side');
    await k.click('.card >> nth=0 >> .btn'); await k.click('.card >> nth=0 >> [data-n="1"]'); await k.click('[data-form=store] > .btn');
    assert.equal(await k.locator('.err').count(), 3);
    await k.fill('#k-name', 'مريم'); await k.fill('#k-phone', '0500000042'); await k.selectOption('#k-wilaya', '6'); await k.fill('#k-address', 'Akbou'); await k.click('[data-do=ship][data-v=desk]'); await k.shot('store-form');
    await k.click('[data-form=store] > .btn'); const msg = await k.locator('#z-text').inputValue(); await k.shot('store-sent');
    assert.match(await k.locator('#sheet footer a').getAttribute('href'), /^https:\/\/wa\.me\/213500000001\?text=/);
    await p.click('[data-do=close-all]'); await p.click('[data-do=open-paste]'); await p.fill('#p-text', msg); await p.click('#sheet footer .btn');
    assert.equal(await p.inputValue('#o-name'), 'مريم'); assert.equal(await p.inputValue('#o-wilaya'), '6'); assert.equal(await p.inputValue('#o-fee'), '400');
    await p.click('#sheet footer .btn'); assert.match(await text(p, '#sheet'), /Le client paie\s*4 000 DA\s*Votre bénéfice\s*1 500 DA/);
  },
  async 'an ordinary chat message fills in the order'(b, base) {
    const p = await visit(b, base); await p.click('[data-do=sample]'); await p.click('[data-do=open-paste]'); await p.click('[data-do=try-paste]'); await p.shot('paste'); await p.click('#sheet footer .btn');
    assert.equal((await p.inputValue('#o-phone')).replace(/\s/g, ''), '0500000021'); assert.equal(await p.inputValue('#o-wilaya'), '31'); await p.shot('order-form');
    await p.click('#sheet footer .btn'); assert.equal(await p.locator('#sheet .err').count(), 2, 'name and product still needed');
  },
  async 'an order moves to paid, earns money, and undo takes it back'(b, base) {
    const p = await visit(b, base); await p.click('[data-do=sample]'); const before = await text(p, '.cash .big');
    await p.click('#tabs [data-v=orders]'); await p.click('.ord >> nth=0');
    await p.click('#sheet [data-do=msg][data-v=confirm]'); await p.shot('message'); assert.match(await p.inputValue('#x-text'), /Amina.*Oran.*4 200 DA/s);
    await p.click('[data-do=msg-lang][data-v=ar]'); assert.match(await p.inputValue('#x-text'), /وهران/); await p.click('#sheet header [data-do=close]');
    for (let i = 0; i < 3; i++) await p.click('#sheet footer [data-do=next]');
    await p.click('[data-do=close-all]'); await p.click('#tabs [data-v=home]'); assert.notEqual(await text(p, '.cash .big'), before);
    assert.equal(await text(p, '.cash .big'), '17 850 DA'); await p.click('[data-do=undo]'); assert.equal(await text(p, '.cash .big'), before);
  },
  async 'a returned parcel costs money and the number is flagged next time'(b, base) {
    const p = await visit(b, base); await p.click('[data-do=sample]'); await p.click('#tabs [data-v=orders]'); await p.click('.ord:has(.pill.shipped) >> nth=0');
    await p.click('[data-do=open-return]'); await p.fill('#b-cost', '450'); await p.click('#sheet footer .btn'); assert.match(await text(p, '#sheet'), /Perte du retour\s*−450 DA/);
    await p.click('[data-do=close-all]'); await p.click('.ord:has-text("Karim") >> nth=0'); assert.match(await text(p, '#sheet .warn'), /déjà retourné : 1/); await p.shot('warning');
  },
  async 'someone with no stock sells a supplier product and passes the order on'(b, base) {
    const p = await visit(b, base); await p.click('[data-do=sample]'); await p.click('#tabs [data-v=products]'); await p.click('#view [data-do=open-resell]'); await p.shot('resell');
    await p.fill('#r-code', 'nonsense'); await p.click('#sheet footer .btn'); assert.equal(await p.locator('#sheet .err').count(), 1);
    await p.click('[data-do=try-resell]'); await p.fill('#r-m0', '300'); assert.match(await text(p, '#r-s0'), /350 DA.*650 DA/); await p.shot('resell-list'); await p.click('#sheet footer .btn');
    assert.match(await text(p, '.grid'), /Savon naturel\s*650 DA/); await p.click('#tabs [data-v=orders]'); await p.click('.top [data-do=new-order]');
    await p.fill('#o-name', 'Test'); await p.fill('#o-phone', '0500000077'); await p.selectOption('#o-wilaya', '16'); await p.click('.pick:has-text("Savon") [data-n="1"]'); await p.click('#sheet footer .btn');
    await p.click('[data-v=supplier]'); assert.match(await p.locator('#sheet footer a').getAttribute('href'), /wa\.me\/213500000009/); assert.match(await p.inputValue('#x-text'), /Savon naturel × 1.*0500000077/s);
  },
  async 'a backup restores the shop, and a wrong file is refused'(b, base) {
    const p = await visit(b, base); await p.click('[data-do=sample]'); await p.click('#tabs [data-v=settings]');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-do=export]')]), f = await dl.path();
    await p.click('[data-do=open-wipe]'); await p.click('[data-do=wipe]'); await openShop(p); await p.click('[data-do=close-all]'); await p.click('#tabs [data-v=settings]');
    await p.setInputFiles('#c-file', path.join(APP, 'manifest.json')); await p.waitForSelector('#toast:has-text("pas une sauvegarde")');
    await p.setInputFiles('#c-file', f); await p.waitForSelector('.top h1:has-text("Dar Lina")'); assert.equal(await text(p, '.cash .big'), '16 350 DA');
  },
  async 'the app opens with no internet after the first visit'(b, base) {
    const p = await visit(b, base); await p.click('[data-do=sample]'); await p.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise((r) => setTimeout(r, 300))));
    await p.context().setOffline(true); await p.reload(); await p.waitForSelector('.cash .big'); assert.equal(await text(p, '.cash .big'), '16 350 DA');
  },
  async 'no page scrolls sideways or cuts words on a small phone, in any language'(b, base) {
    for (const l of ['ar', 'fr', 'en']) {
      const p = await visit(b, base, { locale: l, viewport: { width: 340, height: 640 } }); await p.click('[data-do=sample]');
      for (const r of ['home', 'orders', 'products', 'money', 'settings']) {
        await p.click(`#tabs [data-v=${r}]`);
        const bad = await p.evaluate(() => { const v = document.getElementById('view'), o = []; if (v.scrollWidth > v.clientWidth + 1) o.push('page ' + v.scrollWidth); document.querySelectorAll('button,h1,h2,h3,b,.pill').forEach((e) => { if (e.offsetParent && !e.closest('.chips') && !e.classList.contains('sr') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') o.push(e.textContent.slice(0, 30)); }); return o; });
        assert.deepEqual(bad, [], `${l} ${r}: ${bad}`);
      }
      await p.shot('small-' + l);
    }
  },
  async 'the keyboard stays inside an open sheet and Escape closes it'(b, base) {
    const p = await visit(b, base, { viewport: { width: 1200, height: 800 }, isMobile: false }); await p.click('#view [data-do=sample]'); await p.click('#tabs [data-v=orders]'); await p.focus('.ord'); await p.keyboard.press('Enter');
    for (let i = 0; i < 14; i++) { await p.keyboard.press('Tab'); assert.ok(await p.evaluate(() => document.getElementById('sheet').contains(document.activeElement))); }
    await p.keyboard.press('Escape'); assert.equal(await p.locator('#sheet').isVisible(), false);
  }
};
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`, b = await chromium.launch(); let failed = 0;
  await Promise.all(Object.entries(tests).map(async ([n, f]) => { try { await f(b, base); console.log('ok    ' + n); } catch (e) { failed++; console.log('FAIL  ' + n + '\n      ' + String(e.message).split('\n').slice(0, 14).join('\n      ')); } }));
  await b.close(); server.close(); if (errors.length) { failed++; console.log('page errors:', [...new Set(errors)]); }
  console.log(failed ? failed + ' failed' : 'all ' + Object.keys(tests).length + ' passed'); process.exit(failed ? 1 : 0);
});
