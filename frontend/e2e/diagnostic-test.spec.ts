import { test, expect } from '@playwright/test';

test('场景编辑器快速诊断', async ({ page }) => {
  console.log('=== 开始快速诊断 ===');
  
  // 访问页面（不等待networkidle）
  await page.goto('http://localhost:5176/?test=minimal', { waitUntil: 'domcontentloaded' });
  console.log('✅ 页面已加载');
  
  // 等待Canvas
  await page.waitForSelector('canvas', { timeout: 8000 });
  console.log('✅ Canvas已渲染');
  
  // 截图初始状态
  await page.screenshot({ path: 'test-results/diag-01-initial.png' });
  
  // 点击创建按钮
  const createButton = page.locator('button:has-text("创建"), button:has-text("➕")').first();
  await createButton.click({ timeout: 5000 });
  console.log('✅ 已点击创建按钮');
  
  // 点击Canvas
  const canvas = page.locator('canvas').first();
  const box = await canvas.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  console.log('✅ 已点击Canvas中心');
  
  // 等待并截图
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/diag-02-after-click.png', fullPage: true });
  
  // 检查物体
  const objectItems = await page.locator('[class*="object"]').count();
  console.log(`✅ 物体数量: ${objectItems}`);
  
  // 获取Canvas详细信息
  const canvasInfo = await canvas.evaluate((el: any) => ({
    width: el.width,
    height: el.height,
    classes: el.className
  }));
  console.log('Canvas信息:', canvasInfo);
  
  console.log('=== 诊断完成 ===');
  console.log('请查看截图: test-results/diag-*.png');
});
