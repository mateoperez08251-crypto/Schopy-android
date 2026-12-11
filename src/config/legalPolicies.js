// Fuente única de verdad legal para App (iOS/Android/Web) y pre-renderizado estático.
// Alineada 1:1 con D:\SchopyWeb\js\legal-policies.js.
// Cumple Ley 358-05 (ProConsumidor RD), Ley 172-13 (Protección de Datos RD), Ley 11-92 y principios GDPR.

export const LEGAL_POLICY_VERSION = '2026-12-v2';
export const LEGAL_LAST_UPDATED = '10 de diciembre de 2026';

export const LEGAL_CONTROLLER = {
  brand: 'Schopy',
  legalName: 'Schopy RD [Razón social pendiente de registro formal]',
  legalEntity: 'Schopy RD [Razón social pendiente de registro formal]',
  rnc: '[RNC pendiente de registro DGII]',
  city: 'La Vega, República Dominicana [Dirección física exacta pendiente de validación legal]',
  location: 'La Vega, República Dominicana [Dirección física exacta pendiente de validación legal]',
  supportEmail: 'soporte@schopy.app',
  privacyEmail: 'privacidad@schopy.app',
  legalEmail: 'legal@schopy.app',
  website: 'https://schopy.app',
  laws: [
    'Ley No. 172-13 sobre Protección de Datos Personales (República Dominicana)',
    'Ley No. 358-05 General de Protección de los Derechos al Consumidor o Usuario',
    'Código Tributario de la República Dominicana (Ley No. 11-92, Art. 50)',
    'Principios internacionales GDPR / privacidad por diseño y por defecto',
  ],
};

export const DATA_CATEGORIES_COLLECTED = [
  {
    category: '1. Identificación y cuenta',
    examples: 'Nombre visible, correo electrónico, foto de perfil opcional, contraseña cifrada (Firebase Auth / scrypt con salt único), estado de verificación de correo y rol.',
    purpose: 'Crear y autenticar tu cuenta, mantener la sesión segura, prevenir suplantación y enviar notificaciones transaccionales.',
    legalBasis: 'Ejecución de contrato de servicio y consentimiento expreso (18+).',
  },
  {
    category: '2. Entregas y facturación',
    examples: 'Nombre de destinatario, teléfono de contacto, dirección exacta, sector, ciudad, provincia y RNC/Cédula opcional solo si solicitas comprobante fiscal.',
    purpose: 'Cotizar envíos dinámicos por zona, coordinar despacho con vendedores y mensajería y emitir facturas válidas en RD$.',
    legalBasis: 'Ejecución del pedido y obligación tributaria aplicable.',
  },
  {
    category: '3. Actividad comercial y soporte',
    examples: 'Carrito de compras, lista de favoritos, historial de pedidos, cupones aplicados, reseñas verificadas, solicitudes de cancelación/devolución y fotos adjuntas en reclamos.',
    purpose: 'Procesar compras verificadas en servidor, calcular tope de stock, gestionar garantías de 30 días y mediar disputas.',
    legalBasis: 'Ejecución contractual y cumplimiento de Ley 358-05 (ProConsumidor).',
  },
  {
    category: '4. Datos técnicos y antifraude',
    examples: 'Dirección IP truncada/hasheada (SHA-256) en logs, User-Agent del dispositivo/navegador, contadores de límite de peticiones, tokens CSRF y App Check.',
    purpose: 'Detectar accesos abusivos, intentos de manipulación de precios, ataques de fuerza bruta y garantizar la estabilidad del servicio.',
    legalBasis: 'Interés legítimo en la seguridad informática y prevención de fraude.',
  },
  {
    category: '5. Ubicación y roles operativos',
    examples: 'Compradores en app móvil: ubicación GPS en primer plano únicamente mientras eliges un punto en el mapa (nunca en segundo plano). Repartidores (SchopyDriver) y vendedores: sujetos a anexo operativo específico.',
    purpose: 'Facilitar la captura precisa de direcciones de entrega cuando el usuario la autoriza explícitamente en el dispositivo.',
    legalBasis: 'Consentimiento explícito del usuario en el permiso del sistema.',
  },
  {
    category: '6. Datos que NO recopilamos ni almacenamos',
    examples: 'Números completos de tarjetas bancarias, códigos CVV, datos biométricos, historial médico, afiliación política/religiosa ni rastreo oculto sin consentimiento.',
    purpose: 'Minimización estricta de riesgos: cuando haya pagos con tarjeta, los datos sensibles circulan únicamente por pasarelas certificadas PCI-DSS.',
    legalBasis: 'Principio de minimización y privacidad por defecto (Ley 172-13).',
  },
];

