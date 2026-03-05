@echo off
echo ========================================
echo Quick Connection Test
echo ========================================
echo.

echo Testing Backend Server...
curl -s http://localhost:3002/health
if errorlevel 1 (
    echo ✗ Backend not running on port 3002
    echo   Start with: npm run dev
) else (
    echo ✓ Backend is running
)

echo.
echo Testing Frontend...
curl -s http://localhost:3000 >nul 2>&1
if errorlevel 1 (
    echo ✗ Frontend not running on port 3000
    echo   Start with: cd frontend ^&^& npm run dev
) else (
    echo ✓ Frontend is running
)

echo.
echo Testing Database Status...
curl -s http://localhost:3002/status
if errorlevel 1 (
    echo ✗ Cannot reach status endpoint
) else (
    echo ✓ Status endpoint accessible
)

echo.
echo Testing User Registration...
curl -s -X POST http://localhost:3002/api/v1/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\"username\":\"test_%RANDOM%\",\"email\":\"test_%RANDOM%@example.com\",\"password\":\"Test123456\"}"

echo.
echo.
echo ========================================
echo Test Complete
echo ========================================
pause
