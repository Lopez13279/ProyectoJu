<?php

namespace App\Services;

/**
 * Servicio para convertir datos de rutas y vehículos a formato GeoJSON.
 * Facilita la integración con herramientas de mapeo que soportan GeoJSON estándar.
 */
class GeoJsonService
{
    /**
     * Convierte una colección de rutas a FeatureCollection GeoJSON.
     *
     * @param array $rutas Array de rutas desde la API externa
     * @return array FeatureCollection con rutas como LineString features
     */
    public function rutasToGeoJson(array $rutas): array
    {
        $features = [];

        foreach ($rutas as $ruta) {
            $feature = [
                'type' => 'Feature',
                'geometry' => $this->parseShape($ruta['shape'] ?? null),
                'properties' => [
                    'id' => $ruta['id'] ?? null,
                    'nombre_ruta' => $ruta['nombre_ruta'] ?? 'Sin nombre',
                    'perfil_id' => $ruta['perfil_id'] ?? null,
                    'color_hex' => $ruta['color_hex'] ?? '#0000FF',
                    'calles_ids' => $ruta['calles_ids'] ?? [],
                    'created_at' => $ruta['created_at'] ?? null,
                    'updated_at' => $ruta['updated_at'] ?? null,
                ]
            ];

            // Solo incluir features con geometría válida
            if ($feature['geometry'] !== null) {
                $features[] = $feature;
            }
        }

        return [
            'type' => 'FeatureCollection',
            'features' => $features,
            'crs' => [
                'type' => 'name',
                'properties' => ['name' => 'EPSG:4326']
            ]
        ];
    }

    /**
     * Convierte una colección de vehículos con posiciones a FeatureCollection GeoJSON.
     *
     * @param array $vehiculos Array de vehículos con posición
     * @return array FeatureCollection con vehículos como Point features
     */
    public function vehiculosToGeoJson(array $vehiculos): array
    {
        $features = [];

        foreach ($vehiculos as $vehiculo) {
            // Intentar obtener la posición desde diferentes fuentes
            $lat = $vehiculo['posicion']['lat'] ?? $vehiculo['lat'] ?? $vehiculo['latitude'] ?? null;
            $lng = $vehiculo['posicion']['lng'] ?? $vehiculo['lng'] ?? $vehiculo['longitude'] ?? null;

            // Solo incluir vehículos con posición válida
            if ($lat !== null && $lng !== null) {
                $feature = [
                    'type' => 'Feature',
                    'geometry' => [
                        'type' => 'Point',
                        'coordinates' => [(float)$lng, (float)$lat] // GeoJSON usa [lon, lat]
                    ],
                    'properties' => [
                        'id' => $vehiculo['id'] ?? null,
                        'placa' => $vehiculo['placa'] ?? 'Sin placa',
                        'marca' => $vehiculo['marca'] ?? null,
                        'modelo' => $vehiculo['modelo'] ?? null,
                        'activo' => $vehiculo['activo'] ?? false,
                        'perfil_id' => $vehiculo['perfil_id'] ?? null,
                        'latitude' => (float)$lat,
                        'longitude' => (float)$lng,
                        'updated_at' => $vehiculo['updated_at'] ?? null,
                    ]
                ];

                $features[] = $feature;
            }
        }

        return [
            'type' => 'FeatureCollection',
            'features' => $features,
            'crs' => [
                'type' => 'name',
                'properties' => ['name' => 'EPSG:4326']
            ]
        ];
    }

    /**
     * Convierte una ruta individual a una Feature GeoJSON.
     *
     * @param array $ruta Datos de la ruta
     * @return array Feature GeoJSON
     */
    public function rutaToGeoJson(array $ruta): array
    {
        return [
            'type' => 'Feature',
            'geometry' => $this->parseShape($ruta['shape'] ?? null),
            'properties' => [
                'id' => $ruta['id'] ?? null,
                'nombre_ruta' => $ruta['nombre_ruta'] ?? 'Sin nombre',
                'perfil_id' => $ruta['perfil_id'] ?? null,
                'color_hex' => $ruta['color_hex'] ?? '#0000FF',
                'calles_ids' => $ruta['calles_ids'] ?? [],
                'created_at' => $ruta['created_at'] ?? null,
                'updated_at' => $ruta['updated_at'] ?? null,
            ]
        ];
    }

    /**
     * Convierte un vehículo individual a una Feature GeoJSON Point.
     *
     * @param array $vehiculo Datos del vehículo
     * @return array Feature GeoJSON
     */
    public function vehiculoToGeoJson(array $vehiculo): array
    {
        $lat = $vehiculo['posicion']['lat'] ?? $vehiculo['lat'] ?? $vehiculo['latitude'] ?? null;
        $lng = $vehiculo['posicion']['lng'] ?? $vehiculo['lng'] ?? $vehiculo['longitude'] ?? null;

        return [
            'type' => 'Feature',
            'geometry' => ($lat !== null && $lng !== null) ? [
                'type' => 'Point',
                'coordinates' => [(float)$lng, (float)$lat]
            ] : null,
            'properties' => [
                'id' => $vehiculo['id'] ?? null,
                'placa' => $vehiculo['placa'] ?? 'Sin placa',
                'marca' => $vehiculo['marca'] ?? null,
                'modelo' => $vehiculo['modelo'] ?? null,
                'activo' => $vehiculo['activo'] ?? false,
                'perfil_id' => $vehiculo['perfil_id'] ?? null,
                'latitude' => (float)$lat,
                'longitude' => (float)$lng,
                'updated_at' => $vehiculo['updated_at'] ?? null,
            ]
        ];
    }

    /**
     * Parsea un field 'shape' que puede ser:
     * - null
     * - JSON string
     * - Objeto con estructura GeoJSON
     * - Array de coordenadas
     *
     * @param mixed $shape
     * @return array|null Geometría GeoJSON válida o null
     */
    private function parseShape(mixed $shape): ?array
    {
        if ($shape === null) {
            return null;
        }

        // Si es string JSON, decodificar
        if (is_string($shape)) {
            $decoded = json_decode($shape, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $shape = $decoded;
            } else {
                return null;
            }
        }

        // Si es un array con 'type' y 'coordinates', asumir que es geometría GeoJSON válida
        if (is_array($shape) && isset($shape['type'], $shape['coordinates'])) {
            return $shape;
        }

        // Si es un array de puntos, convertir a LineString
        if (is_array($shape) && !empty($shape)) {
            // Asumir que son puntos [lat, lng] o [lng, lat]
            $coordinates = array_map(function ($point) {
                if (is_array($point) && count($point) >= 2) {
                    // Asumir formato [lng, lat] para GeoJSON
                    return [(float)$point[0], (float)$point[1]];
                }
                return null;
            }, $shape);

            $coordinates = array_filter($coordinates);

            if (count($coordinates) >= 2) {
                return [
                    'type' => 'LineString',
                    'coordinates' => $coordinates
                ];
            }
        }

        return null;
    }
}
