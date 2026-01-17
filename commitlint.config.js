module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [2, 'always', [
      'feat',     // 新功能
      'fix',      // Bug 修复
      'docs',     // 文档更新
      'style',    // 代码格式调整（不影响功能）
      'refactor', // 重构（既不是新功能也不是 Bug 修复）
      'perf',     // 性能优化
      'test',     // 测试相关
      'chore',    // 构建过程或辅助工具变更
      'revert',   // 回滚之前的提交
    ]],
    'scope-enum': [2, 'always', [
      'frontend', // 前端相关
      'backend',  // 后端相关
      'physics',  // 物理引擎相关
      'api',      // API 端点相关
      'database', // 数据库相关
      'ci',       // CI/CD 相关
      'docs',     // 文档相关
      'test',     // 测试相关
    ]],
    'subject-case': [0], // 允许任意大小写
    'subject-max-length': [2, 'always', 72],
    'body-max-line-length': [2, 'always', 100],
  },
};
