@echo off
cd /d "%~dp0" || exit /b 1
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
 echo Please install Node.js 24 or newer from https://nodejs.org/ and reopen Mathcord.cmd.
 start "" "https://nodejs.org/"
 pause
 exit /b 1
)
call npm run launch
if errorlevel 1 pause
