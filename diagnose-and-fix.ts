/**
 * Comprehensive Diagnostic and Fix Script
 * Tests all connections and identifies issues
 */

import { config } from './src/config/environment';
import { databaseManager } from './src/config/database';
import { logger } from './src/utils/logger';
import axios from 'axios';

interface DiagnosticResult {
  component: string;
  status: 'OK' | 'ERROR' | 'WARNING';
  message: string;
  details?: any;
}

const results: DiagnosticResult[] = [];

async function testNeo4j(): Promise<void> {
  try {
    logger.info('Testing Neo4j connection...');
    const driver = databaseManager.getNeo4jDriver();
    const session = driver.session();
    
    await session.run('RETURN 1 as test');
    await session.close();
    
    results.push({
      component: 'Neo4j',
      status: 'OK',
      message: 'Connection successful',
      details: { uri: config.neo4j.uri, database: config.neo4j.database }
    });
  } catch (error: any) {
    results.push({
      component: 'Neo4j',
      status: 'ERROR',
      message: error.message,
      details: { 
        uri: config.neo4j.uri,
        suggestion: 'Check NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD in .env'
      }
    });
  }
}

async function testMongoDB(): Promise<void> {
  try {
    logger.info('Testing MongoDB connection...');
    const db = databaseManager.getMongoDB();
    
    await db.admin().ping();
    const collections = await db.listCollections().toArray();
    
    results.push({
      component: 'MongoDB',
      status: 'OK',
      message: 'Connection successful',
      details: { 
        database: config.mongodb.database,
        collections: collections.length
      }
    });
  } catch (error: any) {
    results.push({
      component: 'MongoDB',
      status: 'ERROR',
      message: error.message,
      details: { 
        uri: config.mongodb.uri.replace(/\/\/[^:]+:[^@]+@/, '//***:***@'),
        suggestion: 'Check MONGODB_URI in .env. Ensure database name is included.'
      }
    });
  }
}

async function testRedis(): Promise<void> {
  try {
    logger.info('Testing Redis connection...');
    const redis = databaseManager.getRedisClient();
    
    const pong = await redis.ping();
    await redis.set('test:connection', 'ok', { EX: 10 });
    const value = await redis.get('test:connection');
    
    results.push({
      component: 'Redis',
      status: 'OK',
      message: 'Connection successful',
      details: { 
        host: config.redis.host,
        port: config.redis.port,
        ping: pong,
        testValue: value
      }
    });
  } catch (error: any) {
    results.push({
      component: 'Redis',
      status: 'ERROR',
      message: error.message,
      details: { 
        host: config.redis.host,
        port: config.redis.port,
        tlsEnabled: process.env.REDIS_TLS_ENABLED,
        suggestion: 'Check REDIS_HOST, REDIS_PORT, REDIS_PASSWORD, REDIS_TLS_ENABLED in .env'
      }
    });
  }
}

async function testAWSS3(): Promise<void> {
  try {
    logger.info('Testing AWS S3 connection...');
    const { awsS3Service } = await import('./src/services/aws-s3.service');
    
    // Test by listing files
    const files = await awsS3Service.listFiles('test/');
    
    results.push({
      component: 'AWS S3',
      status: 'OK',
      message: 'Connection successful',
      details: { 
        bucket: config.aws.s3.bucket,
        region: config.aws.s3.region,
        filesFound: files.length
      }
    });
  } catch (error: any) {
    results.push({
      component: 'AWS S3',
      status: 'ERROR',
      message: error.message,
      details: { 
        bucket: config.aws.s3.bucket,
        region: config.aws.s3.region,
        suggestion: 'Check AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_S3_BUCKET in .env'
      }
    });
  }
}

async function testAWSBedrock(): Promise<void> {
  try {
    logger.info('Testing AWS Bedrock connection...');
    const { awsBedrockService } = await import('./src/services/aws-bedrock.service');
    
    // Test with a simple prompt
    const result = await awsBedrockService.generateContent('Say "test successful"', { maxTokens: 50 });
    
    results.push({
      component: 'AWS Bedrock',
      status: 'OK',
      message: 'Connection successful',
      details: { 
        modelId: config.aws.bedrock.modelId,
        testResponse: result.substring(0, 100)
      }
    });
  } catch (error: any) {
    results.push({
      component: 'AWS Bedrock',
      status: 'ERROR',
      message: error.message,
      details: { 
        modelId: config.aws.bedrock.modelId,
        region: config.aws.region,
        suggestion: 'Check AWS credentials and Bedrock model access in your AWS account'
      }
    });
  }
}

async function testBackendAPI(): Promise<void> {
  try {
    logger.info('Testing Backend API...');
    const response = await axios.get(`http://localhost:${config.port}/health`, { timeout: 5000 });
    
    results.push({
      component: 'Backend API',
      status: 'OK',
      message: 'Server is running',
      details: { 
        port: config.port,
        status: response.data
      }
    });
  } catch (error: any) {
    results.push({
      component: 'Backend API',
      status: 'ERROR',
      message: error.message,
      details: { 
        port: config.port,
        suggestion: 'Start the backend server with: npm run dev'
      }
    });
  }
}

