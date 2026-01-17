# MCP Memory Service 测试计划

> **创建时间**: 2026-01-06
> **目的**: 确保下次对话能继续测试 mcp-memory-server

---

## 一、配置状态

✅ **已完成配置**:
- GitHub 仓库: `doobidoo/mcp-memory-service`
- 版本: v8.70.0 (本地)
- 配置文件: `C:\Users\ASUS\.claude.json`
- 存储后端: SQLite-vec
- 两个小模型已启用

⚠️ **待用户操作**: 重启 Claude Code

---

## 二、测试检查清单

### 第一步：验证服务启动
```bash
# 重启 Claude Code 后，首先运行:
check_database_health()
```

**预期结果**:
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

### 第二步：测试存储功能
```bash
store_memory(
  content="这是测试记忆：用户喜欢用 Python 进行物理仿真",
  tags=["test", "physics", "python"],
  memory_type="note"
)
```

**预期结果**:
```json
{
  "success": true,
  "message": "Memory stored successfully",
  "content_hash": "abc123..."
}
```

### 第三步：测试语义检索
```bash
retrieve_memory(
  query="物理仿真",
  n_results=3
)
```

**预期结果**: 应该返回刚才存储的测试记忆，`similarity_score` > 0.5

### 第四步：测试标签搜索
```bash
search_by_tag(tags=["test"])
```

### 第五步：测试分页浏览
```bash
list_memories(page=1, page_size=10)
```

### 第六步：测试缓存统计
```bash
get_cache_stats()
```

### 第七步：访问 Web 仪表板
```
http://localhost:8000
```

---

## 三、故障排查命令

### 如果服务未启动
```bash
# 手动测试
python -m mcp_memory_service.server
```

### 查看数据库位置
```bash
# Windows
echo %LOCALAPPDATA%\mcp-memory\sqlite_vec.db

# 或在 Python 中
import os
print(os.path.join(os.getenv('LOCALAPPDATA'), 'mcp-memory', 'sqlite_vec.db'))
```

### 检查环境变量
```bash
echo %PYTHONPATH%
echo %MCP_MEMORY_STORAGE_BACKEND%
```

---

## 四、快速验证命令（复制粘贴）

```
请在重启 Claude Code 后，依次执行以下命令：

1. check_database_health()
2. store_memory(content="测试记忆：这是一个物理仿真项目", tags=["test"])
3. retrieve_memory(query="物理仿真")
4. list_memories()
5. get_cache_stats()
```

---

## 五、配置文件位置

- **Claude 配置**: `C:\Users\ASUS\.claude.json`
- **源码路径**: `C:\Users\ASUS\admin\src\mcp_memory_service`
- **数据库**: `%LOCALAPPDATA%\mcp-memory\sqlite_vec.db`
- **日志**: `%LOCALAPPDATA%\mcp-memory\logs\`

---

## 六、MCP 工具完整列表（7个）

1. `store_memory` - 存储记忆
2. `retrieve_memory` - 语义检索
3. `search_by_tag` - 标签搜索
4. `delete_memory` - 删除记忆
5. `check_database_health` - 健康检查
6. `list_memories` - 分页浏览
7. `get_cache_stats` - 缓存统计

---

## 七、下一步操作

1. **立即**: 重启 Claude Code
2. **重启后**: 运行 `check_database_health()`
3. **成功后**: 依次执行测试 1-6
4. **完成后**: 配置自动记录对话功能

---

*此文件确保测试计划不会因会话关闭而丢失*
