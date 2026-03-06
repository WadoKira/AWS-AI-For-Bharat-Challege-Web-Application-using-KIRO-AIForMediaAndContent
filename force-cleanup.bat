@echo off
echo Step 1: Continuing rollback to skip failed resources...
aws cloudformation continue-update-rollback --stack-name BharatContentAI --resources-to-skip DocDB9CA910D2

echo.
echo Step 2: Waiting for rollback to complete...
timeout /t 30

echo.
echo Step 3: Deleting stack...
aws cloudformation delete-stack --stack-name BharatContentAI

echo.
echo Step 4: Waiting for deletion...
aws cloudformation wait stack-delete-complete --stack-name BharatContentAI

echo.
echo Stack cleaned up! Now run deploy.bat
pause
