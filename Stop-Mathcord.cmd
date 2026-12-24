@echo off
cd /d "%~dp0" || exit /b 1
call npm run down
if errorlevel 1 pause
