/**
 * Data Retention Service
 * Implements automated data purging for expired content
 * Validates: Requirements 11.4
 */

import { databaseManager } from '@/config/database';

export interface RetentionPolicy {
  policyId: string;
  name: string;
  resourceType: string;
  retentionDays: number;
  enabled: boolean;
  createdAt: Date;
  lastExecuted?: Date;
}

export interface PurgeResult {
  policyId: string;
  resourceType: string;
  itemsPurged: number;
  executedAt: Date;
  success: boolean;
  errors?: string[];
}

export class DataRetentionService {
  private readonly policiesCollection = 'retention_policies';
  private readonly purgeHistoryCollection = 'purge_history';

  /**
   * Create a retention policy
   */
  async createRetentionPolicy(
    name: string,
    resourceType: string,
    retentionDays: number
  ): Promise<RetentionPolicy> {
    if (retentionDays < 1) {
      throw new Error('Retention days must be at least 1');
    }

    const policy: RetentionPolicy = {
      policyId: `policy_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`,
      name,
      resourceType,
      retentionDays,
      enabled: true,
      createdAt: new Date()
    };

    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.policiesCollection);

      await collection.insertOne(policy);

      console.log(`Created retention policy: ${policy.name} (${policy.retentionDays} days)`);

      return policy;
    } catch (error) {
      throw new Error(`Failed to create retention policy: ${(error as Error).message}`);
    }
  }

  /**
   * Get all retention policies
   */
  async getRetentionPolicies(): Promise<RetentionPolicy[]> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.policiesCollection);

      const policies = await collection.find({}).toArray();

      return policies as unknown as RetentionPolicy[];
    } catch (error) {
      throw new Error(`Failed to get retention policies: ${(error as Error).message}`);
    }
  }

  /**
   * Get active retention policies
   */
  async getActivePolicies(): Promise<RetentionPolicy[]> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.policiesCollection);

      const policies = await collection.find({ enabled: true }).toArray();

      return policies as unknown as RetentionPolicy[];
    } catch (error) {
      throw new Error(`Failed to get active policies: ${(error as Error).message}`);
    }
  }

  /**
   * Execute retention policy - purge expired data
   */
  async executePurge(policyId: string): Promise<PurgeResult> {
    try {
      const db = databaseManager.getMongoDB();
      const policiesCollection = db.collection(this.policiesCollection);

      // Get policy
      const policy = await policiesCollection.findOne({ policyId }) as unknown as RetentionPolicy;

      if (!policy) {
        throw new Error(`Policy not found: ${policyId}`);
      }

      if (!policy.enabled) {
        throw new Error(`Policy is disabled: ${policyId}`);
      }

      // Calculate cutoff date
      const cutoffDate = new Date(Date.now() - policy.retentionDays * 24 * 60 * 60 * 1000);

      // Purge data based on resource type
      let itemsPurged = 0;
      const errors: string[] = [];

      try {
        itemsPurged = await this.purgeResourceType(policy.resourceType, cutoffDate);
      } catch (error) {
        errors.push(`Failed to purge ${policy.resourceType}: ${(error as Error).message}`);
      }

      // Update last executed
      await policiesCollection.updateOne(
        { policyId },
        { $set: { lastExecuted: new Date() } }
      );

      // Record purge result
      const result: PurgeResult = {
        policyId,
        resourceType: policy.resourceType,
        itemsPurged,
        executedAt: new Date(),
        success: errors.length === 0,
        errors: errors.length > 0 ? errors : undefined
      };

      const historyCollection = db.collection(this.purgeHistoryCollection);
      await historyCollection.insertOne(result);

      console.log(`Purged ${itemsPurged} items for policy: ${policy.name}`);

      return result;
    } catch (error) {
      throw new Error(`Failed to execute purge: ${(error as Error).message}`);
    }
  }

  /**
   * Execute all active retention policies
   */
  async executeAllPolicies(): Promise<PurgeResult[]> {
    const policies = await getActivePolicies();
    const results: PurgeResult[] = [];

    for (const policy of policies) {
      try {
        const result = await this.executePurge(policy.policyId);
        results.push(result);
      } catch (error) {
        console.error(`Failed to execute policy ${policy.policyId}:`, error);
        results.push({
          policyId: policy.policyId,
          resourceType: policy.resourceType,
          itemsPurged: 0,
          executedAt: new Date(),
          success: false,
          errors: [(error as Error).message]
        });
      }
    }

    return results;
  }

  /**
   * Purge specific resource type
   */
  private async purgeResourceType(resourceType: string, cutoffDate: Date): Promise<number> {
    const db = databaseManager.getMongoDB();

    switch (resourceType) {
      case 'content':
        return await this.purgeContent(db, cutoffDate);
      case 'access_logs':
        return await this.purgeAccessLogs(db, cutoffDate);
      case 'sessions':
        return await this.purgeSessions(db, cutoffDate);
      case 'temp_files':
        return await this.purgeTempFiles(db, cutoffDate);
      default:
        throw new Error(`Unknown resource type: ${resourceType}`);
    }
  }

  /**
   * Purge expired content
   */
  private async purgeContent(db: any, cutoffDate: Date): Promise<number> {
    const collection = db.collection('content');

    const result = await collection.deleteMany({
      created_at: { $lt: cutoffDate },
      status: { $in: ['archived', 'deleted'] }
    });

    return result.deletedCount;
  }

  /**
   * Purge old access logs
   */
  private async purgeAccessLogs(db: any, cutoffDate: Date): Promise<number> {
    const collection = db.collection('access_logs');

    const result = await collection.deleteMany({
      timestamp: { $lt: cutoffDate }
    });

    return result.deletedCount;
  }

  /**
   * Purge expired sessions
   */
  private async purgeSessions(db: any, cutoffDate: Date): Promise<number> {
    const collection = db.collection('sessions');

    const result = await collection.deleteMany({
      expiresAt: { $lt: cutoffDate }
    });

    return result.deletedCount;
  }

  /**
   * Purge temporary files
   */
  private async purgeTempFiles(db: any, cutoffDate: Date): Promise<number> {
    const collection = db.collection('temp_files');

    const result = await collection.deleteMany({
      created_at: { $lt: cutoffDate }
    });

    return result.deletedCount;
  }

  /**
   * Get purge history
   */
  async getPurgeHistory(limit: number = 100): Promise<PurgeResult[]> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.purgeHistoryCollection);

      const history = await collection
        .find({})
        .sort({ executedAt: -1 })
        .limit(limit)
        .toArray();

      return history as unknown as PurgeResult[];
    } catch (error) {
      throw new Error(`Failed to get purge history: ${(error as Error).message}`);
    }
  }

  /**
   * Enable/disable retention policy
   */
  async togglePolicy(policyId: string, enabled: boolean): Promise<void> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.policiesCollection);

      const result = await collection.updateOne(
        { policyId },
        { $set: { enabled } }
      );

      if (result.matchedCount === 0) {
        throw new Error(`Policy not found: ${policyId}`);
      }

      console.log(`Policy ${policyId} ${enabled ? 'enabled' : 'disabled'}`);
    } catch (error) {
      throw new Error(`Failed to toggle policy: ${(error as Error).message}`);
    }
  }

  /**
   * Delete retention policy
   */
  async deletePolicy(policyId: string): Promise<void> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.policiesCollection);

      const result = await collection.deleteOne({ policyId });

      if (result.deletedCount === 0) {
        throw new Error(`Policy not found: ${policyId}`);
      }

      console.log(`Deleted policy: ${policyId}`);
    } catch (error) {
      throw new Error(`Failed to delete policy: ${(error as Error).message}`);
    }
  }
}

// Helper function to get active policies
async function getActivePolicies(): Promise<RetentionPolicy[]> {
  const service = new DataRetentionService();
  return service.getActivePolicies();
}
