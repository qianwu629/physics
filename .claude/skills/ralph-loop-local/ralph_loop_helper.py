#!/usr/bin/env python3
"""
Ralph Loop 状态管理辅助脚本（跨平台版本）

修复 Windows 环境下的 Bash 转义问题，使用 Python 读取和更新状态。
"""

import re
import sys
from pathlib import Path
from datetime import datetime


def get_state_file_path() -> Path:
    """获取状态文件路径"""
    return Path(".claude/ralph-loop.local.md")


def read_state() -> dict:
    """读取当前状态"""
    state_file = get_state_file_path()

    if not state_file.exists():
        return {
            "iteration": 0,
            "max_iterations": 30,
            "status": "not_started",
            "last_update": None
        }

    content = state_file.read_text(encoding="utf-8")

    # 解析状态
    iteration_match = re.search(r"迭代[清单状态]?\s*[：:]\s*第?\s*(\d+)\s*次", content)
    iteration_match_alt = re.search(r"iteration[清单状态]?\s*[：:]\s*(\d+)", content, re.IGNORECASE)

    iteration = 0
    if iteration_match:
        iteration = int(iteration_match.group(1))
    elif iteration_match_alt:
        iteration = int(iteration_match_alt.group(1))

    max_iter_match = re.search(r"总迭代次数[：:]\s*(\d+)", content)
    max_iterations = int(max_iter_match.group(1)) if max_iter_match else 30

    status_match = re.search(r"状态[：:]\s*(\w+)", content)
    status = status_match.group(1) if status_match else "unknown"

    return {
        "iteration": iteration,
        "max_iterations": max_iterations,
        "status": status,
        "last_update": datetime.now().isoformat()
    }


def write_state(iteration: int, status: str = "in_progress", task_notes: str = ""):
    """写入状态"""
    state_file = get_state_file_path()
    state_file.parent.mkdir(parents=True, exist_ok=True)

    # 读取现有内容
    if state_file.exists():
        content = state_file.read_text(encoding="utf-8")
    else:
        content = "# Ralph Loop 迭代状态\n\n"

    # 更新迭代次数
    if re.search(r"迭代[清单状态]?\s*[：:]\s*第?\s*\d+\s*次", content):
        content = re.sub(
            r"迭代[清单状态]?\s*[：:]\s*第?\s*\d+\s*次",
            f"迭代：第 {iteration} 次",
            content
        )
    else:
        content = re.sub(
            r"iteration[清单状态]?\s*[：:]\s*\d+",
            f"iteration: {iteration}",
            content,
            flags=re.IGNORECASE
        )

    # 更新状态
    if re.search(r"状态[：:]\s*\w+", content):
        content = re.sub(r"状态[：:]\s*\w+", f"状态：{status}", content)
    else:
        content = re.sub(r"status[：:]\s*\w+", f"status: {status}", content, flags=re.IGNORECASE)

    # 更新时间戳
    if re.search(r"最后更新[：:].*", content):
        content = re.sub(
            r"最后更新[：:].*",
            f"最后更新：{datetime.now().strftime('%Y-%m-%d')}",
            content
        )

    # 添加任务笔记
    if task_notes and "## 当前迭代任务" not in content:
        content += f"\n\n## 当前迭代任务\n\n{task_notes}\n"

    state_file.write_text(content, encoding="utf-8")


def print_state():
    """打印当前状态"""
    state = read_state()
    print(f"FOUND_LOOP=true")
    print(f"ITERATION={state['iteration']}")
    print(f"MAX_ITERATIONS={state['max_iterations']}")
    print(f"STATUS={state['status']}")
    print(f"LAST_UPDATE={state['last_update']}")


def main():
    """主函数"""
    if len(sys.argv) < 2:
        print_state()
        return

    command = sys.argv[1]

    if command == "read":
        print_state()
    elif command == "increment":
        state = read_state()
        new_iteration = state['iteration'] + 1
        write_state(new_iteration, "in_progress")
        print(f"Iteration incremented to {new_iteration}")
    elif command == "update":
        if len(sys.argv) < 4:
            print("Usage: ralph_loop_helper.py update <iteration> <status>")
            return
        iteration = int(sys.argv[2])
        status = sys.argv[3]
        write_state(iteration, status)
        print(f"Updated to iteration {iteration}, status {status}")
    else:
        print(f"Unknown command: {command}")
        print("Available commands: read, increment, update")


if __name__ == "__main__":
    main()
