/**
 * Comprehensive Server Health Check and Diagnostics
 */

import { config } from './src/config/environment';
import { databaseManager } from './src/config/database';
import { logger } from './src/utils/logger';
import axios from 'axios';

interface HealthCheckResult {
  service: string;
  status: 'healthy' | 'unhealthy' | 'warning';
  details?: any;
  error?: string;
}

class ServerHealthChecker {
  private results: HealthCheckResult[] = [];

  async runFullHealthCheck(): Promise<void> {
    console.log('🔍 Starting comprehensive health check...\n');

    // Check configuration
    await this.checkConfiguration();
    
    // Check database connections
    await this.checkDatabases();
    
    // Check server startup
    await this.checkServerStartup();
    
    // Check API endpoints
    await this.checkAPIEndpoints();
    
    // Display results
    this.displayResults();
  }

  private async checkConfiguration(): Promise<void> {
    console.log('📋 Checking configuration...');
    
    try {
      const configCheck: HealthCheckResult = {
        service: 'Configuration',
        status: 'healthy',
        details: {
          port: config.port,
          nodeEnv: config.nodeEnv,
          corsOrigins: process.env.ALLOWED_ORIGINS
        }
      };
      
      // Validate critical environment variables
      const criticalVars = ['JWT_SECRET', 'ENCRYPTION_KEY'];
      const missing = criticalVars.filter(v => !process.env[v]);
      
      if (missing.length > 0) {
        configCheck.status = 'warning';
        configCheck.error = `Missing critical env vars: ${missing.join(', ')}`;
      }
      
      this.results.push(configCheck);
      console.log(`✅ Configuration: ${configCheck.status}`);
    } catch (error) {
      this.results.push({
        service: 'Configuration',
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      console.log('❌ Configuration: unhealthy');
    }
  }

  private async checkDatabases(): Promise<void> {
    console.log('🗄️  Checking database connections...');
    
    try {
      await databaseManager.initialize();
      const health = await databaseManager.healthCheck();
      
      Object.entries(health).forEach(([db, isHealthy]) => {
        this.results.push({
          service: `Database-${db}`,
          status: isHealthy ? 'healthy' : 'warning',
          details: { connected: isHealthy }
        });
        console.log(`${isHealthy ? '✅' : '⚠️'} ${db}: ${isHealthy ? 'connected' : 'disconnected'}`);
      });
    } catch (error) {
      this.results.push({
        service: 'Database',
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      console.log('❌ Database connections: failed');
    }
  }

  private async checkServerStartup(): Promise<void> {
    console.log('🚀 Checking server startup...');
    
    try {
      // Import and start the app
      const { app } = await import('./src/app');
      
      // Start server on a test port
      const testPort = config.port + 1000; // Use port 4002 for testing
      const server = app.getApp().listen(testPort, () => {
        console.log(`✅ Server startup: successful on port ${testPort}`);
      });
      
      // Wait a moment for server to fully start
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Test basic connectivity
      try {
        const response = await axios.get(`http://localhost:${testPort}/health`, {
          timeout: 5000
        });
        
        this.results.push({
          service: 'Server Startup',
          status: 'healthy',
          details: {
            port: testPort,
            response: response.data
          }
        });
      } catch (error) {
        this.results.push({
          service: 'Server Startup',
          status: 'warning',
          error: 'Server started but health endpoint not responding'
        });
      }
      
      // Close test server
      server.close();
      
    } catch (error) {
      this.results.push({
        service: 'Server Startup',
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      console.log('❌ Server startup: failed');
    }
  }

  private async checkAPIEndpoints(): Promise<void> {
    console.log('🔗 Checking API endpoint routing...');
    
    const { app } = await import('./src/app');
    const expressApp = app.getApp();
    
    // Get all registered routes
    const routes: string[] = [];
    
    expressApp._router?.stack?.forEach((middleware: any) => {
      if (middleware.route) {
        routes.push(`${Object.keys(middleware.route.methods).join(',').toUpperCase()} ${middleware.route.path}`);
      } else if (middleware.name === 'router') {
        middleware.handle?.stack?.forEach((handler: any) => {
          if (handler.route) {
            const basePath = middleware.regexp.source.replace(/\\\//g, '/').replace(/\$.*/, '');
            routes.push(`${Object.keys(handler.route.methods).join(',').toUpperCase()} ${basePath}${handler.route.path}`);
          }
        });
      }
    });
    
    this.results.push({
      service: 'API Routing',
      status: routes.length > 0 ? 'healthy' : 'warning',
      details: {
        totalRoutes: routes.length,
        sampleRoutes: routes.slice(0, 10)
      }
    });
    
    console.log(`✅ API Routing: ${routes.length} routes registered`);
  }

  private displayResults(): void {
    console.log('\n📊 Health Check Summary:');
    console.log('========================');
    
    const healthy = this.results.filter(r => r.status === 'healthy').length;
    const warnings = this.results.filter(r => r.status === 'warning').length;
    const unhealthy = this.results.filter(r => r.status === 'unhealthy').length;
    
    console.log(`✅ Healthy: ${healthy}`);
    console.log(`⚠️  Warnings: ${warnings}`);
    console.log(`❌ Unhealthy: ${unhealthy}`);
    
    console.log('\nDetailed Results:');
    this.results.forEach(result => {
      const icon = result.status === 'healthy' ? '✅' : result.status === 'warning' ? '⚠️' : '❌';
      console.log(`${icon} ${result.service}: ${result.status}`);
      if (result.error) {
        console.log(`   Error: ${result.error}`);
      }
      if (result.details) {
        console.log(`   Details:`, result.details);
      }
    });

    // Provide recommendations
    console.log('\n💡 Recommendations:');
    if (unhealthy > 0) {
      console.log('- Fix critical issues before proceeding');
    }
    if (warnings > 0) {
      console.log('- Address warnings for optimal performance');
    }
    if (healthy === this.results.length) {
      console.log('- All systems operational! 🎉');
    }
  }
}

// Run health check if this file is executed directly
if (require.main === module) {
  const checker = new ServerHealthChecker();
  checker.runFullHealthCheck().catch(console.error);
}

export { ServerHealthChecker };