export const DATA_RETENTION_SCHEDULE = [
  {
    category: 'Tokens de recuperación de contraseña (password_resets)',
    period: '15 minutos',
    purpose: 'Uso único; purga automática en base de datos mediante limpieza programada.',
    action: 'Uso único; purga automática en base de datos mediante limpieza programada.',
  },
  {
    category: 'Registros de límite de peticiones (rate_limits)',
    period: '24 horas',
    purpose: 'Prevención contra fuerza bruta y abuso; purga automática diaria.',
    action: 'Prevención contra fuerza bruta y abuso; purga automática diaria.',
  },
  {
    category: 'Cookie de sesión web (__Host-session)',
    period: '5 días (o al cerrar sesión)',
    purpose: 'Autenticación segura HttpOnly; se revoca al cerrar sesión o cambiar contraseña.',
    action: 'Autenticación segura HttpOnly; se revoca al cerrar sesión o cambiar contraseña.',
  },
  {
    category: 'Carritos de compra de invitados (carts anónimos)',
    period: '30 días de inactividad',
    purpose: 'Purga automática de carritos invitados sin cuenta verificada asociada.',
    action: 'Purga automática de carritos invitados sin cuenta verificada asociada.',
  },
  {
    category: 'Historial local de búsqueda e intereses / vistos recientes',
    period: 'Máximo 90 días (o borrado inmediato al revocar permiso)',
    purpose: 'Solo se registra si autorizas Personalización en Privacidad y Cookies; se borra al instante al revocarlo.',
    action: 'Solo se registra si autorizas Personalización en Privacidad y Cookies; se borra al instante al revocarlo.',
  },
  {
    category: 'Tickets de soporte y chats con vendedores (chats / vendor_chats)',
    period: '12 meses desde el cierre del caso',
    purpose: 'Seguimiento de garantías y disputas; al borrar tu cuenta se suprimen los mensajes personales.',
    action: 'Seguimiento de garantías y disputas; al borrar tu cuenta se suprimen los mensajes personales.',
  },
  {
    category: 'Registros de auditoría de seguridad (security_audit_logs)',
    period: '12 meses (365 días)',
    purpose: 'IP hasheada con SHA-256 y detalles redactados; purga automática al vencer los 365 días.',
    action: 'IP hasheada con SHA-256 y detalles redactados; purga automática al vencer los 365 días.',
  },
  {
    category: 'Cuenta activa, perfil, direcciones, favoritos y archivos en Storage',
    period: 'Mientras la cuenta permanezca activa (o 24 meses de inactividad continua)',
    purpose: 'Supresión inmediata en Firebase Auth, Firestore y Storage al solicitar borrado desde Mi Cuenta / Configuración.',
    action: 'Supresión inmediata en Firebase Auth, Firestore y Storage al solicitar borrado desde Mi Cuenta / Configuración.',
  },
  {
    category: 'Consentimientos legales (legal_consents)',
    period: 'Mientras dure la cuenta + plazo legal de prescripción',
    purpose: 'Evidencia verificable de fecha, versión de política aceptada y estado de opt-in promocional.',
    action: 'Evidencia verificable de fecha, versión de política aceptada y estado de opt-in promocional.',
  },
  {
    category: 'Órdenes, facturas y comprobantes fiscales (orders)',
    period: '10 años desde la transacción (Código Tributario RD, Ley 11-92 Art. 50)',
    purpose: 'Obligación contable/tributaria DGII; si eliminas tu cuenta, anonimizamos nombre, correo, teléfono y dirección.',
    action: 'Obligación contable/tributaria DGII; si eliminas tu cuenta, anonimizamos nombre, correo, teléfono y dirección.',
  },
];

