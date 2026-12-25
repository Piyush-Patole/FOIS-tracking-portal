import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import * as L from 'leaflet';
import { TrackingApiService } from '../../../core/services/tracking-api.service';
import { RouteWaypoint, TrackingSessionSummary } from '../../../core/models/tracking.models';

@Component({
  selector: 'app-rake-map',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  templateUrl: './rake-map.component.html',
  styleUrl: './rake-map.component.scss',
})
export class RakeMapComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('mapContainer') mapContainer?: ElementRef<HTMLDivElement>;
  @ViewChild('mapShell') mapShell?: ElementRef<HTMLDivElement>;

  readonly fnr = signal('');
  readonly session = signal<TrackingSessionSummary | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly mapMode = signal<'street' | 'satellite'>('street');
  readonly isFullscreen = signal(false);

  readonly hasValidCoordinates = computed(() => {
    const s = this.session();
    if (!s || s.latitude === null || s.longitude === null) return false;
    return (
      Number.isFinite(s.latitude) &&
      Number.isFinite(s.longitude) &&
      s.latitude >= -90 &&
      s.latitude <= 90 &&
      s.longitude >= -180 &&
      s.longitude <= 180
    );
  });

  private map?: L.Map;
  private streetLayer?: L.TileLayer;
  private satelliteLayer?: L.TileLayer;
  private routeLayerGroup?: L.LayerGroup;
  private marker?: L.Marker;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: TrackingApiService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const fnrParam = params.get('fnr') ?? '';
      this.fnr.set(fnrParam);
      if (fnrParam) {
        this.loadSession(fnrParam);
      }
    });
  }

  ngAfterViewInit(): void {
    // Wait until session data loads or render immediately if already loaded.
    if (this.hasValidCoordinates()) {
      this.renderMap();
    }
  }

  ngOnDestroy(): void {
    this.destroyMap();
  }

  loadSession(fnr: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getTrackingDetail(fnr).subscribe({
      next: (res) => {
        this.session.set(res.session);
        this.loading.set(false);
        setTimeout(() => {
          if (this.hasValidCoordinates()) {
            this.renderMap();
          } else {
            this.destroyMap();
          }
        }, 0);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.error.set(err.message);
      },
    });
  }

  private renderMap(): void {
    const s = this.session();
    const el = this.mapContainer?.nativeElement;
    if (!s || !el || !this.hasValidCoordinates()) return;

    const coords: [number, number] = [s.latitude!, s.longitude!];

    if (!this.map) {
      this.streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      });
      this.satelliteLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri',
          maxZoom: 18,
        }
      );

      this.map = L.map(el, {
        center: coords,
        zoom: 7,
        zoomControl: false,
        layers: [this.mapMode() === 'street' ? this.streetLayer : this.satelliteLayer],
      });

      L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(this.map);
    } else {
      this.map.setView(coords, this.map.getZoom());
    }

    if (this.routeLayerGroup) {
      this.routeLayerGroup.clearLayers();
    } else {
      this.routeLayerGroup = L.layerGroup().addTo(this.map);
    }

    if (this.marker) {
      this.marker.remove();
    }

    const waypoints = this.resolveWaypoints(s);
    const boundsPoints: L.LatLngExpression[] = [];

    if (waypoints.length >= 2) {
      const currentIdx = waypoints.findIndex((w) => w.state === 'current');
      const splitIdx = currentIdx >= 0 ? currentIdx : waypoints.length - 1;

      const coveredCoords: [number, number][] = waypoints
        .slice(0, splitIdx + 1)
        .map((w) => [w.latitude, w.longitude]);
      const upcomingCoords: [number, number][] = waypoints
        .slice(splitIdx)
        .map((w) => [w.latitude, w.longitude]);

      // Upcoming route — dashed grey (Swiggy/Instamart style)
      if (upcomingCoords.length >= 2) {
        L.polyline(upcomingCoords, {
          color: '#94a3b8',
          weight: 4,
          opacity: 0.9,
          dashArray: '8, 10',
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(this.routeLayerGroup);
      }

      // Covered route — solid HZL blue with soft halo
      if (coveredCoords.length >= 2) {
        L.polyline(coveredCoords, {
          color: '#0063a7',
          weight: 10,
          opacity: 0.18,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(this.routeLayerGroup);

        L.polyline(coveredCoords, {
          color: '#0063a7',
          weight: 5,
          opacity: 0.96,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(this.routeLayerGroup);
      }

      // Station stop dots along covered & upcoming segments
      waypoints.forEach((wp, index) => {
        boundsPoints.push([wp.latitude, wp.longitude]);
        if (wp.state === 'current') {
          return;
        }
        const isOrigin = index === 0;
        const isDest = index === waypoints.length - 1;
        const isCovered = wp.state === 'covered';

        L.circleMarker([wp.latitude, wp.longitude], {
          radius: isOrigin || isDest ? 7 : 5,
          fillColor: isCovered ? '#0063a7' : '#ffffff',
          color: isCovered ? '#ffffff' : '#64748b',
          weight: 2.5,
          fillOpacity: 1,
        })
          .bindTooltip(
            `<strong>${wp.station}</strong><br/>${
              isOrigin ? 'Origin' : isDest ? 'Destination' : isCovered ? 'Covered stop' : 'Upcoming stop'
            }`,
            { direction: 'top', offset: [0, -6] }
          )
          .addTo(this.routeLayerGroup!);
      });
    }

    const pinIcon = L.divIcon({
      className: 'fois-custom-pin',
      html: `<div class="fois-pulse-pin"><div class="fois-pin-inner"></div></div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -34],
    });

    this.marker = L.marker(coords, { icon: pinIcon, zIndexOffset: 500 })
      .addTo(this.map)
      .bindPopup(
        `<div>Last FOIS Reported Position</div><div style="font-weight:400;margin-top:2px;">${s.lastReportedLocation ?? s.fnr}</div>`,
        { className: 'fois-map-popup', closeButton: false }
      )
      .openPopup();

    boundsPoints.push(coords);

    if (boundsPoints.length >= 2) {
      this.map.fitBounds(L.latLngBounds(boundsPoints), { padding: [52, 52], maxZoom: 9 });
    }

    setTimeout(() => this.map?.invalidateSize(), 120);
  }

  private resolveWaypoints(s: TrackingSessionSummary): RouteWaypoint[] {
    if (s.routeWaypoints && s.routeWaypoints.length >= 2) {
      return s.routeWaypoints;
    }
    return [];
  }

  private destroyMap(): void {
    if (this.map) {
      this.map.remove();
      this.map = undefined;
      this.routeLayerGroup = undefined;
      this.marker = undefined;
    }
  }

  setMapMode(mode: 'street' | 'satellite'): void {
    if (this.mapMode() === mode) return;
    this.mapMode.set(mode);
    if (!this.map || !this.streetLayer || !this.satelliteLayer) return;
    if (mode === 'street') {
      this.map.removeLayer(this.satelliteLayer);
      this.streetLayer.addTo(this.map);
    } else {
      this.map.removeLayer(this.streetLayer);
      this.satelliteLayer.addTo(this.map);
    }
  }

  zoomIn(): void {
    this.map?.zoomIn();
  }

  zoomOut(): void {
    this.map?.zoomOut();
  }

  recenter(): void {
    const s = this.session();
    if (this.map && s && this.hasValidCoordinates()) {
      this.map.setView([s.latitude!, s.longitude!], 8);
    }
  }

  toggleFullscreen(): void {
    const shell = this.mapShell?.nativeElement;
    if (!shell) return;
    if (!document.fullscreenElement) {
      shell.requestFullscreen?.().then(() => {
        this.isFullscreen.set(true);
        setTimeout(() => this.map?.invalidateSize(), 150);
      });
    } else {
      document.exitFullscreen?.().then(() => {
        this.isFullscreen.set(false);
        setTimeout(() => this.map?.invalidateSize(), 150);
      });
    }
  }

  formatTime(iso: string | null | undefined): string {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }
}
