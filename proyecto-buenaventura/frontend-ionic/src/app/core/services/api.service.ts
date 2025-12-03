/**
 * SERVICIO DE API (Facade Pattern)
 * =================================
 * 
 * Propósito Educativo:
 * Este servicio actúa como una "fachada" que simplifica y estandariza
 * todas las peticiones HTTP al backend. Centraliza configuración,
 * manejo de errores y funciones avanzadas como offline queue.
 * 
 * Conceptos Clave:
 * - Facade Pattern: Interfaz simplificada para un sistema complejo (HttpClient)
 * - Offline-First: Cola de peticiones cuando no hay internet
 * - Error Handling: Manejo centralizado de errores HTTP
 * - Retry Strategy: Reintentos automáticos en caso de fallo
 * 
 * Ventajas de Usar un ApiService:
 * 1. Un solo lugar para configurar baseUrl, headers, etc.
 * 2. Manejo consistente de errores en toda la app
 * 3. Funcionalidad offline sin duplicar código
 * 4. Fácil agregar logs, métricas o interceptores globales
 * 
 * Alternativa sin ApiService:
 * Cada componente/servicio usaría HttpClient directamente,
 * duplicando configuración y lógica de manejo de errores.
 * 
 * @Injectable - Servicio inyectable
 * providedIn: 'root' - Singleton global compartido
 */

