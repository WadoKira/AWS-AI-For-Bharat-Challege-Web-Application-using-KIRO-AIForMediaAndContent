#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { BharatContentStack } from '../lib/bharat-content-stack';

const app = new cdk.App();
new BharatContentStack(app, 'BharatContentAI', {
  env: { 
    account: process.env.CDK_DEFAULT_ACCOUNT, 
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1'
  }
});
