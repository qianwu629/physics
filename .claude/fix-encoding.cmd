@echo off
REM Fix encoding issue for Stop Hook
REM Set console to UTF-8 before executing bash

chcp 65001 >nul 2>&1
REM Call bash with UTF-8 encoding
"C:\Program Files\Git\bin\bash.exe" -c "export LANG=en_US.UTF-8; export LC_ALL=en_US.UTF-8; \"%~dp0stop-hook.sh\""
