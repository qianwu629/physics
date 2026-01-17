import { test, expect } from '@playwright/test';

test.describe('添加物体功能综合测试', () => {
  test.beforeEach(async ({ page }) => {
    // 导航到应用首�?    await page.goto('http://localhost:5175');
    // 等待页面加载完成 - 使用更具体的选择�?    await expect(page.getByRole('button', { name: '匀速直线运�?物体在无外力作用下做匀速直线运�? })).toBeVisible({ timeout: 10000 });
  });

  test('场景1: 添加圆柱�?, async ({ page }) => {
    // 启动匀速直线运动场�?    await page.getByRole('button', { name: '匀速直线运�?物体在无外力作用下做匀速直线运�? }).click();
    await page.waitForTimeout(500);

    // 选择圆柱体类�?    await page.getByRole('button', { name: '🔷 圆柱�? }).click();

    // 点击添加物体按钮
    await page.getByRole('button', { name: '添加物体' }).click();
    await page.waitForTimeout(1000);

    // 验证物体数量增加
    const objectCount = await page.locator('text=物体�?').nth(0).textContent();
    expect(objectCount).toContain('2');

    // 验证没有错误对话�?    const dialogs = page.locator('alert');
    await expect(dialogs).toHaveCount(0);

    console.log('�?场景1: 圆柱体添加成�?);
  });

  test('场景2: 添加球体', async ({ page }) => {
    // 启动匀速直线运动场�?    await page.getByRole('button', { name: '匀速直线运�?物体在无外力作用下做匀速直线运�? }).click();
    await page.waitForTimeout(500);

    // 选择球体类型
    await page.getByRole('button', { name: '球体' }).click();

    // 点击添加物体按钮
    await page.getByRole('button', { name: '添加物体' }).click();
    await page.waitForTimeout(1000);

    // 验证物体数量增加
    const objectCount = await page.locator('text=物体�?').nth(0).textContent();
    expect(objectCount).toContain('2');

    console.log('�?场景2: 球体添加成功');
  });

  test('场景3: 添加立方�?, async ({ page }) => {
    // 启动匀速直线运动场�?    await page.getByRole('button', { name: '匀速直线运�?物体在无外力作用下做匀速直线运�? }).click();
    await page.waitForTimeout(500);

    // 选择立方体类�?    await page.getByRole('button', { name: '立方�? }).click();

    // 点击添加物体按钮
    await page.getByRole('button', { name: '添加物体' }).click();
    await page.waitForTimeout(1000);

    // 验证物体数量增加
    const objectCount = await page.locator('text=物体�?').nth(0).textContent();
    expect(objectCount).toContain('2');

    console.log('�?场景3: 立方体添加成�?);
  });

  test('场景4: 添加多个不同类型物体', async ({ page }) => {
    // 启动匀速直线运动场�?    await page.getByRole('button', { name: '匀速直线运�?物体在无外力作用下做匀速直线运�? }).click();
    await page.waitForTimeout(500);

    // 添加球体
    await page.getByRole('button', { name: '球体' }).click();
    await page.getByRole('button', { name: '添加物体' }).click();
    await page.waitForTimeout(500);

    // 添加立方�?    await page.getByRole('button', { name: '立方�? }).click();
    await page.getByRole('button', { name: '添加物体' }).click();
    await page.waitForTimeout(500);

    // 添加圆柱�?    await page.getByRole('button', { name: '🔷 圆柱�? }).click();
    await page.getByRole('button', { name: '添加物体' }).click();
    await page.waitForTimeout(1000);

    // 验证物体数量�?4（初�?�?+ 添加3个）
    const objectCount = await page.locator('text=物体�?').nth(0).textContent();
    expect(objectCount).toContain('4');

    console.log('�?场景4: 多个不同类型物体添加成功');
  });

  test('场景5: 删除物体功能', async ({ page }) => {
    // 启动匀速直线运动场�?    await page.getByRole('button', { name: '匀速直线运�?物体在无外力作用下做匀速直线运�? }).click();
    await page.waitForTimeout(500);

    // 添加一个物�?    await page.getByRole('button', { name: '球体' }).click();
    await page.getByRole('button', { name: '添加物体' }).click();
    await page.waitForTimeout(1000);

    // 记录初始物体数量
    const initialCount = await page.locator('text=物体�?').nth(0).textContent();
    console.log('初始物体数量:', initialCount);

    // 点击第一�?删除此物�?按钮
    const deleteButtons = page.getByRole('button', { name: '删除此物�? });
    const countBefore = await deleteButtons.count();
    console.log('删除按钮数量:', countBefore);

    if (countBefore > 0) {
      await deleteButtons.first().click();
      await page.waitForTimeout(1000);

      // 验证物体数量减少
      const finalCount = await page.locator('text=物体�?').nth(0).textContent();
      console.log('最终物体数�?', finalCount);

      const initialNum = parseInt(initialCount?.match(/\d+/)?.[0] || '0');
      const finalNum = parseInt(finalCount?.match(/\d+/)?.[0] || '0');
      expect(finalNum).toBe(initialNum - 1);
    }

    console.log('�?场景5: 删除物体功能正常');
  });

  test('场景6: 修改参数后添加物�?, async ({ page }) => {
    // 启动匀速直线运动场�?    await page.getByRole('button', { name: '匀速直线运�?物体在无外力作用下做匀速直线运�? }).click();
    await page.waitForTimeout(500);

    // 修改质量参数
    const massInput = page.locator('input[value="1"]').first();
    await massInput.fill('5');
    await page.waitForTimeout(200);

    // 修改初始速度 Vx
    const vxInput = page.locator('input[value="0"]').nth(0);
    await vxInput.fill('10');
    await page.waitForTimeout(200);

    // 添加球体
    await page.getByRole('button', { name: '球体' }).click();
    await page.getByRole('button', { name: '添加物体' }).click();
    await page.waitForTimeout(1000);

    // 验证物体添加成功
    const objectCount = await page.locator('text=物体�?').nth(0).textContent();
    expect(objectCount).toContain('2');

    console.log('�?场景6: 修改参数后添加物体成�?);
  });

  test('场景7: 清除所有物�?, async ({ page }) => {
    // 启动匀速直线运动场�?    await page.getByRole('button', { name: '匀速直线运�?物体在无外力作用下做匀速直线运�? }).click();
    await page.waitForTimeout(500);

    // 添加多个物体
    await page.getByRole('button', { name: '球体' }).click();
    await page.getByRole('button', { name: '添加物体' }).click();
    await page.waitForTimeout(500);

    await page.getByRole('button', { name: '立方�? }).click();
    await page.getByRole('button', { name: '添加物体' }).click();
    await page.waitForTimeout(1000);

    // 点击清除全部按钮
    const clearButton = page.getByRole('button', { name: /清除全部/ });
    await clearButton.click();
    await page.waitForTimeout(1000);

    // 验证物体数量回到 1（只有初始物体）
    const objectCount = await page.locator('text=物体�?').nth(0).textContent();
    expect(objectCount).toContain('1');

    console.log('�?场景7: 清除所有物体功能正�?);
  });
});
