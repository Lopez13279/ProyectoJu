/**
 * PÁGINA DE MAPA PÚBLICO - VISTA DE CIUDADANOS
 * ==============================================
 * 
 * Propósito:
 * Esta página permite a los ciudadanos (usuarios no autenticados) visualizar
 * en tiempo real la ubicación de los camiones recolectores de basura que están
 * en operación. Muestra un mapa interactivo con la posición del usuario y los
 * camiones cercanos.
 * 
 * Arquitectura Angular:
 * - Componente standalone (sin módulo, importa directamente sus dependencias)
 * - Usa Angular Signals para manejo de estado reactivo
 * - Integra Ionic Framework para UI móvil nativa
 * - Implementa patrón de composición con componentes reutilizables
 * 
 * Metodologías aplicadas:
 * 1. Reactive Programming (RxJS): Para manejo de streams de datos asíncronos
 * 2. Polling: Consulta periódica al backend cada 10 segundos para actualizar posiciones
 * 3. Geolocation API: Usa Capacitor para obtener ubicación del dispositivo
 * 4. Component-based Architecture: Divide la UI en componentes reutilizables
 * 
 * Flujo de datos:
 * 1. Usuario abre la página → obtenerUbicacion()
 * 2. Se inicia polling → iniciarPolling()
 * 3. Cada 10s → cargarRecorridosActivos()
 * 4. Backend devuelve recorridos → procesarRecorridos()
 * 5. Se actualiza el mapa con nuevas posiciones
 * 
 * @component MapaPublicoPage
 * @standalone
 */
