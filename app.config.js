// Dynamic Expo configuration — keeps API keys & OAuth client IDs out of app.json.
module.exports = ({ config }) => ({
  ...config,
  ios: {
    ...(config.ios || {}),
    infoPlist: {
      ...(config.ios?.infoPlist || {}),
      // Enforce HTTPS only via iOS App Transport Security
      NSAppTransportSecurity: {
        NSAllowsArbitraryLoads: false,
      },
      // Minimización de datos: solo ubicación en primer plano cuando la app está abierta
      NSLocationWhenInUseUsageDescription:
        'Schopy usa tu ubicación únicamente mientras eliges el punto de entrega de tu pedido.',
    },
  },
  android: {
    ...(config.android || {}),
    config: {
      ...(config.android?.config || {}),
      googleMaps: {
        ...(config.android?.config?.googleMaps || {}),
        apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '',
      },
    },
  },
  extra: {
    ...(config.extra || {}),
    googleAndroidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || '',
    googleIosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '',
    googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '',
    googleExpoClientId: process.env.EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID || '',
    functionsBaseUrl:
      process.env.EXPO_PUBLIC_FUNCTIONS_BASE_URL ||
      'https://us-central1-schopy.cloudfunctions.net',
  },
});