export const COOKIES_AND_STORAGE_TABLE = [
  {
    name: '__Host-session',
    storageType: 'Cookie HttpOnly, Secure, SameSite=Lax (Web)',
    category: 'Estrictamente necesaria',
    duration: '5 días (o cierre de sesión)',
    purpose: 'Mantener la sesión autenticada web y proteger peticiones sensibles contra robo de sesión (XSS).',
  },
  {
    name: 'schopyweb.trackingConsent / consentimiento local en app',
    storageType: 'localStorage (Web) / AsyncStorage (App)',
    category: 'Estrictamente necesaria',
    duration: 'Persistente hasta limpiar o cambiar preferencias',
    purpose: 'Recordar tu elección granular de privacidad y asegurar que ningún rastreador se cargue sin permiso.',
  },
  {
    name: 'schopyweb.cart / schopyweb.wish / schopyweb.coupon',
    storageType: 'localStorage (Web) / Estado persistido (App)',
    category: 'Estrictamente necesaria',
    duration: 'Persistente hasta vaciar o cerrar sesión',
    purpose: 'Conservar los artículos de tu carrito, lista de deseos y código de cupón seleccionado.',
  },
  {
    name: 'schopy.sessionId / schopyweb.selectedCartKeys / schopyweb.sessionMeta',
    storageType: 'sessionStorage (Web)',
    category: 'Estrictamente necesaria',
    duration: 'Solo mientras dure la pestaña',
    purpose: 'Identificador temporal de carrito invitado, selección parcial en checkout y control de inactividad.',
  },
  {
    name: 'Caché PWA (schopyweb-v3)',
    storageType: 'Service Worker Cache API (Web)',
    category: 'Estrictamente necesaria',
    duration: 'Hasta actualización de versión o cierre de sesión',
    purpose: 'Acelerar recursos públicos estáticos. Nunca almacena tokens en URL ni páginas privadas tras salir.',
  },
  {
    name: 'schopyweb.recent / historial local',
    storageType: 'localStorage / almacenamiento del dispositivo',
    category: 'Opcional — Personalización',
    duration: 'Máx. 90 días (borrado inmediato al revocar)',
    purpose: 'Mostrar productos vistos recientemente solo si activaste la categoría de Personalización.',
  },
  {
    name: '_ga / _ga_* (Firebase / Google Analytics)',
    storageType: 'Cookies e identificadores analíticos',
    category: 'Opcional — Analítica',
    duration: 'Hasta 14 meses (bloqueadas por defecto)',
    purpose: 'Medición agregada de rendimiento y errores; jamás se cargan sin aceptación expresa.',
  },
];

export const THIRD_PARTY_PROCESSORS = [
  {
    provider: 'Google Cloud / Firebase (Auth, Firestore, Storage, Functions, Hosting)',
    role: 'Infraestructura principal y base de datos cifrada',
    dataShared: 'Perfil, pedidos, direcciones, reseñas, archivos de soporte/avatar y analítica solo si es autorizada.',
    country: 'Estados Unidos (us-central1) / Red global CDN',
  },
  {
    provider: 'Groq (api.groq.com)',
    role: 'Asistencia de búsqueda y chat con IA etiquetada',
    dataShared: 'Texto de consulta o soporte redactado por el usuario (jamás enviamos contraseñas, tokens ni datos bancarios).',
    country: 'Estados Unidos',
  },
  {
    provider: 'Vendedores verificados y mensajería / SchopyDriver',
    role: 'Preparación y entrega física del pedido',
    dataShared: 'Nombre del destinatario, teléfono, dirección de entrega y detalle de los artículos comprados.',
    country: 'República Dominicana',
  },
  {
    provider: 'Servicio de correo transaccional',
    role: 'Confirmación de pedidos, alertas de cuenta y baja 1-clic',
    dataShared: 'Correo electrónico, nombre y referencia del pedido o enlace firmado HMAC de baja.',
    country: 'Estados Unidos / Infraestructura TLS',
  },
  {
    provider: 'Pasarelas de pago certificadas PCI-DSS (cuando aplique pago con tarjeta)',
    role: 'Procesamiento seguro de cobros y reembolsos',
    dataShared: 'Monto en RD$, referencia de orden y tokenización segura (Schopy no almacena números completos de tarjeta ni CVV).',
    country: 'República Dominicana / Internacional (PCI-DSS)',
  },
];

