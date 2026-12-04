# 📄 Cómo Habilitar la Generación de PDFs en Schopy

> El módulo `expo-print` (necesario para generar PDFs reales) **no funciona con Expo Go**.
> Requiere un **Development Build** con el código nativo compilado.
> Este documento explica cómo habilitarlo.

---

## ¿Qué necesitas hacer una sola vez?

Cambiar de **Expo Go** → **Development Build**.  
Tu app seguirá funcionando exactamente igual, pero con soporte completo para módulos nativos como `expo-print` y `expo-sharing`.

---

## Opción A: Build en la Nube con EAS ⭐ Recomendada

> No necesitas Android Studio. Todo se compila en los servidores de Expo.

### Paso 1 — Instalar EAS CLI

```bash
npm install -g eas-cli
```

### Paso 2 — Iniciar sesión en tu cuenta Expo

```bash
eas login
```

> Si no tienes cuenta, créala gratis en [https://expo.dev](https://expo.dev)

### Paso 3 — Configurar el proyecto (solo la primera vez)

```bash
eas build:configure
```

Selecciona **Android** cuando te pregunte la plataforma.

### Paso 4 — Compilar el Development Build

```bash
eas build --profile development --platform android
```

Esto tarda aproximadamente **10–20 minutos** la primera vez.  
Al terminar, Expo te enviará un **link de descarga** del `.apk`.

### Paso 5 — Instalar en tu celular

1. Descarga el `.apk` desde el link que te da EAS.
2. Instálalo en tu Android (permite instalar de fuentes desconocidas si te lo pide).
3. Abre la app → escanea el QR de `npx expo start`.

### Paso 6 — Reactivar expo-print en el código

Después de tener el Development Build instalado, vuelve a usar `expo-print` en `InvoiceModal.js` y `ReceiptModal.js`:

```js
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const handleShare = async () => {
  const { uri } = await Print.printToFileAsync({ html: htmlContent });
  await Sharing.shareAsync(uri, {
    UTI: '.pdf',
    mimeType: 'application/pdf',
    dialogTitle: 'Compartir como PDF',
  });
};
```

---

## Opción B: Build Local (requiere Android Studio)

> Solo si ya tienes Android Studio instalado con el SDK de Android configurado.

### Paso 1 — Generar archivos nativos

```bash
npx expo prebuild
```

### Paso 2 — Conectar tu celular por USB

Activa **Depuración USB** en tu Android:
`Ajustes → Acerca del teléfono → Número de compilación (tocar 7 veces) → Opciones de desarrollador → Depuración USB`

### Paso 3 — Compilar e instalar

```bash
npx expo run:android
```

Esto compila el proyecto y lo instala directamente en tu celular conectado.

---

## Estado actual del código

Mientras no tengas el Development Build, el botón de compartir usa la API de texto de React Native (funciona en Expo Go):

```js
// Versión actual (Expo Go compatible)
await Share.share({ message: resumenTexto });

// Versión con PDF real (requiere Development Build)
const { uri } = await Print.printToFileAsync({ html: htmlContent });
await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
```

---

## Comparación rápida

| | EAS Cloud | Local (Android Studio) |
|---|---|---|
| Android Studio necesario | ❌ No | ✅ Sí |
| Costo | Gratis (30 builds/mes) | Gratis |
| Tiempo de compilación | ~15 min | ~5 min |
| Dificultad | ⭐ Fácil | ⭐⭐ Media |
| Recomendado para | Todos | Desarrolladores con entorno configurado |

---

## Recursos

- [Expo EAS Build Docs](https://docs.expo.dev/build/introduction/)
- [expo-print](https://docs.expo.dev/versions/latest/sdk/print/)
- [expo-sharing](https://docs.expo.dev/versions/latest/sdk/sharing/)
- [Development Builds](https://docs.expo.dev/develop/development-builds/introduction/)
