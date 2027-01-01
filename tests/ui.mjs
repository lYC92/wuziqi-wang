import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { lessons } from '../src/lessons.js';
import { name } from '../src/board.js';
const html = process.argv[2]
  ? execFileSync('unzip', ['-p', process.argv[2], 'assets/index.html'], { maxBuffer: 5e6 })
  : readFileSync('dist/index.html');
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
});
const page = await browser.newPage({
  viewport: { width: 1280, height: 720 },
  offline: true,
  reducedMotion: 'reduce',
});
const errors = [];
page.setDefaultTimeout(5500);
page.on('pageerror', (e) => errors.push(String(e)));
await page.route('**/*', (route) => {
  if (route.request().url() === 'https://wuziqi-wang.invalid/')
    return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
  errors.push(route.request().url());
  return route.abort();
});
const btn = (name) => page.getByRole('button', { name, exact: true });
const click = async (name) => btn(name).click();
const text = async (s) => page.getByText(s, { exact: false }).first().waitFor();
const shot = async (tag) => {
  if (process.env.WW_SHOTS)
    await page.screenshot({ path: process.env.WW_SHOTS + '/' + tag + '.png', fullPage: true });
};
const count = async (n) => {
  await page.waitForFunction((n) => document.querySelectorAll('.points .stone').length === n, n);
};
const size = async (width, height) => {
  await page.setViewportSize({ width, height });
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    width + ' overflow',
  );
};
try {
  await page.goto('https://wuziqi-wang.invalid/');
  await count(12);
  for (const [w, h] of [
    [320, 640],
    [360, 740],
    [390, 844],
    [430, 932],
    [640, 360],
    [667, 375],
    [740, 360],
    [844, 390],
    [768, 1024],
    [820, 800],
    [1024, 768],
    [1280, 720],
    [1440, 900],
  ]) {
    await size(w, h);
    await shot(w + 'x' + h);
    const rect = await page.locator('.board').boundingBox();
    assert.ok(Math.abs(rect.width - rect.height) < 1);
    assert.ok(rect.x >= 0 && rect.y + rect.height < h);
    assert.ok(await page.locator('.portrait').evaluate((p) => p.offsetHeight > 35));
  }
  await click('提示落点');
  await text('推荐 G8');
  assert.ok(await btn('G8').locator('.marker').isVisible());
  await click('推演几步');
  await text('推荐 G8');
  await click('下一手');
  await count(13);
  await click('跳到最后');
  await count(17);
  await shot('analysis');
  await click('回到起点');
  await click('A1');
  await text('实战落子 A1');
  await click('推荐 G8');
  await click('实战落子 G8');
  await count(14);
  await btn('I8 白棋').waitFor();
  await click('悔棋');
  await count(12);
  await click('G8');
  await count(14);
  await click('G10');
  await count(16);
  await click((await btn('G6').count()) ? 'G6' : 'G11');
  await text('你赢了');
  await count(17);
  await shot('victory');
  await click('复盘本局');
  await click('上一手');
  await click('比较下一手');
  await text('返回复盘');
  await click('返回复盘');
  await count(16);
  await click('从这里执黑续弈');
  await count(16);
  await page.reload();
  await count(16);
  await text('轮到你落子');
  console.log('PASS responsive layout, hints, branch comparison, undo, win, replay and resume');
  await click('新对局');
  await click('执白后手');
  await page.locator('dialog').getByText('中级', { exact: true }).click();
  await click('从空棋盘开始');
  await count(1);
  await btn('H8 黑棋').waitFor();
  assert.ok(await btn('悔棋').isDisabled());
  await click('设置');
  await page.getByRole('switch', { name: '点两次确认落子' }).click();
  await click('关闭');
  await click('I8');
  await count(1);
  await text('已选 I8');
  await click('I8');
  await count(3);
  await click('高级');
  await click('J7');
  await click('J7');
  await count(5);
  await click('关闭音效');
  await click('开启音效');
  await click('新对局');
  await click('执黑先手');
  await click('从空棋盘开始');
  await count(0);
  await click('H8');
  await click('H8');
  await click('悔棋');
  await count(0);
  await page.waitForTimeout(1400);
  await count(0);
  console.log('PASS white opening, two-tap option, AI levels and worker cancellation');
  await size(390, 844);
  await click('战术课堂');
  await shot('school');
  await click('规则速查');
  await click('知道了');
  await click('基础棋形');
  await page.getByText('连成五子', { exact: false }).click();
  await click('A1');
  await text('再想想');
  await click('提示落点');
  await click('K8');
  await text('答对了');
  for (const lesson of lessons.slice(1)) {
    await click('下一题');
    await text(lesson.title);
    await click(name(lesson.answers[0]));
    await text('答对了');
  }
  await click('完成练习');
  await text('已掌握 12 / 12');
  await page.getByText('反击与双活三', { exact: false }).first().click();
  await count(18);
  await click('下一手');
  await count(19);
  await shot('classic');
  await click('比较下一手');
  await text('返回复盘');
  await shot('variation');
  await click('返回复盘');
  await count(19);
  await click('返回');
  await text('战术课堂');
  await page.reload();
  await click('战术课堂');
  await click('基础棋形');
  await text('已掌握 12 / 12');
  await click('对局复盘');
  await page.locator('.record').first().click();
  await click('回到起点');
  await count(0);
  await click('跳到最后');
  // Start an exercise as a game, deliberately pass up a one-move win.
  await click('战术课堂');
  await page.getByText('连成五子').first().click();
  await click('从题面开始对弈');
  await click('A1');
  await click('A1');
  await count(10);
  await click('对局复盘');
  await page.locator('.record').first().click();
  await page.getByText('回看关键手').click();
  await count(8);
  await text('当时 K8 就能直接连五');
  await click('比较下一手');
  await text('实战 A1');
  await text('推荐 K8');
  await shot('compare');
  await page.evaluate(() => {
    localStorage.setItem('wang-match', '{}');
    localStorage.setItem('wang-history', '[false]');
  });
  await page.reload();
  await count(12);
  console.log('PASS 12 exercises, mistaken moves, archives, CodeCup games and persistence');
  const course = (title) => page.locator('.course').getByText(title, { exact: true }).click();
  const play = async (...line) => {
    for (const move of line) await click(move);
  };
  await page.locator('.learn-tip').click();
  await text('四三连攻');
  await count(12);
  await play('G8', 'G6');
  await count(16);
  await click((await btn('G10').count()) ? 'G10' : 'G5');
  await text('独立通关');
  await click('返回');
  await count(12);
  await click('战术课堂');
  await course('绝境反冲');
  await click('A1');
  await text('漏掉 J8');
  await click('给个思路');
  await click('标出落点');
  assert.ok(await btn('J8').locator('.marker').isVisible());
  await play('J8', 'I9');
  await count(17);
  await shot('counter');
  await play('I8', 'I5');
  await text('完成这条变化');
  await click('换种应法');
  await count(13);
  await play('J8', 'I9', 'H10', 'L6');
  await text('独立通关');
  await click('返回');
  await course('十三手攻防');
  await play('K9', 'K7', 'L11', 'M7', 'L8', 'J10', 'N6');
  await count(31);
  await text('独立通关');
  await click('返回');
  await click('经典开局');
  await shot('openschool');
  await course('花月');
  await click('看示范');
  await click('下一手');
  await count(3);
  await click('跳到最后');
  await count(7);
  await click('回到练习');
  await count(2);
  await click('G9');
  await text('也是花月');
  await count(4);
  await play('G7', 'G10');
  await text('完成这条变化');
  await click('换种应法');
  await play('I9', 'I8', 'I10');
  await text('独立通关');
  await click('从这里续弈');
  assert.equal(await btn('我执黑').getAttribute('aria-pressed'), 'true');
  await click('我执白');
  assert.equal(await btn('我执白').getAttribute('aria-pressed'), 'true');
  await click('我执黑');
  await click('开始续弈');
  await count(8);
  await page.reload();
  await count(8);
  await click('战术课堂');
  await text('已完成 6 / 22');
  await click('经典开局');
  await text('完成 2/2');
  console.log(
    'PASS in-game drill, alternate win, both counterattacks, championship, mirror, demo, continuation and progress',
  );
  assert.deepEqual(errors, []);
} catch (e) {
  console.log(errors, await page.locator('body').innerText());
  await shot('error');
  throw e;
} finally {
  await browser.close();
}
