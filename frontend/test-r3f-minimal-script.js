const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
    const testFile = 'file:///D:/cty/my_code/physis3/frontend/test-r3f-minimal.html';
    console.log('打开测试页面:', testFile);
    await page.goto(testFile);
    console.log('等待渲染...');
    await page.waitForTimeout(3000);

    // 截图
    await page.screenshot({ path: 'D:/cty/my_code/physis3/frontend/test-r3f-minimal-screenshot.png', fullPage: true });
    console.log('截图已保存');

    // 检查Canvas
    const diagnostic = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      if (!canvas) return { error: 'Canvas not found' };

      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      const pixels = new Uint8Array(4);
      gl.readPixels(
        Math.floor(canvas.width / 2),
        Math.floor(canvas.height / 2),
        1, 1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        pixels
      );

      return {
        canvasSize: { width: canvas.width, height: canvas.height },
        centerPixel: Array.from(pixels),
        hasColor: pixels[3] > 0
      };
    });

    console.log('诊断结果:', JSON.stringify(diagnostic, null, 2));

    if (diagnostic.hasColor) {
      console.log('✅ 测试成功！React Three Fiber工作正常');
    } else {
      console.log('❌ 测试失败！Canvas为空');
    }

    // 保持浏览器打开以便观察
    console.log('保持浏览器打开5秒以便观察...');
    await page.waitForTimeout(5000);
  } finally {
    await browser.close();
  }
})();
