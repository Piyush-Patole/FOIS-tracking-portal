import { Routes } from '@angular/router';
import { RakeTrackingDashboardComponent } from './features/rake-tracking/dashboard/rake-tracking-dashboard.component';
import { RakeDetailsComponent } from './features/rake-tracking/details/rake-details.component';
import { RakeMapComponent } from './features/rake-tracking/map/rake-map.component';
import { TrackingConfigurationComponent } from './features/rake-tracking/configuration/tracking-configuration.component';

/**
 * Route ordering follows Technical Guidelines §9:
 * Static routes (`configuration`) MUST be declared before dynamic routes (`:fnr`).
 */
export const routes: Routes = [
  {
    path: '',
    redirectTo: 'rake-tracking',
    pathMatch: 'full',
  },
  {
    path: 'rake-tracking',
    component: RakeTrackingDashboardComponent,
    title: 'Rake Tracking Management — ITMS',
  },
  {
    path: 'rake-tracking/configuration',
    component: TrackingConfigurationComponent,
    title: 'Configuration & Operations — ITMS',
  },
  {
    path: 'rake-tracking/:fnr/map',
    component: RakeMapComponent,
    title: 'Rake Location Map — ITMS',
  },
  {
    path: 'rake-tracking/:fnr',
    component: RakeDetailsComponent,
    title: 'Individual Rake Details — ITMS',
  },
  {
    path: '**',
    redirectTo: 'rake-tracking',
  },
];
