import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Ruta } from '../models/ruta.model';
import { LaravelPaginatedResponse } from '../models/paginated-response.model';

export interface CreateRutaDto {
  nombre_ruta: string;
  perfil_id: string;
  shape?: string;
  calles_ids?: string[];
  color_hex?: string;
}

@Injectable({ providedIn: 'root' })
export class RutasService {
  private readonly api = inject(ApiService);

  list(perfilId?: string): Observable<Ruta[]> {
    return this.api.request<LaravelPaginatedResponse<Ruta>>(`/rutas`, {
      method: 'GET',
      params: { perfil_id: '449c1a48-cbb1-4376-8fe1-140c36b894bf' }
    }).pipe(
      map((response: LaravelPaginatedResponse<Ruta>) => response.data)
    );
  }

  findById(id: string, perfilId?: string): Observable<Ruta> {
    return this.api.request<Ruta>(`/rutas/${id}`, {
      method: 'GET',
      params: { perfil_id: '449c1a48-cbb1-4376-8fe1-140c36b894bf' }
    });
  }

  create(payload: CreateRutaDto): Observable<Ruta> {
    return this.api.request<Ruta>(`/rutas`, {
      method: 'POST',
      body: {
        ...payload,
        perfil_id: '449c1a48-cbb1-4376-8fe1-140c36b894bf'
      }
    });
  }

  update(id: string, payload: Partial<CreateRutaDto>): Observable<Ruta> {
    return this.api.request<Ruta>(`/rutas/${id}`, {
      method: 'PUT',
      body: {
        ...payload,
        perfil_id: '449c1a48-cbb1-4376-8fe1-140c36b894bf'
      }
    });
  }

  delete(id: string, perfilId?: string): Observable<void> {
    return this.api.request<void>(`/rutas/${id}`, {
      method: 'DELETE',
      params: { perfil_id: '449c1a48-cbb1-4376-8fe1-140c36b894bf' }
    });
  }
}
