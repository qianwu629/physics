@echo off
REM Ralph Loop 测试脚本
REM 验证迭代计数和编码修复

setlocal EnableDelayedExpansion

echo ========================================
echo Ralph Loop 状态测试
echo ========================================
echo.

REM 设置 UTF-8 编码
chcp 65001 >nul 2>&1

echo [1] 检查状态文件...
if not exist ".claude\ralph-loop.local.md" (
    echo ❌ 状态文件不存在
    exit /b 1
)
echo ✅ 状态文件存在
echo.

echo [2] 读取迭代计数...
python .claude\skills\ralph-loop-local\ralph_loop_helper.py read
echo.

echo [3] 验证 Stop hook...
if not exist "C:\Users\ASUS\.claude\plugins\marketplaces\anthropics-claude-code\plugins\ralph-wiggum\hooks\stop-hook.cmd" (
    echo ❌ Stop hook 不存在
    exit /b 1
)
echo ✅ Stop hook 存在
echo.

echo [4] 检查 Stop hook 路径...
findstr /C:"Program Files" "C:\Users\ASUS\.claude\plugins\marketplaces\anthropics-claude-code\plugins\ralph-wiggum\hooks\stop-hook.cmd" >nul
if errorlevel 1 (
    echo ❌ Stop hook 仍然使用短文件名
    exit /b 1
)
echo ✅ Stop hook 使用完整路径
echo.

echo ========================================
echo 测试完成！
echo ========================================
echo.
echo 当前迭代状态:
python .claude\skills\ralph-loop-local\ralph_loop_helper.py read
echo.

endlocal
pause
