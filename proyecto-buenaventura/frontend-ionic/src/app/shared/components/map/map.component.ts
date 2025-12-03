import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import type { GeoJsonObject } from 'geojson';
import * as L from 'leaflet';
import { parseGeoJson } from '../../utils/geojson.utils';

type LatLngLiteral = { lat: number; lng: number };

export interface VehicleMarker {
  position: LatLngLiteral;
  label?: string;
  color?: string;
}

@Component({
  selector: 'app-map',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MapComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('mapElement', { static: true }) mapElement?: ElementRef<HTMLDivElement>;

  @Input() center: LatLngLiteral | null = null;
  @Input() zoom = 14;
  @Input() routeShape?: string | GeoJsonObject | null;
  @Input() positions: LatLngLiteral[] = [];
  @Input() vehiclePosition: LatLngLiteral | null = null;
  @Input() vehicleMarkers: VehicleMarker[] = [];
  @Input() userPosition: LatLngLiteral | null = null;
  @Input() routeColor = '#1d6f43';

  private map?: L.Map;
  private routeLayer?: L.GeoJSON;
  private trajectoryPolyline?: L.Polyline;
  private vehicleMarker?: L.Marker;
  private vehicleMarkersLayer: L.Marker[] = [];
  private userMarker?: L.Marker;

  private readonly tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors'
  });

  private readonly vehicleIcon = L.divIcon({
    className: 'vehicle-marker',
    html: '<div class="marker-icon">🚛</div>',
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });

  private readonly userIcon = L.divIcon({
    className: 'user-marker',
    html: '<div class="marker-icon">📍</div>',
    iconSize: [32, 32],
    iconAnchor: [16, 32]
  });

  ngAfterViewInit(): void {
    if (!this.mapElement) {
      return;
    }
    this.initializeMap();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.map) {
      return;
    }

    if (changes['center'] && this.center) {
      this.map.setView([this.center.lat, this.center.lng], this.map.getZoom());
    }

    if (changes['routeShape']) {
      this.renderRouteLayer();
    }

    if (changes['positions']) {
      this.renderTrajectory();
    }

    if (changes['vehiclePosition']) {
      this.renderVehicleMarker();
    }

    if (changes['vehicleMarkers']) {
      this.renderVehicleMarkers();
    }

    if (changes['userPosition']) {
      this.renderUserMarker();
    }
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  private initializeMap(): void {
    if (!this.mapElement) {
      return;
    }

    const defaultCenter = this.center ?? { lat: 3.8801, lng: -77.0312 };
    this.map = L.map(this.mapElement.nativeElement, {
      zoomControl: false,
      attributionControl: false
    }).setView([defaultCenter.lat, defaultCenter.lng], this.zoom);
    this.tileLayer.addTo(this.map);

    // ensure the map fits its container after Ionic renders transitions
    setTimeout(() => this.map?.invalidateSize(), 200);

    this.renderRouteLayer();
    this.renderTrajectory();
    this.renderVehicleMarker();
    this.renderVehicleMarkers();
    this.renderUserMarker();
  }

  private renderRouteLayer(): void {
    if (!this.map) {
      return;
    }
    if (this.routeLayer) {
      this.routeLayer.removeFrom(this.map);
    }

    const geoJson = parseGeoJson<GeoJsonObject>(this.routeShape ?? null);
    if (!geoJson) {
      return;
    }

    this.routeLayer = L.geoJSON(geoJson as GeoJsonObject, {
      style: {
        color: this.routeColor,
        weight: 4,
        opacity: 0.8
      }
    }).addTo(this.map);

    const bounds = this.routeLayer.getBounds();
    if (bounds.isValid()) {
      this.map.fitBounds(bounds, { padding: [32, 32] });
    }
  }

  private renderTrajectory(): void {
    if (!this.map) {
      return;
    }

    if (this.trajectoryPolyline) {
      this.trajectoryPolyline.removeFrom(this.map);
    }

    if (!this.positions.length) {
      return;
    }

    const path = this.positions.map((point) => [point.lat, point.lng]) as L.LatLngExpression[];
    this.trajectoryPolyline = L.polyline(path, {
      color: '#2dd36f',
      weight: 3,
      opacity: 0.7,
      dashArray: '12 8'
    }).addTo(this.map);
  }

  private renderVehicleMarker(): void {
    if (!this.map) {
      return;
    }

    if (!this.vehiclePosition) {
      if (this.vehicleMarker) {
        this.vehicleMarker.removeFrom(this.map);
      }
      return;
    }

    if (!this.vehicleMarker) {
      this.vehicleMarker = L.marker([this.vehiclePosition.lat, this.vehiclePosition.lng], {
        icon: this.vehicleIcon
      }).addTo(this.map);
    } else {
      this.vehicleMarker.setLatLng([this.vehiclePosition.lat, this.vehiclePosition.lng]);
    }

    if (this.center == null) {
      this.map.setView([this.vehiclePosition.lat, this.vehiclePosition.lng], this.map.getZoom(), {
        animate: true
      });
    }
  }

  private renderVehicleMarkers(): void {
    if (!this.map) {
      return;
    }

    // Limpiar marcadores existentes
    this.vehicleMarkersLayer.forEach(marker => marker.removeFrom(this.map!));
    this.vehicleMarkersLayer = [];

    if (!this.vehicleMarkers || this.vehicleMarkers.length === 0) {
      return;
    }

    // Crear nuevo marcador para cada vehículo
    this.vehicleMarkers.forEach(vehicle => {
      const marker = L.marker([vehicle.position.lat, vehicle.position.lng], {
        icon: this.vehicleIcon
      });

      if (vehicle.label) {
        marker.bindPopup(`<strong>${vehicle.label}</strong>`);
      }

      marker.addTo(this.map!);
      this.vehicleMarkersLayer.push(marker);
    });
  }

  private renderUserMarker(): void {
    if (!this.map) {
      return;
    }

    if (!this.userPosition) {
      if (this.userMarker) {
        this.userMarker.removeFrom(this.map);
        this.userMarker = undefined;
      }
      return;
    }

    if (!this.userMarker) {
      this.userMarker = L.marker([this.userPosition.lat, this.userPosition.lng], {
        icon: this.userIcon
      }).addTo(this.map);
    } else {
      this.userMarker.setLatLng([this.userPosition.lat, this.userPosition.lng]);
    }
  }
}
