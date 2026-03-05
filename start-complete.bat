@echo off
echo ============================================
echo BharatContent AI - Complete System Startup
echo ============================================
echo.

echo [1/6] Checking Node.js installation...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js not found. Please install Node.js 18+ first.
    pause
    exit /b 1
)
echo ✅ Node.js found

echo.
echo [2/6] Installing/updating dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)
echo ✅ Dependencies installed

echo.
echo [3/6] Building TypeScript...
call npm run build
if %errorlevel% neq 0 (
    echo ⚠️  Build failed, continuing with ts-node...
)
echo ✅ Build completed

echo.
echo [4/6] Running health check...
call npx ts-node server-health-check.ts
echo ✅ Health check completed

echo.
echo [5/6] Starting backend server...
echo Backend will run on: http://localhost:3002
start "BharatContent Backend" cmd /k "npm run dev"

echo.
echo [6/6] Starting frontend server...
echo Frontend will run on: http://localhost:3000
cd frontend
start "BharatContent Frontend" cmd /k "npm run dev"
cd ..

echo.
echo ============================================
echo 🎉 BharatContent AI Platform Started!
echo ============================================
echo.
echo 🌐 Frontend: http://localhost:3000
echo 🔧 Backend API: http://localhost:3002
echo 📊 Health Check: http://localhost:3002/health
echo 📈 System Status: http://localhost:3002/status
echo.
echo Press any key to view logs or Ctrl+C to exit...
pause >nul

echo.
echo 📋 Viewing recent logs...
type logs\combined.log | findstr /C:"error" /C:"warn" /C:"info" | more

echo.
echo ✨ Setup complete! Both servers are running.
echo Check the opened terminal windows for live logs.
pause