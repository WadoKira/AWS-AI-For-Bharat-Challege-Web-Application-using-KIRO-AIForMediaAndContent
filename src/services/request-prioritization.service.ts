/**
 * Request Prioritization Service
 * Prioritizes requests based on user tier and urgency when resources are constrained
 * 
 * Requirements: 10.4
 */

import { logger } from '@/utils/logger';
import { RequestPriority } from './request-queue.service';

export enum UserTier {
  FREE = 'free',
  PREMIUM = 'premium',
  ENTERPRISE = 'enterprise'
}

export enum UrgencyLevel {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface PrioritizationContext {
  userId: string;
  userTier: UserTier;
  urgencyLevel: UrgencyLevel;
  requestType: string;
  fileSize?: number;
  queueSize: number;
  systemLoad: number; // 0-100
}

export interface PrioritizationResult {
  priority: RequestPriority;
  score: number; // 0-100, higher is more important
  reasoning: string;
  estimatedWaitTime: number; // milliseconds
}

export class RequestPrioritizationService {
  // Base priority scores for user tiers
  private readonly TIER_SCORES = {
    [UserTier.FREE]: 10,
    [UserTier.PREMIUM]: 50,
    [UserTier.ENTERPRISE]: 90
  };

  // Urgency multipliers
  private readonly URGENCY_MULTIPLIERS = {
    [UrgencyLevel.LOW]: 0.5,
    [UrgencyLevel.NORMAL]: 1.0,
    [UrgencyLevel.HIGH]: 1.5,
    [UrgencyLevel.CRITICAL]: 2.0
  };

  // System load thresholds
  private readonly LOAD_THRESHOLD_LOW = 30;
  private readonly LOAD_THRESHOLD_MEDIUM = 60;
  private readonly LOAD_THRESHOLD_HIGH = 80;

  /**
   * Calculate priority for a request based on user tier and urgency
   */
  calculatePriority(context: PrioritizationContext): PrioritizationResult {
    const { userTier, urgencyLevel, queueSize, systemLoad } = context;

    // Base score from user tier
    let score = this.TIER_SCORES[userTier];

    // Apply urgency multiplier
    score *= this.URGENCY_MULTIPLIERS[urgencyLevel];

    // Adjust for system load - prioritize higher tiers more when system is constrained
    if (systemLoad > this.LOAD_THRESHOLD_HIGH) {
      // Under high load, boost enterprise and premium users more
      if (userTier === UserTier.ENTERPRISE) {
        score *= 1.5;
      } else if (userTier === UserTier.PREMIUM) {
        score *= 1.2;
      }
    } else if (systemLoad > this.LOAD_THRESHOLD_MEDIUM) {
      // Under medium load, slight boost for paid tiers
      if (userTier === UserTier.ENTERPRISE) {
        score *= 1.3;
      } else if (userTier === UserTier.PREMIUM) {
        score *= 1.1;
      }
    }

    // Adjust for queue size - when queue is large, prioritize more aggressively
    if (queueSize > 50) {
      if (userTier === UserTier.ENTERPRISE) {
        score *= 1.2;
      }
    }

    // Cap score at 100
    score = Math.min(score, 100);

    // Map score to RequestPriority
    const priority = this.scoreToPriority(score);

    // Estimate wait time based on queue size, system load, and priority
    const estimatedWaitTime = this.estimateWaitTime(queueSize, systemLoad, priority);

    // Generate reasoning
    const reasoning = this.generateReasoning(context, score, priority);

    logger.debug('Priority calculated', {
      userId: context.userId,
      userTier,
      urgencyLevel,
      score,
      priority,
      estimatedWaitTime
    });

    return {
      priority,
      score,
      reasoning,
      estimatedWaitTime
    };
  }

  /**
   * Determine if resources are constrained
   */
  isResourceConstrained(queueSize: number, systemLoad: number): boolean {
    return queueSize > 20 || systemLoad > this.LOAD_THRESHOLD_MEDIUM;
  }

  /**
   * Get recommended urgency level based on request characteristics
   */
  recommendUrgencyLevel(
    requestType: string,
    fileSize?: number,
    userTier?: UserTier
  ): UrgencyLevel {
    // Real-time operations should be high urgency
    if (requestType === 'language_detection' || requestType === 'preview') {
      return UrgencyLevel.HIGH;
    }

    // Large files for enterprise users get higher urgency
    if (fileSize && fileSize > 100 * 1024 * 1024 && userTier === UserTier.ENTERPRISE) {
      return UrgencyLevel.HIGH;
    }

    // Distribution operations are typically time-sensitive
    if (requestType === 'content_distribution') {
      return UrgencyLevel.HIGH;
    }

    // Default to normal urgency
    return UrgencyLevel.NORMAL;
  }

