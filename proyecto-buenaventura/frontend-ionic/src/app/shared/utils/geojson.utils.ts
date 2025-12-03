import type { Feature, GeoJsonObject, Geometry } from 'geojson';

export function parseGeoJson<T extends GeoJsonObject>(shape: string | GeoJsonObject | null): T | null {
  if (!shape) {
    return null;
  }
  if (typeof shape !== 'string') {
    return shape as T;
  }
  try {
    return JSON.parse(shape) as T;
  } catch (error) {
    console.error('GeoJSON inválido', error);
    return null;
  }
}

export function toFeature<T extends Geometry>(geometry: T, properties?: Record<string, unknown>): Feature<T> {
  return {
    type: 'Feature',
    geometry,
    properties: properties ?? {}
  };
}
