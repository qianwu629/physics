/**
 * Prettier 代码格式化配置
 */

module.exports = {
  // 行宽
  printWidth: 100,

  // 缩进空格数
  tabWidth: 2,

  // 使用空格缩进
  useTabs: false,

  // 语句末尾加分号
  semi: true,

  // 使用单引号
  singleQuote: true,

  // 对象属性引号策略
  quoteProps: 'as-needed',

  // JSX 使用单引号
  jsxSingleQuote: false,

  // 尾随逗号
  trailingComma: 'es5',

  // 对象大括号内部空格
  bracketSpacing: true,

  // 多行 HTML 元素 > 单独一行
  bracketSameLine: false,

  // 箭头函数参数括号
  arrowParens: 'always',

  // 格式化范围
  rangeStart: 0,
  rangeEnd: Infinity,

  // 是否解析 JSX
  jsxBracketSameLine: false,

  // 换行符
  endOfLine: 'lf',

  // Vue 文件缩进 <script> 和 <style>
  vueIndentScriptAndStyle: false,

  // HTML 空白敏感度
  htmlWhitespaceSensitivity: 'css',

  // 行尾换行
  proseWrap: 'preserve',

  // HTML 引号
  htmlSingleQuote: false,

  // 结束标签换行
  endOfLine: 'lf',

  // 嵌套打印
  embeddedLanguageFormatting: 'auto',

  // 单一属性标签
  singleAttributePerLine: false,

  // 忽略文件
  overrides: [
    {
      files: '*.json',
      options: {
        tabWidth: 2,
      },
    },
    {
      files: '*.md',
      options: {
        proseWrap: 'always',
      },
    },
  ],
};
