import { test, expect } from '@playwright/test';

/**
 * 场景编辑器 - Console日志捕获测试
 * 专门验证事件流和物体创建逻辑
 */
test.describe('场景编辑器 - Console日志捕获测试', () => {
  test('捕获编辑模式下的完整事件流', async ({ page }) => {
    // 设置Console监听
    const logs: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'log') {
        logs.push(msg.text());
        console.log('[Browser Console]', msg.text());
      }
    });

    await page.goto('http://localhost:5175');
    await page.waitForTimeout(1000);

    // 步骤1: 切换到编辑模式
    console.log('→ 步骤1: 切换到编辑模式');
    const editButton = page.getByRole('button', { name: '编辑' });
    await editButton.click();
    await page.waitForTimeout(2000);

    // 步骤2: 点击创建按钮
    console.log('→ 步骤2: 点击创建按钮');
    const createButton = page.getByRole('button', { name: /创建/i });
    const hasCreateButton = await createButton.count() > 0;

    if (!hasCreateButton) {
      console.log('❌ 未找到创建按钮');
      return;
    }

    await createButton.first().click();
    await page.waitForTimeout(1000);

    // 检查是否有相关日志
    const afterCreateClickLogs = logs.filter(log =>
      log.includes('[SceneEditor]') ||
      log.includes('[useSceneEditor]') ||
      log.includes('编辑模式')
    );

    console.log('创建按钮点击后的日志:', afterCreateClickLogs);

    // 步骤3: 查找并点击Canvas
    console.log('→ 步骤3: 点击Canvas');
    const canvas = page.locator('canvas');
    const canvasExists = await canvas.count() > 0;

    if (!canvasExists) {
      console.log('❌ 未找到Canvas');
      return;
    }

    const box = await canvas.boundingBox();
    if (!box) {
      console.log('❌ 无法获取Canvas边界');
      return;
    }

    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    console.log(`   点击Canvas中心: (${x}, ${y})`);
    await page.mouse.click(x, y);
    await page.waitForTimeout(2000);

    // 检查点击后的日志
    const afterCanvasClickLogs = logs.filter(log =>
      log.includes('[SceneEditor]') ||
      log.includes('[useSceneClick]') ||
      log.includes('onClick') ||
      log.includes('创建物体') ||
      log.includes('point')
    );

    console.log('Canvas点击后的日志:', afterCanvasClickLogs);

    // 截图
    await page.screenshot({ path: 'test-results/console-capture-result.png' });

    // 验证是否有物体创建相关的日志
    const hasCreationLog = logs.some(log =>
      log.includes('创建物体') ||
      log.includes('开始创建物体') ||
      log.includes('物体已添加到场景')
    );

    if (hasCreationLog) {
      console.log('✅ 检测到物体创建日志');
    } else {
      console.log('❌ 未检测到物体创建日志');
      console.log('   所有日志:', logs);
    }

    // 输出完整的日志报告
    console.log('\n=== 完整Console日志 ===');
    logs.forEach(log => console.log('  ', log));
    console.log('=== 日志结束 ===\n');
  });

  test('验证点击平面的存在', async ({ page }) => {
    // 启用DOM和Canvas调试
    await page.goto('http://localhost:5175');

    // 设置Console监听
    const logs: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'log') {
        logs.push(msg.text());
      }
    });

    // 切换到编辑模式
    const editButton = page.getByRole('button', { name: '编辑' });
    await editButton.click();
    await page.waitForTimeout(2000);

    // 点击创建按钮
    const createButton = page.getByRole('button', { name: /创建/i });
    if (await createButton.count() > 0) {
      await createButton.first().click();
      await page.waitForTimeout(1000);
    }

    // 获取Canvas内的Three.js对象信息
    const threeInfo = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      if (!canvas) return { error: 'Canvas not found' };

      // 尝试获取Three.js场景信息
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) return { error: 'WebGL context not found' };

      // 检查有多少个WebGL程序（每个mesh通常有一个）
      const numPrograms = gl.getParameter(gl.NUM_PROGRAMS);

      return {
        canvasExists: true,
        webglContext: 'webgl2',
        numPrograms,
      };
    });

    console.log('Three.js信息:', threeInfo);

    // 截图
    await page.screenshot({ path: 'test-results/three-js-info.png' });
  });

  test('手动交互测试（15秒）', async ({ page }) => {
    test.setTimeout(15000);

    await page.goto('http://localhost:5175');
    await page.waitForTimeout(1000);

    // 切换到编辑模式
    const editButton = page.getByRole('button', { name: '编辑' });
    await editButton.click();
    await page.waitForTimeout(2000);

    // 点击创建按钮
    const createButton = page.getByRole('button', { name: /创建/i });
    if (await createButton.count() > 0) {
      await createButton.first().click();
      await page.waitForTimeout(1000);
    }

    // 显示操作说明
    await page.evaluate(() => {
      const div = document.createElement('div');
      div.id = 'manual-test-instructions';
      div.style.cssText = `
        position: fixed;
        top: 10px;
        left: 10px;
        right: 10px;
        background: rgba(0,0,0,0.95);
        color: #10b981;
        padding: 20px;
        border-radius: 10px;
        border: 2px solid #10b981;
        z-index: 999999;
        font-family: monospace;
        font-size: 14px;
        max-height: 80vh;
        overflow-y: auto;
      `;
      div.innerHTML = `
        <h2>🧪 手动交互测试（15秒）</h2>
        <p>测试正在运行，请按照以下步骤操作：</p>
        <ol>
          <li><strong>已自动完成：</strong>
            <ul>
              <li>✅ 切换到编辑模式</li>
              <li>✅ 点击创建按钮</li>
            </ul>
          </li>
          <li><strong>请手动操作：</strong>
            <ol>
              <li>打开开发者工具（F12）→ Console面板</li>
              <li>在3D视口中的网格平面上点击</li>
              <li>查找以下日志：
                <ul>
                  <li>[SceneEditor] onClick 触发</li>
                  <li>[SceneEditor] 创建物体</li>
                  <li>[useSceneEditor] 物体已添加到场景</li>
                </ul>
              </li>
              <li>观察3D视口中是否出现蓝色球体</li>
            </ol>
          </li>
        </ol>
        <p style="color: #f59e0b;">⏳ 页面将在15秒后自动关闭</p>
        <div id="log-container" style="margin-top: 20px; border-top: 1px solid #065f46; padding-top: 10px;">
          <strong>Console日志将显示在这里：</strong>
          <div id="log-output" style="font-size: 12px; max-height: 200px; overflow-y: auto;"></div>
        </div>
      `;
      document.body.appendChild(div);

      // 实时捕获Console日志
      const originalLog = console.log;
      console.log = (...args: any[]) => {
        const logDiv = document.getElementById('log-output');
        if (logDiv) {
          const logLine = document.createElement('div');
          logLine.textContent = args.join(' ');
          logDiv.appendChild(logLine);
          logDiv.scrollTop = logDiv.scrollHeight;
        }
        originalLog.apply(console, args);
      };

      // 15秒后关闭
      setTimeout(() => {
        console.log = originalLog;
        const instructions = document.getElementById('manual-test-instructions');
        if (instructions) {
          instructions.innerHTML = '<h2>✅ 测试完成</h2><p>请查看Console日志</p>';
        }
      }, 15000);
    });

    // 等待手动操作
    await page.waitForTimeout(15000);

    // 截图最终状态
    await page.screenshot({ path: 'test-results/manual-test-result.png' });

    console.log('✅ 手动交互测试完成');
  });
});
