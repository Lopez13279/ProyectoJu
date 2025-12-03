import { Injectable, NgZone } from '@angular/core';
import { Geolocation, Position } from '@capacitor/geolocation';
import { BehaviorSubject, Observable } from 'rxjs';

export interface TrackingOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
  minDistance?: number;
  intervalMs?: number;
}

@Injectable({ providedIn: 'root' })
export class GeolocationService {
  private watchId: string | null = null;
  private readonly position$ = new BehaviorSubject<Position | null>(null);
  private readonly trackingActive$ = new BehaviorSubject<boolean>(false);
  private lastPosition: Position | null = null;

  constructor(private readonly zone: NgZone) {}

  getPositionUpdates(): Observable<Position | null> {
    return this.position$.asObservable();
  }

  isTracking(): Observable<boolean> {
    return this.trackingActive$.asObservable();
  }

  async startTracking(options: TrackingOptions = {}): Promise<void> {
    if (this.watchId) {
      return;
    }

    const watchOptions = {
      enableHighAccuracy: options.enableHighAccuracy ?? true,
      timeout: options.timeout ?? 15000,
      maximumAge: options.maximumAge ?? 10000
    };

    this.watchId = await Geolocation.watchPosition(
      watchOptions,
      (position: Position | null, error: GeolocationPositionError | null) => {
      this.zone.run(() => {
        if (error) {
          console.error('Error al obtener ubicación', error);
          return;
        }

          if (!position) {
            return;
          }

          if (this.shouldEmit(position, options.minDistance ?? 5)) {
            this.lastPosition = position;
            this.position$.next(position);
          }
        });
      }
    );

    this.trackingActive$.next(true);
  }

  async stopTracking(): Promise<void> {
    if (!this.watchId) {
      return;
    }
    await Geolocation.clearWatch({ id: this.watchId });
    this.watchId = null;
    this.trackingActive$.next(false);
  }

  private shouldEmit(nextPosition: Position, minDistanceMeters: number): boolean {
    if (!this.lastPosition) {
      return true;
    }
    const distance = this.haversineDistance(
      {
        latitude: this.lastPosition.coords.latitude,
        longitude: this.lastPosition.coords.longitude
      },
      {
        latitude: nextPosition.coords.latitude,
        longitude: nextPosition.coords.longitude
      }
    );
    return distance >= minDistanceMeters;
  }

  private haversineDistance(
    origin: { latitude: number; longitude: number },
    destination: { latitude: number; longitude: number }
  ): number {
    const toRadians = (value: number) => (value * Math.PI) / 180;
    const R = 6371000;
    const dLat = toRadians(destination.latitude - origin.latitude);
    const dLon = toRadians(destination.longitude - origin.longitude);
    const lat1 = toRadians(origin.latitude);
    const lat2 = toRadians(destination.latitude);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}
