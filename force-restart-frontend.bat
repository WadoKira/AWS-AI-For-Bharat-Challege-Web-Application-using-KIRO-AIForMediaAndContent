@echo off
set CLUSTER_NAME=BharatContentAI-ClusterEB0386A7-36EvjPc3njsH

echo Stopping all old tasks...
for /f %%i in ('aws ecs list-tasks --cluster %CLUSTER_NAME% --query "taskArns[]" --output text') do (
    echo Stopping: %%i
    aws ecs stop-task --cluster %CLUSTER_NAME% --task %%i
)

echo Waiting 90 seconds for new containers with frontend...
timeout /t 90

echo New containers should now serve your React frontend!
echo Visit: http://bharat-albae-01i1nahij3po-209265342.us-east-1.elb.amazonaws.com
pause