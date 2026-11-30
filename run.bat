@echo off
cd /d "%~dp0"

echo ==============================================
echo   LingoAI - Starting Server
echo ==============================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Download Node.js 22.13+ from https://nodejs.org/ and try again.
    echo.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [ERROR] Dependencies are not installed yet (node_modules folder is missing).
    echo Please run install.bat first, or run: npm.cmd install
    echo.
    pause
    exit /b 1
)

if not exist ".env" (
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo [INFO] Created .env from .env.example. Add your OPENAI_API_KEY and OPENAI_MODEL to enable AI features.
    )
)

echo Starting LingoAI Express server...
echo Keep this window open while using LingoAI.
echo Open Chrome or Microsoft Edge and go to: http://localhost:3000
echo.

node server.js
set EXIT_CODE=%errorlevel%

if %EXIT_CODE% neq 0 (
    echo.
    echo [ERROR] LingoAI server exited with error code %EXIT_CODE%.
    echo Check the message above and verify .env settings or port availability.
    echo.
    pause
    exit /b %EXIT_CODE%
)

pause
