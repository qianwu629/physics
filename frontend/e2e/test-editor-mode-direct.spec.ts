import { test, expect } from '@playwright/test';

test('直接测试主页编辑模式', async ({ page }) => {
  console.log('=== 测试主页编辑模式 ===');
  
  // 访问主页（不使用URL参数）
  await page.goto('http://localhost:5176', { waitUntil: 'domcontentloaded' });
  console.log('✅ 主页已加载');
  
  // 等待页面渲染
  await page.waitForTimeout(2000);
  
  // 截图初始状态
  await page.screenshot({ path: 'test-results/home-01-initial.png' });
  console.log('📸 截图: home-01-initial.png');
  
  // 查找"编辑"按钮
  const editorButton = page.locator('button:has-text("编辑")').first();
  await expect(editorButton).toBeVisible({ timeout: 10000 });
  console.log('✅ 找到"编辑"按钮');
  
  // 点击"编辑"按钮
  await editorButton.click();
  console.log('🖱️ 已点击"编辑"按钮');
  
  // 等待场景编辑器加载
  await page.waitForTimeout(2000);
  
  // 截图编辑模式状态
  await page.screenshot({ path: 'test-results/home-02-editor-mode.png', fullPage: true });
  console.log('📸 截图: home-02-editor-mode.png');
  
  // 验证场景编辑器元素
  const canvas = page.locator('canvas').first();
  await expect(canvas).toBeVisible({ timeout: 5000 });
  console.log('✅ Canvas已渲染');
  
  // 查找创建按钮
  const createButton = page.locator('button:has-text("创建"), button:has-text("➕")').first();
  await expect(createButton).toBeVisible({ timeout: 5000 });
  console.log('✅ 创建按钮可见');
  
  // 点击创建按钮
  await createButton.click();
  console.log('🖱️ 已点击创建按钮');
  await page.waitForTimeout(500);
  
  // 点击Canvas中心
  const box = await canvas.boundingBox();
  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  await page.mouse.click(centerX, centerY);
  console.log(`🖱️ 已点击Canvas: (${centerX}, ${centerY})`);
  
  // 等待物体创建
  await page.waitForTimeout(2000);
  
  // 截图最终状态
  await page.screenshot({ path: 'test-results/home-03-after-create.png', fullPage: true });
  console.log('📸 截图: home-03-after-create.png');
  
  // 检查物体列表
  const objectListItems = await page.locator('[class*="object"], [class*="Object"]').count();
  console.log(`📊 物体数量: ${objectListItems}`);
  
  // 获取页面标题
  const title = await page.title();
  console.log(`📄 页面标题: ${title}`);
  
  console.log('=== 测试完成 ===');
});
