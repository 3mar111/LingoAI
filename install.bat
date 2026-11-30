@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ==============================================
echo   LingoAI - Windows Dependency Installer
echo ==============================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js was not found in your PATH.
    echo Please install Node.js 22.13+ (or LTS 24+) from https://nodejs.org/
    echo After installing, close and reopen this terminal and run install.bat again.
    echo.
    pause
    exit /b 1
)

for /f "tokens=*" %%v in ('node -v') do set NODE_VER=%%v
echo [OK] Found Node.js %NODE_VER%

where npm.cmd >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] npm.cmd was not found. Reinstall Node.js from https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [OK] Found npm.cmd
echo.
echo Installing Node.js packages...
call npm.cmd install
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Dependency installation failed!
    echo Troubleshooting steps:
    echo   1. Verify your internet connection and firewall/proxy settings.
    echo   2. If using PowerShell, always run: npm.cmd install
    echo   3. Or try opening Command Prompt (cmd.exe) and running: npm install
    echo.
    pause
    exit /b 1
)

if not exist ".env" (
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo [OK] Created .env from .env.example
    )
)

echo.
echo ==============================================
echo   Installation Complete!
echo ==============================================
echo Next steps:
echo   1. Open .env in a text editor and set:
echo        OPENAI_API_KEY=your-openai-key
echo        OPENAI_MODEL=gpt-4o-mini   (or a model supported by your account)
echo   2. Double-click run.bat (or run "npm.cmd start" in terminal).
echo   3. Keep the terminal window open, then open Chrome or Edge and visit:
echo        http://localhost:3000
echo.
pause
