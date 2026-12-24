@echo off
cd /d "%~dp0" || exit /b 1
call npm start -- 0 --open
if errorlevel 1 pause
