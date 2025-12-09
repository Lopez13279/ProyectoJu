/**
 * PÁGINA DE DASHBOARD - PANEL DE CONTROL DEL CONDUCTOR
 * ======================================================
 * 
 * Propósito:
 * Esta página es el centro de operaciones para los conductores de los vehículos
 * recolectores. Permite iniciar/finalizar recorridos, ver la ruta asignada en el
 * mapa, y realizar seguimiento GPS en tiempo real.
 * 
 * Arquitectura Angular:
 * - Componente standalone con ChangeDetection OnPush para mejor performance
 * - Usa Angular Signals para estado reactivo eficiente
 * - Integra múltiples servicios: auth, rutas, recorridos, geolocalización
 * - Componente de presentación con lógica de negocio en servicios
 * 
 * Metodologías aplicadas:
 * 1. Real-time GPS Tracking: Seguimiento continuo de la posición del vehículo
 * 2. RESTful API Integration: Comunicación con backend Laravel
 * 3. Reactive State Management: Signals para UI reactiva
 * 4. Service Layer Pattern: Lógica de negocio separada en servicios
 * 
 * Flujo de trabajo del conductor:
 * 1. Conductor hace login con su placa
 * 2. Selecciona una ruta del dropdown
 * 3. Presiona "INICIAR RECORRIDO"
 * 4. Sistema activa GPS y comienza tracking automático
 * 5. Mapa muestra ruta planificada y posición actual
 * 6. Al finalizar, presiona "FINALIZAR RECORRIDO"
 * 7. Sistema guarda datos del recorrido en backend
 * 
 * @component DashboardPage
 * @standalone
 */
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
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
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonBadge,
  IonToggle,
  ToastController 
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { logOutOutline, playCircleOutline, stopCircleOutline, radioOutline } from 'ionicons/icons';
import { Subject, firstValueFrom, takeUntil } from 'rxjs';
import type { Position } from '@capacitor/geolocation';
import { AuthService } from '../../core/services/auth.service';
import { RutasService } from '../../core/services/rutas.service';
import { RecorridosService } from '../../core/services/recorridos.service';
import { GeolocationService } from '../../core/services/geolocation.service';
import { RouteSelectorComponent } from '../../shared/components/route-selector/route-selector.component';
import { MapComponent } from '../../shared/components/map/map.component';
import { PositionTrackerComponent } from '../../shared/components/position-tracker/position-tracker.component';
import { Recorrido } from '../../core/models/recorrido.model';
import { Ruta } from '../../core/models/ruta.model';
import { distanceInMeters, ProximidadResultado } from '../../shared/utils/distance.utils';

/**
 * Interfaz para representar coordenadas geográficas
 * Formato estándar lat/lng usado en mapas
 */
interface LatLngLiteral {
  lat: number;
  lng: number;
}

/**
 * Genera un color aleatorio vibrante de una paleta predefinida
 * 
 * Propósito:
 * Asignar colores visuales distintos a rutas que no tienen color_hex en la BD
 * 
 * Metodología:
 * - Paleta limitada de 12 colores para consistencia visual
 * - Colores vibrantes para buena visibilidad en mapas
 * - Math.random() para selección aleatoria
 * 
 * @returns Código hexadecimal de color (ej: "#FF6B6B")
 */
