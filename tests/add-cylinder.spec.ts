import { test, expect } from '@playwright/test';

test.describe('添加物体功能测试', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    // 等待 WebSocket 连接
    await expect(page.getByText('已连接')).toBeVisible({ timeout: 10000 });
  });

  test('场景2: 添加圆柱体', async ({ page }) => {
    console.log('开始测试：添加圆柱体');

    // 1. 启动匀速直线运动场景
    await page.getByRole('button', { name: /匀速直线运动 - 基础场景/ }).click();
    console.log('已点击启动场景按钮');

    // 等待场景加载（物体数可能为0或更多）
    await page.waitForTimeout(1000);

    // 2. 选择圆柱体类型
    await page.getByRole('button', { name: '🔷 圆柱体' }).click();
    console.log('已选择圆柱体类型');

    // 3. 点击添加物体按钮
    const addButton = page.getByRole('button', { name: '+ 添加物体' });
    await addButton.click();
    console.log('已点击添加物体按钮');

    // 4. 等待响应并检查结果
    await page.waitForTimeout(2000);

    // 检查是否有错误对话框
    const hasError = await page.getByText(/Wrong number or type of arguments/).count();
    if (hasError > 0) {
      console.error('检测到错误对话框！圆柱体创建失败');
      const errorText = await page.getByText(/Wrong number or type of arguments/).textContent();
      console.error('错误信息:', errorText);
    }

    // 检查物体数量
    const objectCount = await page.locator('uid=62_35').textContent() || '0';
    console.log('当前物体数量:', objectCount);

    // 截图保存状态
    await page.screenshot({ path: 'test-results/cylinder-test.png', fullPage: true });
    console.log('已保存截图到 test-results/cylinder-test.png');

    // 期望：物体数量应该增加（如果成功）或者显示错误（如果失败）
    console.log('测试完成');
  });

  test('场景2a: 先测试添加球体', async ({ page }) => {
    console.log('开始测试：添加球体（对比测试）');

    // 1. 启动匀速直线运动场景
    await page.getByRole('button', { name: /匀速直线运动 - 基础场景/ }).click();
    console.log('已点击启动场景按钮');

    // 等待场景加载
    await page.waitForTimeout(1000);

    // 2. 选择球体类型
    await page.getByRole('button', { name: '⚪ 球体' }).click();
    console.log('已选择球体类型');

    // 3. 点击添加物体按钮
    const addButton = page.getByRole('button', { name: '+ 添加物体' });
    await addButton.click();
    console.log('已点击添加物体按钮');

    // 4. 等待响应
    await page.waitForTimeout(2000);

    // 检查物体数量
    const objectCountText = await page.locator('text=物体数:').locator('xpath=following-sibling::text()').textContent() || '0';
    console.log('当前物体数量:', objectCountText);

    // 截图
    await page.screenshot({ path: 'test-results/sphere-test.png', fullPage: true });
    console.log('已保存截图到 test-results/sphere-test.png');
  });
});
