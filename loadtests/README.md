# Kit de Pruebas Locales con 0 Consumo en Firebase

Este directorio permite probar comportamiento bajo concurrencia, reglas de seguridad y latencia de Schopy **sin consumir lecturas, escrituras ni cuota de Firebase en la nube**.

## 1. Estrés en memoria (sin red ni Docker)

Ejecuta miles de operaciones concurrentes sobre precios/DGII (WASM), stock acumulado, postventa, búsqueda en catálogo de 2,500 ítems, reseñas, privacidad y limitador de peticiones:

```powershell
npm run test:stress
```

## 2. Firebase Local Emulator Suite (0 consumo en la nube)

Levanta en `127.0.0.1` las réplicas locales de **Auth (`9099`), Firestore (`8080`), Storage (`9199`), Cloud Functions (`5001`)** y la **UI (`4000`)** usando tus reglas reales (`firestore.rules` y `storage.rules`):

```powershell
npm run emulators:start
```

### Conectar Expo / React Native en modo desarrollo al emulador local

Agrega temporalmente estas variables antes de iniciar Expo (nunca en builds de producción):

```powershell
$env:EXPO_PUBLIC_USE_FIREBASE_EMULATORS = 'true'
$env:EXPO_PUBLIC_FUNCTIONS_BASE_URL = 'http://127.0.0.1:5001/schopy/us-central1'
npx expo start
```

> En Emulador Android, la app traduce automáticamente `127.0.0.1` a `10.0.2.2` para Auth/Firestore/Storage; si usas Functions desde Emulador Android, define `EXPO_PUBLIC_FUNCTIONS_BASE_URL=http://10.0.2.2:5001/schopy/us-central1`.

## 3. Pruebas de carga con Docker + Grafana k6

Con los emuladores corriendo en otra terminal (`npm run emulators:start`) y Docker abierto:

```powershell
# Smoke test rápido (5 usuarios virtuales, 15s)
npm run loadtest:smoke

# Carga sostenida (30 usuarios virtuales, 45s)
npm run loadtest:load

# Pico de tráfico repentino (rampa hasta 100 usuarios virtuales)
npm run loadtest:spike
```

Los scripts verifican que:
- `server_5xx_errors` sea exactamente **`0`** (ningún colapso ni excepción no controlada).
- `p(95)` de respuesta sea `< 1500 ms`.
- Las ráfagas que excedan el tope devuelvan `429` (`rate_limited_429`) y las llamadas privadas sin sesión devuelvan `401`/`403` (`auth_blocked_401`).

