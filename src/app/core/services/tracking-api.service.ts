import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiErrorBody,
  FailureRecord,
  InferredStoppage,
  LifecycleStage,
  MovementObservation,
  OperationsHealth,
  StartTrackingResponse,
  TrackingConfiguration,
  TrackingDetailResponse,
  TrackingListResponse,
  TrackingSessionSummary,
} from '../models/tracking.models';

export const FNR_REGEX = /^[0-9]{11}$/;

interface LocalDemoState {
  sessions: TrackingSessionSummary[];
  observations: Record<string, MovementObservation[]>;
  stoppages: Record<string, InferredStoppage[]>;
  config: TrackingConfiguration;
  failures: FailureRecord[];
}

function buildInitialDemoState(): LocalDemoState {
  const now = new Date();
  const isoMinus = (mins: number) => new Date(now.getTime() - mins * 60_000).toISOString();

  const sessions: TrackingSessionSummary[] = [
    {
      fnr: '26121801986',
      trackingStatus: 'active',
      createdAt: isoMinus(360),
      lastSyncAt: isoMinus(5),
      completedAt: null,
      completionReason: null,
      sourceMode: 'SIMULATED',
      origin: 'MENDU (MEU)',
      destination: 'SCIC (PFT Siding)',
      commodity: 'ZINC',
      lastReportedLocation: 'NAGDA (NAD)',
      statusCode: 'DP',
      statusText: 'DEPARTED',
      eta: '26-Dec-2026 10:59',
      latitude: 23.4577,
      longitude: 75.4173,
      routeWaypoints: [
        { station: 'KHANDWA (KWD)', latitude: 21.8245, longitude: 76.3526, state: 'covered' },
        { station: 'INDORE (INDB)', latitude: 22.7196, longitude: 75.8577, state: 'covered' },
        { station: 'NAGDA (NAD)', latitude: 23.4577, longitude: 75.4173, state: 'current' },
        { station: 'RATLAM (RTM)', latitude: 23.3315, longitude: 75.0367, state: 'upcoming' },
        { station: 'CHITTORGARH (COR)', latitude: 24.8887, longitude: 74.6269, state: 'upcoming' },
        { station: 'SCIC (PFT Siding)', latitude: 24.5854, longitude: 73.7125, state: 'upcoming' },
      ],
      isStale: false,
      isSimulated: true,
      lastError: null,
      observationCount: 3,
    },
    {
      fnr: '26121801987',
      trackingStatus: 'active',
      createdAt: isoMinus(420),
      lastSyncAt: isoMinus(15),
      completedAt: null,
      completionReason: null,
      sourceMode: 'SIMULATED',
      origin: 'KOTA (KOTA)',
      destination: 'HZL (SIDING)',
      commodity: 'COAL',
      lastReportedLocation: 'RATLAM (RTM)',
      statusCode: 'EN',
      statusText: 'ENROUTE',
      eta: '26-Dec-2026 14:30',
      latitude: 23.3315,
      longitude: 75.0367,
      routeWaypoints: [
        { station: 'KOTA (KOTA)', latitude: 25.2138, longitude: 75.8648, state: 'covered' },
        { station: 'SAWAI MADHOPUR (SWM)', latitude: 26.0124, longitude: 76.3572, state: 'covered' },
        { station: 'RATLAM (RTM)', latitude: 23.3315, longitude: 75.0367, state: 'current' },
        { station: 'NEEMUCH (NMH)', latitude: 24.4764, longitude: 74.8725, state: 'upcoming' },
        { station: 'HZL (SIDING)', latitude: 24.5713, longitude: 73.6915, state: 'upcoming' },
      ],
      isStale: false,
      isSimulated: true,
      lastError: null,
      observationCount: 2,
    },
    {
      fnr: '26121801988',
      trackingStatus: 'completed',
      createdAt: isoMinus(1440),
      lastSyncAt: isoMinus(95),
      completedAt: isoMinus(95),
      completionReason: 'REACHED_DESTINATION',
      sourceMode: 'SIMULATED',
      origin: 'MENDU (MEU)',
      destination: 'SCIC (PFT Siding)',
      commodity: 'PHC',
      lastReportedLocation: 'SCIC (PFT Siding)',
      statusCode: 'AR',
      statusText: 'REACHED AT DESTINATION',
      eta: null,
      latitude: 24.5854,
      longitude: 73.7125,
      routeWaypoints: [
        { station: 'MENDU (MEU)', latitude: 24.1984, longitude: 75.0521, state: 'covered' },
        { station: 'CHITTORGARH (COR)', latitude: 24.8887, longitude: 74.6269, state: 'covered' },
        { station: 'MAVLI JN (MVJ)', latitude: 24.7918, longitude: 73.9806, state: 'covered' },
        { station: 'SCIC (PFT Siding)', latitude: 24.5854, longitude: 73.7125, state: 'current' },
      ],
      isStale: false,
      isSimulated: true,
      lastError: null,
      observationCount: 4,
    },
    {
      fnr: '26121801990',
      trackingStatus: 'active',
      createdAt: isoMinus(240),
      lastSyncAt: isoMinus(45),
      completedAt: null,
      completionReason: null,
      sourceMode: 'SIMULATED',
      origin: 'UDAIPUR (UDZ)',
      destination: 'CHANDERIYA (CNA)',
      commodity: 'ZINC CONC',
      lastReportedLocation: 'MAVLI JN (MVJ)',
      statusCode: 'ST',
      statusText: 'AT STATION',
      eta: '25-Dec-2026 18:10',
      latitude: 24.7918,
      longitude: 73.9806,
      routeWaypoints: [
        { station: 'UDAIPUR (UDZ)', latitude: 24.5854, longitude: 73.7125, state: 'covered' },
        { station: 'MAVLI JN (MVJ)', latitude: 24.7918, longitude: 73.9806, state: 'current' },
        { station: 'KAPASAN (KIN)', latitude: 24.8861, longitude: 74.3161, state: 'upcoming' },
        { station: 'CHANDERIYA (CNA)', latitude: 24.9225, longitude: 74.6248, state: 'upcoming' },
      ],
      isStale: true,
      isSimulated: true,
      lastError: 'Simulated timeout during last poll cycle',
      observationCount: 2,
    },
  ];

  const observations: Record<string, MovementObservation[]> = {
    '26121801986': [
      {
        observationId: 'obs-103',
        fnr: '26121801986',
        firstObservedAt: isoMinus(5),
        lastObservedAt: isoMinus(5),
        station: 'NAGDA (NAD)',
        statusCode: 'DP',
        statusText: 'Departed from Nagda (NAD)',
        eta: '26-Dec-2026 10:59',
        source: 'SIMULATED',
        snapshotCount: 1,
        isSimulated: true,
      },
      {
        observationId: 'obs-102',
        fnr: '26121801986',
        firstObservedAt: isoMinus(50),
        lastObservedAt: isoMinus(20),
        station: 'MENDU (MEU)',
        statusCode: 'ST',
        statusText: 'At Mendu (MEU)',
        eta: '26-Dec-2026 10:59',
        source: 'SIMULATED',
        snapshotCount: 3,
        isSimulated: true,
      },
      {
        observationId: 'obs-101',
        fnr: '26121801986',
        firstObservedAt: isoMinus(140),
        lastObservedAt: isoMinus(125),
        station: 'KHANDWA (KWD)',
        statusCode: 'DP',
        statusText: 'Departed from Khandwa (KWD)',
        eta: '26-Dec-2026 12:20',
        source: 'SIMULATED',
        snapshotCount: 2,
        isSimulated: true,
      },
    ],
    '26121801987': [
      {
        observationId: 'obs-202',
        fnr: '26121801987',
        firstObservedAt: isoMinus(15),
        lastObservedAt: isoMinus(15),
        station: 'RATLAM (RTM)',
        statusCode: 'EN',
        statusText: 'Enroute past Ratlam (RTM)',
        eta: '26-Dec-2026 14:30',
        source: 'SIMULATED',
        snapshotCount: 2,
        isSimulated: true,
      },
      {
        observationId: 'obs-201',
        fnr: '26121801987',
        firstObservedAt: isoMinus(90),
        lastObservedAt: isoMinus(60),
        station: 'KOTA (KOTA)',
        statusCode: 'DP',
        statusText: 'Departed from Kota (KOTA)',
        eta: '26-Dec-2026 14:30',
        source: 'SIMULATED',
        snapshotCount: 2,
        isSimulated: true,
      },
    ],
    '26121801988': [
      {
        observationId: 'obs-302',
        fnr: '26121801988',
        firstObservedAt: isoMinus(95),
        lastObservedAt: isoMinus(95),
        station: 'SCIC (PFT Siding)',
        statusCode: 'AR',
        statusText: 'Reached at destination',
        eta: null,
        source: 'SIMULATED',
        snapshotCount: 1,
        isSimulated: true,
      },
      {
        observationId: 'obs-301',
        fnr: '26121801988',
        firstObservedAt: isoMinus(240),
        lastObservedAt: isoMinus(200),
        station: 'CHITTORGARH (COR)',
        statusCode: 'DP',
        statusText: 'Departed from Chittorgarh (COR)',
        eta: '25-Dec-2026 09:00',
        source: 'SIMULATED',
        snapshotCount: 3,
        isSimulated: true,
      },
    ],
    '26121801990': [
      {
        observationId: 'obs-401',
        fnr: '26121801990',
        firstObservedAt: isoMinus(45),
        lastObservedAt: isoMinus(45),
        station: 'MAVLI JN (MVJ)',
        statusCode: 'ST',
        statusText: 'At Mavli Jn (MVJ)',
        eta: '25-Dec-2026 18:10',
        source: 'SIMULATED',
        snapshotCount: 2,
        isSimulated: true,
      },
    ],
  };

  const stoppages: Record<string, InferredStoppage[]> = {
    '26121801986': [
      {
        stoppageId: 'stp-1',
        fnr: '26121801986',
        station: 'Mendu (MEU)',
        firstStationarySeenAt: isoMinus(65),
        firstMovementSeenAt: isoMinus(20),
        estimatedDurationMinutes: 45,
        confidence: 'high',
        state: 'completed',
        evidenceSnapshotIds: ['snap-11', 'snap-12', 'snap-13'],
        ruleVersion: 'v1-heuristic',
      },
      {
        stoppageId: 'stp-2',
        fnr: '26121801986',
        station: 'Khandwa (KWD)',
        firstStationarySeenAt: isoMinus(170),
        firstMovementSeenAt: isoMinus(155),
        estimatedDurationMinutes: 15,
        confidence: 'medium',
        state: 'completed',
        evidenceSnapshotIds: ['snap-08', 'snap-09'],
        ruleVersion: 'v1-heuristic',
      },
    ],
    '26121801990': [
      {
        stoppageId: 'stp-3',
        fnr: '26121801990',
        station: 'Mavli Jn (MVJ)',
        firstStationarySeenAt: isoMinus(75),
        firstMovementSeenAt: null,
        estimatedDurationMinutes: 30,
        confidence: 'low',
        state: 'ongoing',
        evidenceSnapshotIds: ['snap-401', 'snap-402'],
        ruleVersion: 'v1-heuristic',
      },
    ],
  };

  const config: TrackingConfiguration = {
    pollIntervalMinutes: 15,
    maxActiveFnrs: 50,
    requestTimeoutSeconds: 30,
    retryAttempts: 3,
    retryDelayMinutes: 5,
    stoppageThresholdMinutes: 30,
    updatedAt: isoMinus(180),
    updatedBy: 'demo-admin',
    sourceMode: 'SIMULATED',
  };

  const failures: FailureRecord[] = [
    {
      failureId: 'fail-1',
      fnr: '26121801990',
      occurredAt: isoMinus(15),
      category: 'API Timeout',
      safeMessage: 'No response from FOIS within configured time limit (30s)',
      upstreamStatus: null,
      attempt: 1,
      nextRetryAt: new Date(now.getTime() + 5 * 60_000).toISOString(),
      state: 'Retry Scheduled',
      correlationId: 'corr-demo-001',
    },
    {
      failureId: 'fail-2',
      fnr: '26121804567',
      occurredAt: isoMinus(90),
      category: 'Server Error (5xx)',
      safeMessage: 'Upstream FOIS returned HTTP 503 — Service Unavailable',
      upstreamStatus: 503,
      attempt: 2,
      nextRetryAt: new Date(now.getTime() + 10 * 60_000).toISOString(),
      state: 'Retry Scheduled',
      correlationId: 'corr-demo-002',
    },
  ];

  return { sessions, observations, stoppages, config, failures };
}

