/**
 * 3D 场景诊断工具
 *
 * 使用方法：
 * 1. 访问 http://localhost:5179/?test=minimal2
 * 2. 按 F12 打开控制台
 * 3. 粘贴并运行此脚本
 */

(function() {
  console.log('%c🔍 3D 场景诊断开始...', 'font-size: 16px; color: #6366f1; font-weight: bold;');

  const results = {
    react: false,
    canvas: false,
    objects: 0,
    lights: 0,
    issues: []
  };

  // 检查 1: React 是否加载
  if (typeof React !== 'undefined') {
    results.react = true;
    console.log('%c✅ React 已加载', 'color: #10b981;');
  } else {
    results.issues.push('React 未加载');
    console.error('%c❌ React 未加载', 'color: #ef4444;');
  }

  // 检查 2: Canvas 是否存在
  setTimeout(() => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      results.canvas = true;
      console.log('%c✅ Canvas 元素存在', 'color: #10b981;');

      // 检查 Canvas 尺寸
      const rect = canvas.getBoundingClientRect();
      console.log(`Canvas 尺寸: ${rect.width.toFixed(0)}x${rect.height.toFixed(0)}`);

      if (rect.width < 100 || rect.height < 100) {
        results.issues.push('Canvas 尺寸异常');
        console.warn('%c⚠️ Canvas 尺寸可能太小', 'color: #f59e0b;');
      }
    } else {
      results.issues.push('Canvas 元素不存在');
      console.error('%c❌ Canvas 元素不存在', 'color: #ef4444;');
    }

    // 检查 3: 检查物体元素
    const objects = document.querySelectorAll('[class*="object"]');
    results.objects = objects.length;
    console.log(`检测到物体元素: ${objects.length}`);

    // 检查 4: 查找创建按钮并模拟点击
    const buttons = document.querySelectorAll('button');
    const createBtn = Array.from(buttons).find(b =>
      b.textContent.includes('创建') ||
      b.textContent.includes('⚡')
    );

    if (createBtn) {
      console.log('%c✅ 找到创建按钮', 'color: #10b981;');
      console.log('按钮文本:', createBtn.textContent.trim());

      // 模拟点击
      console.log('%c🧪 模拟点击创建按钮...', 'color: #94a3b8;');
      createBtn.click();

      // 等待渲染
      setTimeout(() => {
        const newObjects = document.querySelectorAll('[class*="object"]');
        console.log(`点击后物体数量: ${newObjects.length}`);

        if (newObjects.length > results.objects) {
          console.log('%c🎉 创建功能正常！物体已添加', 'color: #10b981; font-size: 14px; font-weight: bold;');
        } else {
          console.warn('%c⚠️ 未检测到物体增加', 'color: #f59e0b;');
          console.log('可能原因:');
          console.log('  1. 物体在 3D Canvas 内部（需要检查 3D 渲染）');
          console.log('  2. 物体被隐藏或透明');
          console.log('  3. 状态更新未触发重新渲染');
        }

        // 最终报告
        console.log('%c📊 诊断报告:', 'font-size: 14px; color: #6366f1; font-weight: bold;');
        console.table({
          'React 加载': results.react ? '✅' : '❌',
          'Canvas 存在': results.canvas ? '✅' : '❌',
          '创建按钮': createBtn ? '✅' : '❌',
          '初始物体': results.objects,
          '点击后物体': newObjects.length,
          '发现问题': results.issues.length || '无'
        });

        if (results.issues.length > 0) {
          console.warn('%c⚠️ 发现的问题:', 'color: #f59e0b;');
          results.issues.forEach(issue => console.warn('  -', issue));
        }

        // 检查 Three.js 场景
        const threeInfo = (window as any).__THREE__;
        if (threeInfo) {
          console.log('%c📦 Three.js 信息:', 'color: #94a3b8;');
          console.log('版本:', threeInfo.REVISION || '未知');
        }

      }, 1000);
    } else {
      results.issues.push('未找到创建按钮');
      console.error('%c❌ 未找到创建按钮', 'color: #ef4444;');
    }
  }, 1000);

  // 监听错误
  const originalError = console.error;
  console.error = function(...args) {
    if (args[0] && typeof args[0] === 'string' && args[0].includes('error')) {
      results.issues.push(args[0]);
    }
    originalError.apply(console, args);
  };

  console.log('%c💡 提示: 2秒后将显示完整诊断结果', 'color: #94a3b8;');
})();
