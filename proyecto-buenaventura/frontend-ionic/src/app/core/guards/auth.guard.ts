/**
 * GUARD DE AUTENTICACIÓN
 * ======================
 * 
 * Propósito Educativo:
 * Un guard es un servicio especial de Angular que controla el acceso a rutas.
 * Es como un "guardia de seguridad" que verifica si el usuario puede entrar.
 * 
 * Conceptos Clave:
 * - Separation of Concerns: Lógica de autenticación separada de componentes
 * - Route Protection: Prevenir acceso no autorizado
 * - Redirect Pattern: Redirigir usuarios no autenticados al login
 * 
 * Casos de Uso:
 * - Proteger panel de conductor (solo usuarios autenticados)
 * - Evitar que usuarios no logueados accedan a funciones privadas
 * - Redirigir automáticamente a login si no hay sesión
 * 
 * Patrón de Diseño: Strategy Pattern
 * El guard implementa una estrategia específica de validación que puede
 * ser reutilizada en múltiples rutas.
 * 
 * @Injectable - Marca como servicio inyectable
 * providedIn: 'root' - Singleton global
 */

import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard {
  // === INYECCIÓN DE DEPENDENCIAS ===
  /** Servicio de autenticación para verificar sesión actual */
  private readonly authService = inject(AuthService);
  
  /** Router de Angular para navegación programática */
  private readonly router = inject(Router);

  /**
   * Verifica si el usuario puede activar (acceder a) una ruta protegida
   * 
   * Flujo de Ejecución:
   * 1. Angular Router intenta navegar a ruta protegida
   * 2. Llama a canActivate() ANTES de cargar el componente
   * 3. Si retorna true → permite acceso
   * 4. Si retorna UrlTree → redirige a otra ruta (ej: login)
   * 5. Si retorna false → bloquea acceso (raro, mejor usar UrlTree)
   * 
   * Ejemplo de Uso en app.routes.ts:
   * {
   *   path: 'dashboard',
   *   component: DashboardPage,
   *   canActivate: [authGuardFn]  ← Este guard se ejecuta aquí
   * }
   * 
   * @returns true si tiene sesión, UrlTree de redirección si no
   */
  canActivate(): boolean | UrlTree {
    // Obtener sesión actual del servicio de autenticación
    const session = this.authService.getSession();
    
    if (session) {
      // Usuario autenticado → permitir acceso
      return true;
    }
    
    // Usuario NO autenticado → redirigir a login
    // parseUrl() crea un UrlTree que Angular Router usa para navegar
    return this.router.parseUrl('/login');
  }
}

/**
 * Función Guard exportada para usar directamente en rutas
 * 
 * Propósito:
 * Angular 15+ permite usar funciones en lugar de clases para guards.
 * Esta es una función wrapper que usa la clase AuthGuard internamente.
 * 
 * Ventaja de función vs clase:
 * - Más concisa para guards simples
 * - Mejor tree-shaking (código más pequeño)
 * - Menos boilerplate
 * 
 * Uso en app.routes.ts:
 * { path: 'dashboard', canActivate: [authGuardFn], ... }
 * 
 * Nota Educativa:
 * CanActivateFn es un tipo de TypeScript que representa una función
 * que retorna boolean, UrlTree, Observable o Promise de estos tipos.
 */
export const authGuardFn: CanActivateFn = () => inject(AuthGuard).canActivate();

