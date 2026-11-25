import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { makeTestArchive } from './test-archive.mjs';

// 可使用本机 Playwright 安装；不向生产应用引入浏览器自动化依赖。
const require = createRequire(process.env.PLAYWRIGHT_MODULE_PATH || import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const errors = [];
const checks = [];
const unexpectedWarnings = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('console', message => { if (message.type() === 'warning' && message.text().includes('[Vue warn]')) unexpectedWarnings.push(message.text()); });
await mkdir('artifacts', { recursive: true });
async function waitReady() {
  await page.waitForFunction(() => document.querySelector('.status-indicator')?.dataset.phase === 'ready', null, { timeout: 45000 });
  await page.locator('.source-form .q-spinner').waitFor({ state: 'hidden' });
}
async function select(selector, label) {
  await page.locator(selector).click();
  await page.getByRole('option', { name: label, exact: true }).click();
}
try {
  await page.goto(process.env.PREVIEW_URL || 'http://localhost:9000/', { waitUntil: 'domcontentloaded' });
  await page.locator('.workspace-toolbar').waitFor({ timeout: 30000 });
  await waitReady(); checks.push('默认在线底图与中文标注');
  assert.equal(await page.locator('canvas.maplibregl-canvas').count(), 1);
  assert.match(await page.locator('.maplibregl-ctrl-attrib').innerText(), /OpenStreetMap/);
  await page.screenshot({ path: 'artifacts/desktop.png' });

  await page.getByRole('button', { name: '打开诊断与设置' }).click();
  await page.getByRole('tab', { name: '样式 JSON' }).click();
  const initialStyle = await page.locator('.style-json').innerText();
  assert.equal(JSON.parse(initialStyle).version, 8);
  for (const theme of ['深色', '纯白', '灰度', '纯黑', '浅色']) {
    await select('.theme-select', theme); await waitReady();
    if (theme === '深色') await page.screenshot({ path: 'artifacts/dark.png' });
    assert.ok(JSON.parse(await page.locator('.style-json').innerText()).layers.length > 50);
  }
  checks.push('五种 Protomaps 风格与 JSON');
  await select('.language-select', 'English'); await waitReady();
  assert.notEqual(await page.locator('.style-json').innerText(), initialStyle);
  await select('.language-select', '简体中文'); await waitReady(); checks.push('中文 / 英文语言切换');
  await page.getByRole('tab', { name: '渲染设置' }).click();
  await page.getByText('显示瓦片边界', { exact: true }).click();
  await page.getByText('显示标注碰撞框', { exact: true }).click();
  await page.getByRole('button', { name: '关闭诊断面板' }).click();
  checks.push('独立诊断 Widget 加载、卸载与调试开关');

  const coordinateInput = page.getByRole('textbox', { name: '定位坐标，经度在前纬度在后' });
  await coordinateInput.fill('181, 91'); await page.getByRole('button', { name: '定位到坐标' }).click();
  assert.match(await page.locator('.coordinate-error').innerText(), /有效经纬度/);
  await coordinateInput.fill('116.391, 39.907'); await page.getByRole('button', { name: '定位到坐标' }).click();
  await page.locator('.maplibregl-marker').waitFor();
  await page.getByRole('button', { name: '初始视角' }).click(); checks.push('非法坐标反馈与有效坐标定位');
  await page.getByRole('button', { name: '切换平面 / 地球' }).click();
  await page.getByRole('button', { name: '切换平面 / 地球' }).click();
  await page.getByRole('button', { name: '放大', exact: true }).click();
  await page.getByRole('button', { name: '缩小', exact: true }).click();
  checks.push('地图导航与投影切换');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'artifacts/mobile.png' });
  const overflow = await page.locator('.workspace-toolbar').evaluate(element => Array.from(element.querySelectorAll('input,button,.q-select')).some(child => child.getBoundingClientRect().right > innerWidth + 1));
  assert.equal(overflow, false, '移动端工具栏不得超出屏幕');
  await page.getByRole('button', { name: '打开诊断与设置' }).click();
  const panelBounds = await page.locator('.inspector-panel').boundingBox();
  assert.ok(panelBounds.x >= 0 && panelBounds.x + panelBounds.width <= 390);
  await page.screenshot({ path: 'artifacts/mobile-inspector.png' });
  await page.getByRole('button', { name: '关闭诊断面板' }).click();
  await page.setViewportSize({ width: 1440, height: 900 }); checks.push('390px 手机布局与诊断面板');

  const sourceInput = page.getByRole('textbox', { name: 'PMTiles 在线地址' });
  await sourceInput.fill('http://localhost:9000/missing.pmtiles');
  await page.getByRole('button', { name: '加载', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.status-indicator')?.dataset.phase === 'error');
  assert.ok(await page.locator('.map-notice').isVisible());
  checks.push('无效数据源错误提示与保留既有底图');

  await page.locator('input[type=file]').setInputFiles({ name: 'local.pmtiles', mimeType: 'application/octet-stream', buffer: makeTestArchive('档案甲') });
  await waitReady();
  assert.match(await page.locator('.status-source').innerText(), /local.pmtiles/);
  const transfer = await page.evaluateHandle(bytes => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array(bytes)], 'local.pmtiles'));
    return data;
  }, Array.from(makeTestArchive('档案乙')));
  await page.dispatchEvent('body', 'dragenter', { dataTransfer: transfer });
  await page.locator('.drop-overlay').waitFor();
  await page.dispatchEvent('body', 'drop', { dataTransfer: transfer });
  await waitReady();
  await page.getByRole('button', { name: '打开诊断与设置' }).click();
  await page.getByRole('tab', { name: '数据概览' }).click();
  assert.match(await page.locator('.json-view').innerText(), /档案乙/);
  await page.getByRole('button', { name: '关闭诊断面板' }).click();
  checks.push('本地文件选择、拖放、同名文件更换与错误恢复');
  assert.equal(unexpectedWarnings.length, 0, '不应有 Vue 运行时警告');
  assert.equal(errors.filter(error => !error.includes('404') && !error.includes('Failed to load resource')).length, 0);
  const summary = { checks, errors: errors.slice(0, 20), warnings: unexpectedWarnings, canvas: await page.locator('canvas.maplibregl-canvas').count() };
  await writeFile('artifacts/browser-check.json', JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
} catch (error) {
  await page.screenshot({ path: 'artifacts/failure.png' });
  console.log(JSON.stringify({ checks, text: await page.locator('body').innerText(), errors }, null, 2));
  throw error;
} finally { await browser.close(); }
