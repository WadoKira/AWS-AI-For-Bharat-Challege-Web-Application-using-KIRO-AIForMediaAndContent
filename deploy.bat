@echo off
echo Checking AWS Configuration...
aws configure list

echo.
echo Installing CDK dependencies...
cd cdk
call npm install
if %errorlevel% neq 0 exit /b %errorlevel%

echo.
echo Bootstrapping CDK...
call npx cdk bootstrap
if %errorlevel% neq 0 exit /b %errorlevel%

echo.
echo Deploying infrastructure...
call npx cdk deploy --require-approval never
if %errorlevel% neq 0 exit /b %errorlevel%

cd ..

echo.
echo Deployment complete! Check outputs above for LoadBalancerDNS and RepositoryUri
pause
