import assert from 'node:assert/strict';

// Use Chromium's native touch input path, including pointer capture and scroll arbitration.
export async function verifyChildTouch(browser, base) {
  for (const [width, height] of [
    [375, 812],
    [768, 1024],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    });
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const session = await context.newCDPSession(page);
      const touch = (type, points) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: points.map(([x, y, id = 1]) => ({ x, y, id, radiusX: 5, radiusY: 5 })),
        });
      const centerView = (selector) =>
        page
          .locator(selector)
          .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      async function open(hash, selector) {
        await page.goto(base + '#' + hash);
        await page.locator(selector).first().waitFor();
        await centerView(selector);
      }
      async function drag(x, y, dx, dy, end = 'touchEnd') {
        await touch('touchStart', [[x, y]]);
        for (let i = 1; i <= 6; i++) {
          await touch('touchMove', [[x + (dx * i) / 6, y + (dy * i) / 6]]);
          await page.waitForTimeout(16);
        }
        await touch(end, []);
      }
      await open('puzzle', '.puzzle-board');
      const piece = page.locator('[data-piece="0"] polygon');
      const position = () => piece.getAttribute('points');
      const center = () =>
        piece.evaluate((el) => {
          const points = Array.from(el.points);
          const center = new DOMPoint(
            points.reduce((sum, p) => sum + p.x, 0) / points.length,
            points.reduce((sum, p) => sum + p.y, 0) / points.length
          ).matrixTransform(el.getScreenCTM());
          return [center.x, center.y];
        });
      const start = await position();
      const box = await page.locator('.puzzle-board').boundingBox();
      const scroll = await page.evaluate(() => scrollY);
      await drag(box.x + box.width * 0.05, box.y + box.height * 0.6, 0, -105);
      await page.waitForFunction((y) => scrollY > y + 10, scroll);
      assert.equal(await position(), start, 'Scrolling the empty paper must leave the piece in place');
      await centerView('.puzzle-board');
      let [px, py] = await center();
      await drag(px, py, 28, -40, 'touchCancel');
      assert.equal(await position(), start, 'Cancelling a piece drag restores its starting position');
      [px, py] = await center();
      await drag(px, py, 34, -38);
      assert.notEqual(await position(), start, 'Releasing a piece commits its new position');

      await open('space-lab', '.space-main');
      const scene = await page.locator('.space-main').boundingBox();
      const x = scene.x + scene.width * 0.38,
        y = scene.y + scene.height * 0.5;
      const yaw = page.locator('[data-slider=yaw]');
      const initialYaw = await yaw.inputValue();
      await touch('touchStart', [[x, y, 1]]);
      await touch('touchMove', [[x + 8, y, 1]]);
      const firstYaw = await yaw.inputValue();
      assert.notEqual(firstYaw, initialYaw);
      await touch('touchStart', [
        [x + 8, y, 1],
        [x + 60, y + 15, 2],
      ]);
      await touch('touchMove', [
        [x + 8, y, 1],
        [x + 90, y + 15, 2],
      ]);
      assert.equal(await yaw.inputValue(), firstYaw, 'A second finger must not hijack the rotation');
      await touch('touchCancel', []);

      await open('task/hirosa-kotori', '.hg-picture');
      const slot = page.locator('.hg-slot').first();
      await slot.tap();
      assert.equal(await slot.getAttribute('aria-pressed'), 'true');
      const picture = await page.locator('.hg-picture').boundingBox();
      await page.touchscreen.tap(picture.x + 2, picture.y + 2);
      assert.equal(await slot.getAttribute('aria-pressed'), 'true', 'A missed placement can be retried');
      await page.keyboard.press('Escape');
      assert.equal(
        await slot.getAttribute('aria-pressed'),
        'false',
        'The selection can still be cancelled'
      );
      await open('task/hs2-unit-circle', '[data-lab] summary');
      await page.locator('[data-lab] summary').tap();
      const graph = page.locator('.sen-lab-diagram svg');
      await graph.waitFor();
      await centerView('.sen-lab-diagram svg');
      const dot = await graph.locator('[data-handle] .sen-mark').first().boundingBox();
      const angle = page.locator('.sen-lab [data-key="angle"]');
      const initialAngle = await angle.inputValue();
      await graph.evaluate(el => {
        el.addEventListener('pointerup', () => el.dataset.released = 'yes', {once:true});
      });
      await drag(dot.x + dot.width / 2 + 21, dot.y + dot.height / 2, -35, -38);
      assert.notEqual(await angle.inputValue(), initialAngle, 'A finger can grasp the edge of the point');
      assert.equal(await graph.getAttribute('data-released'), 'yes', 'The drag lasts until the finger lifts');
      const paper = await graph.boundingBox();
      const scrollY = await page.evaluate(() => window.scrollY);
      await drag(paper.x + 30, paper.y + 110, 0, -65);
      await page.waitForFunction(y => window.scrollY > y + 15, scrollY);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }
}
