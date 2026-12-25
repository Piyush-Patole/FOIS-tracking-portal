export type TrackingStatus = 'active' | 'completed' | 'stopped';

export type DataSourceType = 'ULIP_FOIS_01' | 'PORTAL_MANUAL' | 'SIMULATED' | 'CACHED';

export type StoppageConfidence = 'low' | 'medium' | 'high';

export type StoppageState = 'ongoing' | 'completed';

export interface RouteWaypoint {
  station: string;
  latitude: number;
  longitude: number;
  state: 'covered' | 'current' | 'upcoming';
}

export interface TrackingSessionSummary {
  fnr: string;
  trackingStatus: TrackingStatus;
  createdAt: string;
  lastSyncAt: string | null;
  completedAt: string | null;
  completionReason: string | null;
  sourceMode: DataSourceType;
  origin: string | null;
  destination: string | null;
  commodity: string | null;
  lastReportedLocation: string | null;
  statusCode: string | null;
  statusText: string | null;
  eta: string | null;
  latitude: number | null;
  longitude: number | null;
  routeWaypoints?: RouteWaypoint[];
  isStale: boolean;
  isSimulated: boolean;
  lastError: string | null;
  observationCount: number;
}

export interface TrackingListResponse {
  items: TrackingSessionSummary[];
  total: number;
  page: number;
  pageSize: number;
  summary: {
    activeCount: number;
    completedCount: number;
    stoppedCount: number;
    maxActiveFnrs: number;
    pollIntervalMinutes: number;
    lastGlobalSyncAt: string | null;
    sourceMode: DataSourceType;
  };
}

export interface StartTrackingResponse {
  session: TrackingSessionSummary;
  alreadyTracked: boolean;
  message: string;
}

export interface MovementObservation {
  observationId: string;
  fnr: string;
  firstObservedAt: string;
  lastObservedAt: string;
  station: string | null;
  statusCode: string | null;
  statusText: string | null;
  eta: string | null;
  source: DataSourceType;
  snapshotCount: number;
  isSimulated: boolean;
}

export interface InferredStoppage {
  stoppageId: string;
  fnr: string;
  station: string;
  firstStationarySeenAt: string;
  firstMovementSeenAt: string | null;
  estimatedDurationMinutes: number | null;
  confidence: StoppageConfidence;
  state: StoppageState;
  evidenceSnapshotIds: string[];
  ruleVersion: string;
}

export interface LifecycleStage {
  key: string;
  label: string;
  state: 'completed' | 'current' | 'pending';
  subtitle: string;
  timestamp: string | null;
}

export interface TrackingDetailResponse {
  session: TrackingSessionSummary;
  observations: MovementObservation[];
  stoppages: InferredStoppage[];
  lifecycleStages: LifecycleStage[];
  pollIntervalMinutes: number;
}

export interface TrackingConfiguration {
  pollIntervalMinutes: number;
  maxActiveFnrs: number;
  requestTimeoutSeconds: number;
  retryAttempts: number;
  retryDelayMinutes: number;
  stoppageThresholdMinutes: number;
  updatedAt: string;
  updatedBy: string;
  sourceMode: DataSourceType;
}

export interface FailureRecord {
  failureId: string;
  fnr: string | null;
  occurredAt: string;
  category: string;
  safeMessage: string;
  upstreamStatus: number | null;
  attempt: number;
  nextRetryAt: string | null;
  state: string;
  correlationId: string;
}

export interface OperationsHealth {
  schedulerStatus: 'Healthy' | 'Degraded' | 'Stopped';
  schedulerRunning: boolean;
  activeCount: number;
  maxActiveFnrs: number;
  pollIntervalMinutes: number;
  lastSuccessfulSyncAt: string | null;
  nextScheduledRunAt: string | null;
  failuresLast24Hours: number;
  sourceMode: DataSourceType;
  backendReachable: boolean;
}

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, unknown>;
    retryable?: boolean;
  };
  detail?: string;
}
