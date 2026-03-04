/**
 * Security Incident Response Service
 * Implements security breach detection and response system
 * Validates: Requirements 11.5
 */

import { databaseManager } from '@/config/database';
import { AuthenticationService } from './authentication.service';
import { AccessLoggingService } from './access-logging.service';

export interface SecurityIncident {
  incidentId: string;
  type: IncidentType;
  severity: IncidentSeverity;
  description: string;
  affectedUsers: string[];
  affectedResources: string[];
  detectedAt: Date;
  resolvedAt?: Date;
  status: IncidentStatus;
  responseActions: ResponseAction[];
  metadata?: Record<string, any>;
}

export enum IncidentType {
  BRUTE_FORCE_ATTACK = 'brute_force_attack',
  UNAUTHORIZED_ACCESS = 'unauthorized_access',
  DATA_BREACH = 'data_breach',
  SUSPICIOUS_ACTIVITY = 'suspicious_activity',
  ACCOUNT_COMPROMISE = 'account_compromise',
  MALWARE_DETECTED = 'malware_detected',
  DOS_ATTACK = 'dos_attack'
}

export enum IncidentSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export enum IncidentStatus {
  DETECTED = 'detected',
  INVESTIGATING = 'investigating',
  CONTAINED = 'contained',
  RESOLVED = 'resolved',
  FALSE_POSITIVE = 'false_positive'
}

export interface ResponseAction {
  action: string;
  executedAt: Date;
  executedBy: string;
  success: boolean;
  details?: string;
}

export interface AlertConfig {
  enabled: boolean;
  emailRecipients: string[];
  smsRecipients: string[];
  webhookUrls: string[];
}

export class SecurityIncidentService {
  private readonly incidentsCollection = 'security_incidents';
  private readonly alertConfigCollection = 'alert_config';
  private authService: AuthenticationService;
  private accessLoggingService: AccessLoggingService;

  constructor(
    authService?: AuthenticationService,
    accessLoggingService?: AccessLoggingService
  ) {
    this.authService = authService || new AuthenticationService();
    this.accessLoggingService = accessLoggingService || new AccessLoggingService();
  }

  /**
   * Detect and respond to security breaches
   */
  async detectAndRespond(): Promise<SecurityIncident[]> {
    const incidents: SecurityIncident[] = [];

    // Detect brute force attacks
    const bruteForceIncidents = await this.detectBruteForceAttacks();
    incidents.push(...bruteForceIncidents);

    // Detect suspicious activity
    const suspiciousIncidents = await this.detectSuspiciousActivity();
    incidents.push(...suspiciousIncidents);

    // Respond to detected incidents
    for (const incident of incidents) {
      await this.respondToIncident(incident);
    }

    return incidents;
  }

  /**
   * Detect brute force attacks
   */
  async detectBruteForceAttacks(): Promise<SecurityIncident[]> {
    const incidents: SecurityIncident[] = [];

    try {
      // Get suspicious activity from access logs
      const { suspiciousLogs, reasons } = await this.accessLoggingService.detectSuspiciousActivity(60);

      if (suspiciousLogs.length > 0) {
        // Group by user
        const userFailures = new Map<string, number>();
        const ipFailures = new Map<string, number>();

        for (const log of suspiciousLogs) {
          if (!log.success) {
            userFailures.set(log.userId, (userFailures.get(log.userId) || 0) + 1);
            ipFailures.set(log.ipAddress, (ipFailures.get(log.ipAddress) || 0) + 1);
          }
        }

        // Create incidents for users with many failed attempts
        for (const [userId, count] of userFailures.entries()) {
          if (count >= 5) {
            const incident = await this.createIncident({
              type: IncidentType.BRUTE_FORCE_ATTACK,
              severity: count >= 10 ? IncidentSeverity.HIGH : IncidentSeverity.MEDIUM,
              description: `Brute force attack detected: ${count} failed login attempts for user ${userId}`,
              affectedUsers: [userId],
              affectedResources: ['authentication'],
              metadata: {
                failedAttempts: count,
                detectionReason: reasons.find(r => r.includes(userId))
              }
            });

            incidents.push(incident);
          }
        }

        // Create incidents for IPs with many failed attempts
        for (const [ip, count] of ipFailures.entries()) {
          if (count >= 10) {
            const affectedUsers = suspiciousLogs
              .filter(log => log.ipAddress === ip)
              .map(log => log.userId);

            const incident = await this.createIncident({
              type: IncidentType.BRUTE_FORCE_ATTACK,
              severity: count >= 20 ? IncidentSeverity.CRITICAL : IncidentSeverity.HIGH,
              description: `Brute force attack detected from IP ${ip}: ${count} failed attempts`,
              affectedUsers: Array.from(new Set(affectedUsers)),
              affectedResources: ['authentication'],
              metadata: {
                sourceIP: ip,
                failedAttempts: count,
                detectionReason: reasons.find(r => r.includes(ip))
              }
            });

            incidents.push(incident);
          }
        }
      }
    } catch (error) {
      console.error('Failed to detect brute force attacks:', error);
    }

    return incidents;
  }

