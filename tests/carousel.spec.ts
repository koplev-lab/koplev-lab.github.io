/** The home page's rotating news block: one item at a time, advances by itself. */
import { expect, test } from '@playwright/test';

/** Shorten the interval and restart the fill so a test doesn't wait 10 seconds. */
const speedUp = (el: HTMLElement) => {
  el.style.setProperty('--interval', '0.3s');
  const fill = el.querySelector<HTMLElement>('[data-fill]')!;
  fill.style.animation = 'none';
  void fill.offsetWidth;
  fill.style.animation = '';
};

test('news carousel rotates', async ({ page }) => {
  await page.goto('');
  const root = page.locator('[data-carousel]');
  if ((await root.count()) === 0) test.skip(true, 'No featured news');
  const slides = root.locator('[data-slide]');
  if ((await slides.count()) < 2) test.skip(true, 'Only one featured news item');

  await page.mouse.move(0, 0);
  await expect(root.locator('[data-slide].is-active')).toHaveCount(1);
  await expect(slides.nth(0)).toBeVisible();
  await expect(slides.nth(1)).toBeHidden();

  await root.evaluate(speedUp);
  await expect(slides.nth(1)).toBeVisible({ timeout: 3000 });
  await expect(slides.nth(0)).toBeHidden();
});

test('news carousel lists the items under reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(test.info().project.use.baseURL ?? '');
  const slides = page.locator('[data-carousel] [data-slide]');
  if ((await slides.count()) === 0) test.skip(true, 'No featured news');
  for (const slide of await slides.all()) await expect(slide).toBeVisible();
  await context.close();
});

test('news carousel pauses while the pointer is over it', async ({ page }) => {
  await page.goto('');
  const root = page.locator('[data-carousel]');
  if ((await root.count()) === 0) test.skip(true, 'No featured news');
  const slides = root.locator('[data-slide]');
  if ((await slides.count()) < 2) test.skip(true, 'Only one featured news item');

  await root.scrollIntoViewIfNeeded();
  await root.hover();
  await root.evaluate(speedUp);
  await page.waitForTimeout(1000);
  await expect(slides.nth(0)).toBeVisible();

  // Moving away lets it run on.
  await page.mouse.move(0, 0);
  await expect(slides.nth(1)).toBeVisible({ timeout: 3000 });
});

test('news carousel steps with the buttons, then stops rotating', async ({ page }) => {
  await page.goto('');
  const root = page.locator('[data-carousel]');
  if ((await root.count()) === 0) test.skip(true, 'No featured news');
  const slides = root.locator('[data-slide]');
  const n = await slides.count();
  if (n < 2) test.skip(true, 'Only one featured news item');

  const labels = await root
    .locator('[data-step]')
    .evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')));
  const [previous, next] = labels as [string, string];
  await root.getByRole('button', { name: next }).click();
  await expect(slides.nth(1)).toBeVisible();
  await root.getByRole('button', { name: previous }).click();
  await root.getByRole('button', { name: previous }).click();
  await expect(slides.nth(n - 1)).toBeVisible();

  await page.mouse.move(0, 0);
  await root.evaluate(speedUp);
  await page.waitForTimeout(1000);
  await expect(slides.nth(n - 1)).toBeVisible();
});
