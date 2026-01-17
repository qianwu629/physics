# Ralph Loop Local (修复版)

> **修复版本**: 修复 Windows 环境下的 Bash 转义问题
> **基于**: Ralph Wiggum Technique
> **最后更新**: 2026-01-09

---

## 技能描述

使用自主迭代循环逐步完善项目。每次迭代专注于小步改进，通过反复检查和调整来推进项目进度。

**修复内容**:
- ✅ 使用跨平台的 Python 脚本替代复杂 Bash 命令
- ✅ 避免特殊字符转义问题
- ✅ 支持状态持久化

---

## 使用方法

### 启动 Ralph Loop
```
/ralph-loop-local
```

### 取消 Ralph Loop
```
/ralph-loop-local:cancel
```

---

## 配置文件

状态文件位置: `.claude/ralph-loop.local.md`

格式:
```markdown
# Ralph Loop 迭代状态

iteration: 6
max_iterations: 30
status: in_progress
last_update: 2026-01-09

## 当前任务
- [ ] 任务 1
- [ ] 任务 2
```

---

## 迭代流程

1. **读取状态**: 从 `.claude/ralph-loop.local.md` 读取当前迭代次数
2. **分析项目**: 检查项目状态和待办事项
3. **执行任务**: 完成一个小任务
4. **更新状态**: 更新迭代次数和任务完成情况
5. **生成报告**: 记录本次迭代的成果

---

## Python 辅助脚本

如果需要读取迭代次数，使用以下 Python 脚本（跨平台）:

```python
import re
from pathlib import Path

def get_iteration():
    """获取当前迭代次数"""
    state_file = Path(".claude/ralph-loop.local.md")
    if not state_file.exists():
        return 0

    content = state_file.read_text(encoding="utf-8")
    match = re.search(r"iteration:\s*(\d+)", content)
    return int(match.group(1)) if match else 0

def update_iteration(iteration: int, status: str = "in_progress"):
    """更新迭代次数"""
    state_file = Path(".claude/ralph-loop.local.md")
    content = state_file.read_text(encoding="utf-8") if state_file.exists() else ""

    # 更新 iteration 行
    content = re.sub(r"iteration:\s*\d+", f"iteration: {iteration}", content)
    content = re.sub(r"status:\s*\w+", f"status: {status}", content)

    state_file.write_text(content, encoding="utf-8")
```

---

## Physis 3 项目特定配置

**项目**: 物理仿真器（Physis 3）
**当前完成度**: 75%
**目标**: 完成 P0 核心功能

### P0 待办事项（按优先级）

1. **前端 UI 交互细节**
   - [ ] 参数控制面板优化
   - [ ] 3D 视图交互增强
   - [ ] 数据可视化组件（DataChart.tsx）

2. **数据层完整集成**
   - [ ] MySQL 连接配置
   - [ ] Redis 实现优化
   - [ ] MinIO API 实现

3. **P0 物理场景扩展**
   - [ ] 碰撞检测场景（动量守恒）
   - [ ] 弹簧振子场景（简谐运动）

4. **补充单元测试**
   - [ ] 前端组件测试（目标 >80%）
   - [ ] 后端 API 测试（目标 >80%）

---

## 注意事项

1. **小步迭代**: 每次只完成一个小任务
2. **及时保存**: 每次迭代后更新状态文件
3. **保留历史**: 在状态文件中记录迭代历史
4. **跨平台**: 使用 Python 或 Node.js 脚本替代复杂 Bash 命令

---

*修复版本创建于 2026-01-09*
