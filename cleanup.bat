@echo off
echo Cleaning up failed stack...
aws cloudformation delete-stack --stack-name BharatContentAI
echo Waiting for stack deletion...
aws cloudformation wait stack-delete-complete --stack-name BharatContentAI
echo Stack deleted successfully!
pause
