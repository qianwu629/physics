import { test, expect } from '@playwright/test';

/**
 * 场景编辑器（编辑模式）添加物体功能测试
 * 专门验证 useSceneEditor hook 和 SceneEditor 组件的集成
 */
test.describe('场景编辑器 - 编辑模式物体创建测试', () => {
  test('步骤1: 切换到编辑模式', async ({ page }) => {
    await page.goto('http://localhost:5175');
    await page.waitForTimeout(1000);

    // 点击"编辑"按钮
    const editButton = page.getByRole('button', { name: '编辑' });
    await editButton.click();
    await page.waitForTimeout(2000);

    // 截图
    await page.screenshot({ path: 'test-results/editor-mode-activated.png' });

    // 验证场景编辑器已加载
    const editorPanel = page.locator('.theme-panel').first();
    await expect(editorPanel).toBeVisible();

    console.log('✅ 步骤1: 成功切换到编辑模式');
  });

  test('步骤2: 验证编辑模式UI元素存在', async ({ page }) => {
    await page.goto('http://localhost:5175');
    await page.waitForTimeout(1000);

    // 切换到编辑模式
    const editButton = page.getByRole('button', { name: '编辑' });
    await editButton.click();
    await page.waitForTimeout(2000);

    // 验证工具栏存在
    const toolbar = page.locator('.theme-panel').first();
    await expect(toolbar).toBeVisible();

    // 查找"创建"按钮（可能是"➕ 创建"或其他变体）
    const createButton = page.getByRole('button', { name: /创建/i }).or(
      page.getByRole('button', { name: /Create/i })
    );

    // 如果找到创建按钮，点击它
    const createButtonExists = await createButton.count() > 0;
    if (createButtonExists) {
      await createButton.first().click();
      await page.waitForTimeout(500);
      console.log('✅ 步骤2: 创建按钮存在并已点击');
    } else {
      console.log('⚠️ 步骤2: 未找到创建按钮');
    }

    // 截图当前状态
    await page.screenshot({ path: 'test-results/editor-ui-state.png' });
  });

  test('步骤3: 检查3D Canvas是否存在', async ({ page }) => {
    await page.goto('http://localhost:5175');
    await page.waitForTimeout(1000);

    // 切换到编辑模式
    const editButton = page.getByRole('button', { name: '编辑' });
    await editButton.click();
    await page.waitForTimeout(2000);

    // 查找Canvas元素（Three.js渲染）
    const canvas = page.locator('canvas');
    const canvasExists = await canvas.count() > 0;

    if (canvasExists) {
      console.log('✅ 步骤3: 找到3D Canvas');

      // 获取Canvas尺寸
      const box = await canvas.boundingBox();
      console.log(`   Canvas尺寸: ${box?.width}x${box?.height}`);
    } else {
      console.log('❌ 步骤3: 未找到3D Canvas');
    }

    // 截图
    await page.screenshot({ path: 'test-results/canvas-check.png' });
  });

  test('步骤4: 尝试在3D视口中点击', async ({ page }) => {
    await page.goto('http://localhost:5175');
    await page.waitForTimeout(1000);

    // 切换到编辑模式
    const editButton = page.getByRole('button', { name: '编辑' });
    await editButton.click();
    await page.waitForTimeout(2000);

    // 查找Canvas
    const canvas = page.locator('canvas');

    if (await canvas.count() > 0) {
      const box = await canvas.boundingBox();

      if (box) {
        // 在Canvas中心点击
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;

        console.log(`✅ 步骤4: 在Canvas中心点击 (${x}, ${y})`);

        await page.mouse.click(x, y);
        await page.waitForTimeout(1000);

        // 截图点击后的状态
        await page.screenshot({ path: 'test-results/after-canvas-click.png' });
      }
    } else {
      console.log('❌ 步骤4: Canvas不存在，无法点击');
    }
  });

  test('步骤5: 检查Console日志（需要手动验证）', async ({ page }) => {
    // 这个测试会提示用户手动检查Console
    await page.goto('http://localhost:5175');
    await page.waitForTimeout(1000);

    // 切换到编辑模式
    const editButton = page.getByRole('button', { name: '编辑' });
    await editButton.click();
    await page.waitForTimeout(2000);

    // 在页面上显示提示
    await page.evaluate(() => {
      const div = document.createElement('div');
      div.id = 'test-instructions';
      div.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0,0,0,0.9);
        color: white;
        padding: 30px;
        border-radius: 10px;
        z-index: 999999;
        font-family: monospace;
        max-width: 500px;
      `;
      div.innerHTML = `
        <h2>🔧 手动验证步骤</h2>
        <ol style="text-align: left; padding-left: 20px;">
          <li>打开浏览器开发者工具（F12）</li>
          <li>切换到Console面板</li>
          <li>在编辑模式下点击3D视口</li>
          <li>查找以下日志：
            <ul>
              <li>[SceneEditor] 创建物体</li>
              <li>[useSceneEditor] 开始创建物体</li>
              <li>[useSceneClick] 事件触发</li>
            </ul>
          </li>
        </ol>
        <p style="color: #f59e0b;">⚠️ 此测试需要手动验证</p>
      `;
      document.body.appendChild(div);
    });

    await page.waitForTimeout(10000);

    // 截图包含提示的画面
    await page.screenshot({ path: 'test-results/manual-instructions.png' });

    // 清理提示
    await page.evaluate(() => {
      const div = document.getElementById('test-instructions');
      if (div) div.remove();
    });

    console.log('✅ 步骤5: 已显示手动验证提示');
  });

  test('步骤6: 完整流程测试', async ({ page }) => {
    await page.goto('http://localhost:5175');
    await page.waitForTimeout(1000);

    console.log('开始完整流程测试...');

    // 步骤1: 切换到编辑模式
    console.log('→ 切换到编辑模式');
    const editButton = page.getByRole('button', { name: '编辑' });
    await editButton.click();
    await page.waitForTimeout(2000);

    // 步骤2: 查找创建按钮
    console.log('→ 查找创建按钮');
    const createButton = page.getByRole('button', { name: /创建/i });
    const hasCreateButton = await createButton.count() > 0;

    if (hasCreateButton) {
      await createButton.first().click();
      await page.waitForTimeout(500);
      console.log('  → 已点击创建按钮');
    }

    // 步骤3: 查找Canvas并点击
    console.log('→ 查找3D Canvas');
    const canvas = page.locator('canvas');

    if (await canvas.count() > 0) {
      const box = await canvas.boundingBox();

      if (box) {
        console.log(`  → 找到Canvas (${box.width}x${box.height})`);

        // 在多个位置点击尝试
        const clickPositions = [
          { x: 0.5, y: 0.5 },  // 中心
          { x: 0.3, y: 0.5 },  // 左侧
          { x: 0.7, y: 0.5 },  // 右侧
        ];

        for (const pos of clickPositions) {
          const x = box.x + box.width * pos.x;
          const y = box.y + box.height * pos.y;

          console.log(`  → 点击位置 (${pos.x * 100}%, ${pos.y * 100}%)`);
          await page.mouse.click(x, y);
          await page.waitForTimeout(500);
        }

        await page.screenshot({ path: 'test-results/complete-flow-result.png' });
      }
    }

    console.log('✅ 步骤6: 完整流程测试完成');
    console.log('   请检查截图和Console日志以确认物体是否被创建');
  });

  test('步骤7: 检查页面DOM结构', async ({ page }) => {
    await page.goto('http://localhost:5175');
    await page.waitForTimeout(1000);

    // 切换到编辑模式
    const editButton = page.getByRole('button', { name: '编辑' });
    await editButton.click();
    await page.waitForTimeout(2000);

    // 获取完整的页面结构
    const pageStructure = await page.evaluate(() => {
      const structure: Record<string, any> = {};

      // 检查Canvas
      const canvas = document.querySelector('canvas');
      structure.canvas = {
        exists: !!canvas,
        width: canvas?.width,
        height: canvas?.height,
      };

      // 检查React DevTools
      const root = document.getElementById('root');
      structure.rootChildren = root?.childElementCount || 0;

      // 检查特定的类名
      structure.themePanels = document.querySelectorAll('.theme-panel').length;

      return structure;
    });

    console.log('✅ 步骤7: 页面DOM结构:', JSON.stringify(pageStructure, null, 2));
  });
});
