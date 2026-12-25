import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TrackingApiService } from '../../../core/services/tracking-api.service';
import {
  FailureRecord,
  OperationsHealth,
  TrackingConfiguration,
} from '../../../core/models/tracking.models';

@Component({
  selector: 'app-tracking-configuration',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule, MatTooltipModule],
  templateUrl: './tracking-configuration.component.html',
  styleUrl: './tracking-configuration.component.scss',
})
export class TrackingConfigurationComponent implements OnInit {
  readonly pollIntervalMinutes = signal(15);
  readonly maxActiveFnrs = signal(50);

  readonly savedConfig = signal<TrackingConfiguration | null>(null);
  readonly health = signal<OperationsHealth | null>(null);
  readonly failures = signal<FailureRecord[]>([]);

  readonly saving = signal(false);
  readonly refreshing = signal(false);
  readonly feedback = signal<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  constructor(private readonly api: TrackingApiService) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.refreshing.set(true);
    this.api.getConfiguration().subscribe({
      next: (cfg) => {
        this.savedConfig.set(cfg);
        this.pollIntervalMinutes.set(cfg.pollIntervalMinutes);
        this.maxActiveFnrs.set(cfg.maxActiveFnrs);
      },
      error: (err: Error) => this.feedback.set({ type: 'error', text: err.message }),
    });

    this.api.getOperationsHealth().subscribe({
      next: (h) => {
        this.health.set(h);
        this.refreshing.set(false);
      },
      error: (err: Error) => {
        this.refreshing.set(false);
        this.feedback.set({ type: 'error', text: err.message });
      },
    });

    this.api.getFailures().subscribe({
      next: (items) => this.failures.set(items),
      error: () => this.failures.set([]),
    });
  }

  onSave(): void {
    const poll = Number(this.pollIntervalMinutes());
    const cap = Number(this.maxActiveFnrs());

    if (!Number.isInteger(poll) || poll < 5 || poll > 60) {
      this.feedback.set({
        type: 'warning',
        text: 'Global Poll Interval must be a whole number between 5 and 60 minutes (proposed range).',
      });
      return;
    }

    if (!Number.isInteger(cap) || cap < 1 || cap > 100) {
      this.feedback.set({
        type: 'warning',
        text: 'Maximum Active FNRs must be a whole number between 1 and 100 (proposed range).',
      });
      return;
    }

    this.saving.set(true);
    this.feedback.set(null);

    this.api.updateConfiguration({ pollIntervalMinutes: poll, maxActiveFnrs: cap }).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.savedConfig.set(updated);
        this.pollIntervalMinutes.set(updated.pollIntervalMinutes);
        this.maxActiveFnrs.set(updated.maxActiveFnrs);
        this.feedback.set({
          type: 'success',
          text: `Configuration saved and applied (Poll: ${updated.pollIntervalMinutes} min, Max Active: ${updated.maxActiveFnrs}).`,
        });
        this.loadAll();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.feedback.set({ type: 'error', text: err.message });
      },
    });
  }

  onCancel(): void {
    const cfg = this.savedConfig();
    if (cfg) {
      this.pollIntervalMinutes.set(cfg.pollIntervalMinutes);
      this.maxActiveFnrs.set(cfg.maxActiveFnrs);
    }
    this.feedback.set(null);
  }

  formatTime(iso: string | null | undefined): string {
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

  categoryClass(cat: string): string {
    const v = cat.toLowerCase();
    if (v.includes('timeout')) return 'cat-timeout';
    if (v.includes('5xx') || v.includes('server') || v.includes('auth') || v.includes('412')) {
      return 'cat-error';
    }
    return 'cat-default';
  }
}
