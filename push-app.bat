@echo off
set REPO_URI=458080997157.dkr.ecr.us-east-1.amazonaws.com/bharatcontentai-repository22e53bbd-ts12oygk4d1p
set CLUSTER_NAME=BharatContentAI-ClusterEB0386A7-36EvjPc3njsH

echo Logging into ECR...
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin %REPO_URI%

echo Building Docker image...
docker build -t bharatcontent-ai .

echo Tagging image...
docker tag bharatcontent-ai:latest %REPO_URI%:latest

echo Pushing to ECR...
docker push %REPO_URI%:latest

echo Getting service name...
for /f "tokens=*" %%i in ('aws ecs list-services --cluster %CLUSTER_NAME% --query "serviceArns[0]" --output text') do set SERVICE_ARN=%%i

echo Updating ECS service...
aws ecs update-service --cluster %CLUSTER_NAME% --service %SERVICE_ARN% --force-new-deployment --region us-east-1

echo Done! Your app will be live in 2-3 minutes.
echo Visit: http://Bharat-ALBAE-01i1NAHIj3Po-209265342.us-east-1.elb.amazonaws.com
pause