/**
 * SERVICIO DE AUTENTICACIÓN
 * =========================
 * 
 * Propósito Educativo:
 * Este servicio demuestra cómo implementar un sistema de autenticación
 * sin servidor de autenticación tradicional (sin contraseñas).
 * 
 * Conceptos Clave:
 * - BehaviorSubject: Observable que mantiene un valor actual
 * - Capacitor Preferences: Almacenamiento persistente nativo
 * - RxJS Operators: pipe, map, switchMap, tap
 * - Singleton Service: Una sola instancia compartida en toda la app
 * 
 * Flujo de Autenticación:
 * 1. Usuario ingresa placa del camión
 * 2. Sistema busca vehículo en backend
 * 3. Si no existe, lo crea automáticamente
 * 4. Guarda sesión en almacenamiento local del dispositivo
 * 5. Emite evento de autenticación exitosa
 * 
 * @Injectable - Decorador que marca la clase como un servicio inyectable
 * providedIn: 'root' - Singleton global, no necesita declararse en providers
 */

import { Injectable, WritableSignal, inject, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { BehaviorSubject, Observable, from, map, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { VehiculosService } from './vehiculos.service';
import { Vehiculo } from '../models/vehiculo.model';

/**
 * Interface que define la estructura de una sesión autenticada
 * 
 * Propósito:
 * TypeScript nos obliga a definir la forma exacta de los datos,
 * esto previene errores al intentar acceder a propiedades inexistentes.
 */
export interface AuthSession {
  /** ID único del vehículo en la base de datos */
  vehiculoId: string;
  /** ID del perfil/empresa al que pertenece el vehículo */
  perfilId: string;
  /** Placa del vehículo (ej: "ABC-123") */
  placa: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  // === INYECCIÓN DE DEPENDENCIAS ===
  // Angular inyecta automáticamente VehiculosService cuando se crea AuthService
  private readonly vehiculosService = inject(VehiculosService);
  
  // === ESTADO REACTIVO ===
  /**
   * BehaviorSubject: Observable especial que:
   * 1. Mantiene un valor actual (última sesión)
   * 2. Emite ese valor inmediatamente cuando alguien se suscribe
   * 3. Permite actualizar el valor con .next()
   * 
   * Similar a: useState en React, pero con super poderes de RxJS
   */
  private readonly session$ = new BehaviorSubject<AuthSession | null>(null);
  
  /**
   * Signal para el tema de la UI (light/dark)
   * Signals son más ligeros que BehaviorSubject para estado local
   */
  private readonly themeSignal: WritableSignal<'light' | 'dark'> = signal('light');
  
  /** Clave para guardar la sesión en el almacenamiento local del dispositivo */
  private readonly storageKey = 'auth_session';

  // === OBSERVABLES PÚBLICOS ===
  /**
   * Observable que emite true/false indicando si hay sesión activa
   * 
   * Uso típico:
   * this.authService.isAuthenticated$.subscribe(isAuth => {
   *   if (isAuth) console.log('Usuario autenticado');
   * });
   */
  readonly isAuthenticated$ = this.session$.pipe(
    map((session: AuthSession | null) => !!session)  // !! convierte a booleano
  );
  
  /** Observable de cambios en la sesión (login, logout, restore) */
  readonly sessionChanges$ = this.session$.asObservable();
  
  /** Signal de solo lectura para el tema actual */
  readonly theme$ = this.themeSignal.asReadonly();

  /**
   * Autenticación por placa del vehículo
   * 
   * Propósito Educativo:
   * Demuestra validación de entrada, manejo de errores y composición
   * de operaciones asíncronas con RxJS.
   * 
   * Pasos:
   * 1. Validar formato de placa con RegExp
   * 2. Buscar vehículo en backend
   * 3. Si no existe, crear uno nuevo
   * 4. Guardar sesión en almacenamiento persistente
   * 5. Emitir sesión exitosa
   * 
   * @param placa - Placa del vehículo (ej: "ABC123" o "ABC-123")
   * @returns Observable<AuthSession> - Emite la sesión cuando se completa
   * @throws Error si la placa no tiene formato válido
   */
  loginByPlaca(placa: string): Observable<AuthSession> {
    // Sanitización: eliminar espacios y convertir a mayúsculas
    const sanitized = placa.trim().toUpperCase();
    
    // Validación con RegExp: 3 letras + guión opcional + 3 números
    // Ejemplo válido: "ABC-123" o "ABC123"
    if (!/^[A-Z]{3}-?\d{3}$/.test(sanitized)) {
      // throwError() crea un Observable que emite error inmediatamente
      return throwError(() => new Error('La placa ingresada no es válida.'));
    }

    // perfil_id fijo (idealmente vendría de configuración)
    const PERFIL_ID = '449c1a48-cbb1-4376-8fe1-140c36b894bf';

    // Composición de operaciones asíncronas con pipe()
    return this.vehiculosService
      .findByPlaca(sanitized)
      .pipe(
        /**
         * switchMap: Operador de RxJS que:
         * - Recibe el resultado del observable anterior (vehiculo)
         * - Retorna un NUEVO observable (of() o create())
         * - Cancela el observable anterior si llega un nuevo valor
         */
        switchMap((vehiculo: Vehiculo | null) => {
          if (vehiculo) {
            // Vehículo existe, crear sesión directamente
            // of() crea un Observable que emite un valor inmediatamente
            return of({ vehiculoId: vehiculo.id, perfilId: PERFIL_ID, placa: sanitized });
          }
          
          // Vehículo NO existe, crearlo primero
          return this.vehiculosService
            .create({
              placa: sanitized,
              perfil_id: PERFIL_ID,
              marca: undefined,  // Puede actualizarse después
              modelo: undefined,
              activo: true
            })
            .pipe(
              // Transformar vehículo recién creado a sesión
              map((nuevo: Vehiculo) => ({ 
                vehiculoId: nuevo.id, 
                perfilId: PERFIL_ID, 
                placa: sanitized 
              }))
            );
        }),
        
        /**
         * Segundo switchMap: Guardar sesión en almacenamiento persistente
         * from() convierte una Promise en Observable
         */
        switchMap((session: AuthSession) =>
          from(this.persistSession(session)).pipe(
            map(() => session)  // Retornar la sesión original
          )
        )
      );
  }

  /**
   * Restaurar sesión desde almacenamiento local al iniciar la app
   * 
   * Propósito:
   * Evitar que el usuario tenga que hacer login cada vez que abre la app.
   * 
   * Uso típico (en app.component.ts):
   * this.authService.restoreSession().subscribe(restored => {
   *   if (restored) this.router.navigate(['/dashboard']);
   * });
   * 
   * @returns Observable<boolean> - true si se restauró, false si no había sesión
   */
  restoreSession(): Observable<boolean> {
    // from() convierte Promise de Capacitor en Observable de RxJS
    return from(Preferences.get({ key: this.storageKey })).pipe(
      map((stored: { value: string | null }) => {
        if (!stored.value) {
          return false;  // No hay sesión guardada
        }
        
        try {
          // Parsear JSON guardado
          const session = JSON.parse(stored.value) as AuthSession;
          
          // Actualizar BehaviorSubject (esto notifica a todos los suscriptores)
          this.session$.next(session);
          return true;
        } catch (error) {
          console.error('No se pudo restaurar la sesión', error);
          return false;
        }
      })
    );
  }

  /**
   * Cerrar sesión y limpiar datos guardados
   * 
   * Propósito:
   * Limpiar estado de autenticación y almacenamiento persistente.
   * 
   * @returns Observable<void> - Completa cuando se limpia el almacenamiento
   */
  logout(): Observable<void> {
    return from(Preferences.remove({ key: this.storageKey })).pipe(
      // tap() ejecuta efectos secundarios sin modificar el valor emitido
      tap(() => this.session$.next(null))  // Notificar que ya no hay sesión
    );
  }

  /**
   * Obtener sesión actual de forma síncrona
   * 
   * @returns AuthSession | null - Sesión actual o null si no está autenticado
   */
  getSession(): AuthSession | null {
    return this.session$.value;  // .value obtiene el último valor del BehaviorSubject
  }

  /**
   * Cambiar tema de la UI (light/dark)
   * 
   * Nota: Este método podría guardarse también en Preferences
   * para persistir la preferencia del usuario.
   */
  setTheme(theme: 'light' | 'dark'): void {
    this.themeSignal.set(theme);
  }

  /**
   * Método privado para guardar sesión en almacenamiento persistente
   * 
   * Propósito Educativo:
   * Muestra cómo usar Capacitor Preferences (similar a localStorage pero nativo).
   * 
   * @param session - Sesión a persistir
   */
  private async persistSession(session: AuthSession): Promise<void> {
    // Actualizar BehaviorSubject primero (notificar a suscriptores)
    this.session$.next(session);
    
    // Guardar en almacenamiento nativo del dispositivo
    // JSON.stringify convierte objeto a string
    await Preferences.set({ 
      key: this.storageKey, 
      value: JSON.stringify(session) 
    });
  }
}

