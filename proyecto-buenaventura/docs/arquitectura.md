# Arquitectura General

La solución está compuesta por dos capas principales:

- **Frontend híbrido (Ionic + Angular + Capacitor)**: Aplicación responsiva que cubre necesidades de conductores (app privada) y ciudadanos (app pública). Gestiona autenticación por placa, visualización de mapas con Google Maps, seguimiento en tiempo real y notificaciones de proximidad.
- **Backend Laravel**: API interna que complementa la API externa provista (`http://apirecoleccion.gonzaloandreslucio.com/`) con lógica de negocio adicional, autenticación de clientes, almacenamiento local y colas de sincronización.

## Integraciones

```mermaid
graph LR
A[Capacitor Geolocation] -->|Posiciones GPS| B[Ionic App]
B -->|API interna| C[Laravel Backend]
C -->|Proxy & Cache| D[API Externa]
B -->|Google Maps JS SDK| E[Mapa en tiempo real]
C -->|Eventos| F[Canal WebSocket opcional]
```

## Flujo principal: Inicio de recorrido

1. Conductor se autentica por placa en el frontend.
2. El frontend solicita rutas disponibles al backend/externo.
3. Conductor selecciona ruta y presiona **Iniciar recorrido**.
4. Frontend invoca `POST /recorridos/iniciar` en API externa usando `RecorridosService`.
5. Se crea un watcher GPS con Capacitor; cada nueva posición se persiste localmente en IndexedDB y se envía al backend.
6. Si no hay red, las posiciones se encolan; al restaurar conexión se reintenta mediante un worker.
7. El mapa se actualiza en tiempo real, dibujando ruta asignada, trayecto y marcador animado.

## Módulos Clave en Frontend

- `core/services`: encapsula servicios de dominio que interactúan con API externa e interna, geolocalización y almacenamiento.
- `shared/components`: componentes reutilizables como el mapa y tarjetas de información de recorridos.
- `pages`: pantallas con lazy loading, cada una con su módulo angular.
- `state`: (opcional) una implementación ligera basada en señales de Angular para manejar estados reactivos.

## Módulos Clave en Backend

- `Http/Controllers`: orquestación de endpoints internos (ej. autenticación por placa, colas de tracking offline).
- `Services`: clientes HTTP hacia la API externa con manejo de reintentos y cache local.
- `Jobs`: sincronización diferida de posiciones y eventos de proximidad.
