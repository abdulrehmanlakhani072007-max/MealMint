@echo off
cd /d "%~dp0"
set "runtime=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
if not exist "%runtime%" set "runtime=python"
"%runtime%" backend\start.py
if errorlevel 1 pause
