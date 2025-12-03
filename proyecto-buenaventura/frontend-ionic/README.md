# Sistema de Rastreo de Recolección de Basura - Buenaventura# Frontend Ionic (Angular + Capacitor)



## 📚 Documentación para Estudiantes de Ingeniería de SistemasAplicación híbrida que atiende a conductores y ciudadanos para el seguimiento de camiones recolectores en Buenaventura.



Este documento explica cómo fue creada esta aplicación móvil, las tecnologías utilizadas, los patrones de diseño implementados y los conceptos fundamentales que deben conocer como futuros ingenieros de software.## Requerimientos



---- Node.js 18+

- Ionic CLI 7+

## 📖 Índice- Capacitor 6+



1. [Visión General del Proyecto](#visión-general-del-proyecto)## Instalación

2. [Arquitectura de la Aplicación](#arquitectura-de-la-aplicación)

3. [Stack Tecnológico](#stack-tecnológico)```bash

4. [Estructura del Proyecto](#estructura-del-proyecto)npm install -g @ionic/cli

5. [Conceptos Fundamentales](#conceptos-fundamentales)npm install

6. [Flujo de Datos](#flujo-de-datos)```

7. [Patrones de Diseño](#patrones-de-diseño)

8. [Guía de Instalación](#guía-de-instalación)Configura las variables de entorno copiando el archivo de ejemplo:

9. [Ejecución del Proyecto](#ejecución-del-proyecto)

```bash

---cp src/environments/environment.example.ts src/environments/environment.ts

```

## 🎯 Visión General del Proyecto

Edita `environment.ts` con tu `backendBaseUrl` y `perfilId` correspondiente.

### Problema a Resolver

## Ejecución

Los ciudadanos de Buenaventura no saben cuándo pasarán los camiones recolectores de basura por su sector, lo que genera:

- Acumulación de desechos en las calles```bash

- Pérdida de tiempo esperando al camiónionic serve

- Mala experiencia de usuario con el servicio público```



### Solución PropuestaPara probar en dispositivo:



Una aplicación móvil que permite:```bash

- **A los ciudadanos**: Ver en tiempo real dónde están los camiones recolectores más cercanosionic capacitor build android

- **A los conductores**: Registrar su ruta activa y enviar su posición GPS cada 10 segundosionic capacitor run android

```

---

## Testing

## 🏗️ Arquitectura de la Aplicación

```bash

### Arquitectura Cliente-Servidornpm run test

npm run lint

``````

┌─────────────────┐         HTTPS/REST API        ┌─────────────────┐

│                 │  ←────────────────────────→   │                 │## Estructura principal

│  App Móvil      │         JSON Data             │  Servidor       │

│  (Frontend)     │                               │  Laravel        │- `src/app/core` – servicios, guardias, interceptores y modelos de dominio.

│  Angular/Ionic  │                               │  (Backend)      │- `src/app/pages` – módulos con lazy loading para login, dashboard, rutas, recorridos e historial.

│                 │                               │                 │- `src/app/shared` – componentes reutilizables (mapa, tracker, selectores).

└─────────────────┘                               └─────────────────┘- `src/environments` – configuración por ambiente.

       ↓                                                   ↓
  Capacitor                                          PostgreSQL
  (Plugins GPS)                                      PostGIS (Mapas)
```

### Componentes Principales

1. **Frontend (Esta App)**:
   - Framework: Angular 17 (Standalone Components)
   - UI Framework: Ionic 7.8.6
   - Lenguaje: TypeScript
   - Mapas: Leaflet.js
   - Geolocalización: Capacitor Geolocation

2. **Backend** (No incluido en este repo):
   - Framework: Laravel 11
   - Base de Datos: PostgreSQL con PostGIS
   - API: REST con JSON

---

## 🛠️ Stack Tecnológico

### ¿Por qué estas tecnologías?

| Tecnología | Razón de Uso | Alternativas |
|-----------|--------------|--------------|
| **Angular 17** | Framework enterprise-grade, excelente para apps complejas con TypeScript fuerte | React, Vue, Svelte |
| **Ionic 7** | Componentes UI nativos, una base de código para Android e iOS | React Native, Flutter |
| **TypeScript** | Type safety, mejor autocompletado, menos errores en runtime | JavaScript vanilla |
| **Leaflet** | Librería de mapas ligera, open-source, flexible | Google Maps, Mapbox |
| **RxJS** | Manejo de operaciones asíncronas y eventos complejos | Promises, async/await simple |
| **Capacitor** | Acceso a APIs nativas del teléfono (GPS, cámara, etc.) | Cordova |

---

## 📁 Estructura del Proyecto

```
frontend-ionic/
├── src/
│   ├── app/
│   │   ├── core/                    # Lógica de negocio central
│   │   │   ├── guards/              # Protección de rutas
│   │   │   ├── interceptors/        # Interceptores HTTP
│   │   │   ├── models/              # Interfaces TypeScript
│   │   │   └── services/            # Servicios para comunicación con backend
│   │   │
│   │   ├── pages/                   # Páginas de la aplicación
│   │   │   ├── home/                # Pantalla inicial
│   │   │   ├── login/               # Login de conductores
│   │   │   ├── dashboard/           # Panel del conductor
│   │   │   └── mapa-publico/        # Mapa para ciudadanos
│   │   │
│   │   ├── shared/                  # Componentes reutilizables
│   │   │   ├── components/
│   │   │   │   └── map/             # Componente de mapa
│   │   │   └── utils/               # Funciones utilitarias
│   │   │
│   │   └── app.routes.ts            # Configuración de rutas
│   │
│   ├── environments/                # Variables de entorno
│   └── main.ts                      # Punto de entrada
│
├── capacitor.config.ts              # Configuración de Capacitor
├── package.json                     # Dependencias del proyecto
└── tsconfig.json                    # Configuración de TypeScript
```

### Organización de Carpetas (Patrón Feature-Based)

- **`core/`**: Todo lo fundamental que la app necesita (servicios, guards, modelos)
- **`pages/`**: Cada página es un componente independiente (lazy loading)
- **`shared/`**: Componentes y utilidades usadas en múltiples lugares

---

## 💡 Conceptos Fundamentales

### 1. Single Page Application (SPA)

La app no recarga la página completa al navegar. Angular cambia solo el contenido dinámicamente.

**Ventaja**: Experiencia fluida, similar a una app nativa.

```typescript
// En app.routes.ts - configuración de rutas
export const routes: Routes = [
  { path: '', component: HomePage },
  { path: 'dashboard', component: DashboardPage, canActivate: [authGuard] }
];
```

### 2. Componentes Standalone (Angular 17+)

Los componentes ya no necesitan módulos (NgModule). Se declaran independientemente.

```typescript
@Component({
  selector: 'app-map',
  standalone: true,  // ← Componente standalone
  imports: [CommonModule],  // ← Importa directamente sus dependencias
  template: `<div>Mi mapa</div>`
})
export class MapComponent { }
```

**Ventaja**: Menos boilerplate, mejor tree-shaking (código más pequeño).

### 3. Angular Signals (Reactive State Management)

Nueva forma de manejar estado reactivo (Angular 16+). Reemplaza parcialmente RxJS para estado local.

```typescript
// Signal: valor reactivo que notifica cambios automáticamente
readonly loading = signal(false);

// Actualizar valor
this.loading.set(true);

// Leer valor
if (this.loading()) {
  console.log('Está cargando...');
}
```

**Ventaja sobre variables normales**: El template se actualiza automáticamente cuando cambia el valor.

### 4. Dependency Injection (DI)

Angular provee automáticamente los servicios que necesitas.

```typescript
// Forma moderna con inject()
private readonly apiService = inject(ApiService);

// Forma clásica con constructor
constructor(private apiService: ApiService) { }
```

**Ventaja**: Facilita testing (puedes inyectar mocks), mejor separación de responsabilidades.

### 5. Observables (RxJS)

Streams de datos asíncronos. Piensa en ellos como "promesas con esteroides".

```typescript
// Observable: puede emitir múltiples valores en el tiempo
this.recorridosService.listPublic().subscribe({
  next: (data) => console.log('Datos recibidos:', data),
  error: (err) => console.error('Error:', err),
  complete: () => console.log('Completado')
});
```

**Operadores RxJS más usados**:
- `map`: Transforma los datos
- `filter`: Filtra valores
- `switchMap`: Cancela petición anterior y hace una nueva
- `forkJoin`: Espera múltiples observables en paralelo
- `catchError`: Maneja errores sin romper el flujo

### 6. TypeScript Interfaces

Contratos de datos que definen la forma de los objetos.

```typescript
export interface Recorrido {
  id: string;
  ruta_id: string;
  vehiculo_id: string;
  estado?: string;
  ts_inicio: string;
  finalizado_at?: string;
}
```

**Ventaja**: El editor te avisa si intentas acceder a propiedades que no existen.

### 7. Geolocalización (Capacitor)

Acceso al GPS del dispositivo.

```typescript
const position = await Geolocation.getCurrentPosition({ 
  enableHighAccuracy: true 
});
console.log(position.coords.latitude, position.coords.longitude);
```

**Permisos**: En Android/iOS debes pedir permiso al usuario la primera vez.

---

## 🔄 Flujo de Datos

### Flujo Ciudadano (Mapa Público)

```
1. Usuario abre app
   ↓
2. Presiona "Soy Ciudadano"
   ↓
3. App solicita permiso GPS → Capacitor.Geolocation
   ↓
4. Carga página MapaPublico
   ↓
5. Obtiene posición del usuario
   ↓
6. Llama API: GET /api/misrecorridos (recorridos activos)
   ↓
7. Para cada recorrido:
   - Llama API: GET /api/vehiculos/{id} (datos del camión)
   - Llama API: GET /api/recorridos/{id}/posiciones (última posición GPS)
   ↓
8. Calcula distancia usuario ↔ camión (Turf.js)
   ↓
9. Ordena camiones por distancia (más cercano primero)
   ↓
10. Renderiza mapa con marcadores:
    - 📍 Usuario
    - 🚛 Camiones
    ↓
11. Inicia polling cada 10 segundos (actualización automática)
```

### Flujo Conductor (Dashboard)

```
1. Usuario abre app
   ↓
2. Presiona "Soy Conductor"
   ↓
3. Login con placa → POST /api/auth/login
   ↓
4. Recibe token JWT → guardado en localStorage
   ↓
5. Carga Dashboard
   ↓
6. Obtiene lista de rutas → GET /api/rutas
   ↓
7. Conductor selecciona su ruta del dropdown
   ↓
8. Presiona "Iniciar Recorrido"
   ↓
9. POST /api/recorridos/iniciar {ruta_id, vehiculo_id}
   ↓
10. Cada 10 segundos:
    - Obtiene posición GPS actual
    - POST /api/recorridos/{id}/posiciones {lat, lon}
    ↓
11. Mapa muestra:
    - Ruta asignada (polyline con color)
    - Posición actual del conductor
    ↓
12. Presiona "Finalizar Recorrido"
    ↓
13. POST /api/recorridos/{id}/finalizar
    ↓
14. Vuelve al estado inicial (puede iniciar otra ruta)
```

---

## 🎨 Patrones de Diseño

### 1. Service Pattern (Singleton)

Todos los servicios son singleton (una sola instancia compartida en toda la app).

```typescript
@Injectable({ providedIn: 'root' })  // ← Singleton global
export class RecorridosService {
  // ...
}
```

**Uso**: Compartir estado y lógica entre componentes.

### 2. Observer Pattern (RxJS)

Los observables implementan el patrón Observer: cuando los datos cambian, todos los suscriptores son notificados.

```typescript
// Emisor
this.recorridosService.listPublic()

// Observador
.subscribe(data => console.log(data));
```

### 3. Repository Pattern

Los servicios actúan como repositorios que abstraen el acceso a datos.

```typescript
// Componente no sabe si los datos vienen de HTTP, localStorage o WebSocket
this.recorridosService.listPublic()
```

### 4. Strategy Pattern (Guards)

Los guards implementan diferentes estrategias de protección de rutas.

```typescript
export const authGuard: CanActivateFn = (route, state) => {
  // Estrategia: solo usuarios autenticados
  return inject(AuthService).isAuthenticated();
};
```

### 5. Facade Pattern (ApiService)

El ApiService es una fachada que simplifica las peticiones HTTP.

```typescript
// Sin fachada
this.http.post(BASE_URL + endpoint, body, { headers, params }).pipe(...)

// Con fachada
this.api.request(endpoint, { method: 'POST', body })
```

### 6. Polling Pattern

Consultas periódicas al servidor para obtener datos actualizados.

```typescript
interval(10000)  // Cada 10 segundos
  .pipe(
    switchMap(() => this.recorridosService.listPublic())
  )
  .subscribe(data => this.updateMap(data));
```

**Alternativa moderna**: WebSockets (comunicación bidireccional en tiempo real).

---

## 🚀 Guía de Instalación

### Prerequisitos

```bash
# Node.js (versión 18 o superior)
node --version

# npm (viene con Node.js)
npm --version

# Angular CLI (opcional, pero recomendado)
npm install -g @angular/cli

# Ionic CLI (opcional)
npm install -g @ionic/cli
```

### Instalación del Proyecto

```bash
# 1. Clonar el repositorio (o descargar ZIP)
git clone <url-del-repo>
cd frontend-ionic

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
# Editar src/environments/environment.ts
# Cambiar API_URL por la URL de tu backend
```

### Estructura de Variables de Entorno

```typescript
// src/environments/environment.ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000/api',  // URL de tu backend Laravel
  defaultLocation: {
    lat: 3.8801,    // Buenaventura, Colombia
    lng: -77.0313
  }
};
```

---

## ▶️ Ejecución del Proyecto

### Modo Desarrollo (Navegador)

```bash
# Ejecutar servidor de desarrollo
npm start

# O con Ionic CLI (recomendado)
ionic serve

# Abre automáticamente http://localhost:8100
```

**Ventaja del navegador**: 
- Hot reload (cambios se reflejan instantáneamente)
- DevTools de Chrome para debugging
- No necesitas dispositivo físico

**Limitaciones**:
- GPS no funciona (puedes simular con coordenadas fijas)
- Algunas APIs nativas no están disponibles

### Modo Desarrollo (Dispositivo/Emulador)

```bash
# Android
ionic capacitor run android --livereload --external

# iOS (solo en Mac)
ionic capacitor run ios --livereload --external
```

**Ventajas**:
- GPS real funciona
- Pruebas en el entorno final
- Rendimiento más realista

### Build de Producción

```bash
# Build web
npm run build

# Build para Android
ionic capacitor build android

# Build para iOS
ionic capacitor build ios
```

Los archivos compilados estarán en:
- Web: `www/` (listo para subir a servidor)
- Android: `android/app/build/outputs/apk/`
- iOS: `ios/App/App.xcarchive`

---

## 🧪 Testing

### Pruebas Unitarias (Jasmine + Karma)

```bash
npm test
```

### Pruebas End-to-End

```bash
# Con Cypress (si está configurado)
npm run e2e
```

---

## 📊 Herramientas de Desarrollo

### Angular DevTools

Extensión de Chrome para debugging:
- Ver árbol de componentes
- Inspeccionar signals y propiedades
- Profiling de performance

**Instalar**: [Chrome Web Store - Angular DevTools](https://chrome.google.com/webstore/detail/angular-devtools/ienfalfjdbdpebioblfackkekamfmbnh)

### Ionic DevApp (Deprecated)

**Nota**: Ionic DevApp ya no se mantiene. Usa Live Reload en dispositivo en su lugar.

---

## 🔧 Solución de Problemas Comunes

### Error: "Cannot find module '@capacitor/geolocation'"

```bash
npm install @capacitor/geolocation
npx cap sync
```

### Error: "CORS policy: No 'Access-Control-Allow-Origin' header"

**Causa**: Tu backend no permite peticiones desde `localhost:8100`.

**Solución**: Configurar CORS en Laravel:

```php
// config/cors.php
'allowed_origins' => ['http://localhost:8100'],
```

### GPS no funciona en Android

**Solución**: Agregar permisos en `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
```

### Mapa no se ve

**Causa**: CSS de Leaflet no está cargado.

**Solución**: Verificar que `angular.json` incluya:

```json
"styles": [
  "node_modules/leaflet/dist/leaflet.css",
  "src/global.scss"
]
```

---

## 📚 Recursos para Aprender Más

### Documentación Oficial

- [Angular](https://angular.io/docs)
- [Ionic Framework](https://ionicframework.com/docs)
- [Capacitor](https://capacitorjs.com/docs)
- [RxJS](https://rxjs.dev/)
- [Leaflet](https://leafletjs.com/)

### Tutoriales Recomendados

- **Angular University**: Cursos completos de Angular
- **Academind**: Canal de YouTube con tutoriales de Ionic
- **FreeCodeCamp**: Curso gratuito de TypeScript

### Comunidades

- [Stack Overflow - Angular](https://stackoverflow.com/questions/tagged/angular)
- [Discord de Ionic](https://discord.com/invite/ionic)
- [Reddit r/angular](https://reddit.com/r/angular)

---

## 🤝 Contribuir

Si eres estudiante y quieres contribuir:

1. Haz fork del proyecto
2. Crea una rama: `git checkout -b feature/nueva-funcionalidad`
3. Commit tus cambios: `git commit -m 'Agregar nueva funcionalidad'`
4. Push a la rama: `git push origin feature/nueva-funcionalidad`
5. Abre un Pull Request

---

## 📝 Licencia

Este proyecto es de código abierto con fines educativos.

---

## ✨ Créditos

Proyecto creado como material educativo para estudiantes de Ingeniería de Sistemas.

**Tecnologías principales**:
- Angular 17
- Ionic 7.8.6
- TypeScript 5.2
- Leaflet 1.9
- Capacitor 6.x

---

## 📞 Soporte

Para dudas o problemas:
- Abrir un Issue en GitHub
- Consultar con tu profesor/tutor
- Revisar la documentación oficial de las tecnologías usadas

---

**¡Feliz aprendizaje! 🚀**
