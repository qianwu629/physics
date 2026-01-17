#!/usr/bin/env python3
"""
自动记录对话到 MCP Memory Service

此脚本由 Claude Code 的 PostToolUse Hook 调用，
自动将对话内容存储到持久化记忆中。
"""

import sys
import os
import json
from pathlib import Path

def store_conversation(content: str, tags: list = None):
    """
    将对话内容存储到记忆服务

    Args:
        content: 对话内容
        tags: 可选的标签列表
    """
    try:
        from mcp_memory_service.services.memory_service import MemoryService
        from mcp_memory_service.storage.factory import create_storage_instance
        import asyncio

        async def store():
            # 获取数据库路径
            db_path = os.path.join(
                os.getenv('LOCALAPPDATA', os.path.expanduser('~/.local/share')),
                'mcp-memory',
                'sqlite_vec.db'
            )

            # 创建存储实例
            storage = await create_storage_instance(db_path, server_type="mcp")
            memory_service = MemoryService(storage)

            # 存储记忆
            result = await memory_service.store_memory(
                content=content,
                tags=tags or ["conversation", "auto-saved"],
                memory_type="conversation",
                metadata={
                    "source": "claude-code-auto-hook",
                    "timestamp": str(Path(db_path).stat().st_mtime) if os.path.exists(db_path) else None
                }
            )

            # 关闭存储
            await storage.close()
            return result

        # 运行异步函数
        result = asyncio.run(store())

        if result.get("success"):
            print(f"[Memory] Auto-saved conversation: {result.get('memory', {}).get('content_hash', 'unknown')}", file=sys.stderr)
        else:
            print(f"[Memory] Failed to save: {result.get('error', 'unknown error')}", file=sys.stderr)

    except Exception as e:
        print(f"[Memory] Error: {e}", file=sys.stderr)
        # 不抛出异常，避免影响 Hook 执行


if __name__ == "__main__":
    # 从 stdin 读取内容
    content = sys.stdin.read()

    if content and content.strip():
        store_conversation(content, tags=["auto-conversation"])
    else:
        print("[Memory] No content to save", file=sys.stderr)
