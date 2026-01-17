---
name: mcp-tools-guide
description: 当需要在网页抓取、代码搜索、文档查询或浏览器自动化等任务中选择 MCP 工具时使用。当需要在获取文档等复杂任务中组合使用多个 MCP 服务器时也使用。
---

# MCP 工具使用指南

## 概述

**核心原则**：根据任务类型选择合适的工具，而不是基于工具功能重叠来选择。

当多个 MCP 工具可以执行相似任务时，优先考虑：
- **性能**：批量操作使用更快的工具
- **上下文效率**：更低的 Token 使用量
- **任务匹配度**：专业化 vs 通用工具

## 使用场景

```mermaid
graph TD
    Start{需要使用外部工具？} --> Web{与网页相关？}
    Web -->|是| WType{网页任务类型？}
    WType -->|交互式浏览| Playwright[Playwright]
    WType -->|调试/分析| Chrome[Chrome DevTools]
    WType -->|批量获取| Fetch[Fetch MCP]
    WType -->|搜索引擎| Search[Open WebSearch/Exa]
    WType -->|仓库文档| Deepwiki[Deepwiki]
    WType -->|代码上下文| ExaCode[Exa Code]

    Web -->|否| Code{与代码相关？}
    Code -->|是| CType{代码任务类型？}
    CType -->|UI 组件| Shadcn[Shadcn]
    CType -->|代码示例| ExaCode2[Exa Code]

    Code -->|否| Other[检查其他工具]
    Other --> MilkTea[Milk Tea]

    style Playwright fill:#ff9,stroke:#333
    style Fetch fill:#9f9,stroke:#333
    style ExaCode fill:#99f,stroke:#333
```

## 快速查找

| 任务 | 推荐工具 | 原因 |
|------|-----------------|-----|
| **交互式浏览** | Playwright | 完整浏览器自动化、JavaScript 执行 |
| **快速内容获取** | Fetch MCP | 快速，直接返回 Markdown |
| **网络搜索** | Open WebSearch | 多引擎（DuckDuckGo/Bing/Brave） |
| **代码上下文搜索** | Exa Code | 高质量代码上下文，涵盖 API/库/SDK |
| **GitHub 仓库文档** | Deepwiki | 将仓库文档转换为 Markdown |
| **UI 组件** | Shadcn | React 组件库查询 |
| **深度调试分析** | Chrome DevTools | 网络、控制台、性能 |

## 工具详解

### 浏览器自动化

#### Playwright (`mcp__Playwright__*`)
**最适合**：交互式网页浏览、表单填写、截图

**核心功能**：
- 导航、点击、输入、悬停
- 在页面上下文中执行 JavaScript
- 处理对话框、文件上传
- 截图和无障碍快照

**使用场景**：
- 需要与动态页面交互（React、SPA）
- 需要表单提交或登录
- 需要视觉验证（截图）
- 复杂的用户交互流程

**性能**：中等（完整浏览器开销）

#### Chrome DevTools (`mcp__chrome-devtools__*`)
**最适合**：深度调试和分析

**核心功能**：
- 网络请求监控
- 控制台消息分析
- 性能分析
- 元素检查

**使用场景**：
- 需要分析 API 调用
- 调试 JavaScript 错误
- 性能问题
- 需要详细的页面结构

**性能**：中等（Chrome DevTools 协议）

### 内容获取

#### Fetch (`mcp__fetch__fetch`)
**最适合**：快速批量内容检索

**核心功能**：
- 直接 HTTP 获取
- 转换为 Markdown
- 可配置长度限制
- 图片 URL 提取

**使用场景**：
- 已知 URL 需要获取
- 批量文档阅读
- 不需要 JavaScript 执行
- 性能关键

**性能**：快速（无浏览器开销）

**Chrono 项目实例**：
```python
# 并行获取 20+ 个 Chrono 文档页面
for url in chrono_doc_urls:
    content = fetch(url, maxLength=20000)
```

### 搜索与发现

#### Open WebSearch (`mcp__open-websearch__*`)
**最适合**：通用网络搜索

**核心功能**：
- 多引擎：DuckDuckGo、Bing、Brave
- 平台特定获取器（CSDN、掘金、GitHub）
- 可配置结果限制

**使用场景**：
- 需要最新信息
- 搜索中文技术平台
- 发现新资源

#### Exa Web Search (`mcp__exa__web_search_exa`)
**最适合**：AI 驱动的实时爬取搜索

**核心功能**：
- AI 排序结果
- 实时爬取模式
- 上下文优化

**使用场景**：
- 需要高质量、相关结果
- 通用搜索引擎返回噪音
- 愿意等待 AI 处理