  /**
   * Calculate fair resource allocation across user tiers
   */
  calculateResourceAllocation(
    queuedRequests: Array<{ userTier: UserTier; priority: RequestPriority }>
  ): Map<UserTier, number> {
    const allocation = new Map<UserTier, number>();
    
    // Count requests by tier
    const tierCounts = new Map<UserTier, number>();
    for (const req of queuedRequests) {
      tierCounts.set(req.userTier, (tierCounts.get(req.userTier) || 0) + 1);
    }

    // Calculate allocation percentages
    // Enterprise: 50%, Premium: 30%, Free: 20%
    const totalRequests = queuedRequests.length;
    
    allocation.set(
      UserTier.ENTERPRISE,
      Math.ceil((tierCounts.get(UserTier.ENTERPRISE) || 0) * 0.5)
    );
    allocation.set(
      UserTier.PREMIUM,
      Math.ceil((tierCounts.get(UserTier.PREMIUM) || 0) * 0.3)
    );
    allocation.set(
      UserTier.FREE,
      Math.ceil((tierCounts.get(UserTier.FREE) || 0) * 0.2)
    );

    logger.debug('Resource allocation calculated', {
      totalRequests,
      allocation: Object.fromEntries(allocation)
    });

    return allocation;
  }

  /**
   * Map score to RequestPriority enum
   */
  private scoreToPriority(score: number): RequestPriority {
    if (score >= 80) {
      return RequestPriority.URGENT;
    } else if (score >= 50) {
      return RequestPriority.HIGH;
    } else if (score >= 20) {
      return RequestPriority.NORMAL;
    } else {
      return RequestPriority.LOW;
    }
  }

  /**
   * Estimate wait time based on queue and system conditions
   */
  private estimateWaitTime(
    queueSize: number,
    systemLoad: number,
    priority: RequestPriority
  ): number {
    // Base processing time per request (milliseconds)
    const baseProcessingTime = 5000;

    // Adjust for system load
    let loadMultiplier = 1.0;
    if (systemLoad > this.LOAD_THRESHOLD_HIGH) {
      loadMultiplier = 2.0;
    } else if (systemLoad > this.LOAD_THRESHOLD_MEDIUM) {
      loadMultiplier = 1.5;
    }

    // Adjust for priority - higher priority requests wait less
    let priorityMultiplier = 1.0;
    switch (priority) {
      case RequestPriority.URGENT:
        priorityMultiplier = 0.25;
        break;
      case RequestPriority.HIGH:
        priorityMultiplier = 0.5;
        break;
      case RequestPriority.NORMAL:
        priorityMultiplier = 1.0;
        break;
      case RequestPriority.LOW:
        priorityMultiplier = 1.5;
        break;
    }

    // Estimate based on queue position
    const estimatedPosition = Math.ceil(queueSize * priorityMultiplier);
    const waitTime = estimatedPosition * baseProcessingTime * loadMultiplier;

    return Math.round(waitTime);
  }

  /**
   * Generate human-readable reasoning for priority decision
   */
  private generateReasoning(
    context: PrioritizationContext,
    score: number,
    priority: RequestPriority
  ): string {
    const parts: string[] = [];

    // User tier reasoning
    parts.push(`User tier: ${context.userTier}`);

    // Urgency reasoning
    if (context.urgencyLevel === UrgencyLevel.CRITICAL) {
      parts.push('Critical urgency level');
    } else if (context.urgencyLevel === UrgencyLevel.HIGH) {
      parts.push('High urgency level');
    }

    // System load reasoning
    if (context.systemLoad > this.LOAD_THRESHOLD_HIGH) {
      parts.push('System under high load - prioritizing paid tiers');
    } else if (context.systemLoad > this.LOAD_THRESHOLD_MEDIUM) {
      parts.push('System under moderate load');
    }

    // Queue size reasoning
    if (context.queueSize > 50) {
      parts.push('Large queue - aggressive prioritization');
    } else if (context.queueSize > 20) {
      parts.push('Moderate queue size');
    }

    // Final priority
    parts.push(`Assigned priority: ${priority} (score: ${score.toFixed(1)})`);

    return parts.join('. ');
  }
}

// Singleton instance
export const requestPrioritizationService = new RequestPrioritizationService();
