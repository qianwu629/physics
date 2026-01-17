/**
 * 浏览器控制台诊断脚本
 *
 * 使用方法：
 * 1. 打开 http://localhost:5179/?test=ultimate
 * 2. 按 F12 打开开发者工具
 * 3. 切换到 Console 标签
 * 4. 复制粘贴此脚本并运行
 */

(function() {
  console.log('%c🔍 开始诊断创建功能...', 'font-size: 16px; color: #6366f1; font-weight: bold;');

  const results = {
    passed: 0,
    failed: 0,
    tests: []
  };

  function test(name, fn) {
    try {
      fn();
      results.passed++;
      results.tests.push({ name, status: 'PASS' });
      console.log(`%c✅ ${name}`, 'color: #10b981;');
    } catch (error) {
      results.failed++;
      results.tests.push({ name, status: 'FAIL', error: error.message });
      console.error(`%c❌ ${name}`, 'color: #ef4444;', error.message);
    }
  }

  // 测试 1: 检查 React 是否加载
  test('React 已加载', () => {
    if (typeof React === 'undefined') {
      throw new Error('React 未定义');
    }
  });

  // 测试 2: 检查页面 DOM 结构
  test('页面 DOM 结构正常', () => {
    const root = document.getElementById('root');
    if (!root) {
      throw new Error('root 元素不存在');
    }
  });

  // 测试 3: 检查按钮是否存在
  setTimeout(() => {
    const buttons = document.querySelectorAll('button');
    console.log(`%c📋 找到 ${buttons.length} 个按钮`, 'color: #94a3b8;');
    buttons.forEach((btn, i) => {
      console.log(`  按钮 ${i + 1}: "${btn.textContent.trim()}"`);
    });

    const createButton = Array.from(buttons).find(b => b.textContent.includes('创建'));
    if (createButton) {
      console.log('%c✅ 找到"创建"按钮', 'color: #10b981;');
    } else {
      console.warn('%c⚠️ 未找到"创建"按钮', 'color: #f59e0b;');
    }
  }, 1000);

  // 测试 4: 模拟点击创建按钮
  setTimeout(() => {
    console.log('%c🧪 尝试模拟点击创建按钮...', 'color: #94a3b8;');

    const buttons = document.querySelectorAll('button');
    const createButton = Array.from(buttons).find(b => b.textContent.includes('创建'));

    if (createButton) {
      console.log('点击前物体数量:', document.querySelectorAll('[class*="object"]').length);

      // 点击创建按钮
      createButton.click();

      setTimeout(() => {
        const objectCount = document.querySelectorAll('[class*="object"], .scene-object, div[style*="position"]').length;
        console.log('点击后物体元素数量:', objectCount);

        if (objectCount > 0) {
          console.log('%c🎉 创建功能可能正常工作！', 'color: #10b981; font-size: 14px; font-weight: bold;');
        } else {
          console.warn('%c⚠️ 未检测到新增物体元素', 'color: #f59e0b;');
        }

        // 打印诊断结果
        console.log('%c📊 诊断结果:', 'font-size: 14px; color: #6366f1; font-weight: bold;');
        console.log(`  通过: ${results.passed}`);
        console.log(`  失败: ${results.failed}`);
        console.table(results.tests);
      }, 500);
    } else {
      console.error('❌ 无法找到创建按钮进行测试');
    }
  }, 2000);

  // 测试 5: 检查控制台错误
  setTimeout(() => {
    const errors = window.__consoleErrors || [];
    if (errors.length > 0) {
      console.warn('%c⚠️ 检测到控制台错误:', 'color: #f59e0b;');
      errors.forEach(e => console.error('  ', e));
    } else {
      console.log('%c✅ 未检测到控制台错误', 'color: #10b981;');
    }
  }, 3000);

  // 监听控制台错误
  const originalError = console.error;
  console.error = function(...args) {
    window.__consoleErrors = window.__consoleErrors || [];
    window.__consoleErrors.push(args);
    originalError.apply(console, args);
  };

  console.log('%c💡 提示: 3秒后将显示完整诊断结果', 'color: #94a3b8;');
})();
