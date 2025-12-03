import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Recorrido } from '../models/recorrido.model';
import { Posicion } from '../models/posicion.model';
import { LaravelPaginatedResponse } from '../models/paginated-response.model';
import { environment } from '../../../environments/environment';

export interface StartRecorridoDto {
  ruta_id: string;
  vehiculo_id: string;
  perfil_id?: string; // lo completamos automáticamente con environment
}

@Injectable({ providedIn: 'root' })
export class RecorridosService {
  private readonly api = inject(ApiService);

  list(perfilId?: string): Observable<Recorrido[]> {
    return this.api.request<LaravelPaginatedResponse<Recorrido>>(`/misrecorridos`, {
      method: 'GET',
      params: { perfil_id: perfilId ?? environment.perfilId }
    }).pipe(
      map((response: LaravelPaginatedResponse<Recorrido>) => response.data)
    );
  }

  /**
   * Obtiene todos los recorridos activos sin filtrar por perfil (acceso público para ciudadanos)
   */
  listPublic(): Observable<Recorrido[]> {
    return this.api.request<LaravelPaginatedResponse<Recorrido>>(`/misrecorridos`, {
      method: 'GET',
      params: { perfil_id: environment.perfilId }
    }).pipe(
      map((response: LaravelPaginatedResponse<Recorrido>) => response.data)
    );
  }

  getById(id: string, perfilId?: string): Observable<Recorrido> {
    return this.api.request<Recorrido>(`/recorridos/${id}`, {
      method: 'GET',
      params: { perfil_id: perfilId ?? environment.perfilId }
    });
  }

  iniciar(payload: StartRecorridoDto): Observable<Recorrido> {
    if (!payload.ruta_id || !payload.vehiculo_id) {
      throw new Error('ruta_id y vehiculo_id son requeridos para iniciar recorrido');
    }

    return this.api.request<Recorrido>(`/recorridos/iniciar`, {
      method: 'POST',
      body: {
        ...payload,
        perfil_id: environment.perfilId // ✅ se toma del environment
      },
      useQueueOnError: true
    });
  }

  finalizar(recorridoId: string): Observable<void> {
    return this.api.request<void>(`/recorridos/${recorridoId}/finalizar`, {
      method: 'POST',
      body: { perfil_id: environment.perfilId }
    });
  }

  registrarPosicion(
    recorridoId: string,
    payload: { lat: number; lon: number; perfil_id?: string }
  ): Observable<Posicion> {
    return this.api.request<Posicion>(`/recorridos/${recorridoId}/posiciones`, {
      method: 'POST',
      body: {
        ...payload,
        perfil_id: environment.perfilId
      },
      useQueueOnError: true
    });
  }

  obtenerPosiciones(recorridoId: string, perfilId?: string): Observable<Posicion[]> {
    return this.api.request<LaravelPaginatedResponse<Posicion>>(`/recorridos/${recorridoId}/posiciones`, {
      method: 'GET',
      params: { perfil_id: perfilId ?? environment.perfilId }
    }).pipe(
      map((response: LaravelPaginatedResponse<Posicion>) => response.data)
    );
  }
}
