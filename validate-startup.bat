@echo off
echo ========================================
echo BharatContent AI - Startup Validator
echo ========================================
echo.

echo [1/5] Checking Environment Configuration...
if not exist .env (
    echo ERROR: .env file not found!
    echo Please copy .env.example to .env and configure it.
    pause
    exit /b 1
)
echo ✓ .env file found

echo.
echo [2/5] Validating Environment Variables...
node -e "require('dotenv').config(); const required = ['NEO4J_URI', 'NEO4J_USERNAME', 'NEO4J_PASSWORD', 'MONGODB_URI', 'MONGODB_DATABASE', 'REDIS_HOST', 'REDIS_PORT', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'AWS_S3_BUCKET', 'JWT_SECRET']; const missing = required.filter(v => !process.env[v]); if (missing.length > 0) { console.error('ERROR: Missing required environment variables:', missing.join(', ')); process.exit(1); } else { console.log('✓ All required environment variables present'); }"
if errorlevel 1 (
    echo.
    echo Please check your .env file and ensure all required variables are set.
    pause
    exit /b 1
)

echo.
echo [3/5] Installing Dependencies...
if not exist node_modules (
    echo Installing backend dependencies...
    call npm install
    if errorlevel 1 (
        echo ERROR: Failed to install backend dependencies
        pause
        exit /b 1
    )
)
echo ✓ Backend dependencies installed

if not exist frontend\node_modules (
    echo Installing frontend dependencies...
    cd frontend
    call npm install
    if errorlevel 1 (
        echo ERROR: Failed to install frontend dependencies
        pause
        exit /b 1
    )
    cd ..
)
echo ✓ Frontend dependencies installed

echo.
echo [4/5] Building TypeScript...
call npm run build
if errorlevel 1 (
    echo WARNING: TypeScript build had errors, but continuing...
)
echo ✓ Build completed

echo.
echo [5/5] Running Connection Tests...
echo Testing database connections...
node -r ts-node/register -r tsconfig-paths/register diagnose-and-fix.ts
if errorlevel 1 (
    echo.
    echo WARNING: Some connections failed. Check the diagnostic output above.
    echo You can still start the services, but some features may not work.
    echo.
    set /p continue="Continue anyway? (y/n): "
    if /i not "%continue%"=="y" (
        exit /b 1
    )
)

echo.
echo ========================================
echo ✓ Startup validation complete!
echo ========================================
echo.
echo To start the services:
echo   Backend:  npm run dev
echo   Frontend: cd frontend ^&^& npm run dev
echo.
echo Or use: start-all.bat
echo.
pause
