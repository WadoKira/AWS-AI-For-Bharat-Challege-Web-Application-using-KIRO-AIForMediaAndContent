import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import * as docdb from 'aws-cdk-lib/aws-docdb';
import * as elasticache from 'aws-cdk-lib/aws-elasticache';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as ecr from 'aws-cdk-lib/aws-ecr';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { Construct } from 'constructs';

export class BharatContentStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // VPC
    const vpc = new ec2.Vpc(this, 'VPC', {
      maxAzs: 2,
      natGateways: 1
    });

    // S3 Bucket for content storage
    const contentBucket = new s3.Bucket(this, 'ContentBucket', {
      versioned: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      removalPolicy: cdk.RemovalPolicy.RETAIN
    });

    // DocumentDB (MongoDB-compatible)
    const dbSecret = new secretsmanager.Secret(this, 'DBSecret', {
      generateSecretString: {
        secretStringTemplate: JSON.stringify({ username: 'dbadmin' }),
        generateStringKey: 'password',
        excludePunctuation: true
      }
    });

    const docDbCluster = new docdb.DatabaseCluster(this, 'DocDB', {
      masterUser: {
        username: 'dbadmin',
        password: dbSecret.secretValueFromJson('password')
      },
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T3, ec2.InstanceSize.MEDIUM),
      instances: 1,
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      removalPolicy: cdk.RemovalPolicy.SNAPSHOT
    });

    // ElastiCache Redis
    const redisSubnetGroup = new elasticache.CfnSubnetGroup(this, 'RedisSubnetGroup', {
      description: 'Redis subnet group',
      subnetIds: vpc.privateSubnets.map(subnet => subnet.subnetId)
    });

    const redisSecurityGroup = new ec2.SecurityGroup(this, 'RedisSecurityGroup', {
      vpc,
      description: 'Redis security group'
    });

    const redisCluster = new elasticache.CfnCacheCluster(this, 'Redis', {
      cacheNodeType: 'cache.t3.micro',
      engine: 'redis',
      numCacheNodes: 1,
      vpcSecurityGroupIds: [redisSecurityGroup.securityGroupId],
      cacheSubnetGroupName: redisSubnetGroup.ref
    });

    // Neo4j on EC2
    const neo4jSecurityGroup = new ec2.SecurityGroup(this, 'Neo4jSecurityGroup', {
      vpc,
      description: 'Neo4j security group'
    });
    neo4jSecurityGroup.addIngressRule(ec2.Peer.ipv4(vpc.vpcCidrBlock), ec2.Port.tcp(7687));
    neo4jSecurityGroup.addIngressRule(ec2.Peer.ipv4(vpc.vpcCidrBlock), ec2.Port.tcp(7474));

    const neo4jInstance = new ec2.Instance(this, 'Neo4j', {
      vpc,
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T3, ec2.InstanceSize.MEDIUM),
      machineImage: ec2.MachineImage.latestAmazonLinux2(),
      securityGroup: neo4jSecurityGroup,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      blockDevices: [{
        deviceName: '/dev/xvda',
        volume: ec2.BlockDeviceVolume.ebs(20)
      }]
    });

    neo4jInstance.addUserData(
      'yum update -y',
      'yum install -y docker',
      'service docker start',
      'docker run -d -p 7474:7474 -p 7687:7687 -e NEO4J_AUTH=neo4j/password neo4j:5'
    );

    // ECS Cluster
    const cluster = new ecs.Cluster(this, 'Cluster', { vpc });

    // ECR Repository
    const repository = new ecr.Repository(this, 'Repository', {
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });

    // ECS Task Definition
    const taskDefinition = new ecs.FargateTaskDefinition(this, 'TaskDef', {
      memoryLimitMiB: 2048,
      cpu: 1024
    });

    const container = taskDefinition.addContainer('app', {
      image: ecs.ContainerImage.fromEcrRepository(repository, 'latest'),
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: 'bharatcontent',
        logRetention: logs.RetentionDays.ONE_WEEK
      }),
      environment: {
        NODE_ENV: 'production',
        S3_BUCKET: contentBucket.bucketName,
        REDIS_HOST: redisCluster.attrRedisEndpointAddress,
        REDIS_PORT: redisCluster.attrRedisEndpointPort,
        MONGODB_URI: `mongodb://dbadmin:${dbSecret.secretValueFromJson('password').unsafeUnwrap()}@${docDbCluster.clusterEndpoint.hostname}:27017/?tls=true&tlsCAFile=rds-combined-ca-bundle.pem&replicaSet=rs0&readPreference=secondaryPreferred&retryWrites=false`,
        NEO4J_URI: `bolt://${neo4jInstance.instancePrivateIp}:7687`,
        NEO4J_USER: 'neo4j',
        NEO4J_PASSWORD: 'password',
        AWS_REGION: 'us-east-1'
      }
    });

    container.addPortMappings({ containerPort: 3000 });

    // ALB
    const alb = new elbv2.ApplicationLoadBalancer(this, 'ALB', {
      vpc,
      internetFacing: true
    });

    const listener = alb.addListener('Listener', { port: 80 });

    // ECS Service
    const service = new ecs.FargateService(this, 'Service', {
      cluster,
      taskDefinition,
      desiredCount: 2,
      healthCheckGracePeriod: cdk.Duration.seconds(300)
    });

    listener.addTargets('ECS', {
      port: 80,
      protocol: elbv2.ApplicationProtocol.HTTP,
      targets: [service.loadBalancerTarget({
        containerName: 'app',
        containerPort: 3000
      })],
      healthCheck: { 
        path: '/',
        interval: cdk.Duration.seconds(30),
        timeout: cdk.Duration.seconds(5),
        healthyThresholdCount: 2,
        unhealthyThresholdCount: 3
      }
    });

    // Grant permissions
    contentBucket.grantReadWrite(taskDefinition.taskRole);
    dbSecret.grantRead(taskDefinition.taskRole);
    service.connections.allowFrom(alb, ec2.Port.tcp(3000));
    service.connections.allowTo(docDbCluster, ec2.Port.tcp(27017));
    service.connections.allowTo(redisSecurityGroup, ec2.Port.tcp(6379));
    service.connections.allowTo(neo4jSecurityGroup, ec2.Port.tcp(7687));

    // Outputs
    new cdk.CfnOutput(this, 'LoadBalancerDNS', { value: alb.loadBalancerDnsName });
    new cdk.CfnOutput(this, 'RepositoryUri', { value: repository.repositoryUri });
    new cdk.CfnOutput(this, 'S3Bucket', { value: contentBucket.bucketName });
  }
}
