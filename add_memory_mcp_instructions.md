## 手动添加 Memory MCP 到 .claude.json

### 步骤 1：关闭 Claude Code

首先**完全关闭 Claude Code**（包括所有终端窗口）

### 步骤 2：编辑配置文件

打开文件：`C:\Users\ASUS\.claude.json`

找到项目：`"D:/cty/my_code/physis3"`

在该项目的 `mcpServers` 部分添加以下内容：

```json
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
```

### 修改后的配置应该类似这样：

```json
"D:/cty/my_code/physis3": {
  "allowedTools": [],
  "mcpContextUris": [],
  "mcpServers": {
    "chrome-devtools": { ... },
    "serena": { ... },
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
  },
  ...
}
```

### 步骤 3：保存并重启

1. 保存文件
2. 重新启动 Claude Code
3. Memory MCP 工具应该会自动加载

---

## 验证是否成功

重启后，在 Claude Code 中运行：

```bash
claude mcp list
```

应该能看到 `memory` 服务器在列表中。
