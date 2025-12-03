# Casos de Uso Principales

## CU-01 Conductor inicia recorrido
1. Conductor ingresa placa (p.ej. `ABC-123`).
2. Sistema valida la placa con `GET /vehiculos?perfil_id={uuid}`.
3. Si no existe, se registra vehículo con `POST /vehiculos`.
4. El conductor selecciona una ruta disponible (`GET /rutas`).
5. Al confirmar, el sistema inicia `POST /recorridos/iniciar`.
6. Se inicia vigilancia GPS y cada 10s se envía `POST /recorridos/{id}/posiciones`.
7. Al finalizar, se invoca `POST /recorridos/{id}/finalizar`.
8. Se muestran métricas: duración, distancia, velocidad promedio.

## CU-02 Ciudadano consulta estado del camión
1. Ciudadano abre sección pública y acepta permisos de ubicación.
2. App identifica calles cercanas (`GET /calles`).
3. Recupera recorridos activos (`GET /misrecorridos`).
4. Obtiene últimas posiciones de cada recorrido (`GET /recorridos/{id}/posiciones`).
5. Algoritmo de proximidad calcula distancia y ETA.
6. App muestra estado `CERCA / EN_RUTA / PASO / LEJOS` con mensajes localizados.

## CU-03 Gestión de rutas
1. Admnistrador abre módulo de rutas.
2. Puede listar todas las rutas (`GET /rutas`).
3. Al crear una ruta, dibuja geometría en el mapa y envía `POST /rutas`.
4. Opcionalmente busca calles y las asocia (`calles_ids`).
5. Se permite editar/actualizar rutas (`PUT /rutas/{id}`) o eliminarlas (`DELETE /rutas/{id}`).
6. Las rutas se cachean localmente para modo offline.
