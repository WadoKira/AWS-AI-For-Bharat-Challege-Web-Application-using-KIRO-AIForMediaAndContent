@echo off
set CLUSTER_NAME=BharatContentAI-ClusterEB0386A7-36EvjPc3njsH

echo Stopping all running tasks...
for /f "tokens=*" %%i in ('aws ecs list-tasks --cluster %CLUSTER_NAME% --query "taskArns" --output text') do (
    echo Stopping task: %%i
    aws ecs stop-task --cluster %CLUSTER_NAME% --task %%i
)

echo Waiting 60 seconds for new tasks to start...
timeout /t 60

echo Checking new tasks...
aws ecs list-tasks --cluster %CLUSTER_NAME% --query "taskArns" --output table

echo Done! Check your URL now.
pause