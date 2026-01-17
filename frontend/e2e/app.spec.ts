/**
 * Physis 3 应用 E2E 测试
 *
 * 基础应用功能测试
 */

import { test, expect } from '@playwright/test';

test.describe('Physis 3 应用基础功能', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('应该正确加载应用', async ({ page }) => {
    await expect(page).toHaveTitle(/Physis 3/);
  });

  test('应该显示 3D 视口', async ({ page }) => {
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
  });

  test('应该显示场景选择器', async ({ page }) => {
    const selector = page.locator('[data-testid="scene-selector"]');
    await expect(selector).toBeVisible();
  });

  test('应该显示控制面板', async ({ page }) => {
    const panel = page.locator('[data-testid="control-panel"]');
    await expect(panel).toBeVisible();
  });

  test('应该显示播放/暂停按钮', async ({ page }) => {
    const playButton = page.locator('button[aria-label="播放"]');
    const pauseButton = page.locator('button[aria-label="暂停"]');
    
    await expect(playButton.or(pauseButton)).toBeVisible();
  });

  test('应该能够切换场景', async ({ page }) => {
    const selector = page.locator('[data-testid="scene-selector"]');
    await selector.click();
    
    const sceneOption = page.locator('text=匀速直线运动').first();
    await sceneOption.click();
    
    // 验证场景已切换（检查 URL 或页面内容）
    await expect(page).toHaveURL(/.*scene=uniform.*/);
  });
});

test.describe('仿真控制功能', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('应该能够启动仿真', async ({ page }) => {
    const playButton = page.locator('button[aria-label="播放"]');
    await playButton.click();
    
    // 验证按钮变为暂停
    const pauseButton = page.locator('button[aria-label="暂停"]');
    await expect(pauseButton).toBeVisible();
  });

  test('应该能够暂停仿真', async ({ page }) => {
    const playButton = page.locator('button[aria-label="播放"]');
    await playButton.click();
    
    const pauseButton = page.locator('button[aria-label="暂停"]');
    await pauseButton.click();
    
    // 验证按钮变回播放
    await expect(playButton).toBeVisible();
  });

  test('应该能够重置仿真', async ({ page }) => {
    const resetButton = page.locator('button[aria-label="重置"]');
    await resetButton.click();
    
    // 验证时间显示重置
    const timeDisplay = page.locator('[data-testid="time-display"]');
    await expect(timeDisplay).toHaveText(/0\.00s/);
  });

  test('应该能够调整播放速度', async ({ page }) => {
    const speedSelector = page.locator('[data-testid="speed-selector"]');
    await speedSelector.click();
    
    const speedOption = page.locator('text=2.0x').first();
    await speedOption.click();
    
    // 验证速度已更新
    await expect(speedSelector).toHaveText(/2\.0x/);
  });
});

test.describe('参数调整功能', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('text=匀速直线运动').first().click();
  });

  test('应该能够调整质量参数', async ({ page }) => {
    const massSlider = page.locator('[data-testid="mass-slider"]');
    await massSlider.fill('5.0');
    
    // 验证参数已更新
    await expect(massSlider).toHaveValue('5.0');
  });

  test('应该能够调整初速度参数', async ({ page }) => {
    const velocityInput = page.locator('[data-testid="initial-velocity-input"]');
    await velocityInput.fill('10.0');
    
    // 验证参数已更新
    await expect(velocityInput).toHaveValue('10.0');
  });

  test('应该能够调整时间步长', async ({ page }) => {
    const timestepSlider = page.locator('[data-testid="timestep-slider"]');
    await timestepSlider.fill('0.02');
    
    // 验证参数已更新
    await expect(timestepSlider).toHaveValue('0.02');
  });
});

test.describe('数据可视化功能', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('应该显示数据图表', async ({ page }) => {
    const chart = page.locator('[data-testid="data-chart"]');
    await expect(chart).toBeVisible();
  });

  test('应该能够切换图表类型', async ({ page }) => {
    const chartTypeSelector = page.locator('[data-testid="chart-type-selector"]');
    await chartTypeSelector.click();
    
    const positionChart = page.locator('text=位置图').first();
    await positionChart.click();
    
    // 验证图表已切换
    await expect(chartTypeSelector).toHaveText(/位置/);
  });

  test('应该能够导出数据', async ({ page }) => {
    const exportButton = page.locator('button[aria-label="导出数据"]');
    
    // 拦截下载
    const downloadPromise = page.waitForEvent('download');
    await exportButton.click();
    const download = await downloadPromise;
    
    // 验证文件已下载
    expect(download.suggestedFilename()).toMatch(/\.(csv|json)$/);
  });
});

test.describe('响应式布局', () => {
  test('应该在小屏幕上正确显示', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
    
    // 验证控制面板是否可折叠或调整布局
    const controlPanel = page.locator('[data-testid="control-panel"]');
    await expect(controlPanel).toBeVisible();
  });

  test('应该在大屏幕上正确显示', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
    
    // 验证布局是否充分利用空间
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox?.width).toBeGreaterThan(800);
  });
});
