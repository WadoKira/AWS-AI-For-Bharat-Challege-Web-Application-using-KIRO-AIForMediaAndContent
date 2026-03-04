@echo off
echo ========================================
echo BharatContent AI - Complete Setup
echo AWS-Powered Content Intelligence Platform
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js 18+ from https://nodejs.org
    pause
    exit /b 1
)

echo [1/6] Checking Node.js version...
node --version
echo.

REM Check if Docker is installed
where docker >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo WARNING: Docker is not installed!
    echo Docker is recommended for running databases locally.
    echo You can continue without Docker if using cloud databases.
    echo.
    set /p CONTINUE="Continue without Docker? (y/n): "
    if /i not "%CONTINUE%"=="y" exit /b 1
) else (
    echo [2/6] Docker found!
    docker --version
    echo.
)

REM Check if .env file exists
if not exist ".env" (
    echo [3/6] Creating .env file from template...
    copy .env.example .env
    echo.
    echo IMPORTANT: Please edit .env file with your AWS credentials!
    echo Required variables:
    echo   - AWS_REGION
    echo   - AWS_ACCESS_KEY_ID
    echo   - AWS_SECRET_ACCESS_KEY
    echo   - BEDROCK_MODEL_ID
    echo   - AWS_S3_BUCKET
    echo.
    set /p EDIT_ENV="Open .env file now? (y/n): "
    if /i "%EDIT_ENV%"=="y" notepad .env
    echo.
) else (
    echo [3/6] .env file already exists
    echo.
)

REM Install backend dependencies
echo [4/6] Installing backend dependencies...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to install backend dependencies!
    pause
    exit /b 1
)
echo Backend dependencies installed successfully!
echo.

REM Install frontend dependencies
echo [5/6] Installing frontend dependencies...
cd frontend
if exist "package.json" (
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo ERROR: Failed to install frontend dependencies!
        cd ..
        pause
        exit /b 1
    )
    echo Frontend dependencies installed successfully!
) else (
    echo WARNING: Frontend package.json not found!
)
cd ..
echo.

REM Start services
echo [6/6] Starting services...
echo.
echo Choose startup option:
echo 1. Start with Docker (Recommended - includes all databases)
echo 2. Start backend only (requires external databases)
echo 3. Start frontend only
echo 4. Start both backend and frontend (requires external databases)
echo 5. Exit
echo.
set /p OPTION="Enter option (1-5): "

if "%OPTION%"=="1" (
    echo.
    echo Starting all services with Docker...
    docker-compose -f docker-compose.full.yml up -d
    echo.
    echo ========================================
    echo Services started successfully!
    echo ========================================
    echo.
    echo Frontend:     http://localhost:3000
    echo Backend API:  http://localhost:3002
    echo API Health:   http://localhost:3002/health
    echo Neo4j:        http://localhost:7474
    echo MinIO:        http://localhost:9001
    echo.
    echo View logs: docker-compose -f docker-compose.full.yml logs -f
    echo Stop services: docker-compose -f docker-compose.full.yml down
    echo.
) else if "%OPTION%"=="2" (
    echo.
    echo Starting backend only...
    start cmd /k "npm run dev"
    echo Backend started at http://localhost:3002
    echo.
) else if "%OPTION%"=="3" (
    echo.
    echo Starting frontend only...
    cd frontend
    start cmd /k "npm run dev"
    cd ..
    echo Frontend started at http://localhost:3000
    echo.
) else if "%OPTION%"=="4" (
    echo.
    echo Starting backend and frontend...
    start cmd /k "npm run dev"
    timeout /t 5 /nobreak >nul
    cd frontend
    start cmd /k "npm run dev"
    cd ..
    echo.
    echo ========================================
    echo Services started successfully!
    echo ========================================
    echo.
    echo Frontend:     http://localhost:3000
    echo Backend API:  http://localhost:3002
    echo.
) else (
    echo Exiting...
    exit /b 0
)

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Next Steps:
echo 1. Ensure AWS credentials are configured in .env
echo 2. Enable Amazon Bedrock access in AWS Console
echo 3. Create S3 buckets for storage
echo 4. Access the application at http://localhost:3000
echo.
echo For deployment to AWS, see AWS_DEPLOYMENT.md
echo For API documentation, see API_DOCUMENTATION.md
echo.
pause
