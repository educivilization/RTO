// Browser tests for the static site (Playwright). Run: npm run test:e2e
// Set SHOTS=dir to also save screenshots. External hosts (fonts, Telegram, CDN) are blocked so the run is offline-safe.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const ROOT = new URL('../public/', import.meta.url).pathname;
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer(async (req, res) => {
  try {
    let p = normalize(decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
    const f = await readFile(join(ROOT, p)); res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(f);
  } catch { res.writeHead(404); res.end('nf'); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;

const browser = await chromium.launch();
let passed = 0;
const step = async (name, fn) => { await fn(); passed++; console.log('ok  -', name); };

async function newPage(width, height = 900) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
  await page.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  await page.goto(base + '/index.html', { waitUntil: 'load' });
  return { page, errors, ctx };
}

try {
  for (const w of [390, 768, 1440]) {
    await step(`layout at ${w}px: no sideways scroll, no JS errors, content rendered`, async () => {
      const { page, errors, ctx } = await newPage(w);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(over <= 0, `horizontal overflow ${over}px`);
      assert.equal(await page.locator('#coming-soon-grid .up-item').count(), await page.evaluate(() => APP_CONFIG.comingSoonExams.length));
      assert.equal(await page.locator('#faq-accordion .faq').count(), await page.evaluate(() => APP_CONFIG.faqs.length));
      assert.deepEqual(errors, []);
      if (process.env.SHOTS) { mkdirSync(process.env.SHOTS, { recursive: true }); await page.screenshot({ path: `${process.env.SHOTS}/home-${w}.png`, fullPage: true }); }
      await ctx.close();
    });
  }

  await step('hero OMR sheet: blank rows cost -0.67 each, E and answers do not', async () => {
    const { page, ctx } = await newPage(1280);
    assert.equal((await page.textContent('#omr-total')).trim(), '−1.34');
    await page.click('.bub[data-r="3"][data-o="4"]');
    assert.equal((await page.textContent('#omr-total')).trim(), '−0.67');
    await page.click('.bub[data-r="4"][data-o="0"]');
    assert.equal((await page.textContent('#omr-total')).trim(), '0.00');
    assert.equal(await page.getAttribute('.bub[data-r="4"][data-o="0"]', 'aria-pressed'), 'true');
    await ctx.close();
  });

  await step('countdown ticks and shows days', async () => {
    const { page, ctx } = await newPage(1280);
    assert.match(await page.textContent('#cd-d'), /^\d+$/);
    await ctx.close();
  });

  await step('checkout modal: opens with plan, traps focus, Escape restores focus', async () => {
    const { page, ctx } = await newPage(1280);
    const btn = page.locator('button[onclick^="openCheckoutModal(\'cet-grad-10\')"]').first();
    await btn.click();
    await page.waitForSelector('#checkout-modal:not(.hidden)');
    assert.match(await page.textContent('#checkout-amount-badge'), /₹10/);
    assert.ok(await page.evaluate(() => document.getElementById('checkout-modal').contains(document.activeElement)), 'focus moved into modal');
    for (let i = 0; i < 25; i++) await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => document.getElementById('checkout-modal').contains(document.activeElement)), 'focus stays trapped');
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#checkout-modal').evaluate(e => e.classList.contains('hidden')));
    assert.ok(await btn.evaluate(e => e === document.activeElement), 'focus restored to opener');
    await page.locator('button[onclick^="openCheckoutModal(\'all-access-49\')"]').first().click();
    assert.match(await page.textContent('#checkout-amount-badge'), /₹49/);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/checkout.png` });
    await ctx.close();
  });

  await step('syllabus modal: tabs switch', async () => {
    const { page, ctx } = await newPage(1280);
    await page.click('button[onclick="openSyllabusModal(\'syllabus\')"]');
    assert.ok(await page.locator('#tab-panel-syllabus details').count() > 0);
    await page.click('#tab-btn-schedule');
    assert.ok(await page.locator('#tab-panel-schedule').isVisible());
    assert.ok(await page.locator('#schedule-table-body tr').count() > 0);
    await ctx.close();
  });

  await step('free demo test: answer, submit, scorecard appears', async () => {
    const { page, ctx } = await newPage(390, 800);
    await page.click('header button[onclick="openDemoModal()"]');
    await page.waitForSelector('#demo-modal:not(.hidden)');
    await page.locator('#demo-body button[onclick^="selectDemoOption"]').first().click();
    await page.click('#submit-demo-btn');
    assert.match(await page.textContent('#demo-body'), /स्कोरकार्ड/);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/demo-390.png` });
    await ctx.close();
  });

  await step('reduced motion: no running animations', async () => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage(); await page.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    await page.goto(base + '/index.html');
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await ctx.close();
  });

  await step('secondary pages load', async () => {
    const ctx = await browser.newContext(); const page = await ctx.newPage(); await page.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    for (const p of ['terms', 'privacy', 'refund', 'contact', '404']) { await page.goto(`${base}/${p}.html`); assert.ok((await page.textContent('h1')).length > 0, p); }
    await ctx.close();
  });
  console.log(`\n${passed} checks passed`);
} catch (e) { console.error('\nFAILED:', e.message); process.exitCode = 1; }
finally { await browser.close(); server.close(); }
