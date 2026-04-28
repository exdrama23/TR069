export interface AuditActor {
  type: string;
  name: string;
  email: string;
  role: string;
}

export interface AuditTimeRange {
  from: string;
  to: string;
}

export interface AuditMetadata {
  tenantId: string;
  actorId: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  outcome: 'success' | 'failure';
  action: string;
  resource: string;
  duration?: number;
  timeRange: AuditTimeRange;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  actor: AuditActor;
  metadata: AuditMetadata;
}

export interface AuditPageInfo {
  nextCursor: string;
  total: number;
}

export interface AuditResponse {
  items: AuditLogItem[];
  page: AuditPageInfo;
}
