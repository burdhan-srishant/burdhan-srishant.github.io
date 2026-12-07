import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.VENDOR_DEMO_URL ?? 'http://localhost:8000/';
const executablePath = process.env.VENDOR_BROWSER_EXECUTABLE || undefined;
const browser = await chromium.launch({ executablePath });
try {
  for (const viewport of [{ width: 1280, height: 800 }, { width: 375, height: 812 }]) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(base) && response.status() >= 400) {
        errors.push(response.status() + ' ' + response.url());
      }
    });
    await page.goto(base, { waitUntil: 'load' });
    const leader = page.locator('#ranking li').first().locator('.vendor-name');
    await leader.waitFor();
    assert.match(await leader.innerText(), /Meridian Labs/);
    assert.equal(await page.locator('#proposals tr').count(), 4);
    assert.equal(await page.locator('#contribution-rows tr').count(), 4);

    // Keyboard input changes the score and clears the active preset.
    const cost = page.getByRole('slider', { name: 'Annual cost' });
    await cost.focus();
    await cost.press('End');
    assert.equal(await cost.inputValue(), '100');
    assert.match(await leader.innerText(), /Alder Systems/);
    assert.equal(await page.locator('[data-preset][aria-pressed=true]').count(), 0);
    await page.getByRole('button', { name: 'Risk first' }).click();
    assert.match(await leader.innerText(), /Northline Cloud/);
    assert.equal(await page.getByRole('button', { name: 'Risk first' }).getAttribute('aria-pressed'), 'true');

    for (const slider of await page.getByRole('slider').all()) await slider.press('Home');
    assert.match(await page.locator('#ranking').innerText(), /at least one priority/i);
    assert.equal(await page.locator('#sensitivity-region').isVisible(), false);
    await page.getByRole('button', { name: 'Reset weights' }).click();
    assert.match(await leader.innerText(), /Meridian Labs/);
    assert.match(await page.locator('#sensitivity-rows').innerText(), /Raise 30 to 34\s+Alder Systems/);

    await page.getByRole('link', { name: 'How scores are calculated' }).click();
    assert.equal(new URL(page.url()).hash, '#methodology');
    assert.equal(await page.locator('#methodology').evaluate(node => node === document.activeElement), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true,
      'the page should not overflow at a width of ' + viewport.width);
    assert.deepEqual(errors, []);
    console.log('Browser checks passed at width ' + viewport.width + '.');
    await page.close();
  }
} finally {
  await browser.close();
}
