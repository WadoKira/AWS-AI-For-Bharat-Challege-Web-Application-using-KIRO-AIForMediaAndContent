@echo off
echo ============================================
echo Starting BharatContent AI Platform
echo ============================================
echo.

echo [1/2] Checking Docker services...
docker compose ps >nul 2>&1
if %errorlevel% neq 0 (
    echo Docker is not running or not installed.
    echo.
    echo Please start Docker Desktop or run: docker compose up -d
    echo.
    pause
    exit /b 1
)

echo [2/2] Starting application server...
echo.
echo Server will start on: http://localhost:3001
echo UI available at: http://localhost:3001
echo.

npm run dev
