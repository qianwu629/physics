# MCP Memory Service 配置文档

> **版本**: 8.70.0
> **配置日期**: 2026-01-06
> **状态**: ✅ 已配置并启用

---

## 一、项目概述

MCP Memory Service 是一个基于向量语义搜索的持久化记忆服务，支持自动记录对话、语义检索和质量管理。

**GitHub 仓库**: `heinrichkrupp/mcp-memory-service` (或相关分支)
**源码位置**: `C:\Users\ASUS\admin\src\mcp_memory_service`

---

## 二、内置的两个小模型

### 1. **all-MiniLM-L6-v2** (嵌入模型)
- **用途**: 将文本转换为向量嵌入，用于语义搜索
- **类型**: ONNX 嵌入模型 (PyTorch-free)
- **位置**: `embeddings/onnx_embeddings.py`
- **模型文件**: `all-MiniLM-L6-v2.onnx`
- **特点**: 轻量级、快速、支持 CPU 推理

### 2. **ms-marco-MiniLM-L-6-v2** (质量评分模型)
- **用途**: 对存储的记忆进行质量评分 (0.0-1.0)
- **类型**: ONNX Cross-Encoder 模型
- **位置**: `quality/onnx_ranker.py`
- **模型文件**: `ms-marco-MiniLM-L-6-v2.onnx`
- **特点**: 用于质量提升搜索和记忆保留策略

---

## 三、当前 MCP 配置

### .claude.json 配置
```json
{
  "mcpServers": {
    "memory": {
      "type": "stdio",
      "command": "python",
      "args": ["-m", "mcp_memory_service.server"],
      "env": {
        "MCP_MEMORY_STORAGE_BACKEND": "sqlite_vec",
        "MCP_HTTP_ENABLED": "true",
        "MCP_HTTP_PORT": "8000",
        "MCP_OAUTH_ENABLED": "false",
        "PYTHONPATH": "C:\\Users\\ASUS\\admin\\src"
      }
    }
  }
}
```

### 环境变量说明
| 变量 | 值 | 说明 |
|------|-----|------|
| `MCP_MEMORY_STORAGE_BACKEND` | `sqlite_vec` | 使用 SQLite 向量数据库 |
| `MCP_HTTP_ENABLED` | `true` | 启用 HTTP 接口 |
| `MCP_HTTP_PORT` | `8000` | HTTP 端口 |
| `MCP_OAUTH_ENABLED` | `false` | 禁用 OAuth (本地开发) |
| `PYTHONPATH` | `C:\Users\ASUS\admin\src` | 源码路径 |

---

## 四、完整功能列表

### 核心 MCP 工具 (7个)

| 工具名 | 功能 | 用途 |
|--------|------|------|
| `store_memory` | 存储记忆 | 保存重要信息、决策、偏好 |
| `retrieve_memory` | 语义检索 | 根据语义搜索相关记忆 |
| `search_by_tag` | 标签搜索 | 按分类标签过滤记忆 |
| `delete_memory` | 删除记忆 | 按 hash 删除单个记忆 |
| `check_database_health` | 健康检查 | 查看数据库状态、统计信息 |
| `list_memories` | 列表浏览 | 分页浏览所有记忆 |
| `get_cache_stats` | 缓存统计 | 性能监控缓存命中率 |

### 高级功能

#### 1. 质量系统 (Memento-Inspired Quality System)
- **本地模型**: `ms-marco-MiniLM-L-6-v2` ONNX Ranker
- **功能**:
  - 自动质量评分 (0.0-1.0)
  - 质量提升搜索 (Quality-Boosted Search)
  - 基于质量的保留策略

#### 2. 整合功能 (Consolidation)
- **衰减** (Decay): 按记忆类型设置保留期
- **关联** (Associations): 发现记忆间的语义关联
- **聚类** (Clustering): DBSCAN 聚类算法
- **压缩** (Compression): 生成摘要减少冗余
- **遗忘** (Forgetting): 删除低质量不常用记忆

#### 3. 自动备份
- **间隔**: 每日/每周/每月
- **保留期**: 可配置 (默认 7 天)
- **最大备份数**: 可配置 (默认 10 个)

#### 4. 图数据库 (v8.51.0+)
- **模式**: `dual_write` (双写模式)
- **存储**: `memory_graph` 表 + `metadata.associations`
- **用途**: 存储记忆间的关联关系

---

## 五、自动记录对话配置

### 方法 1: 通过 PostToolUse Hook (推荐)

在 `.claude/settings.json` 中添加 Hook：

```json
{
  "hooks": {
    "PostToolUse": {
      "command": "python",
      "args": [
        "-c",
        "import sys; from mcp_memory_service.client import MemoryClient; client = MemoryClient(); client.store_auto(sys.stdin.read())"
      ]
    }
  }
}
```

### 方法 2: 手动调用 store_memory

在对话结束时，我可以主动调用 `store_memory` 工具保存重要内容。

---

## 六、启用质量系统的配置

### 环境变量配置

```bash
# 质量系统主开关
MCP_QUALITY_SYSTEM_ENABLED=true

# 质量评分提供者
MCP_QUALITY_AI_PROVIDER=local

# 本地 ONNX 模型配置
MCP_QUALITY_LOCAL_MODEL=ms-marco-MiniLM-L-6-v2
MCP_QUALITY_LOCAL_DEVICE=cpu

# 质量提升搜索 (可选)
MCP_QUALITY_BOOST_ENABLED=false
MCP_QUALITY_BOOST_WEIGHT=0.3
```

---

## 七、数据库位置

### SQLite-Vec 数据库
- **默认路径**: `%LOCALAPPDATA%\mcp-memory\sqlite_vec.db`
- **当前路径**: 由 `MCP_MEMORY_SQLITE_PATH` 环境变量控制
- **备份路径**: `%LOCALAPPDATA%\mcp-memory\backups\`

---

## 八、验证配置

### 检查 MCP 服务器状态
```bash
# 重启 Claude Code 后，运行:
claude mcp list
```

### 测试工具调用
```
check_database_health
```

### 预期输出
```json
{
  "status": "healthy",
  "backend": "sqlite_vec",
  "total_memories": 0,
  "database_info": {
    "path": "C:\\Users\\ASUS\\AppData\\Local\\mcp-memory\\sqlite_vec.db"
  }
}
```

---

## 九、待配置功能

### 1. 自动记录对话
- [ ] 配置 PostToolUse Hook
- [ ] 测试自动存储

### 2. 质量系统
- [ ] 下载 ONNX 模型 (首次使用自动下载)
- [ ] 验证质量评分功能

### 3. 整合功能
- [ ] 设置整合调度
- [ ] 配置保留策略

---

## 十、故障排除

### 模型未自动下载
```bash
# 手动下载 ONNX 模型
python -c "
from mcp_memory_service.embeddings.onnx_embeddings import ONNXEmbeddingModel
ONNXEmbeddingModel.download_model()
"
```

### 数据库权限错误
```bash
# 检查目录权限
icacls "%LOCALAPPDATA%\mcp-memory"
```

### MCP 服务器未启动
```bash
# 手动测试启动
python -m mcp_memory_service.server
```

---

*本文档由 Ralph Loop 自动生成 - 第 1 次迭代*
