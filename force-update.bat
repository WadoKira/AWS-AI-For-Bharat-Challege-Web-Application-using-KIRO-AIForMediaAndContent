@echo off
set CLUSTER_NAME=BharatContentAI-ClusterEB0386A7-36EvjPc3njsH

echo Checking running tasks...
aws ecs list-tasks --cluster %CLUSTER_NAME% --query "taskArns[0]" --output text

echo.
echo Getting task definition...
for /f "tokens=*" %%i in ('aws ecs list-tasks --cluster %CLUSTER_NAME% --query "taskArns[0]" --output text') do set TASK_ARN=%%i

echo Task: %TASK_ARN%

echo.
echo Stopping old tasks to force restart...
aws ecs stop-task --cluster %CLUSTER_NAME% --task %TASK_ARN%

echo.
echo Waiting 30 seconds for new tasks to start...
timeout /t 30

echo.
echo New tasks should be running your actual app now!
echo Visit: http://Bharat-ALBAE-01i1NAHIj3Po-209265342.us-east-1.elb.amazonaws.com
pause