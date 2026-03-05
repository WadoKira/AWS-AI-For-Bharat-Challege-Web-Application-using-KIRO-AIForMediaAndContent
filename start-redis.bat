@echo off
echo Starting local Redis for development...
docker run -d --name bharatcontent-redis -p 6379:6379 redis:7-alpine
echo.
echo Redis started on localhost:6379
echo.
echo Now restart your backend: npm run dev
pause
