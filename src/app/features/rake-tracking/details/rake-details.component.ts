import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TrackingApiService } from '../../../core/services/tracking-api.service';
import {
  InferredStoppage,
  MovementObservation,
  TrackingDetailResponse,
} from '../../../core/models/tracking.models';

@Component({
  selector: 'app-rake-details',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  templateUrl: './rake-details.component.html',
  styleUrl: './rake-details.component.scss',
})
export class RakeDetailsComponent implements OnInit {
  readonly fnr = signal('');
  readonly detail = signal<TrackingDetailResponse | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly statusMessage = signal<string | null>(null);

  readonly obsSortDir = signal<'asc' | 'desc'>('desc');
  readonly showLifecycle = signal(true);

  readonly sortedObservations = computed<MovementObservation[]>(() => {
    const items = [...(this.detail()?.observations ?? [])];
    const dir = this.obsSortDir() === 'desc' ? -1 : 1;
    return items.sort(
      (a, b) => (new Date(a.lastObservedAt).getTime() - new Date(b.lastObservedAt).getTime()) * dir
    );
  });

  readonly stoppages = computed<InferredStoppage[]>(() => this.detail()?.stoppages ?? []);

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: TrackingApiService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const fnrParam = params.get('fnr') ?? '';
      this.fnr.set(fnrParam);
      if (fnrParam) {
        this.loadDetail(fnrParam);
      }
    });
  }

  loadDetail(fnr: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getTrackingDetail(fnr).subscribe({
      next: (res) => {
        this.detail.set(res);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.error.set(err.message);
      },
    });
  }

  toggleObsSort(): void {
    this.obsSortDir.update((d) => (d === 'desc' ? 'asc' : 'desc'));
  }

  refreshNow(): void {
    const id = this.fnr();
    if (!id) return;
    this.loading.set(true);
    this.statusMessage.set(null);
    this.api.refreshSession(id).subscribe({
      next: (res) => {
        this.detail.set(res);
        this.loading.set(false);
        this.statusMessage.set('Latest snapshot fetched and observations refreshed.');
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.error.set(err.message);
      },
    });
  }

  onStopTracking(): void {
    const session = this.detail()?.session;
    if (!session || session.trackingStatus !== 'active') return;
    const confirmed = window.confirm(
      `Stop active tracking for FNR ${session.fnr}? This is distinct from automatic destination arrival.`
    );
    if (!confirmed) return;

    this.api.stopTracking(session.fnr, 'Manual stop from Rake Details screen').subscribe({
      next: () => {
        this.statusMessage.set(`Tracking stopped for FNR ${session.fnr}.`);
        this.loadDetail(session.fnr);
      },
      error: (err: Error) => {
        this.error.set(err.message);
      },
    });
  }

  onExport(): void {
    if (this.fnr()) {
      this.api.downloadExport(this.fnr());
    }
  }

  formatDateTime(iso: string | null | undefined): string {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }

  formatDuration(mins: number | null): string {
    if (mins === null || mins === undefined) return 'Ongoing';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  statusChipClass(text: string | null): string {
    const v = (text ?? '').toLowerCase();
    if (v.includes('reached') || v.includes('arrived')) return 'reached';
    if (v.includes('at ') || v.includes('stationary')) return 'stationary';
    return 'departed';
  }
}
