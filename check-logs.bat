@echo off
set CLUSTER_NAME=BharatContentAI-ClusterEB0386A7-36EvjPc3njsH

echo Getting running tasks...
for /f "tokens=*" %%i in ('aws ecs list-tasks --cluster %CLUSTER_NAME% --query "taskArns[0]" --output text') do set TASK_ARN=%%i

echo Task: %TASK_ARN%

echo.
echo Getting container logs...
aws logs get-log-events --log-group-name "/aws/ecs/bharatcontent" --log-stream-name "bharatcontent/app/%TASK_ARN:~-32%" --limit 50 --query "events[*].[timestamp,message]" --output table

pause