@echo off
cd /d "%~dp0"
set "runtime=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
if not exist "%runtime%" set "runtime=python"
"%runtime%" backend\server.py --setup
if errorlevel 1 (
 pause
 exit /b
)
start "" http://127.0.0.1:3819/admin
