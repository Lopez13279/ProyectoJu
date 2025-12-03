/**
 * Interface que representa un Recorrido en el sistema de recolección de basura
 * 
 * Un recorrido es la actividad de un vehículo siguiendo una ruta específica
 * durante un periodo de tiempo determinado. Esta interfaz define la estructura
 * de datos que se recibe del backend Laravel.
 * 
 * @interface Recorrido
 * 
 * Propósito:
 * - Modelar los datos de un recorrido activo o completado
 * - Mantener sincronización con el esquema de base de datos del backend
 * - Facilitar el tipado fuerte en TypeScript para evitar errores
 * 
 * Metodología:
 * - Utiliza TypeScript interfaces para definir contratos de datos
 * - Propiedades opcionales marcadas con '?' para flexibilidad
 * - Incluye relaciones anidadas (ruta, vehiculo) que vienen del backend
 */
export interface Recorrido {
  /** Identificador único del recorrido (UUID) */
  id: string;
  
  /** ID de la ruta que sigue este recorrido */
  ruta_id: string;
  
  /** ID del vehículo que realiza el recorrido */
  vehiculo_id: string;
  
  /** ID del perfil/organización al que pertenece */
  perfil_id: string;
  
  /** Estado del recorrido: "En Curso", "Completado", "Pausado" */
  estado?: string;
  
  /** Fecha y hora de inicio del recorrido (ISO 8601) */
  iniciado_at: string;
  
  /** Fecha y hora de finalización (opcional, null si está en curso) */
  finalizado_at?: string;
  
  /** Distancia recorrida en metros */
  distancia_metros?: number;
  
  /** Duración del recorrido en segundos */
  duracion_segundos?: number;
  
  /** 
   * Relación con la tabla de rutas (Eager Loading)
   * Viene del backend cuando se incluye 'with' en la query
   */
  ruta?: {
    id: string;
    nombre_ruta: string;
    shape?: string; // GeoJSON con la forma de la ruta
    color_hex?: string; // Color para visualización en mapa
  };
  
  /** 
   * Relación con la tabla de vehículos (Eager Loading)
   * Viene del backend cuando se incluye 'with' en la query
   */
  vehiculo?: {
    id: string;
    placa: string; // Identificador visible del vehículo
    marca?: string;
    modelo?: string;
  };
}
