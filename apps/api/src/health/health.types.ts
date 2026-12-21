export type HealthStatus = 'ok' | 'degraded';
export type DatabaseStatus = 'up' | 'down';

export interface HealthReport {
  status: HealthStatus;
  app: {
    status: 'ok';
  };
  db: {
    status: DatabaseStatus;
  };
  timestamp: string;
}
