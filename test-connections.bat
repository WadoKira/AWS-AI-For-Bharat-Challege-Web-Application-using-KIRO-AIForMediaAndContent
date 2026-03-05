@echo off
echo Testing BharatContent AI API connections...
echo.

echo [1/3] Testing backend server health...
curl -s http://localhost:3002/health || echo ❌ Backend server not responding

echo.
echo [2/3] Testing frontend server...
curl -s http://localhost:3000 || echo ❌ Frontend server not responding

echo.
echo [3/3] Testing API endpoints...
curl -s -X POST http://localhost:3002/api/v1/language/detect -H "Content-Type: application/json" -d "{\"text\":\"Hello world\"}" || echo ❌ Language API not responding

echo.
echo Test completed. If you see errors above, run start-complete.bat to start the servers.
pause