@Injectable({
  providedIn: 'root',
})
export class TrackingApiService {
  private readonly baseUrl = environment.apiBaseUrl;
  private readonly localState: LocalDemoState = buildInitialDemoState();

  /** Tracks whether the last request hit the live FastAPI engine or local fallback. */
  readonly dataMode = signal<'backend-live' | 'local-simulated'>('local-simulated');

  constructor(private readonly http: HttpClient) {}

  private useLocalOnly(): boolean {
    return !this.baseUrl && environment.enableLocalMockFallback;
  }

  private adminHeaders(): HttpHeaders {
    let headers = new HttpHeaders();
    if (environment.adminRoleHeader) {
      headers = headers.set('X-User-Role', environment.adminRoleHeader);
    }
    return headers;
  }

  private extractErrorMessage(err: unknown, fallback = 'Unexpected error occurred.'): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error as ApiErrorBody | null;
      if (body?.error?.message) {
        return body.error.message;
      }
      if (typeof body?.detail === 'string') {
        return body.detail;
      }
      if (err.status === 0) {
        return 'Cannot reach FastAPI tracking engine at localhost:8000.';
      }
      return `HTTP ${err.status}: ${err.statusText || fallback}`;
    }
    if (err instanceof Error) {
      return err.message;
    }
    return fallback;
  }

  private buildLifecycleStages(session: TrackingSessionSummary): LifecycleStage[] {
    const isCompleted = session.trackingStatus === 'completed' || session.statusCode === 'AR';
    const isStopped = session.trackingStatus === 'stopped';
    return [
      {
        key: 'registered',
        label: 'FNR Registered',
        state: 'completed',
        subtitle: 'Added to tracker',
        timestamp: session.createdAt,
      },
      {
        key: 'initial_sync',
        label: 'Initial Sync',
        state: session.lastSyncAt ? 'completed' : 'current',
        subtitle: session.sourceMode === 'SIMULATED' ? 'Simulated snapshot' : 'FOIS/01 fetched',
        timestamp: session.lastSyncAt,
      },
      {
        key: 'in_transit',
        label: 'In Transit',
        state: isCompleted ? 'completed' : session.lastSyncAt ? 'current' : 'pending',
        subtitle: session.lastReportedLocation || 'Awaiting report',
        timestamp: session.lastSyncAt,
      },
      {
        key: 'approaching',
        label: 'Approaching Dest.',
        state: isCompleted ? 'completed' : 'pending',
        subtitle: session.eta ? `ETA ${session.eta}` : 'TBD',
        timestamp: null,
      },
      {
        key: 'arrived',
        label: 'Reached Dest.',
        state: isCompleted ? 'completed' : 'pending',
        subtitle: isCompleted ? 'Slot released' : 'Awaiting AR status',
        timestamp: isCompleted ? session.completedAt : null,
      },
      {
        key: 'closed',
        label: isStopped ? 'Manually Stopped' : 'Tracking Closed',
        state: isCompleted || isStopped ? 'completed' : 'pending',
        subtitle: isStopped ? 'Stopped by user' : isCompleted ? 'Retained in history' : 'Pending',
        timestamp: isCompleted || isStopped ? session.completedAt : null,
      },
    ];
  }

  listSessions(params: {
    search?: string;
    trackingStatus?: string;
    foisStatus?: string;
    page?: number;
    pageSize?: number;
  }): Observable<TrackingListResponse> {
    if (this.useLocalOnly()) {
      this.dataMode.set('local-simulated');
      return of(this.localListSessions(params));
    }

    let httpParams = new HttpParams()
      .set('page', String(params.page ?? 1))
      .set('page_size', String(params.pageSize ?? 10));
    if (params.search?.trim()) {
      httpParams = httpParams.set('search', params.search.trim());
    }
    if (params.trackingStatus && params.trackingStatus !== 'all') {
      httpParams = httpParams.set('tracking_status', params.trackingStatus);
    }
    if (params.foisStatus && params.foisStatus !== 'all') {
      httpParams = httpParams.set('fois_status', params.foisStatus);
    }

    return this.http.get<TrackingListResponse>(`${this.baseUrl}/tracking`, { params: httpParams }).pipe(
      tap(() => this.dataMode.set('backend-live')),
      catchError((err) => {
        if (!environment.enableLocalMockFallback) {
          return throwError(() => new Error(this.extractErrorMessage(err)));
        }
        this.dataMode.set('local-simulated');
        return of(this.localListSessions(params));
      })
    );
  }

  private localListSessions(params: {
    search?: string;
    trackingStatus?: string;
    foisStatus?: string;
    page?: number;
    pageSize?: number;
  }): TrackingListResponse {
    const q = (params.search ?? '').trim().toLowerCase();
    const tStatus = (params.trackingStatus ?? 'all').toLowerCase();
    const fStatus = (params.foisStatus ?? 'all').toLowerCase();

    const filtered = this.localState.sessions.filter((s) => {
      if (q) {
        const hay = `${s.fnr} ${s.origin ?? ''} ${s.destination ?? ''} ${s.lastReportedLocation ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (tStatus !== 'all' && s.trackingStatus.toLowerCase() !== tStatus) {
        return false;
      }
      if (fStatus !== 'all' && (s.statusText ?? '').toLowerCase() !== fStatus) {
        return false;
      }
      return true;
    });

    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.max(1, params.pageSize ?? 10);
    const start = (page - 1) * pageSize;
    const activeCount = this.localState.sessions.filter((s) => s.trackingStatus === 'active').length;
    const completedCount = this.localState.sessions.filter((s) => s.trackingStatus === 'completed').length;
    const stoppedCount = this.localState.sessions.filter((s) => s.trackingStatus === 'stopped').length;

    return {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
      summary: {
        activeCount,
        completedCount,
        stoppedCount,
        maxActiveFnrs: this.localState.config.maxActiveFnrs,
        pollIntervalMinutes: this.localState.config.pollIntervalMinutes,
        lastGlobalSyncAt: new Date().toISOString(),
        sourceMode: 'SIMULATED',
      },
    };
  }

  startTracking(fnr: string): Observable<StartTrackingResponse> {
    const normalized = fnr.trim();
    if (!FNR_REGEX.test(normalized)) {
      return throwError(() => new Error('FNR must be exactly 11 numeric digits.'));
    }

    if (this.useLocalOnly()) {
      this.dataMode.set('local-simulated');
      return this.localStartTracking(normalized);
    }

    return this.http.post<StartTrackingResponse>(`${this.baseUrl}/tracking`, { fnr: normalized }).pipe(
      tap(() => this.dataMode.set('backend-live')),
      catchError((err: HttpErrorResponse) => {
        // Propagate real backend validation / capacity errors (4xx/409/422)
        if (err.status !== 0 || !environment.enableLocalMockFallback) {
          return throwError(() => new Error(this.extractErrorMessage(err)));
        }
        this.dataMode.set('local-simulated');
        return this.localStartTracking(normalized);
      })
    );
  }

  private localStartTracking(fnr: string): Observable<StartTrackingResponse> {
    const existing = this.localState.sessions.find((s) => s.fnr === fnr && s.trackingStatus === 'active');
    if (existing) {
      return of({
        session: existing,
        alreadyTracked: true,
        message: `FNR ${fnr} is already actively tracked. Opening existing record.`,
      });
    }

    const activeCount = this.localState.sessions.filter((s) => s.trackingStatus === 'active').length;
    if (activeCount >= this.localState.config.maxActiveFnrs) {
      return throwError(
        () =>
          new Error(
            `Tracking capacity reached (${activeCount} / ${this.localState.config.maxActiveFnrs}). Complete or stop an active rake first.`
          )
      );
    }

    const nowIso = new Date().toISOString();
    const newSession: TrackingSessionSummary = {
      fnr,
      trackingStatus: 'active',
      createdAt: nowIso,
      lastSyncAt: nowIso,
      completedAt: null,
      completionReason: null,
      sourceMode: 'SIMULATED',
      origin: 'CHANDERIYA (CNA)',
      destination: 'HZL (SIDING)',
      commodity: 'ZINC',
      lastReportedLocation: 'BHILWARA (BHL)',
      statusCode: 'DP',
      statusText: 'DEPARTED',
      eta: '26-Dec-2026 16:45',
      latitude: 25.3407,
      longitude: 74.6313,
      routeWaypoints: [
        { station: 'CHANDERIYA (CNA)', latitude: 24.9225, longitude: 74.6248, state: 'covered' },
        { station: 'BHILWARA (BHL)', latitude: 25.3407, longitude: 74.6313, state: 'current' },
        { station: 'HZL (SIDING)', latitude: 24.5713, longitude: 73.6915, state: 'upcoming' },
      ],
      isStale: false,
      isSimulated: true,
      lastError: null,
      observationCount: 1,
    };

    this.localState.sessions.unshift(newSession);
    this.localState.observations[fnr] = [
      {
        observationId: `obs-${Date.now()}`,
        fnr,
        firstObservedAt: nowIso,
        lastObservedAt: nowIso,
        station: 'BHILWARA (BHL)',
        statusCode: 'DP',
        statusText: 'Departed from Bhilwara (BHL)',
        eta: '26-Dec-2026 16:45',
        source: 'SIMULATED',
        snapshotCount: 1,
        isSimulated: true,
      },
    ];
    this.localState.stoppages[fnr] = [];

    return of({
      session: newSession,
      alreadyTracked: false,
      message: `Started SIMULATED tracking for FNR ${fnr}.`,
    });
  }

  getTrackingDetail(fnr: string): Observable<TrackingDetailResponse> {
    if (this.useLocalOnly()) {
      this.dataMode.set('local-simulated');
      const session = this.localState.sessions.find((s) => s.fnr === fnr);
      if (!session) {
        return throwError(() => new Error(`No tracking session found for FNR ${fnr}.`));
      }
      return of({
        session,
        observations: this.localState.observations[fnr] ?? [],
        stoppages: this.localState.stoppages[fnr] ?? [],
        lifecycleStages: this.buildLifecycleStages(session),
        pollIntervalMinutes: this.localState.config.pollIntervalMinutes,
      });
    }

    return this.http.get<TrackingDetailResponse>(`${this.baseUrl}/tracking/${fnr}`).pipe(
      tap(() => this.dataMode.set('backend-live')),
      catchError((err: HttpErrorResponse) => {
        if (err.status !== 0 || !environment.enableLocalMockFallback) {
          return throwError(() => new Error(this.extractErrorMessage(err)));
        }
        this.dataMode.set('local-simulated');
        const session = this.localState.sessions.find((s) => s.fnr === fnr);
        if (!session) {
          return throwError(() => new Error(`No tracking session found for FNR ${fnr}.`));
        }
        return of({
          session,
          observations: this.localState.observations[fnr] ?? [],
          stoppages: this.localState.stoppages[fnr] ?? [],
          lifecycleStages: this.buildLifecycleStages(session),
          pollIntervalMinutes: this.localState.config.pollIntervalMinutes,
        });
      })
    );
  }

  refreshSession(fnr: string): Observable<TrackingDetailResponse> {
    if (this.useLocalOnly()) {
      this.dataMode.set('local-simulated');
      const session = this.localState.sessions.find((s) => s.fnr === fnr);
      if (!session) {
        return throwError(() => new Error(`No tracking session found for FNR ${fnr}.`));
      }
      session.lastSyncAt = new Date().toISOString();
      session.isStale = false;
      return this.getTrackingDetail(fnr);
    }

    return this.http.post<TrackingDetailResponse>(`${this.baseUrl}/tracking/${fnr}/refresh`, {}).pipe(
      tap(() => this.dataMode.set('backend-live')),
      catchError((err: HttpErrorResponse) => {
        if (err.status !== 0 || !environment.enableLocalMockFallback) {
          return throwError(() => new Error(this.extractErrorMessage(err)));
        }
        this.dataMode.set('local-simulated');
        const session = this.localState.sessions.find((s) => s.fnr === fnr);
        if (!session) {
          return throwError(() => new Error(`No tracking session found for FNR ${fnr}.`));
        }
        session.lastSyncAt = new Date().toISOString();
        session.isStale = false;
        return this.getTrackingDetail(fnr);
      })
    );
  }

  stopTracking(fnr: string, reason: string): Observable<TrackingSessionSummary> {
    if (this.useLocalOnly()) {
      this.dataMode.set('local-simulated');
      const session = this.localState.sessions.find((s) => s.fnr === fnr);
      if (!session) {
        return throwError(() => new Error(`No tracking session found for FNR ${fnr}.`));
      }
      session.trackingStatus = 'stopped';
      session.completedAt = new Date().toISOString();
      session.completionReason = reason || 'MANUAL_STOP';
      return of(session);
    }

    return this.http
      .post<TrackingSessionSummary>(`${this.baseUrl}/tracking/${fnr}/stop`, { reason })
      .pipe(
        tap(() => this.dataMode.set('backend-live')),
        catchError((err: HttpErrorResponse) => {
          if (err.status !== 0 || !environment.enableLocalMockFallback) {
            return throwError(() => new Error(this.extractErrorMessage(err)));
          }
          this.dataMode.set('local-simulated');
          const session = this.localState.sessions.find((s) => s.fnr === fnr);
          if (!session) {
            return throwError(() => new Error(`No tracking session found for FNR ${fnr}.`));
          }
          session.trackingStatus = 'stopped';
          session.completedAt = new Date().toISOString();
          session.completionReason = reason || 'MANUAL_STOP';
          return of(session);
        })
      );
  }

  getConfiguration(): Observable<TrackingConfiguration> {
    if (this.useLocalOnly()) {
      this.dataMode.set('local-simulated');
      return of({ ...this.localState.config });
    }

    return this.http.get<TrackingConfiguration>(`${this.baseUrl}/configuration`).pipe(
      tap(() => this.dataMode.set('backend-live')),
      catchError((err: HttpErrorResponse) => {
        if (err.status !== 0 || !environment.enableLocalMockFallback) {
          return throwError(() => new Error(this.extractErrorMessage(err)));
        }
        this.dataMode.set('local-simulated');
        return of({ ...this.localState.config });
      })
    );
  }

  updateConfiguration(payload: Partial<TrackingConfiguration>): Observable<TrackingConfiguration> {
    if (this.useLocalOnly()) {
      this.dataMode.set('local-simulated');
      const poll = Number(payload.pollIntervalMinutes ?? this.localState.config.pollIntervalMinutes);
      const maxActive = Number(payload.maxActiveFnrs ?? this.localState.config.maxActiveFnrs);
      const activeCount = this.localState.sessions.filter((s) => s.trackingStatus === 'active').length;
      if (poll < 5 || poll > 60) {
        return throwError(() => new Error('Poll interval must be between 5 and 60 minutes.'));
      }
      if (maxActive < 1 || maxActive > 100) {
        return throwError(() => new Error('Maximum active FNRs must be between 1 and 100.'));
      }
      if (maxActive < activeCount) {
        return throwError(
          () =>
            new Error(
              `Cannot lower capacity (${maxActive}) below current active count (${activeCount}).`
            )
        );
      }
      this.localState.config = {
        ...this.localState.config,
        pollIntervalMinutes: poll,
        maxActiveFnrs: maxActive,
        updatedAt: new Date().toISOString(),
        updatedBy: 'demo-admin',
      };
      return of({ ...this.localState.config });
    }

    return this.http
      .put<TrackingConfiguration>(`${this.baseUrl}/configuration`, payload, {
        headers: this.adminHeaders(),
      })
      .pipe(
        tap(() => this.dataMode.set('backend-live')),
        catchError((err: HttpErrorResponse) => {
          if (err.status !== 0 || !environment.enableLocalMockFallback) {
            return throwError(() => new Error(this.extractErrorMessage(err)));
          }
          this.dataMode.set('local-simulated');
          const poll = Number(payload.pollIntervalMinutes ?? this.localState.config.pollIntervalMinutes);
          const maxActive = Number(payload.maxActiveFnrs ?? this.localState.config.maxActiveFnrs);
          const activeCount = this.localState.sessions.filter((s) => s.trackingStatus === 'active').length;
          if (poll < 5 || poll > 60) {
            return throwError(() => new Error('Poll interval must be between 5 and 60 minutes.'));
          }
          if (maxActive < 1 || maxActive > 100) {
            return throwError(() => new Error('Maximum active FNRs must be between 1 and 100.'));
          }
          if (maxActive < activeCount) {
            return throwError(
              () =>
                new Error(
                  `Cannot lower capacity (${maxActive}) below current active count (${activeCount}).`
                )
            );
          }
          this.localState.config = {
            ...this.localState.config,
            pollIntervalMinutes: poll,
            maxActiveFnrs: maxActive,
            updatedAt: new Date().toISOString(),
            updatedBy: 'demo-admin',
          };
          return of({ ...this.localState.config });
        })
      );
  }

  getOperationsHealth(): Observable<OperationsHealth> {
    if (this.useLocalOnly()) {
      this.dataMode.set('local-simulated');
      const activeCount = this.localState.sessions.filter((s) => s.trackingStatus === 'active').length;
      return of({
        schedulerStatus: 'Healthy' as const,
        schedulerRunning: true,
        activeCount,
        maxActiveFnrs: this.localState.config.maxActiveFnrs,
        pollIntervalMinutes: this.localState.config.pollIntervalMinutes,
        lastSuccessfulSyncAt: new Date().toISOString(),
        nextScheduledRunAt: new Date(
          Date.now() + this.localState.config.pollIntervalMinutes * 60_000
        ).toISOString(),
        failuresLast24Hours: this.localState.failures.length,
        sourceMode: 'SIMULATED' as const,
        backendReachable: false,
      });
    }

    return this.http.get<OperationsHealth>(`${this.baseUrl}/operations/health`).pipe(
      map((res) => ({ ...res, backendReachable: true })),
      tap(() => this.dataMode.set('backend-live')),
      catchError((err: HttpErrorResponse) => {
        if (err.status !== 0 || !environment.enableLocalMockFallback) {
          return throwError(() => new Error(this.extractErrorMessage(err)));
        }
        this.dataMode.set('local-simulated');
        const activeCount = this.localState.sessions.filter((s) => s.trackingStatus === 'active').length;
        return of({
          schedulerStatus: 'Healthy' as const,
          schedulerRunning: true,
          activeCount,
          maxActiveFnrs: this.localState.config.maxActiveFnrs,
          pollIntervalMinutes: this.localState.config.pollIntervalMinutes,
          lastSuccessfulSyncAt: new Date().toISOString(),
          nextScheduledRunAt: new Date(
            Date.now() + this.localState.config.pollIntervalMinutes * 60_000
          ).toISOString(),
          failuresLast24Hours: this.localState.failures.length,
          sourceMode: 'SIMULATED' as const,
          backendReachable: false,
        });
      })
    );
  }

  getFailures(): Observable<FailureRecord[]> {
    if (this.useLocalOnly()) {
      this.dataMode.set('local-simulated');
      return of([...this.localState.failures]);
    }

    return this.http
      .get<{ items: FailureRecord[] }>(`${this.baseUrl}/operations/failures`)
      .pipe(
        map((r) => r.items),
        tap(() => this.dataMode.set('backend-live')),
        catchError((err: HttpErrorResponse) => {
          if (err.status !== 0 || !environment.enableLocalMockFallback) {
            return throwError(() => new Error(this.extractErrorMessage(err)));
          }
          this.dataMode.set('local-simulated');
          return of([...this.localState.failures]);
        })
      );
  }

  getExportUrl(fnr?: string): string {
    return fnr ? `${this.baseUrl}/tracking/${fnr}/export` : `${this.baseUrl}/tracking/export`;
  }

  downloadExport(fnr?: string): void {
    if (this.useLocalOnly()) {
      this.downloadLocalCsvFallback(fnr);
      return;
    }

    const url = this.getExportUrl(fnr);
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = fnr ? `fois-tracking-${fnr}.xlsx` : 'fois-tracking-sessions.xlsx';
        a.click();
        URL.revokeObjectURL(objectUrl);
      },
      error: () => {
        // Fallback CSV download when backend is offline
        this.downloadLocalCsvFallback(fnr);
      },
    });
  }

  private downloadLocalCsvFallback(fnr?: string): void {
    const rows: string[] = [];
    if (fnr) {
      rows.push('FNR,Observed At,Station,Status Code,Status Text,ETA,Source,Simulated');
      for (const obs of this.localState.observations[fnr] ?? []) {
        rows.push(
          [
            obs.fnr,
            obs.firstObservedAt,
            `"${obs.station ?? ''}"`,
            obs.statusCode ?? '',
            `"${obs.statusText ?? ''}"`,
            `"${obs.eta ?? ''}"`,
            obs.source,
            obs.isSimulated ? 'TRUE' : 'FALSE',
          ].join(',')
        );
      }
    } else {
      rows.push('FNR,Origin,Destination,Last Reported Location,FOIS Status,ETA,Last Sync,Tracking Status,Source,Simulated');
      for (const s of this.localState.sessions) {
        rows.push(
          [
            s.fnr,
            `"${s.origin ?? ''}"`,
            `"${s.destination ?? ''}"`,
            `"${s.lastReportedLocation ?? ''}"`,
            `"${s.statusText ?? ''}"`,
            `"${s.eta ?? ''}"`,
            s.lastSyncAt ?? '',
            s.trackingStatus,
            s.sourceMode,
            s.isSimulated ? 'TRUE' : 'FALSE',
          ].join(',')
        );
      }
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = fnr ? `fois-tracking-${fnr}-simulated.csv` : 'fois-tracking-sessions-simulated.csv';
    a.click();
    URL.revokeObjectURL(objectUrl);
  }
}
