# Frontend Ionic (Angular + Capacitor)

Aplicación híbrida que atiende a conductores y ciudadanos para el seguimiento de camiones recolectores en Buenaventura.

## Requerimientos

- Node.js 18+
- Ionic CLI 7+
- Capacitor 6+

## Instalación

```bash
npm install -g @ionic/cli
npm install
```

Configura las variables de entorno copiando el archivo de ejemplo:

```bash
cp src/environments/environment.example.ts src/environments/environment.ts
```

Edita `environment.ts` con tu `backendBaseUrl` y `perfilId` correspondiente.

## Ejecución

```bash
ionic serve
```

Para probar en dispositivo:

```bash
ionic capacitor build android
ionic capacitor run android
```

## Testing

```bash
npm run test
npm run lint
```

## Estructura principal

- `src/app/core` – servicios, guardias, interceptores y modelos de dominio.
- `src/app/pages` – módulos con lazy loading para login, dashboard, rutas, recorridos e historial.
- `src/app/shared` – componentes reutilizables (mapa, tracker, selectores).
- `src/environments` – configuración por ambiente.