import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { Observable, defer, from, retry, throwError, EMPTY, catchError, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';

/**
 * Interface para peticiones pendientes guardadas en cola offline
 * 
 * Propósito:
 * Cuando no hay internet, guardamos las peticiones POST/PUT/DELETE
 * para enviarlas después cuando se restaure la conexión.
 * 
 * Caso de Uso Real:
 * Conductor registra posiciones GPS mientras pasa por zona sin cobertura.
 * Las posiciones se guardan localmente y se envían al volver a tener internet.
 */
interface PendingRequest<T> {
  /** ID único para identificar la petición */
  id: string;
  /** Método HTTP (GET, POST, PUT, DELETE) */
  method: string;
  /** Endpoint relativo (ej: "/recorridos/123/posiciones") */
  endpoint: string;
  /** Cuerpo de la petición (payload JSON) */
  body?: unknown;
  /** Headers adicionales */
  headers?: Record<string, string>;
  /** Timestamp cuando se creó la petición */
  createdAt: number;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  /** URL base del backend (configurada en environment.ts) */
  private readonly baseUrl = environment.externalApiBaseUrl;
  
  /** Clave para guardar cola de peticiones en almacenamiento local */
  private readonly queueKey = 'api_queue_v1';

  /**
   * Constructor con HttpClient inyectado
   * 
   * Nota Educativa:
   * HttpClient es el servicio nativo de Angular para hacer peticiones HTTP.
   * Está basado en Observables (RxJS), lo que permite composición avanzada.
   */
  constructor(private readonly http: HttpClient) {}

  /**
   * Método principal para hacer peticiones HTTP al backend
   * 
   * Propósito:
   * Interfaz unificada para todos los tipos de peticiones HTTP,
   * con reintentos automáticos, manejo de errores y cola offline.
   * 
   * Flujo de Ejecución:
   * 1. Construir URL completa (baseUrl + endpoint)
   * 2. Agregar headers por defecto (Content-Type: application/json)
   * 3. Ejecutar petición HTTP
   * 4. Si falla, reintentar N veces
   * 5. Si sigue fallando y no hay internet → guardar en cola
   * 6. Retornar datos o error
   * 
   * @param endpoint - Ruta relativa (ej: "/vehiculos/123")
   * @param options - Configuración de la petición
   * @returns Observable<T> - Emite datos cuando la petición se completa
   * 
   * Ejemplo de Uso:
   * this.api.request<Vehiculo>('/vehiculos/123', {
   *   method: 'GET',
   *   params: { perfil_id: 'abc-123' }
   * }).subscribe(vehiculo => console.log(vehiculo));
   */
  request<T>(endpoint: string, options: {
    /** Método HTTP */
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    /** Cuerpo de la petición (para POST/PUT) */
    body?: unknown;
    /** Query parameters (?key=value) */
    params?: Record<string, string | number | boolean | undefined>;
    /** Headers adicionales */
    headers?: Record<string, string>;
    /** Número de reintentos en caso de error */
    retries?: number;
    /** Si true, guarda en cola cuando no hay internet */
    useQueueOnError?: boolean;
  }): Observable<T> {
    // Construir URL completa
    const url = `${this.baseUrl}${endpoint}`;
    
    // Crear headers HTTP con Content-Type por defecto
    const httpHeaders = new HttpHeaders({
      'Content-Type': 'application/json',
      ...(options.headers ?? {})  // Spread operator: agregar headers adicionales
    });

    // Ejecutar petición HTTP con HttpClient
    const request$ = this.http.request<T>(options.method, url, {
      body: options.body,
      headers: httpHeaders,
      params: this.buildHttpParams(options.params)
    });

    // Aplicar operadores RxJS para manejo avanzado
    return request$.pipe(
      /**
       * retry(): Operador que reintenta automáticamente si falla
       * Por defecto 1 reintento, configurable con options.retries
       */
      retry(options.retries ?? 1),
      
      /**
       * catchError(): Captura errores sin romper el flujo
       * Permite guardar petición en cola si no hay internet
       */
      catchError((error: unknown) =>
        this.handleError<T>(
          error,
          {
            endpoint,
            method: options.method,
            body: options.body,
            headers: options.headers
          },
          options.useQueueOnError ?? false
        )
      )
    );
  }

  /**
   * Vaciar cola de peticiones pendientes (ejecutarlas todas)
   * 
   * Propósito:
   * Cuando se restaura la conexión a internet, enviar todas las
   * peticiones que quedaron pendientes.
   * 
   * Uso Típico (en app.component.ts):
   * window.addEventListener('online', () => {
   *   this.apiService.flushQueue().subscribe();
   * });
   * 
   * @returns Observable<void> - Completa cuando termina de enviar todas
   */
  flushQueue(): Observable<void> {
    return defer(async () => {
      // Leer cola guardada en almacenamiento local
      const { value } = await Preferences.get({ key: this.queueKey });
      const queue: PendingRequest<unknown>[] = value ? JSON.parse(value) : [];
      const remaining: PendingRequest<unknown>[] = [];

      // Intentar enviar cada petición guardada
      for (const item of queue) {
        try {
          await this.http
            .request(item.method, `${this.baseUrl}${item.endpoint}`, {
              body: item.body,
              headers: item.headers ? new HttpHeaders(item.headers) : undefined
            })
            .toPromise();
          // Si se envía exitosamente, no va a remaining[]
        } catch (error) {
          // Si falla, mantener en cola para próximo intento
          remaining.push(item);
        }
      }

      // Actualizar cola con peticiones que aún fallan
      await Preferences.set({ key: this.queueKey, value: JSON.stringify(remaining) });
    });
  }

  /**
   * Maneja errores HTTP de forma centralizada
   * 
   * Estrategia:
   * - Si no hay internet Y useQueue=true → guardar en cola
   * - Si no → propagar error transformado
   * 
   * @param error - Error original de HttpClient
   * @param pending - Datos de la petición fallida
   * @param useQueue - Si debe guardar en cola offline
   * @returns Observable que emite error transformado o EMPTY (si va a cola)
   */
  private handleError<T>(
    error: unknown,
    pending: Omit<PendingRequest<T>, 'id' | 'createdAt'>,
    useQueue: boolean
  ): Observable<T> {
    // Detectar error de red (no hay internet)
    if (useQueue && error instanceof HttpErrorResponse && !navigator.onLine) {
      // Guardar petición en cola y retornar observable vacío (no error)
      return from(this.persistPendingRequest(pending)).pipe(
        switchMap(() => EMPTY as Observable<T>)
      );
    }
    
    // Si hay internet o no se usa cola, propagar error transformado
    return throwError(() => this.parseError(error));
  }

  /**
   * Construye HttpParams a partir de objeto simple
   * 
   * Propósito:
   * Convertir { perfil_id: '123', activo: true } a
   * formato de query params: ?perfil_id=123&activo=true
   * 
   * @param params - Objeto con parámetros
   * @returns HttpParams listo para HttpClient
   */
  private buildHttpParams(params?: Record<string, string | number | boolean | undefined>): HttpParams | undefined {
    if (!params) {
      return undefined;
    }

    let httpParams = new HttpParams();
    
    // Iterar sobre cada par key-value
    for (const [key, value] of Object.entries(params)) {
      // Omitir valores undefined o null
      if (value === undefined || value === null) {
        continue;
      }
      
      // Convertir a string y agregar al HttpParams
      httpParams = httpParams.set(key, String(value));
    }
    
    return httpParams;
  }

  /**
   * Guarda una petición fallida en cola para enviar después
   * 
   * @param pending - Datos de la petición a guardar
   */
  private async persistPendingRequest<T>(pending: Omit<PendingRequest<T>, 'id' | 'createdAt'>) {
    // Leer cola actual
    const { value } = await Preferences.get({ key: this.queueKey });
    const queue: PendingRequest<T>[] = value ? JSON.parse(value) : [];
    
    // Enriquecer con ID y timestamp
    const enriched: PendingRequest<T> = {
      id: crypto.randomUUID(),  // ID único
      createdAt: Date.now(),    // Timestamp actual
      ...pending
    };
    
    // Agregar a cola
    queue.push(enriched);
    
    // Guardar cola actualizada
    await Preferences.set({ key: this.queueKey, value: JSON.stringify(queue) });
  }

  /**
   * Transforma errores HTTP en mensajes amigables para el usuario
   * 
   * Propósito:
   * Convertir códigos de error técnicos (404, 500, etc.) en
   * mensajes legibles que se puedan mostrar en la UI.
   * 
   * @param error - Error original
   * @returns Error con mensaje amigable
   */
  private parseError(error: unknown): Error {
    if (error instanceof HttpErrorResponse) {
      const httpError = error as HttpErrorResponse;
      
      // Mapeo de códigos HTTP a mensajes
      switch (httpError.status) {
        case 0:
          return new Error('No se pudo conectar con el servidor. Verifica tu conexión.');
        case 403:
          return new Error('No autorizado para realizar esta acción.');
        case 404:
          return new Error('El recurso solicitado no existe.');
        case 422:
          // Error de validación de Laravel (devuelve errores de campos)
          return new Error(JSON.stringify(httpError.error));
        default:
          return new Error((httpError.message as string | undefined) ?? 'Error inesperado en la API externa.');
      }
    }
    
    return new Error('Error desconocido');
  }
}