import { Component, OnInit, OnDestroy, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { 
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
  IonSpinner
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline, locateOutline, navigateOutline } from 'ionicons/icons';
import { Router } from '@angular/router';
import { Subject, interval, takeUntil, switchMap, catchError, of, forkJoin } from 'rxjs';
import { Geolocation, Position } from '@capacitor/geolocation';
import { RecorridosService } from '../../core/services/recorridos.service';
import { VehiculosService } from '../../core/services/vehiculos.service';
import { MapComponent, VehicleMarker } from '../../shared/components/map/map.component';
import { Recorrido } from '../../core/models/recorrido.model';
import { distanceInMeters } from '../../shared/utils/distance.utils';

/**
 * Interfaz para almacenar recorrido con distancia calculada
 * Extiende el modelo Recorrido agregando la distancia al usuario
 */
interface RecorridoConDistancia extends Recorrido {
  distancia?: number;
  ultimaPosicion?: {
    lat: number;
    lng: number;
  };
}

@Component({
  selector: 'app-mapa-publico',
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    IonSpinner,
    MapComponent
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-button (click)="goBack()">
            <ion-icon name="arrow-back-outline"></ion-icon>
          </ion-button>
        </ion-buttons>
        <ion-title>Camiones Cercanos</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="obtenerUbicacion()">
            <ion-icon name="locate-outline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="mapa-publico-container">
        <div class="map-section">
          <app-map
            [center]="userPosition()"
            [userPosition]="userPosition()"
            [vehicleMarkers]="getVehicleMarkers()"
            [positions]="getRutaPositions()"
            [routeColor]="getRouteColor()"
          ></app-map>
        </div>

        <div class="info-section">
          <ion-card>
            <ion-card-header>
              <ion-card-title>
                <ion-icon name="navigate-outline"></ion-icon>
                Camiones en Operación
              </ion-card-title>
            </ion-card-header>
            <ion-card-content>
              @if (loading()) {
                <div class="loading-container">
                  <ion-spinner name="crescent"></ion-spinner>
                  <p>Buscando camiones cercanos...</p>
                </div>
              } @else if (recorridosActivos().length === 0) {
                <div class="empty-state">
                  <p>No hay camiones recolectores activos en este momento</p>
                </div>
              } @else {
                <ion-list>
                  @for (recorrido of recorridosActivos(); track recorrido.id) {
                    <ion-item button (click)="seleccionarRecorrido(recorrido)">
                      <ion-label>
                        <h3>{{ recorrido.vehiculo?.placa || 'Vehículo sin placa' }}</h3>
                        <p>Ruta: {{ recorrido.ruta?.nombre_ruta || recorrido.ruta_id }}</p>
                        @if (recorrido.distancia !== undefined) {
                          <p class="distance">
                            <ion-icon name="navigate-outline"></ion-icon>
                            {{ formatDistance(recorrido.distancia) }}
                          </p>
                        }
                      </ion-label>
                      <ion-badge slot="end" color="success">Activo</ion-badge>
                    </ion-item>
                  }
                </ion-list>
              }
            </ion-card-content>
          </ion-card>

          @if (userPosition()) {
            <ion-card>
              <ion-card-content>
                <p class="user-location">
                  <ion-icon name="locate-outline" color="primary"></ion-icon>
                  <strong>Tu ubicación:</strong><br>
                  Lat: {{ userPosition()!.lat.toFixed(6) }}, 
                  Lng: {{ userPosition()!.lng.toFixed(6) }}
                </p>
              </ion-card-content>
            </ion-card>
          }
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    .mapa-publico-container {
      display: flex;
      height: 100%;
      flex-direction: column;
    }

    .map-section {
      flex: 1;
      min-height: 50%;
    }

    .info-section {
      padding: 12px;
      overflow-y: auto;
      max-height: 50%;
    }

    ion-card {
      margin: 0 0 12px 0;
    }

    ion-card-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 1.1rem;
    }

    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 32px 16px;
      text-align: center;
    }

    .loading-container ion-spinner {
      margin-bottom: 16px;
    }

    .empty-state {
      text-align: center;
      padding: 24px 16px;
      color: var(--ion-color-medium);
    }

    ion-item {
      --padding-start: 0;
    }

    ion-item h3 {
      font-weight: 600;
      margin: 0 0 4px;
    }

    ion-item p {
      font-size: 0.9rem;
      color: var(--ion-color-medium);
      margin: 2px 0;
    }

    .distance {
      display: flex;
      align-items: center;
      gap: 4px;
      color: var(--ion-color-primary) !important;
      font-weight: 500;
    }

    .distance ion-icon {
      font-size: 1rem;
    }

    .user-location {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 0.9rem;
      margin: 0;
    }

    .user-location ion-icon {
      margin-right: 4px;
    }

    @media (min-width: 768px) {
      .mapa-publico-container {
        flex-direction: row;
      }

      .map-section {
        flex: 2;
        min-height: auto;
      }

      .info-section {
        flex: 1;
        max-height: 100%;
        border-left: 1px solid var(--ion-color-light-shade);
      }
    }
  `]
})
export class MapaPublicoPage implements OnInit, OnDestroy {
  // === INYECCIÓN DE DEPENDENCIAS ===
  // Angular usa Dependency Injection para proveer servicios
  // inject() es la forma moderna de inyectar (alternativa al constructor)
  
  /** Router para navegación entre páginas */
  private readonly router = inject(Router);
  
  /** Servicio HTTP para consultar recorridos del backend */
  private readonly recorridosService = inject(RecorridosService);
  
  /** Servicio HTTP para consultar vehículos */
  private readonly vehiculosService = inject(VehiculosService);
  
  /** Subject para cancelar observables al destruir el componente */
  private readonly destroy$ = new Subject<void>();

  // === SIGNALS (Estado Reactivo) ===
  // Angular Signals: nueva forma de manejar estado reactivo (Angular 16+)
  // Similar a Vue refs o Svelte stores
  
  /** Lista de recorridos activos con información de distancia */
  readonly recorridosActivos = signal<RecorridoConDistancia[]>([]);
  
  /** Recorrido actualmente seleccionado por el usuario */
  readonly recorridoSeleccionado = signal<RecorridoConDistancia | null>(null);
  
  /** Posición GPS actual del usuario/ciudadano */
  readonly userPosition = signal<{ lat: number; lng: number } | null>(null);
  
  /** Indica si se está cargando información del backend */
  readonly loading = signal(true);

  /**
   * Constructor
   * Inicializa los íconos de Ionic que se usarán en el template
   */
  constructor() {
    addIcons({ arrowBackOutline, locateOutline, navigateOutline });
  }

  /**
   * Hook de ciclo de vida: se ejecuta después de crear el componente
   * 
   * Metodología:
   * - Lifecycle hooks de Angular para controlar el flujo de inicialización
   * - Separación de responsabilidades: cada método hace una cosa específica
   */
  ngOnInit(): void {
    this.obtenerUbicacion();
    this.iniciarPolling();
  }

  /**
   * Hook de ciclo de vida: se ejecuta antes de destruir el componente
   * 
   * Propósito:
   * Limpiar subscripciones y evitar memory leaks
   * 
   * Metodología:
   * - Patrón de cleanup para prevenir fugas de memoria
   * - RxJS takeUntil() operator para auto-cancelar observables
   */
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Obtiene la ubicación GPS actual del usuario
   * 
   * Propósito:
   * Usar la API de geolocalización del dispositivo (GPS) para centrar el mapa
   * en la posición del ciudadano y calcular distancias a los camiones.
   * 
   * Metodología:
   * - Capacitor Geolocation: plugin nativo para acceso al GPS
   * - Manejo de errores con try-catch
   * - Fallback a ubicación por defecto si falla el GPS
   * - async/await para código asíncrono legible
   */
  async obtenerUbicacion(): Promise<void> {
    try {
      const position: Position = await Geolocation.getCurrentPosition({ enableHighAccuracy: true });
      this.userPosition.set({
        lat: position.coords.latitude,
        lng: position.coords.longitude
      });
      this.cargarRecorridosActivos();
    } catch (error) {
      console.error('Error obteniendo ubicación:', error);
      // Fallback: usar ubicación por defecto (Buenaventura centro)
      this.userPosition.set({ lat: 3.8801, lng: -77.0313 });
      this.cargarRecorridosActivos();
    }
  }

  /**
   * Inicia el sistema de polling para actualización automática
   * 
   * Propósito:
   * Mantener el mapa actualizado con las posiciones más recientes de los camiones
   * sin que el usuario tenga que refrescar manualmente.
   * 
   * Metodología:
   * - RxJS interval(): crea un observable que emite cada X milisegundos
   * - switchMap(): cancela la petición anterior si aún no termina
   * - catchError(): maneja errores sin romper el flujo del polling
   * - takeUntil(): cancela el polling al destruir el componente
   * 
   * Patrón de diseño:
   * Polling Pattern - consulta periódica al servidor
   * Alternativa moderna: WebSockets para real-time (más complejo)
   */
  private iniciarPolling(): void {
    interval(10000) // Cada 10 segundos
      .pipe(
        takeUntil(this.destroy$),
        switchMap(() => this.recorridosService.listPublic()),
        catchError(error => {
          console.error('Error en polling:', error);
          return of([]); // Retorna array vacío en caso de error
        })
      )
      .subscribe({
        next: (recorridos) => {
          this.procesarRecorridos(recorridos);
        }
      });
  }

  /**
   * Carga la lista inicial de recorridos activos
   * 
   * Propósito:
   * Obtener del backend todos los recorridos que están en curso
   * en este momento. Se ejecuta una sola vez al iniciar.
   * 
   * Metodología:
   * - Observable pattern (RxJS): manejo de operaciones asíncronas
   * - subscribe(): ejecuta código cuando llega la respuesta
   * - Actualiza signals para trigger re-render del template
   */
  private cargarRecorridosActivos(): void {
    this.loading.set(true);
    this.recorridosService.listPublic().subscribe({
      next: (recorridos) => {
        console.log('📍 Recorridos recibidos del backend:', recorridos);
        console.log('📍 Primer recorrido completo:', JSON.stringify(recorridos[0], null, 2));
        this.procesarRecorridos(recorridos);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error cargando recorridos:', error);
        this.loading.set(false);
      }
    });
  }

  /**
   * Procesa la lista de recorridos obtenida del backend
   * 
   * Propósito:
   * - Filtrar solo los recorridos que están actualmente en curso
   * - Obtener información de los vehículos mediante peticiones HTTP adicionales
   * - Obtener última posición GPS registrada de cada recorrido
   * - Calcular la distancia desde la posición del usuario a cada camión
   * - Ordenar los camiones por proximidad al ciudadano
   * 
   * Metodología:
   * - Utiliza filter() para obtener solo recorridos con estado "En Curso"
   * - Utiliza forkJoin() para hacer peticiones HTTP en paralelo
   * - Enriquece los recorridos con datos de vehículos y posiciones GPS
   * - Utiliza sort() para ordenar por distancia (más cercano primero)
   * 
   * @param recorridos - Array de recorridos obtenido del backend
   */
  private procesarRecorridos(recorridos: Recorrido[]): void {
    // Filtrar solo recorridos con estado "En Curso"
    const activos = recorridos.filter(r => 
      r.estado === 'En Curso' || (!r.finalizado_at && !r.estado)
    );

    console.log('📍 Recorridos activos filtrados:', activos.length);

    if (activos.length === 0) {
      this.recorridosActivos.set([]);
      return;
    }

    // Crear array de peticiones para vehículos y posiciones en paralelo
    const vehiculoRequests = activos.map(recorrido =>
      this.vehiculosService.findById(recorrido.vehiculo_id).pipe(
        catchError(error => {
          console.error(`Error obteniendo vehículo ${recorrido.vehiculo_id}:`, error);
          return of(null);
        })
      )
    );

    const posicionesRequests = activos.map(recorrido =>
      this.recorridosService.obtenerPosiciones(recorrido.id).pipe(
        catchError(error => {
          console.error(`Error obteniendo posiciones del recorrido ${recorrido.id}:`, error);
          return of([]);
        })
      )
    );

    // Ejecutar todas las peticiones en paralelo
    forkJoin([
      forkJoin(vehiculoRequests),
      forkJoin(posicionesRequests)
    ]).subscribe({
      next: ([vehiculos, posicionesArray]) => {
        const userPos = this.userPosition();
        
        // Enriquecer recorridos con datos de vehículos y posiciones
        const recorridosEnriquecidos: RecorridoConDistancia[] = activos.map((recorrido, index) => {
          const vehiculo = vehiculos[index];
          const posiciones = posicionesArray[index];
          
          // Obtener última posición registrada (la más reciente)
          let ultimaPosicion: { lat: number; lng: number } | undefined = undefined;
          
          if (posiciones.length > 0) {
            const ultimaPos = posiciones[posiciones.length - 1];
            try {
              // El campo geom puede venir como "POINT(lng lat)" o como GeoJSON
              if (typeof ultimaPos.geom === 'string') {
                if (ultimaPos.geom.startsWith('POINT')) {
                  // Formato WKT: "POINT(lng lat)"
                  const coords = ultimaPos.geom.match(/POINT\(([^ ]+) ([^ ]+)\)/);
                  if (coords) {
                    ultimaPosicion = {
                      lng: parseFloat(coords[1]),
                      lat: parseFloat(coords[2])
                    };
                  }
                } else {
                  // Intentar parsear como GeoJSON
                  const geojson = JSON.parse(ultimaPos.geom);
                  if (geojson.type === 'Point' && geojson.coordinates) {
                    ultimaPosicion = {
                      lng: geojson.coordinates[0],
                      lat: geojson.coordinates[1]
                    };
                  }
                }
              }
            } catch (error) {
              console.error('Error parseando geometría de posición:', error);
            }
          }

          // Calcular distancia desde el usuario al camión
          let distancia: number | undefined = undefined;
          if (userPos && ultimaPosicion) {
            distancia = distanceInMeters(
              [userPos.lng, userPos.lat],
              [ultimaPosicion.lng, ultimaPosicion.lat]
            );
          }

          return {
            ...recorrido,
            vehiculo: vehiculo ? {
              id: vehiculo.id,
              placa: vehiculo.placa,
              marca: vehiculo.marca,
              modelo: vehiculo.modelo
            } : undefined,
            distancia,
            ultimaPosicion
          };
        });

        console.log('📍 Recorridos enriquecidos con posiciones:', recorridosEnriquecidos);

        // Ordenar por distancia (más cercano primero)
        const ordenados = recorridosEnriquecidos.sort((a, b) => 
          (a.distancia ?? Infinity) - (b.distancia ?? Infinity)
        );
        
        this.recorridosActivos.set(ordenados);
      },
      error: (error) => {
        console.error('Error obteniendo datos de recorridos:', error);
        this.recorridosActivos.set(activos);
      }
    });
  }

  /**
   * Selecciona un recorrido de la lista para mostrar su ruta en el mapa
   * 
   * Propósito:
   * Permitir al ciudadano hacer clic en un camión de la lista para ver
   * visualmente en el mapa cuál es su ruta de recolección
   * 
   * @param recorrido - El recorrido seleccionado por el usuario
   */
  seleccionarRecorrido(recorrido: RecorridoConDistancia): void {
    this.recorridoSeleccionado.set(recorrido);
  }

  /**
   * Obtiene las posiciones de la ruta seleccionada para dibujarla en el mapa
   * 
   * Propósito:
   * Convertir el campo 'shape' (string GeoJSON) de la ruta en un array
   * de coordenadas [lat, lng] que el componente de mapa pueda renderizar
   * 
   * @returns Array de posiciones o array vacío si no hay ruta seleccionada
   */
  getRutaPositions(): Array<{ lat: number; lng: number }> {
    const recorrido = this.recorridoSeleccionado();
    if (!recorrido?.ruta?.shape) {
      return [];
    }

    try {
      // El shape viene como string JSON, lo parseamos
      const shape = JSON.parse(recorrido.ruta.shape);
      
      // GeoJSON puede venir en varios formatos
      if (shape.type === 'LineString') {
        // Formato: [[lng, lat], [lng, lat], ...]
        return shape.coordinates.map((coord: number[]) => ({
          lat: coord[1],
          lng: coord[0]
        }));
      } else if (Array.isArray(shape) && shape.length > 0) {
        // Formato array directo
        if (Array.isArray(shape[0])) {
          // [[lng, lat], [lng, lat], ...]
          return shape.map((coord: number[]) => ({
            lat: coord[1],
            lng: coord[0]
          }));
        } else if (typeof shape[0] === 'object' && 'lat' in shape[0]) {
          // [{lat, lng}, {lat, lng}, ...]
          return shape;
        }
      }
      
      return [];
    } catch (error) {
      console.error('Error parseando shape de ruta:', error);
      return [];
    }
  }

  /**
   * Obtiene el color para dibujar la ruta seleccionada en el mapa
   * 
   * @returns Color hex de la ruta o color por defecto
   */
  getRouteColor(): string {
    const recorrido = this.recorridoSeleccionado();
    return recorrido?.ruta?.color_hex || '#3388ff';
  }

  /**
   * Formatea la distancia en metros a formato legible
   * 
   * Propósito:
   * Mostrar distancias de forma amigable para el usuario
   * 
   * @param meters - Distancia en metros
   * @returns String formateado ("50 m" o "1.5 km")
   */
  formatDistance(meters: number): string {
    if (meters < 1000) {
      return `${Math.round(meters)} m`;
    }
    return `${(meters / 1000).toFixed(1)} km`;
  }

  /**
   * Convierte recorridos activos en marcadores para el mapa
   * 
   * Propósito:
   * Transformar los datos del backend en el formato que espera el componente de mapa
   * 
   * Metodología:
   * - Array.map(): transforma cada recorrido en un objeto VehicleMarker
   * - Extrae placa del vehiculo y nombre de la ruta para mostrar en el popup
   * - Usa última posición conocida o coordenadas por defecto
   * 
   * @returns Array de marcadores listos para renderizar en el mapa
   */
  getVehicleMarkers(): VehicleMarker[] {
    return this.recorridosActivos().map(recorrido => ({
      position: recorrido.ultimaPosicion || { lat: 3.8801, lng: -77.0313 },
      label: `${recorrido.vehiculo?.placa || 'Vehículo'} - ${recorrido.ruta?.nombre_ruta || 'Sin ruta'}`
    }));
  }

  /**
   * Navega de regreso a la página principal (Home)
   * 
   * Metodología:
   * Angular Router para navegación SPA (Single Page Application)
   */
  goBack(): void {
    this.router.navigate(['/']);
  }
}
