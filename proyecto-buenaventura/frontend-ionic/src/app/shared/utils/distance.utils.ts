import * as turf from '@turf/turf';

export function distanceInMeters(a: [number, number], b: [number, number]): number {
  return turf.distance(turf.point(a), turf.point(b), { units: 'meters' });
}

export interface ProximidadResultado {
  estado: 'CERCA' | 'EN_RUTA' | 'PASO' | 'LEJOS' | 'NO_EN_RUTA';
  distancia: number;
  eta: number;
  direccion: 'ACERCANDOSE' | 'ALEJANDOSE' | 'SIN_DATOS';
}
