import { test, expect } from '@playwright/test';

test('Three.js场景深度检查', async ({ page }) => {
  console.log('=== 深度检查Three.js场景 ===');
  
  await page.goto('http://localhost:5176', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  
  // 点击编辑按钮
  await page.locator('button:has-text("编辑")').first().click();
  await page.waitForTimeout(2000);
  
  // 点击创建按钮
  await page.locator('button:has-text("创建"), button:has-text("➕")').first().click();
  await page.waitForTimeout(500);
  
  // 点击Canvas
  const canvas = page.locator('canvas').first();
  const box = await canvas.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(1500);
  
  // 检查Three.js场景内容
  const sceneInfo = await page.evaluate(() => {
    // 查找Canvas元素
    const canvas = document.querySelector('canvas');
    if (!canvas) return { error: 'Canvas not found' };
    
    // 尝试从React internals获取Three.js场景
    const reactFiberKey = Object.keys(canvas).find(key => 
      key.startsWith('__reactFiber') || key.startsWith('__reactProps')
    );
    
    // 检查Canvas的父元素
    const parent = canvas.parentElement;
    const grandParent = parent?.parentElement;
    
    // 查找所有可能的3D相关元素
    const possible3DElements = document.querySelectorAll('[class*="scene"], [class*="3d"], [class*="canvas"]');
    
    return {
      canvasExists: true,
      canvasSize: { width: canvas.width, height: canvas.height },
      parentClasses: parent?.className || '',
      grandParentClasses: grandParent?.className || '',
      possible3DCount: possible3DElements.length,
      hasReactFiber: !!reactFiberKey,
      bodyChildren: document.body.children.length
    };
  });
  
  console.log('场景信息:', JSON.stringify(sceneInfo, null, 2));
  
  // 检查物体列表
  const objectListText = await page.locator('[class*="objects-list"]').first().textContent();
  console.log('物体列表文本:', objectListText);
  
  // 最终截图
  await page.screenshot({ path: 'test-results/final-check.png', fullPage: true });
  
  console.log('=== 检查完成 ===');
});