export const TERMS_SECTIONS = [
  {
    n: '1',
    title: 'Elegibilidad (Mayores de 18 años) y Objeto',
    body: [
      'Schopy es una plataforma de comercio electrónico e intermediación tecnológica operada en República Dominicana. Para crear una cuenta o realizar compras debes tener al menos 18 años y capacidad legal para contratar.',
      'El acceso a la aplicación o sitio web implica el conocimiento previo de estas condiciones; ninguna compra o registro se procesa sin tu aceptación expresa mediante casilla verificable.',
    ],
  },
  {
    n: '2',
    title: 'Rol de Intermediación y Vendedores Verificados',
    body: [
      'Schopy conecta compradores con tiendas y vendedores registrados. Cada vendedor es responsable de la veracidad, disponibilidad, stock y licitud de los artículos que ofrece.',
      'Schopy actúa como mediador en disputas conforme a la Ley 358-05 (ProConsumidor) y verifica precios, descuentos, tarifas de envío y totales en RD$ directamente en el servidor antes de confirmar cualquier orden.',
    ],
  },
  {
    n: '3',
    title: 'Precios Transparentes en RD$, Envíos y Entrega',
    body: [
      'Todos los precios se muestran en pesos dominicanos (RD$) reflejando el subtotal, descuentos aplicables y costo de envío antes de confirmar tu pago. Actualmente operamos sin ITBIS adicional en plataforma conforme a nuestra política vigente y sin cargos opcionales preseleccionados.',
      'El servicio de entrega local en La Vega procesa pedidos recibidos después de las 6:00 PM al siguiente día laborable. Los plazos estimados se muestran antes de confirmar la compra.',
    ],
  },
  {
    n: '4',
    title: 'Contenido Asistido por Inteligencia Artificial',
    body: [
      'Las respuestas automatizadas de soporte, sugerencias de búsqueda y banners asistidos por IA se identifican de forma visible con la etiqueta "Generado con IA".',
      'Las respuestas de IA son orientativas y no constituyen asesoría legal ni modifican las garantías legales publicadas; siempre puedes escalar tu caso a un agente humano en soporte@schopy.app.',
    ],
  },
  {
    n: '5',
    title: 'Propiedad Intelectual y Notificación de Infracciones',
    body: [
      'Respetamos los derechos de autor y marcas registradas. Los vendedores declaran contar con autorización sobre las imágenes y marcas que publican.',
      'Si consideras que algún producto vulnera tus derechos de propiedad intelectual, escribe a legal@schopy.app con la identificación del artículo y prueba de titularidad para su retiro preventivo.',
    ],
  },
  {
    n: '6',
    title: 'Limitación de Responsabilidad y Jurisdicción',
    body: [
      'Nada en estas condiciones limita los derechos irrenunciables que te asisten como consumidor bajo la Ley 358-05 de la República Dominicana.',
      'Cualquier controversia no resuelta por mediación directa de soporte en 48 horas hábiles se regirá por las leyes y tribunales competentes de la República Dominicana.',
    ],
  },
];