  /**
   * Detect suspicious activity
   */
  async detectSuspiciousActivity(): Promise<SecurityIncident[]> {
    const incidents: SecurityIncident[] = [];

    try {
      // Get recent failed access attempts
      const failedAttempts = await this.accessLoggingService.getFailedAccessAttempts(
        undefined,
        new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
        1000
      );

      // Detect unusual patterns
      const userActivity = new Map<string, { total: number; failed: number; resources: Set<string> }>();

      for (const log of failedAttempts) {
        const activity = userActivity.get(log.userId) || { total: 0, failed: 0, resources: new Set() };
        activity.total++;
        activity.failed++;
        activity.resources.add(log.resource);
        userActivity.set(log.userId, activity);
      }

      // Create incidents for suspicious patterns
      for (const [userId, activity] of userActivity.entries()) {
        // High failure rate
        if (activity.failed >= 10) {
          const incident = await this.createIncident({
            type: IncidentType.SUSPICIOUS_ACTIVITY,
            severity: IncidentSeverity.MEDIUM,
            description: `Suspicious activity detected for user ${userId}: ${activity.failed} failed access attempts`,
            affectedUsers: [userId],
            affectedResources: Array.from(activity.resources),
            metadata: {
              failedAttempts: activity.failed,
              resourcesAccessed: activity.resources.size
            }
          });

          incidents.push(incident);
        }
      }
    } catch (error) {
      console.error('Failed to detect suspicious activity:', error);
    }

    return incidents;
  }

  /**
   * Create a security incident
   */
  async createIncident(params: {
    type: IncidentType;
    severity: IncidentSeverity;
    description: string;
    affectedUsers: string[];
    affectedResources: string[];
    metadata?: Record<string, any>;
  }): Promise<SecurityIncident> {
    const incident: SecurityIncident = {
      incidentId: `incident_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`,
      type: params.type,
      severity: params.severity,
      description: params.description,
      affectedUsers: params.affectedUsers,
      affectedResources: params.affectedResources,
      detectedAt: new Date(),
      status: IncidentStatus.DETECTED,
      responseActions: [],
      metadata: params.metadata
    };

    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.incidentsCollection);

      await collection.insertOne(incident);

      console.warn(`Security incident detected: ${incident.type} - ${incident.description}`);

