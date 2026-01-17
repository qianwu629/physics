/**
 * .prettierrc.js - Prettier 配置文件
 */

module.exports = {
  // 代码行宽限制
  printWidth: 100,

  // 缩进空格数
  tabWidth: 2,

  // 使用空格而不是 tabs
  useTabs: false,

  // 语句末尾添加分号
  semi: true,

  // 使用单引号而不是双引号
  singleQuote: true,

  // 对象属性是否添加引号
  quoteProps: 'as-needed',

  // JSX 文件中使用双引号
  jsxSingleQuote: false,

  // 尾随逗号
  trailingComma: 'es5',

  // 对象字面量大括号内的空格
  bracketSpacing: true,

  // 多行 JSX 元素的 > 单独一行
  bracketSameLine: false,

  // 箭头函数的参数是否使用括号
  arrowParens: 'always',

  // 格式化范围
  rangeStart: 0,
  rangeEnd: Infinity,

  // 是否只解析错误
  requirePragma: false,

  // 是否插入 pragma 标记
  insertPragma: false,

  // 换行符类型
  endOfLine: 'lf',

  // Vue 文件中 script 和 style 标签的缩进
  vueIndentScriptAndStyle: false,

  // HTML 空白敏感度
  htmlWhitespaceSensitivity: 'css',

  // Markdown 换行策略
  proseWrap: 'preserve',

  // HTML 文件是否使用单引号
  htmlSingleQuote: false,

  // 嵌入式语言格式化
  embeddedLanguageFormatting: 'auto',

  // 单属性标签
  singleAttributePerLine: false,

  // 忽略文件
  overrides: [
    {
      files: '*.json',
      options: {
        tabWidth: 2,
        trailingComma: 'none',
      },
    },
    {
      files: '*.md',
      options: {
        proseWrap: 'always',
        tabWidth: 2,
      },
    },
    {
      files: '*.css',
      options: {
        singleQuote: false,
      },
    },
  ],
};
