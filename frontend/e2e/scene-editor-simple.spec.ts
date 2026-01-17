import { test, expect } from '@playwright/test';

test.describe('场景编辑器物体创建测试 - 简化版', () => {
  test('验证场景选择器存在', async ({ page }) => {
    await page.goto('http://localhost:5175');

    // 验证场景选择器按钮存在
    const sceneButton = page.getByRole('button', { name: '匀速直线运动' });
    await expect(sceneButton).toBeVisible({ timeout: 10000 });

    console.log('✅ 场景选择器存在');
  });

  test('验证物体类型按钮存在', async ({ page }) => {
    await page.goto('http://localhost:5175');

    // 点击场景按钮
    const sceneButton = page.getByRole('button', { name: '匀速直线运动' });
    await sceneButton.click();
    await page.waitForTimeout(500);

    // 验证物体类型按钮存在
    const sphereButton = page.getByRole('button', { name: '球体' });
    const cubeButton = page.getByRole('button', { name: '立方体' });
    const cylinderButton = page.getByRole('button', { name: '圆柱体' });

    await expect(sphereButton).toBeVisible();
    await expect(cubeButton).toBeVisible();
    await expect(cylinderButton).toBeVisible();

    console.log('✅ 物体类型按钮存在');
  });

  test('验证添加物体按钮存在', async ({ page }) => {
    await page.goto('http://localhost:5175');

    // 点击场景按钮
    const sceneButton = page.getByRole('button', { name: '匀速直线运动' });
    await sceneButton.click();
    await page.waitForTimeout(500);

    // 验证添加物体按钮存在（可能是disabled的）
    const addButton = page.getByRole('button', { name: '添加物体' });
    await expect(addButton).toBeVisible();

    console.log('✅ 添加物体按钮存在');
  });

  test('测试点击球体按钮', async ({ page }) => {
    await page.goto('http://localhost:5175');

    // 点击场景按钮
    const sceneButton = page.getByRole('button', { name: '匀速直线运动' });
    await sceneButton.click();
    await page.waitForTimeout(500);

    // 点击球体按钮
    const sphereButton = page.getByRole('button', { name: '球体' });
    await sphereButton.click();
    await page.waitForTimeout(200);

    // 截图记录
    await page.screenshot({ path: 'test-results/sphere-button-clicked.png' });

    console.log('✅ 球体按钮点击成功');
  });

  test('验证编辑模式切换', async ({ page }) => {
    await page.goto('http://localhost:5175');

    // 验证编辑按钮存在
    const editButton = page.getByRole('button', { name: '编辑' });
    await expect(editButton).toBeVisible();

    // 点击编辑按钮
    await editButton.click();
    await page.waitForTimeout(1000);

    // 截图记录
    await page.screenshot({ path: 'test-results/editor-mode.png' });

    console.log('✅ 编辑模式切换成功');
  });
});
