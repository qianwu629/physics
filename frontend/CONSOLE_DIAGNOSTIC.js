/**
 * 场景编辑器浏览器控制台诊断工具
 *
 * 使用方法：
 * 1. 访问 http://localhost:5176
 * 2. 点击"编辑"按钮进入编辑模式
 * 3. 按 F12 打开控制台
 * 4. 复制粘贴此脚本并运行
 */

(function() {
  console.log('%c=== 场景编辑器诊断工具 ===', 'font-size: 16px; font-weight: bold; color: #60a5fa;');

  // 检查1: Canvas元素
  const canvas = document.querySelector('canvas');
  if (!canvas) {
    console.error('❌ Canvas 未找到！');
    return;
  }
  console.log('✅ Canvas 已找到:', {
    width: canvas.width,
    height: canvas.height,
    className: canvas.className
  });

  // 检查2: React组件状态
  console.log('\n📊 React 组件检查:');
  const rootElement = document.getElementById('root');
  if (rootElement) {
    console.log('✅ React Root 存在');
  }

  // 检查3: 物体列表
  console.log('\n📋 物体列表检查:');
  const objectList = document.querySelector('[class*="objects-list"]');
  if (objectList) {
    const text = objectList.textContent;
    console.log('物体列表内容:', text);

    const count = text.match(/物体列表\s*\((\d+)\)/);
    if (count) {
      const objectCount = parseInt(count[1]);
      if (objectCount > 0) {
        console.log('%c✅ 已创建 ' + objectCount + ' 个物体', 'color: #34d399; font-weight: bold;');
      } else {
        console.log('⚠️ 物体列表为空，请先创建物体');
      }
    }
  }

  // 检查4: 按钮状态
  console.log('\n🔘 按钮状态:');
  const buttons = document.querySelectorAll('button');
  buttons.forEach(btn => {
    const text = btn.textContent;
    if (text.includes('编辑')) {
      console.log('编辑按钮:', text.trim());
    }
    if (text.includes('创建') || text.includes('➕')) {
      console.log('创建按钮:', text.trim());
    }
  });

  console.log('\n%c=== 诊断完成 ===', 'font-size: 16px; font-weight: bold; color: #60a5fa;');
})();