      return incident;
    } catch (error) {
      throw new Error(`Failed to create incident: ${(error as Error).message}`);
    }
  }

  /**
   * Respond to a security incident
   */
  async respondToIncident(incident: SecurityIncident): Promise<void> {
    try {
      // Alert administrators
      await this.alertAdministrators(incident);

      // Lock affected accounts
      if (incident.affectedUsers.length > 0) {
        await this.lockAffectedAccounts(incident);
      }

      // Update incident status
      await this.updateIncidentStatus(incident.incidentId, IncidentStatus.CONTAINED);

      console.log(`Responded to incident: ${incident.incidentId}`);
    } catch (error) {
      console.error(`Failed to respond to incident ${incident.incidentId}:`, error);
      throw error;
    }
  }

  /**
   * Alert administrators about security incident
   */
  async alertAdministrators(incident: SecurityIncident): Promise<void> {
    try {
      // Get alert configuration
      const config = await this.getAlertConfig();

      if (!config.enabled) {
        console.log('Alerts are disabled');
        return;
      }

      // Format alert message
      const message = this.formatAlertMessage(incident);

      // Send alerts (in production, this would send actual emails/SMS/webhooks)
      console.warn('='.repeat(80));
      console.warn('SECURITY ALERT');
      console.warn('='.repeat(80));
      console.warn(message);
      console.warn('='.repeat(80));

      // Record response action
      await this.recordResponseAction(incident.incidentId, {
        action: 'alert_administrators',
        executedAt: new Date(),
        executedBy: 'system',
        success: true,
        details: `Alerted ${config.emailRecipients.length} administrators`
      });
    } catch (error) {
      console.error('Failed to alert administrators:', error);
      throw error;
    }
  }

  /**
   * Lock affected user accounts
   */
  async lockAffectedAccounts(incident: SecurityIncident): Promise<void> {
    const lockedUsers: string[] = [];
    const errors: string[] = [];

    for (const userId of incident.affectedUsers) {
      try {
        await this.authService.lockAccount(userId, `Security incident: ${incident.type}`);
        lockedUsers.push(userId);
      } catch (error) {
        errors.push(`Failed to lock user ${userId}: ${(error as Error).message}`);
      }
    }

    // Record response action
    await this.recordResponseAction(incident.incidentId, {
      action: 'lock_accounts',
      executedAt: new Date(),
      executedBy: 'system',
      success: errors.length === 0,
      details: `Locked ${lockedUsers.length} accounts${errors.length > 0 ? `, ${errors.length} failures` : ''}`
    });

    if (errors.length > 0) {
      console.error('Account locking errors:', errors);
    }
  }

  /**
   * Update incident status
   */
  async updateIncidentStatus(incidentId: string, status: IncidentStatus): Promise<void> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.incidentsCollection);

      const update: any = { status };
      if (status === IncidentStatus.RESOLVED) {
        update.resolvedAt = new Date();
      }

      await collection.updateOne(
        { incidentId },
        { $set: update }
      );

      console.log(`Updated incident ${incidentId} status to ${status}`);
    } catch (error) {
      throw new Error(`Failed to update incident status: ${(error as Error).message}`);
    }
  }

  /**
   * Record response action
   */
  async recordResponseAction(incidentId: string, action: ResponseAction): Promise<void> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.incidentsCollection);

      await collection.updateOne(
        { incidentId },
        { $push: { responseActions: action } }
      );
    } catch (error) {
      throw new Error(`Failed to record response action: ${(error as Error).message}`);
    }
  }

  /**
   * Get alert configuration
   */
  async getAlertConfig(): Promise<AlertConfig> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.alertConfigCollection);

      let config = await collection.findOne({}) as unknown as AlertConfig;

      if (!config) {
        // Create default config
        config = {
          enabled: true,
          emailRecipients: ['admin@example.com'],
          smsRecipients: [],
          webhookUrls: []
        };

        await collection.insertOne(config);
      }

      return config;
    } catch (error) {
      throw new Error(`Failed to get alert config: ${(error as Error).message}`);
    }
  }

  /**
   * Update alert configuration
   */
  async updateAlertConfig(config: Partial<AlertConfig>): Promise<void> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.alertConfigCollection);

      await collection.updateOne(
        {},
        { $set: config },
        { upsert: true }
      );

      console.log('Updated alert configuration');
    } catch (error) {
      throw new Error(`Failed to update alert config: ${(error as Error).message}`);
    }
  }

  /**
   * Get all security incidents
   */
  async getIncidents(limit: number = 100): Promise<SecurityIncident[]> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.incidentsCollection);

      const incidents = await collection
        .find({})
        .sort({ detectedAt: -1 })
        .limit(limit)
        .toArray();

      return incidents as unknown as SecurityIncident[];
    } catch (error) {
      throw new Error(`Failed to get incidents: ${(error as Error).message}`);
    }
  }

  /**
   * Get incident by ID
   */
  async getIncident(incidentId: string): Promise<SecurityIncident | null> {
    try {
      const db = databaseManager.getMongoDB();
      const collection = db.collection(this.incidentsCollection);

      const incident = await collection.findOne({ incidentId });

      return incident as unknown as SecurityIncident | null;
    } catch (error) {
      throw new Error(`Failed to get incident: ${(error as Error).message}`);
    }
  }

  /**
   * Format alert message
   */
  private formatAlertMessage(incident: SecurityIncident): string {
    return `
Security Incident Detected

Incident ID: ${incident.incidentId}
Type: ${incident.type}
Severity: ${incident.severity}
Status: ${incident.status}
Detected At: ${incident.detectedAt.toISOString()}

Description:
${incident.description}

Affected Users: ${incident.affectedUsers.length > 0 ? incident.affectedUsers.join(', ') : 'None'}
Affected Resources: ${incident.affectedResources.join(', ')}

Response Actions Taken:
${incident.responseActions.length > 0 ? incident.responseActions.map(a => `- ${a.action} (${a.success ? 'Success' : 'Failed'})`).join('\n') : 'None yet'}

Please review and take appropriate action.
    `.trim();
  }
}
