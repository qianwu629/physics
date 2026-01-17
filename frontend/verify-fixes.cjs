/**
 * 快速验证脚本 - 确认所有修复已应用
 */

const fs = require('fs');
const path = require('path');

const results = [];

function checkFile(filePath, checks) {
  const content = fs.readFileSync(filePath, 'utf-8');
  console.log(`\n🔍 检查: ${path.basename(filePath)}`);

  for (const [name, pattern] of Object.entries(checks)) {
    const found = content.includes(pattern);
    const status = found ? '✅' : '❌';
    console.log(`  ${status} ${name}: ${found ? '已应用' : '未找到'}`);
    results.push({ file: path.basename(filePath), check: name, status: found ? 'PASS' : 'FAIL' });
  }
}

console.log('═══════════════════════════════════════════════════');
console.log('📋 场景编辑器修复验证');
console.log('═══════════════════════════════════════════════════');

// 检查 SceneEditor.tsx
checkFile(
  'src/components/sceneEditor/SceneEditor.tsx',
  {
    'Y坐标偏移映射': 'const yOffsetMap: Record<string, number>',
    '球体偏移2.0': 'sphere: 2.0',
    'Y坐标调整': 'position[1] + yOffset',
    'onClick事件处理': 'handleSceneClick(e)',
    'onPointerDown事件': '[SceneEditor] onPointerDown 触发'
  }
);

// 检查 useSceneEditor.ts
checkFile(
  'src/hooks/useSceneEditor.ts',
  {
    '颜色映射': 'const defaultColorMap: Record<ObjectType, string>',
    '亮蓝色球体': "[ObjectType.SPHERE]: '#3b82f6'",
    '物体创建': 'const createObject = useCallback',
    '场景数据更新': 'setSceneData((prev) =>'
  }
);

// 检查 SceneObjectRenderer.tsx
checkFile(
  'src/components/sceneEditor/SceneObjectRenderer.tsx',
  {
    '球体半径2.0': '<sphereGeometry args={[2.0, 32, 32]}',
    '自发光颜色': 'emissive="#3b82f6"',
    '自发光强度': 'emissiveIntensity={0.8}',
    '物体渲染日志': '[SceneObjectRenderer] 渲染物体:'
  }
);

console.log('\n═══════════════════════════════════════════════════');
console.log('📊 验证结果汇总');
console.log('═══════════════════════════════════════════════════');

const passed = results.filter(r => r.status === 'PASS').length;
const failed = results.filter(r => r.status === 'FAIL').length;
const total = results.length;

console.log(`总计: ${total} 项检查`);
console.log(`✅ 通过: ${passed} 项`);
console.log(`❌ 失败: ${failed} 项`);

if (failed === 0) {
  console.log('\n🎉 所有修复已正确应用！');
} else {
  console.log('\n⚠️ 部分修复未应用，请检查！');
  results.filter(r => r.status === 'FAIL').forEach(r => {
    console.log(`  ❌ ${r.file}: ${r.check}`);
  });
}

console.log('\n═══════════════════════════════════════════════════');