function generateRandomColor(): string {
  const colors = [
    '#FF6B6B', // Rojo
    '#4ECDC4', // Turquesa
    '#45B7D1', // Azul claro
    '#FFA07A', // Salmón
    '#98D8C8', // Verde menta
    '#F7DC6F', // Amarillo
    '#BB8FCE', // Púrpura
    '#85C1E2', // Azul cielo
    '#F8B88B', // Naranja claro
    '#52B788', // Verde
    '#E76F51', // Terracota
    '#2A9D8F', // Verde azulado
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

@Component({
  selector: 'app-dashboard',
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
    IonItem,
    IonLabel,
    IonSelect,
    IonSelectOption,
    IonBadge,
    RouteSelectorComponent, 
    MapComponent, 
    PositionTrackerComponent,
    IonToggle
  ],
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardPage implements OnInit, OnDestroy {
  // === INYECCIÓN DE DEPENDENCIAS ===
  // Servicios inyectados usando el patrón Dependency Injection de Angular
  
  /** Servicio de autenticación (acceso protegido para usar en template) */
  protected readonly authService = inject(AuthService);
  
  /** Router para navegación y redirecciones */
  private readonly router = inject(Router);
  
  /** Servicio HTTP para gestionar rutas */
  private readonly rutasService = inject(RutasService);
  
  /** Servicio HTTP para gestionar recorridos */
  private readonly recorridosService = inject(RecorridosService);
  
  /** Servicio nativo para GPS del dispositivo */
  private readonly geolocationService = inject(GeolocationService);
  
  /** Controlador de Ionic para mostrar mensajes toast */
  private readonly toastController = inject(ToastController);

  // === GESTIÓN DE MEMORIA ===
  /** Subject para cancelar todas las subscripciones RxJS */
  private readonly destroy$ = new Subject<void>();
  
  /** Signal privado: posiciones GPS del trayecto */
  private readonly positionsSignal = signal<LatLngLiteral[]>([]);
  
  /** Signal privado: datos de proximidad del vehículo a puntos de interés */
  private readonly proximidadSignal = signal<ProximidadResultado | null>(null);

  // === ESTADO PÚBLICO (Signals) ===
  /** Lista de rutas disponibles para este conductor */
  readonly routesSignal = signal<Ruta[]>([]);
  
  /** Indica si está cargando las rutas */
  readonly loadingRoutes = signal<boolean>(false);
  
  /** Recorrido actualmente en curso (null si no hay ninguno activo) */
  readonly activeRecorrido = signal<Recorrido | null>(null);
  
  /** Ruta seleccionada por el conductor */
  readonly selectedRoute = signal<Ruta | null>(null);
  
  /** Color de la ruta (desde BD o generado aleatoriamente) */
  readonly selectedRouteColor = signal<string>('#1d6f43');
  
  /** Centro actual del mapa (sigue al vehículo) */
  readonly mapCenter = signal<LatLngLiteral | null>(null);
  
  /** Indica si el GPS tracking está activo */
  readonly isTracking = signal<boolean>(false);

  /** Suscripción a las actualizaciones de posición */
  private trackingSubscription: any = null;

  /** Intervalo para enviar posiciones al backend */
  private trackingInterval: any = null;

  simularRecorrido = signal<boolean>(false);
  private simulacionInterval: any = null;

  /**
   * Constructor
   * Registra los íconos de Ionic que se usarán en el template
   */
  constructor() {
    addIcons({ logOutOutline, playCircleOutline, stopCircleOutline, radioOutline });
  }

  /**
   * Hook de inicialización del componente
   * 
   * Propósito:
   * - Cargar lista de rutas disponibles
   * - Suscribirse a actualizaciones de posición GPS
   * 
   * Metodología:
   * - takeUntil() para auto-cancelar subscripciones
   * - RxJS Observable pattern para manejo de streams GPS
   */
  ngOnInit(): void {
    this.loadRoutes();
  }

  /**
   * Hook de destrucción del componente
   * 
   * Propósito:
   * Limpiar recursos y prevenir memory leaks
   * 
   * Metodología:
   * - Emite señal de destroy para cancelar todos los observables
   * - Complete el Subject para liberar memoria
   */
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.trackingSubscription) {
      this.trackingSubscription.unsubscribe();
      this.trackingSubscription = null;
    }
    if (this.trackingInterval) {
      clearInterval(this.trackingInterval);
      this.trackingInterval = null;
    }
    if (this.simulacionInterval) {
      clearInterval(this.simulacionInterval);
      this.simulacionInterval = null;
    }
  }

  // === GETTERS PARA TEMPLATE ===
  /**  Retorna el array de posiciones GPS del trayecto */
  get positions(): LatLngLiteral[] {
    return this.positionsSignal();
  }

  /** Retorna los datos de proximidad */
  get proximidad(): ProximidadResultado | null {
    return this.proximidadSignal();
  }

  /**
   * EVENTO: Ruta seleccionada del dropdown
   * 
   * Propósito:
   * Actualizar el mapa para mostrar la ruta seleccionada ANTES de iniciar el recorrido.
   * Esto permite al conductor visualizar el camino que va a seguir.
   * 
   * Flujo:
   * 1. Buscar la ruta completa en el array de rutas
   * 2. Asignar color (desde BD o generar aleatorio)
   * 3. Actualizar signals para re-renderizar el mapa
   * 
   * Mejora de UX:
   * El conductor puede ver la ruta dibujada en el mapa antes de iniciar,
   * permitiéndole confirmar que seleccionó la correcta.
   * 
   * @param routeId - ID de la ruta seleccionada
   */
  onRouteSelected(routeId: string): void {
    if (!routeId) {
      this.selectedRoute.set(null);
      this.selectedRouteColor.set('#1d6f43');
      return;
    }

    const ruta = this.routesSignal().find(r => r.id === routeId);
    if (ruta) {
      this.selectedRoute.set(ruta);
      // Generar color si no tiene uno asignado
      const color = ruta.color_hex || generateRandomColor();
      this.selectedRouteColor.set(color);
    }
  }

  /**
   * INICIAR RECORRIDO
   * 
   * Propósito:
   * Comenzar un nuevo recorrido en la ruta seleccionada
   * 
   * Flujo:
   * 1. Validar sesión del conductor
   * 2. Enviar petición POST al backend
   * 3. Activar tracking GPS
   * 4. Actualizar UI
   * 
   * Metodología:
   * - async/await para código asíncrono legible
   * - firstValueFrom(): convierte Observable a Promise
   * - Manejo de errores con try-catch
   * - Toast notifications para feedback al usuario
   * 
   * Nota: La ruta ya fue seleccionada en onRouteSelected()
   * 
   * @param routeId - ID de la ruta seleccionada
   */
  async iniciarRecorrido(routeId: string): Promise<void> {
    const session = this.authService.getSession();
    if (!session) {
      await this.presentToast('Sesión no disponible, vuelve a iniciar sesión.', 'danger');
      return;
    }

    if (!routeId) {
      await this.presentToast('Por favor selecciona una ruta', 'danger');
      return;
    }

    try {
      const recorrido = await firstValueFrom(
        this.recorridosService.iniciar({
          ruta_id: routeId,
          vehiculo_id: session.vehiculoId,
          perfil_id: '449c1a48-cbb1-4376-8fe1-140c36b894bf'
        })
      );

      // El backend NO devuelve las relaciones, necesitamos agregarlas manualmente
      // La ruta ya la tenemos en selectedRoute()
      const recorridoConRelaciones: Recorrido = {
        ...recorrido,
        ruta: this.selectedRoute() ? {
          id: this.selectedRoute()!.id,
          nombre_ruta: this.selectedRoute()!.nombre_ruta,
          shape: this.selectedRoute()!.shape,
          color_hex: this.selectedRoute()!.color_hex
        } : undefined,
        // Obtenemos el vehículo de la sesión
        vehiculo: {
          id: session.vehiculoId,
          placa: session.placa,
          marca: undefined,
          modelo: undefined
        }
      };

      this.activeRecorrido.set(recorridoConRelaciones);
      console.log('🚗 Recorrido con relaciones:', recorridoConRelaciones);
      console.log('🗺️ Ruta shape:', recorridoConRelaciones.ruta?.shape);
      this.positionsSignal.set([]);
      await this.geolocationService.startTracking({ enableHighAccuracy: true, minDistance: 5 });
      this.isTracking.set(true);
      // Suscribirse a posiciones GPS (actualiza la señal)
      if (this.trackingSubscription) {
        this.trackingSubscription.unsubscribe();
      }
      this.trackingSubscription = this.geolocationService
        .getPositionUpdates()
        .subscribe((position: Position | null) => {
          if (!position) return;
          if (!this.simularRecorrido()) {
            const coords: LatLngLiteral = {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            };
            this.mapCenter.set(coords);
            this.appendPosition(coords);
          }
        });
      // Enviar posición cada 5 segundos (solo si NO es simulación)
      if (this.trackingInterval) {
        clearInterval(this.trackingInterval);
      }
      if (!this.simularRecorrido()) {
        this.trackingInterval = setInterval(() => {
          const positions = this.positionsSignal();
          if (positions.length > 0) {
            this.enviarPosicion(positions[positions.length - 1]);
          }
        }, 5000);
      } else {
        this.iniciarSimulacionRecorrido();
      }
      await this.presentToast('Recorrido iniciado', 'success');
    } catch (error) {
      await this.presentToast('No se pudo iniciar el recorrido', 'danger');
      console.error(error);
    }
  }

  /**
   * FINALIZAR RECORRIDO
   * 
   * Propósito:
   * Terminar el recorrido actual y guardar los datos en el backend
   * 
   * Flujo:
   * 1. Validar que hay un recorrido activo
   * 2. Enviar petición POST al backend
   * 3. Detener tracking GPS
   * 4. Limpiar estado y UI
   * 
   * Metodología:
   * - async/await para control de flujo
   * - Actualización múltiple de signals en secuencia
   * - Manejo de errores con feedback visual
   * 
   * Backend:
   * Laravel guarda automáticamente la distancia total, duración y todas las posiciones
   */
  async finalizarRecorrido(): Promise<void> {
    const activo = this.activeRecorrido();
    if (!activo) {
      return;
    }

    try {
      await firstValueFrom(this.recorridosService.finalizar(activo.id));
      await this.geolocationService.stopTracking();
      this.isTracking.set(false);
      if (this.trackingSubscription) {
        this.trackingSubscription.unsubscribe();
        this.trackingSubscription = null;
      }
      if (this.trackingInterval) {
        clearInterval(this.trackingInterval);
        this.trackingInterval = null;
      }
      if (this.simulacionInterval) {
        clearInterval(this.simulacionInterval);
        this.simulacionInterval = null;
      }
      this.activeRecorrido.set(null);
      this.selectedRoute.set(null);
      this.selectedRouteColor.set('#1d6f43');
      await this.presentToast('Recorrido finalizado', 'medium');
    } catch (error) {
      await this.presentToast('No se pudo finalizar el recorrido', 'danger');
      console.error(error);
    }
  }

  /**
   * Agrega una nueva posición al array de trayectoria
   * 
   * Propósito:
   * Mantener un historial de todas las posiciones GPS para dibujar la ruta en el mapa
   * 
   * Metodología:
   * - Inmutabilidad: crea nuevo array en lugar de mutar el existente
   * - Spread operator (...) para clonar array
   * - Signal se actualiza triggereando re-render automático
   * 
   * @param position - Nueva coordenada GPS
   */
  private appendPosition(position: LatLngLiteral): void {
    const updated = [...this.positionsSignal(), position];
    this.positionsSignal.set(updated);
  }

  /**
   * Envía la posición GPS actual al backend
   * 
   * Propósito:
   * Registrar cada punto GPS del recorrido en la base de datos para:
   * - Análisis posterior de rutas
   * - Cálculo de distancia recorrida
   * - Mostrar posición en tiempo real a ciudadanos
   * 
   * Metodología:
   * - Se ejecuta automáticamente cada vez que el GPS reporta nueva posición
   * - takeUntil() cancela peticiones anteriores si el componente se destruye
   * - No bloquea la UI (fire-and-forget pattern)
   * 
   * @param position - Coordenadas GPS a registrar
   */
  private enviarPosicion(position: LatLngLiteral): void {
    const activo = this.activeRecorrido();
    const session = this.authService.getSession();
    
    console.log('📍 enviarPosicion:', { 
      position, 
      tieneRecorrido: !!activo, 
      tieneSesion: !!session,
      recorridoId: activo?.id 
    });
    
    if (!activo || !session) {
      console.warn('❌ No se envió posición - Recorrido:', !!activo, 'Sesión:', !!session);
      return;
    }

    this.recorridosService
      .registrarPosicion(activo.id, {
        lat: position.lat,
        lon: position.lng,
        perfil_id: '449c1a48-cbb1-4376-8fe1-140c36b894bf'
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          console.log('✅ Posición registrada:', position);
          this.actualizarProximidad(position);
        },
        error: (error: unknown) => {
          console.error('Error registrando posición', error);
        }
      });
  }

  /**
   * Actualiza el cálculo de proximidad a puntos de interés
   * 
   * Propósito:
   * Calcular qué tan cerca está el camión de destinos importantes
   * y mostrar estimación de tiempo de llegada (ETA)
   * 
   * Metodología:
   * - Algoritmo de distancia euclidiana entre dos coordenadas GPS
   * - Asume velocidad promedio para calcular ETA
   * - Clasifica proximidad: CERCA (<500m) o EN_RUTA (>500m)
   * 
   * @param position - Posición GPS actual del vehículo
   */
  private actualizarProximidad(position: LatLngLiteral): void {
    const trayecto = this.positionsSignal();
    if (trayecto.length < 2) {
      return;
    }
    const penultima = trayecto[trayecto.length - 2];
    const distancia = distanceInMeters([penultima.lng, penultima.lat], [position.lng, position.lat]);
    const direccion: ProximidadResultado['direccion'] = distancia >= 0 ? 'ACERCANDOSE' : 'SIN_DATOS';

    this.proximidadSignal.set({
      estado: distancia < 500 ? 'CERCA' : 'EN_RUTA',
      distancia,
      eta: Math.max(Math.round(distancia / 200), 1),
      direccion
    });
  }

  /**
   * Carga las rutas disponibles desde el backend
   * 
   * Propósito:
   * Obtener la lista de rutas que puede seleccionar el conductor
   * 
   * Metodología:
   * - Valida sesión antes de hacer petición
   * - Observable pattern con subscribe
   * - Actualiza signal que trigger re-render del dropdown
   * 
   * Backend:
   * Laravel devuelve rutas con shape (GeoJSON) y color_hex
   */
  private loadRoutes(): void {
    const session = this.authService.getSession();
    if (!session) {
      return;
    }
    this.loadingRoutes.set(true);
    this.rutasService
      .list()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (routes: Ruta[]) => {
          this.routesSignal.set(routes);
          this.loadingRoutes.set(false);
        },
        error: (error: unknown) => {
          console.error('Error cargando rutas', error);
          this.loadingRoutes.set(false);
        }
      });
  }

  /**
   * Muestra un mensaje toast al usuario
   * 
   * Propósito:
   * Proporcionar feedback visual inmediato de acciones (éxito, error, info)
   * 
   * Metodología:
   * - Ionic ToastController para UI nativa
   * - Colores semánticos: success (verde), danger (rojo), medium (gris)
   * - async/await para control de presentación
   * 
   * @param message - Texto a mostrar
   * @param color - Color del toast según el contexto
   */
  private async presentToast(message: string, color: 'success' | 'danger' | 'medium'): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 2500,
      color
    });
    await toast.present();
  }

  /**
   * Cierra la sesión del conductor y regresa a la pantalla de inicio
   * 
   * Propósito:
   * Permitir al conductor salir de la aplicación de forma segura
   * 
   * Metodología:
   * - Llama al servicio de autenticación
   * - Limpia datos del almacenamiento local (Capacitor Preferences)
   * - Navega a la ruta raíz donde está el selector de tipo de usuario
   * 
   * Seguridad:
   * AuthGuard previene acceso al dashboard sin sesión válida
   */
  async cerrarSesion(): Promise<void> {
    this.authService.logout().subscribe({
      next: () => {
        this.router.navigate(['/']);
      },
      error: (error: unknown) => {
        console.error('Error al cerrar sesión', error);
      }
    });
  }

  private iniciarSimulacionRecorrido(): void {
    const recorrido = this.activeRecorrido();
    console.log('🎬 Iniciando simulación de recorrido:', recorrido);
    
    if (!recorrido || !recorrido.ruta?.shape) {
      console.warn('❌ No hay recorrido activo o shape no está disponible');
      return;
    }
    
    let shape;
    try {
      shape = JSON.parse(recorrido.ruta.shape);
    } catch {
      console.error('❌ Error parseando shape JSON');
      return;
    }
    
    let puntos: LatLngLiteral[] = [];
    if (shape.type === 'LineString') {
      puntos = shape.coordinates.map((coord: number[]) => ({ lat: coord[1], lng: coord[0] }));
    } else if (Array.isArray(shape)) {
      puntos = shape.map((coord: number[]) => ({ lat: coord[1], lng: coord[0] }));
    }
    
    console.log('🗺️ Puntos de ruta para simulación:', puntos.length, puntos);
    
    if (!puntos.length) {
      console.warn('❌ No hay puntos en la ruta');
      return;
    }
    
    // Reiniciar simulación desde el primer punto
    if (this.simulacionInterval) {
      clearInterval(this.simulacionInterval);
      this.simulacionInterval = null;
    }
    
    let idx = 0;
    this.positionsSignal.set([]); // Limpiar posiciones previas
    
    this.simulacionInterval = setInterval(() => {
      if (!this.simularRecorrido()) {
        clearInterval(this.simulacionInterval);
        this.simulacionInterval = null;
        return;
      }
      if (idx < puntos.length) {
        console.log(`🚗 Simulación paso ${idx + 1}/${puntos.length}:`, puntos[idx]);
        this.mapCenter.set(puntos[idx]);
        this.appendPosition(puntos[idx]);
        this.enviarPosicion(puntos[idx]);
        idx++;
      } else {
        console.log('✅ Simulación completada');
        clearInterval(this.simulacionInterval);
        this.simulacionInterval = null;
      }
    }, 5000);
  }
}