### 代码与文档

#### Exa Code (`mcp__exa__get_code_context_exa`)
**最适合**：代码相关上下文搜索

**核心功能**：
- 高质量代码上下文
- 涵盖 API、库、SDK
- 可配置 Token 数量

**使用场景**：
- 任何代码相关查询
- 需要实现模式
- 库集成示例

#### Deepwiki (`mcp__mcp-deepwiki__deepwiki_fetch`)
**最适合**：GitHub 仓库文档查询

**核心功能**：
- 获取 deepwiki.com 仓库文档
- 返回 Markdown
- 单个或聚合模式

**使用场景**：
- 理解开源项目
- 快速仓库文档
- 仓库：所有者/名称或关键词

### 专用工具

#### Shadcn (`mcp__shadcn__*`)
**最适合**：React UI 组件库

**核心功能**：
- 搜索组件
- 获取安装命令
- 查看使用示例

**使用场景**：
- 构建 React UI
- 需要组件参考
- 安装和集成

## 组合策略

### 策略 1：发现 + 批量获取（Chrono 模式）

**使用场景**：从网站收集综合文档

```python
# 步骤 1：交互式发现
navigate("https://api.projectchrono.org/")
snapshot()  # 获取网站结构

# 步骤 2：提取所有文档 URL
# （分析快照，构建 URL 列表）

# 步骤 3：并行批量获取
for url in doc_urls:
    fetch(url)  # 快速、并行、无浏览器开销
```

**为什么有效**：
- Playwright 处理复杂导航
- Fetch 高效处理批量操作
- 总时间：约 2 分钟 vs 纯浏览器约 10 分钟

### 策略 2：网络搜索 + 内容获取

**使用场景**：研究特定问题

```python
# 步骤 1：搜索资源
results = search("Chrono electromagnetic field tutorial")

# 步骤 2：获取有希望的结果
for url in results[:3]:
    content = fetch(url)
    # 分析相关性
```

### 策略 3：代码上下文搜索

**使用场景**：查找代码实现模式

```python
# 使用 Exa Code 搜索特定实现
context = get_code_context_exa(
    query="Three.js instanced mesh rendering",
    tokensNum=5000
)
# 获取高质量代码示例和上下文
```

## 常见错误

### 错误 1：对所有事情都使用 Playwright

**问题**：为简单内容获取启动完整浏览器

```python
# ❌ 慢：每个页面的浏览器开销
for url in 50_urls:
    playwright_navigate(url)
    playwright_snapshot()

# ✅ 快速：直接 HTTP 获取
for url in 50_urls:
    fetch(url)  # 快 10 倍
```

**修复**：已知 URL 使用 Fetch，交互使用 Playwright

### 错误 2：不组合工具

**问题**：组合更好时使用单个工具

```python
# ❌ 仅网络搜索
search("Chrono electromagnetic docs")

# ✅ 搜索 + 获取
results = search("Chrono electromagnetic docs")
for url in results[:3]:
    fetch(url)  # 获取完整内容
```

**修复**：以工作流思考，而非单个操作

### 错误 3：忽略专用工具

**问题**：通用搜索而不用专用工具

```python
# ❌ 通用搜索 React 组件
search("shadcn button component props")

# ✅ 使用专用工具
shadcn_view_items(["@shadcn/button"])
# 直接获取组件 API 和示例
```

**修复**：优先使用专用工具（Shadcn、Deepwiki 等）

## 性能对比

| 操作 | 工具 | 时间 | Token 使用 |
|-----------|------|------|-------------|
| 获取 20 页 | Playwright | 约 3 分钟 | 高（快照） |
| 获取 20 页 | Fetch | 约 30 秒 | 中（Markdown） |
| 搜索代码 | Open WebSearch | 中 | 高（搜索结果） |
| 搜索代码 | Exa Code | 中 | 中（上下文） |

## 实际影响：Chrono 项目

**任务**：创建 Chrono 引擎技能文档

**没有策略时**：
- 对所有 20+ 页使用 Playwright → 10+ 分钟
- 总计：约 15 分钟，100k+ tokens

**使用 MCP 指南**：
- Playwright：仅发现（5 页）
- Fetch：批量内容（20 页）
- 总计：约 3 分钟，约 15k tokens

**节省**：快 5 倍，少用 6.5 倍 Token

## 红旗 - 错误的工具选择

- Fetch 可以工作时使用 Playwright
- 多步任务使用单工具方法
- 不使用专用工具（UI 组件用 Shadcn、仓库文档用 Deepwiki）
- 代码查询用通用搜索而非 Exa Code

**所有这些都意味着：重新考虑工具选择。**
