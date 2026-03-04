@echo off
echo Testing BharatContent AI API...
echo.

echo 1. Health Check
curl -X GET http://localhost:3002/health
echo.
echo.

echo 2. Test Language Detection
curl -X POST http://localhost:3002/api/language/detect ^
  -H "Content-Type: application/json" ^
  -d "{\"text\": \"Hello, this is a test message\"}"
echo.
echo.

echo 3. Test Content Ingestion
curl -X POST http://localhost:3002/api/content/ingest ^
  -H "Content-Type: application/json" ^
  -d "{\"content\": \"This is sample content for testing\", \"format\": \"text\", \"metadata\": {\"title\": \"Test Content\"}}"
echo.
echo.

echo Tests completed!
pause
