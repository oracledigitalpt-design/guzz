const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium, webkit, devices } = require('playwright');
const url = process.argv[2] || 'http://127.0.0.1:8777/';
const output = process.env.GUZZ_QA_OUTPUT || '/tmp/guzz-qa';
fs.mkdirSync(output, { recursive: true });

const colors = ['Obsidian Black', 'Ivory Cream', 'Forest Green', 'Stone Grey', 'Burgundy'];
const sizes = ['XS', 'S', 'M', 'L', 'XL'];

async function verify(browser, options, label, allVariants = false) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
  page.on('response', r => { if (r.url().startsWith(url) && r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  const image = async (stage) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({path: `${output}/${label}-${stage}.png`, animations:'disabled'});
  };
  const measure = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  const product = () => page.locator('#product-name').textContent();
  const color = (name) => page.locator('#colors').getByRole('button', {name, exact:true});
  const selectSize = (size) => page.locator('#sizes').getByRole('button', {name:size, exact:true}).click();
  assert.equal((await page.goto(url)).status(), 200);
  await page.waitForFunction(() => document.querySelector('.campaign-picture img').naturalWidth > 0);
  await image('01-capa');
  await page.locator('#enter').click();
  await page.waitForFunction(() => [...document.querySelectorAll('.garment')].every(img => img.complete && img.naturalWidth > 0));
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#liveon-swipe-cue')).visibility === 'hidden');
  await image('02-expositor');
  await measure();
  async function gesture(selector, horizontal, vertical = 0) {
    const target = page.locator(selector);
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height * .45;
    const dx = box.width * horizontal;
    const dy = box.height * vertical;
    if (options.hasTouch && browser.browserType().name() === 'chromium') {
      const client = await page.context().newCDPSession(page);
      await client.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x,y}]});
      for (let step = 1; step <= 8; step++) {
        await client.send('Input.dispatchTouchEvent', {type:'touchMove',touchPoints:[{x:x+dx*step/8,y:y+dy*step/8}]});
      }
      await client.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
      await client.detach();
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x+dx, y+dy, {steps:14});
      await page.mouse.up();
    }
  }

  const railIndex = async () => colors.indexOf(await page.locator('#rail-name').textContent());
  const travel = options.isMobile ? .44 : .18;
  await gesture('#rack', -travel);
  const forward = await railIndex();
  assert(forward > 2);
  assert.equal(await page.locator('#product').isVisible(), false);
  await gesture('#rack', travel);
  const backward = await railIndex();
  assert(backward < forward);
  await gesture('#rack', 0, -.26);
  assert.equal(await railIndex(), backward);
  await page.locator('#rack').focus();
  for (let step = 0; step < 5; step++) await page.keyboard.press('ArrowLeft');
  assert.equal(await railIndex(), 0);
  assert.equal(await page.locator('#prev').isDisabled(), true);
  await page.locator('#next').click();
  assert.equal(await railIndex(), 1);
  await page.locator('#rack').focus();
  for (let step = 0; step < 5; step++) await page.keyboard.press('ArrowRight');
  assert.equal(await railIndex(), 4);
  assert.equal(await page.locator('#next').isDisabled(), true);
  await page.locator('#prev').click();
  assert.equal(await railIndex(), 3);
  await page.locator('#open-product').click();
  assert.equal(await page.locator('#product').isVisible(), true);
  await color('Forest Green').click();
  assert.equal(await product(), 'Forest Green');
  assert.equal(await page.locator('#add').isDisabled(), true);
  await page.waitForFunction(() => document.querySelector('#product-image').naturalWidth > 0);
  await image('03-produto');
  await gesture('#product-visual', -.28);
  assert.match(await page.locator('#product-image').getAttribute('src'), /forest-back/);
  await gesture('#product-visual', .28);
  assert.match(await page.locator('#product-image').getAttribute('src'), /forest-front/);
  await page.locator('#back').click();
  const forest = page.getByRole('button', {name:'Forest Green',exact:true}).filter({visible:true});
  await forest.locator('.garment').click();
  assert.equal(await page.locator('#product').isVisible(), true);

  await page.getByRole('button', {name:'Costas', exact:true}).click();
  assert.match(await page.locator('#product-image').getAttribute('src'), /forest-back/);
  await page.waitForFunction(() => document.querySelector('#product-image').complete);
  await image('04-costas');
  await page.getByRole('button', {name:'Detalhe', exact:true}).click();
  assert.match(await page.locator('#product-image').getAttribute('src'), /forest-macro/);
  await page.waitForFunction(() => document.querySelector('#product-image').complete);
  await image('05-detalhe');
  await page.getByRole('button', {name:'Frente', exact:true}).click();
  await selectSize('M');
  await page.locator('#add').click();
  await page.locator('#add').click();
  await color('Ivory Cream').click();
  assert.equal(await page.locator('#add').isDisabled(), true);
  await selectSize('XS');
  await page.locator('#add').click();
  await page.locator('#bag-button').click();
  assert.equal(await page.locator('#bag-items .bag-row').count(), 2);
  assert.match(await page.locator('#total').textContent(), /267,00/);
  await page.getByRole('button',{name:'Diminuir Forest Green, M'}).click();
  assert.match(await page.locator('#total').textContent(), /178,00/);
  await page.getByRole('button',{name:'Remover Ivory Cream, XS'}).click();
  assert.match(await page.locator('#total').textContent(), /89,00/);
  await image('06-saco');
  await page.locator('#checkout').click();
  await page.locator('.liveon-receipt[open]').waitFor();
  assert.match(await page.locator('.lr-line').textContent(), /1 × .*Forest Green · M/);
  assert.match(await page.locator('.lr-total strong').textContent(), /89,00/);
  await page.locator('.lr-back').focus();
  assert.equal(await page.locator('.lr-back').evaluate(el => getComputedStyle(el).outlineStyle), 'none');
  await image('07-talao');
  await page.locator('.lr-send').click();
  assert.match(await page.locator('.lr-status').textContent(), /Demonstração concluída/);
  await page.locator('.lr-back').click();
  assert.equal(await page.locator('#bag-count').textContent(), '0');
  if (allVariants) {
    for (const name of colors) {
      await color(name).click();
      assert.equal(await product(), name);
      for (const view of ['Frente','Costas','3/4','Detalhe']) {
        await page.locator('#view-switch').getByRole('button', {name:view,exact:true}).click();
        await page.waitForFunction(() => {
          const photo = document.querySelector('#product-image');
          return photo.complete && photo.naturalWidth > 0;
        });
      }
      for (const size of sizes) {
        await selectSize(size);
        await page.locator('#add').click();
      }
    }
    await page.locator('#bag-button').click();
    assert.equal(await page.locator('#bag-items .bag-row').count(),25);
    assert.match(await page.locator('#total').textContent(), /225,00/);
    await page.locator('#checkout').click();
    assert.equal(await page.locator('.lr-line').count(),25);
    await page.locator('.lr-back').click();
    await page.locator('#close').click();
    await page.reload();
    assert.equal(await page.locator('#bag-count').textContent(),'25');
  }
  await measure();
  assert.deepEqual(errors, []);
  console.log(label + ' OK');
  await page.close();
}

(async () => {
  const chrome = await chromium.launch({executablePath:process.env.GUZZ_CHROMIUM || undefined,args:['--no-sandbox']});
  let safari;
  try { safari = await webkit.launch(); } catch (error) { console.log('WebKit unavailable', error.message.slice(0,200)); }
  try {
    const results = await Promise.allSettled([
      verify(chrome,{viewport:{width:1440,height:900}},'desktop',true),
      verify(safari || chrome,devices['iPhone 13'],'iphone'),
      verify(chrome,devices['Pixel 7'],'android')
    ]);
    results.forEach((result) => {if (result.status === 'rejected') { console.error(result.reason); process.exitCode = 1; }});
  } finally {
    await chrome.close();
    if (safari) await safari.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
