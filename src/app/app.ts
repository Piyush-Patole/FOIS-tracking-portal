import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TrackingApiService } from './core/services/tracking-api.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, MatTooltipModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly sidebarCollapsed = signal(false);
  readonly rakeMenuExpanded = signal(true);

  constructor(
    public readonly api: TrackingApiService,
    private readonly router: Router
  ) {}

  toggleSidebar(): void {
    this.sidebarCollapsed.update((v) => !v);
  }

  toggleRakeMenu(): void {
    this.rakeMenuExpanded.update((v) => !v);
  }

  isRouteActive(path: string): boolean {
    return this.router.url.startsWith(path);
  }
}