export const PRIVACY_SECTIONS = [
  {
    n: '1',
    title: 'Responsable del tratamiento y alcance',
    body: [
      'Schopy RD [Razón social pendiente de registro formal], [RNC pendiente de registro DGII], con domicilio en La Vega, República Dominicana [Dirección física exacta pendiente de validación legal] (correo: privacidad@schopy.app), es responsable del tratamiento de los datos personales recabados en la app móvil Schopy y en SchopyWeb.',
      'Este texto sirve de borrador técnico fiel al sistema sujeto a validación jurídica final antes del lanzamiento comercial definitivo.',
    ],
  },
  {
    n: '2',
    title: 'Datos que recopilamos y minimización',
    body: [
      'Recopilamos únicamente los datos necesarios para autenticar tu cuenta, procesar entregas en RD y prevenir fraudes: nombre, correo, teléfono y dirección de entrega (al comprar), actividad comercial, datos técnicos antifraude y ubicación en primer plano únicamente al marcar un punto en el mapa.',
      'Nunca pedimos ubicación en segundo plano ni almacenamos números completos de tarjeta, códigos CVV ni datos biométricos.',
    ],
  },
  {
    n: '3',
    title: 'Finalidades y bases legales',
    body: [
      'Usamos tus datos esenciales para ejecutar pedidos (contrato), cumplir obligaciones fiscales de la DGII (Ley 11-92), garantizar devoluciones de 30 días (Ley 358-05) y prevenir fraudes (interés legítimo).',
      'No vendemos ni alquilamos tu información personal. La analítica, personalización y marketing permanecen bloqueados por defecto hasta que des consentimiento expreso.',
    ],
  },
  {
    n: '4',
    title: 'Cookies, almacenamiento y bloqueo previo',
    body: [
      'Mantenemos activas únicamente las cookies y almacenamiento estrictamente necesarios para sesión segura (__Host-session HttpOnly en web), protección CSRF y funcionamiento del carrito.',
      'Los rastreadores opcionales (Firebase Analytics, Google Analytics y vistos recientes) permanecen desactivados hasta tu autorización explícita y puedes revocarlos en cualquier momento.',
    ],
  },
  {
    n: '5',
    title: 'Conservación en base de datos y purga automatizada',
    body: [
      'Ejecutamos limpieza programada cada 24 horas en servidor para purgar tokens de recuperación (15 min), límites de peticiones (24 h), registros de auditoría de seguridad (365 días) y carritos de invitados inactivos (30 días).',
      'Los comprobantes y órdenes se conservan 10 años por ley tributaria RD; si eliminas tu cuenta, anonimizamos de inmediato tu nombre, correo, teléfono y dirección en dichos registros.',
    ],
  },
  {
    n: '6',
    title: 'Subencargados y transferencias internacionales',
    body: [
      'Compartimos solo los datos estrictamente necesarios con vendedores y repartidores en República Dominicana para entregar tus pedidos, y con Google Cloud / Firebase y Groq (IA etiquetada sin contraseñas ni datos de pago) en Estados Unidos bajo cifrado TLS.',
    ],
  },
  {
    n: '7',
    title: 'Seguridad técnica y notificación de brechas',
    body: [
      'Todo tráfico viaja cifrado bajo HTTPS/TLS con control de acceso por roles (RBAC), protección CSRF, saneamiento XSS, contraseñas hasheadas y validación de precios en servidor.',
      'En caso de producirse una brecha de seguridad que afecte datos personales, notificaremos oportunamente a los usuarios impactados y autoridades competentes.',
    ],
  },
  {
    n: '8',
    title: 'Uso de IA etiquetada y revisión humana',
    body: [
      'Las sugerencias de búsqueda y respuestas asistidas de soporte muestran la etiqueta "Generado con IA" y no toman decisiones definitivas sobre reclamos o reembolsos sin revisión humana disponible en soporte@schopy.app.',
    ],
  },
  {
    n: '9',
    title: 'Protección de menores de edad (18+)',
    body: [
      'El servicio está reservado a mayores de 18 años. Padres o tutores pueden solicitar el borrado inmediato de cualquier cuenta creada sin autorización escribiendo a privacidad@schopy.app.',
    ],
  },
  {
    n: '10',
    title: 'Derechos ARCO, portabilidad JSON y cambios de versión',
    body: [
      'Conforme a la Ley 172-13 y principios GDPR puedes desde Configuración / Mi Cuenta: descargar tus datos en JSON, revocar permisos o eliminar permanentemente tu cuenta y archivos; o escribir a privacidad@schopy.app (respuesta en 10 a 15 días hábiles).',
      'Los cambios sustanciales actualizarán la versión de esta política (actual: 2026-12-v2) y requerirán nueva confirmación.',
    ],
  },
];

export const REFUND_SECTIONS = [
  {
    n: '1',
    title: 'Protección de 30 Días por No Entrega o Desistimiento',
    body: [
      'Conforme a la Ley 358-05 de Protección al Consumidor en República Dominicana, dispones de 30 días calendario desde la entrega para solicitar devolución gratuita de productos elegibles sin penalidad, así como reembolso del 100 % si pasan 30 días calendario desde la compra sin entrega confirmada.',
    ],
  },
  {
    n: '2',
    title: 'Productos Defectuosos, Dañados o Distintos a lo Ofertado',
    body: [
      'Si un producto llega dañado, incompleto, defectuoso o distinto a lo ofertado, proporcionamos recolección o retorno sin costo para el comprador y reembolso del 100 % en RD$ o reemplazo inmediato.',
    ],
  },
  {
    n: '3',
    title: 'Garantías de Equipos Nuevos y Reparaciones',
    body: [
      'Equipos electrónicos nuevos: garantía mínima de 90 días a 12 meses contra defectos de fábrica según ficha publicada en cada producto.',
      'Reparaciones y piezas técnicas: garantía de 30 a 90 días contra defectos de fabricación o instalación siempre que los sellos de seguridad permanezcan intactos.',
    ],
  },
  {
    n: '4',
    title: 'Exclusiones y Plazos de Reembolso',
    body: [
      'Por higiene y salud, no aplican devoluciones por cambio de opinión en ropa interior, trajes de baño, productos sellados de cuidado personal abiertos o artículos perecederos, salvo defecto comprobado de fábrica.',
      'La evaluación técnica toma máximo 3 días hábiles tras recibir el artículo. Aprobado el caso, el reembolso se emite en 5 días hábiles al método de pago original (o crédito inmediato en Schopy si así lo eliges).',
    ],
  },
];
