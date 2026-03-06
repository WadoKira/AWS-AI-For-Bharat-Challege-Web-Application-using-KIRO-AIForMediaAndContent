export const config = {
  port: parseInt(process.env.PORT || '3000'),
  nodeEnv: process.env.NODE_ENV || 'production',
  logLevel: process.env.LOG_LEVEL || 'info',
  
  // Database connections
  mongodb: {
    uri: process.env.DOCDB_HOST 
      ? `mongodb://dbadmin:${process.env.MONGODB_URI || 'temppass'}@${process.env.DOCDB_HOST}:27017/bharatcontent?directConnection=true`
      : process.env.MONGODB_URI || 'mongodb://localhost:27017/bharatcontent',
    database: 'bharatcontent',
    options: {
      maxPoolSize: 10,
      minPoolSize: 2,
      maxIdleTimeMS: 30000,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000
    }
  },
  
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
    database: 0
  },
  
  neo4j: {
    uri: process.env.NEO4J_URI || 'bolt://localhost:7687',
    username: process.env.NEO4J_USER || 'neo4j',
    password: process.env.NEO4J_PASSWORD || 'password',
    database: 'neo4j'
  },
  
  objectStorage: {
    endpoint: process.env.S3_ENDPOINT || 'https://s3.amazonaws.com',
    accessKey: process.env.AWS_ACCESS_KEY_ID || '',
    secretKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    bucketName: process.env.S3_BUCKET || 'bharatcontent-storage',
    region: process.env.AWS_REGION || 'us-east-1',
    useSSL: true
  },
  
  // AWS services
  aws: {
    region: process.env.AWS_REGION || 'us-east-1',
    s3Bucket: process.env.S3_BUCKET || 'bharatcontent-storage'
  }
};