async function testFrontendConnection(): Promise<void> {
  try {
    logger.info('Testing Frontend connection...');
    const response = await axios.get('http://localhost:3000', { timeout: 5000 });
    
    results.push({
      component: 'Frontend',
      status: 'OK',
      message: 'Frontend is running',
      details: { port: 3000 }
    });
  } catch (error: any) {
    results.push({
      component: 'Frontend',
      status: 'WARNING',
      message: 'Frontend not running',
      details: { 
        suggestion: 'Start frontend with: cd frontend && npm run dev'
      }
    });
  }
}

async function testAuthenticationFlow(): Promise<void> {
  try {
    logger.info('Testing Authentication flow...');
    
    // Test registration
    const testUser = {
      username: `test_${Date.now()}`,
      email: `test_${Date.now()}@example.com`,
      password: 'TestPassword123!'
    };
    
    const registerResponse = await axios.post(
      `http://localhost:${config.port}/api/v1/auth/register`,
      testUser,
      { timeout: 5000 }
    );
    
    // Test login
    const loginResponse = await axios.post(
      `http://localhost:${config.port}/api/v1/auth/login`,
      { username: testUser.username, password: testUser.password },
      { timeout: 5000 }
    );
    
    results.push({
      component: 'Authentication',
      status: 'OK',
      message: 'Registration and login working',
      details: { 
        registered: registerResponse.data.success,
        loggedIn: loginResponse.data.success,
        sessionToken: !!loginResponse.data.data?.sessionToken
      }
    });
  } catch (error: any) {
    results.push({
      component: 'Authentication',
      status: 'ERROR',
      message: error.response?.data?.error || error.message,
      details: { 
        suggestion: 'Check MongoDB connection and authentication service'
      }
    });
  }
}

async function testFileUpload(): Promise<void> {
  try {
    logger.info('Testing File Upload...');
    
    const FormData = (await import('form-data')).default;
    const form = new FormData();
    form.append('file', Buffer.from('Test content'), 'test.txt');
    form.append('title', 'Test Upload');
    form.append('description', 'Diagnostic test upload');
    
    const response = await axios.post(
      `http://localhost:${config.port}/api/v1/content/upload`,
      form,
      { 
        headers: form.getHeaders(),
        timeout: 10000 
      }
    );
    
    results.push({
      component: 'File Upload',
      status: 'OK',
      message: 'File upload working',
      details: { 
        contentId: response.data.data?.contentId,
        uploadedToS3: true
      }
    });
  } catch (error: any) {
    results.push({
      component: 'File Upload',
      status: 'ERROR',
      message: error.response?.data?.error || error.message,
      details: { 
        suggestion: 'Check AWS S3 configuration and content ingestion service'
      }
    });
  }
}

function printResults(): void {
  console.log('\n' + '='.repeat(80));
  console.log('DIAGNOSTIC RESULTS');
  console.log('='.repeat(80) + '\n');
  
  const okCount = results.filter(r => r.status === 'OK').length;
  const errorCount = results.filter(r => r.status === 'ERROR').length;
  const warningCount = results.filter(r => r.status === 'WARNING').length;
  
  results.forEach(result => {
    const icon = result.status === 'OK' ? '✓' : result.status === 'ERROR' ? '✗' : '⚠';
    const color = result.status === 'OK' ? '\x1b[32m' : result.status === 'ERROR' ? '\x1b[31m' : '\x1b[33m';
    
    console.log(`${color}${icon} ${result.component}\x1b[0m`);
    console.log(`  Status: ${result.status}`);
    console.log(`  Message: ${result.message}`);
    if (result.details) {
      console.log(`  Details:`, JSON.stringify(result.details, null, 2));
    }
    console.log('');
  });
  
  console.log('='.repeat(80));
  console.log(`Summary: ${okCount} OK, ${errorCount} ERRORS, ${warningCount} WARNINGS`);
  console.log('='.repeat(80) + '\n');
  
  if (errorCount > 0) {
    console.log('\x1b[31mACTION REQUIRED:\x1b[0m');
    results.filter(r => r.status === 'ERROR').forEach(r => {
      console.log(`- ${r.component}: ${r.details?.suggestion || 'Check configuration'}`);
    });
    console.log('');
  }
}

async function runDiagnostics(): Promise<void> {
  console.log('Starting comprehensive diagnostics...\n');
  
  try {
    // Initialize database connections
    await databaseManager.initialize();
    
    // Run all tests
    await testNeo4j();
    await testMongoDB();
    await testRedis();
    await testAWSS3();
    await testAWSBedrock();
    await testBackendAPI();
    await testFrontendConnection();
    await testAuthenticationFlow();
    await testFileUpload();
    
  } catch (error) {
    logger.error('Diagnostic failed', error);
  } finally {
    printResults();
    await databaseManager.close();
    process.exit(errorCount > 0 ? 1 : 0);
  }
}

// Run diagnostics
runDiagnostics();
