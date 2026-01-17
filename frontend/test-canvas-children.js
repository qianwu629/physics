// Canvas渲染诊断脚本 - 检查Scene组件是否被正确渲染到Canvas
const fs = require('fs');
const path = require('path');

const OUTPUT_FILE = path.join(__dirname, 'canvas-children-diagnostic.json');
const SCREENSHOT_FILE = path.join(__dirname, 'canvas-screenshot.png');

async function diagnoseCanvas(browser) {
  console.log('🔍 开始诊断Canvas渲染...\n');

  const page = await browser.newPage();

  try {
    // 导航到应用
    console.log('📄 加载页面: http://localhost:5173');
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(3000); // 等待React渲染

    // 截图
    await page.screenshot({ path: SCREENSHOT_FILE, fullPage: true });
    console.log('📸 截图已保存:', SCREENSHOT_FILE);

    // 诊断Canvas
    const diagnostic = await page.evaluate(() => {
      const result = {
        timestamp: new Date().toISOString(),
        viewport: { width: window.innerWidth, height: window.innerHeight },
        canvas: null,
        sceneComponent: null,
        reactFiber: null,
        error: null
      };

      try {
        // 1. 查找Canvas元素
        const canvas = document.querySelector('canvas');
        if (!canvas) {
          result.error = 'Canvas element not found';
          return result;
        }

        // Canvas基本信息
        result.canvas = {
          found: true,
          width: canvas.width,
          height: canvas.height,
          clientWidth: canvas.clientWidth,
          clientHeight: canvas.clientHeight,
          classes: Array.from(canvas.classList),
          contextType: null,
          hasContent: false
        };

        // 2. 检查WebGL上下文
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        if (gl) {
          result.canvas.contextType = gl.constructor.name;

          // 读取Canvas中心像素
          const centerX = Math.floor(canvas.width / 2);
          const centerY = Math.floor(canvas.height / 2);
          const pixels = new Uint8Array(4);
          gl.readPixels(centerX, centerY, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          result.canvas.centerPixel = Array.from(pixels);
          result.canvas.hasContent = pixels[3] > 0; // Alpha > 0
        }

        // 3. 检查React Three Fiber的内部状态
        const fiberKey = Object.keys(canvas).find(key =>
          key.startsWith('__reactFiber') || key.startsWith('__reactInternalInstance')
        );

        if (fiberKey) {
          const fiber = canvas[fiberKey];
          result.reactFiber = {
            hasFiber: !!fiber,
            hasChild: false,
            childType: null,
            memoizedState: null,
            elementType: null
          };

          if (fiber) {
            result.reactFiber.elementType = fiber.elementType?.displayName || fiber.elementType?.name || fiber.type?.displayName || fiber.type?.name || 'unknown';
            result.reactFiber.hasChild = !!fiber.child;

            if (fiber.child) {
              const child = fiber.child;
              result.reactFiber.childType = child.elementType?.displayName || child.elementType?.name || child.type?.displayName || child.type?.name || 'unknown';
              result.reactFiber.childElementType = typeof child.elementType;

              // 检查child的child
              if (fiber.child.child) {
                result.reactFiber.hasGrandChild = true;
                result.reactFiber.grandChildType = fiber.child.child.elementType?.displayName || fiber.child.child.elementType?.name || 'unknown';
              }
            }

            // 检查memoizedState
            if (fiber.memoizedState) {
              result.reactFiber.memoizedState = {
                hasState: true,
                keys: Object.keys(fiber.memoizedState).slice(0, 5) // 只显示前5个key
              };
            }
          }
        }

        // 4. 检查DOM中的React组件
        const rootElement = document.querySelector('#root') || document.querySelector('body');
        if (rootElement && rootElement[fiberKey]) {
          let fiber = rootElement[fiberKey];
          let depth = 0;
          const maxDepth = 50; // 限制搜索深度

          // 搜索Canvas和Scene组件
          while (fiber && depth < maxDepth) {
            const componentName = fiber.elementType?.displayName || fiber.elementType?.name || fiber.type?.displayName || fiber.type?.name || '';

            if (componentName === 'Viewport3D') {
              result.sceneComponent = {
                found: true,
                hasChildren: !!fiber.child,
                childrenCount: 0
              };

              let child = fiber.child;
              while (child) {
                result.sceneComponent.childrenCount++;
                const childName = child.elementType?.displayName || child.elementType?.name || child.type?.displayName || child.type?.name || '';
                if (!result.sceneComponent.childNames) {
                  result.sceneComponent.childNames = [];
                }
                result.sceneComponent.childNames.push(childName);
                child = child.sibling;
              }

              break;
            }

            fiber = fiber.child || fiber.sibling;
            depth++;
          }
        }

      } catch (error) {
        result.error = error.message;
        result.errorStack = error.stack;
      }

      return result;
    });

    console.log('\n📊 诊断结果:');
    console.log(JSON.stringify(diagnostic, null, 2));

    // 保存诊断结果
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(diagnostic, null, 2));
    console.log('\n💾 诊断结果已保存:', OUTPUT_FILE);

    // 分析结果
    console.log('\n🔬 分析:');
    if (diagnostic.error) {
      console.log('❌ 错误:', diagnostic.error);
    } else if (!diagnostic.canvas?.found) {
      console.log('❌ Canvas元素未找到');
    } else if (!diagnostic.canvas?.hasContent) {
      console.log('⚠️ Canvas存在但内容为空（透明像素）');
    } else if (!diagnostic.reactFiber?.hasChild) {
      console.log('❌ Canvas的Fiber节点没有子节点 - Scene组件未渲染');
      console.log('   这可能是React Three Fiber集成问题');
    } else if (diagnostic.reactFiber?.childType) {
      console.log('✅ Canvas有子节点:', diagnostic.reactFiber.childType);
      if (diagnostic.reactFiber.grandChildType) {
        console.log('✅ Canvas有孙节点:', diagnostic.reactFiber.grandChildType);
      }
    }

    if (diagnostic.sceneComponent?.found) {
      console.log('✅ Viewport3D组件已挂载');
      console.log('   子节点数量:', diagnostic.sceneComponent.childrenCount);
      console.log('   子节点名称:', diagnostic.sceneComponent.childNames?.join(', '));
    } else {
      console.log('❌ Viewport3D组件未找到');
    }

  } finally {
    await page.close();
  }
}

// 执行诊断
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });

  try {
    await diagnoseCanvas(browser);
  } catch (error) {
    console.error('❌ 诊断失败:', error);
  } finally {
    await browser.close();
  }
})();
