import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FNR_REGEX, TrackingApiService } from '../../../core/services/tracking-api.service';
import { TrackingListResponse, TrackingSessionSummary } from '../../../core/models/tracking.models';

@Component({
  selector: 'app-rake-tracking-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule, MatTooltipModule],
  templateUrl: './rake-tracking-dashboard.component.html',
  styleUrl: './rake-tracking-dashboard.component.scss',
})
export class RakeTrackingDashboardComponent implements OnInit {
  readonly fnrInput = signal('');
  readonly searchQuery = signal('');
  readonly trackingStatusFilter = signal('all');
  readonly foisStatusFilter = signal('all');
  readonly page = signal(1);
  readonly pageSize = signal(10);

  readonly loading = signal(false);
  readonly starting = signal(false);
  readonly bannerMessage = signal<{ type: 'info' | 'success' | 'warning' | 'error'; text: string } | null>(null);

  readonly response = signal<TrackingListResponse | null>(null);

  readonly items = computed<TrackingSessionSummary[]>(() => this.response()?.items ?? []);
  readonly total = computed(() => this.response()?.total ?? 0);
  readonly summary = computed(() => this.response()?.summary ?? null);
  readonly remainingSlots = computed(() => {
    const s = this.summary();
    return s ? Math.max(0, s.maxActiveFnrs - s.activeCount) : 0;
  });
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  readonly pageNumbers = computed(() => Array.from({ length: this.totalPages() }, (_, i) => i + 1));
  readonly rangeStart = computed(() => (this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1));
  readonly rangeEnd = computed(() => Math.min(this.total(), this.page() * this.pageSize()));

  constructor(
    public readonly api: TrackingApiService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.loadSessions();
  }

  loadSessions(): void {
    this.loading.set(true);
    this.api
      .listSessions({
        search: this.searchQuery(),
        trackingStatus: this.trackingStatusFilter(),
        foisStatus: this.foisStatusFilter(),
        page: this.page(),
        pageSize: this.pageSize(),
      })
      .subscribe({
        next: (res) => {
          this.response.set(res);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.loading.set(false);
          this.bannerMessage.set({ type: 'error', text: err.message });
        },
      });
  }

  onStartTracking(): void {
    const raw = this.fnrInput().trim();
    if (!FNR_REGEX.test(raw)) {
      this.bannerMessage.set({
        type: 'warning',
        text: 'Please enter a valid 11-digit numeric FNR number (leading zeros are preserved).',
      });
      return;
    }

    this.starting.set(true);
    this.bannerMessage.set(null);

    this.api.startTracking(raw).subscribe({
      next: (res) => {
        this.starting.set(false);
        this.fnrInput.set('');
        if (res.alreadyTracked) {
          this.bannerMessage.set({ type: 'info', text: res.message });
          this.router.navigate(['/rake-tracking', res.session.fnr]);
          return;
        }
        this.bannerMessage.set({ type: 'success', text: res.message });
        this.page.set(1);
        this.loadSessions();
      },
      error: (err: Error) => {
        this.starting.set(false);
        this.bannerMessage.set({ type: 'error', text: err.message });
      },
    });
  }

  onFilterChange(): void {
    this.page.set(1);
    this.loadSessions();
  }

  goToPage(p: number): void {
    if (p < 1 || p > this.totalPages() || p === this.page()) return;
    this.page.set(p);
    this.loadSessions();
  }

  exportSessions(): void {
    this.api.downloadExport();
  }

  formatTimeOnly(iso: string | null | undefined): string {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  formatDateTime(iso: string | null | undefined): string {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }

  foisChipClass(status: string | null): string {
    const val = (status ?? '').toLowerCase();
    if (val.includes('reached') || val.includes('arrived')) return 'reached';
    if (val.includes('at station') || val.includes('stationary')) return 'stationary';
    if (val.includes('depart') || val.includes('enroute') || val.includes('transit')) return 'departed';
    return 'pending';
  }

  trackingPillClass(status: string): string {
    if (status === 'active') return 'active-pill';
    if (status === 'completed') return 'completed-pill';
    return 'stopped-pill';
  }
}
