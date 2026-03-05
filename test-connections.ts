/**
 * Connection Test Script
 * Tests all external service connections
 */

import { config } from 'dotenv';
config();

import { S3Client, ListBucketsCommand } from '@aws-sdk/client-s3';
import { MongoClient } from 'mongodb';

async function testConnections() {
  console.log('🧪 Testing Service Connections...\n');

  // Test AWS S3
  try {
    const s3 = new S3Client({
      region: process.env.AWS_REGION || 'us-east-1',
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
      }
    });
    await s3.send(new ListBucketsCommand({}));
    console.log('✅ AWS S3: Connected');
  } catch (error: any) {
    console.log('❌ AWS S3: Failed -', error.message);
  }

  // Test MongoDB
  try {
    const mongo = new MongoClient(process.env.MONGODB_URI || '');
    await mongo.connect();
    await mongo.db().admin().ping();
    await mongo.close();
    console.log('✅ MongoDB: Connected');
  } catch (error: any) {
    console.log('❌ MongoDB: Failed -', error.message);
  }

  // Test MinIO
  try {
    const response = await fetch('http://localhost:9000/minio/health/live');
    if (response.ok) {
      console.log('✅ MinIO: Connected');
    } else {
      console.log('❌ MinIO: Failed - Not responding');
    }
  } catch (error: any) {
    console.log('❌ MinIO: Failed -', error.message);
  }

  console.log('\n✨ Test Complete');
}

testConnections();
