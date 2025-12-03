import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Vehiculo } from '../models/vehiculo.model';
import { LaravelPaginatedResponse } from '../models/paginated-response.model';
import { environment } from '../../../environments/environment';

export interface CreateVehiculoDto {
  placa: string;
  marca?: string;
  modelo?: string;
  activo: boolean;
  perfil_id?: string;
}

@Injectable({ providedIn: 'root' })
export class VehiculosService {
  private readonly api = inject(ApiService);

  list(perfilId?: string): Observable<Vehiculo[]> {
    return this.api.request<LaravelPaginatedResponse<Vehiculo>>(`/vehiculos`, {
      method: 'GET',
      params: { perfil_id: perfilId ?? environment.perfilId }
    }).pipe(
      map((response: LaravelPaginatedResponse<Vehiculo>) => response.data)
    );
  }

  findById(id: string, perfilId?: string): Observable<Vehiculo> {
    return this.api.request<Vehiculo>(`/vehiculos/${id}`, {
      method: 'GET',
      params: { perfil_id: perfilId ?? environment.perfilId }
    });
  }

  findByPlaca(placa: string, perfilId?: string): Observable<Vehiculo | null> {
    return this.list(perfilId).pipe(
      map((vehiculos: Vehiculo[]) => vehiculos.find((vehiculo: Vehiculo) => vehiculo.placa === placa) ?? null)
    );
  }

  create(payload: CreateVehiculoDto): Observable<Vehiculo> {
    return this.api.request<Vehiculo>(`/vehiculos`, {
      method: 'POST',
      body: {
        ...payload,
        perfil_id: environment.perfilId
      },
      useQueueOnError: true
    });
  }

  update(id: string, payload: Partial<CreateVehiculoDto>): Observable<Vehiculo> {
    return this.api.request<Vehiculo>(`/vehiculos/${id}`, {
      method: 'PUT',
      body: {
        ...payload,
        perfil_id: environment.perfilId
      }
    });
  }

  delete(id: string, perfilId?: string): Observable<void> {
    return this.api.request<void>(`/vehiculos/${id}`, {
      method: 'DELETE',
      params: { perfil_id: perfilId ?? environment.perfilId }
    });
  }
}
