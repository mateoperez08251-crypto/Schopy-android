// Fuente única de verdad legal para App (iOS/Android/Web) y pre-renderizado estático.
// Cumple Ley 358-05 (ProConsumidor RD), Ley 172-13 (Protección de Datos RD) y estándares GDPR/FTC.

export const LEGAL_POLICY_VERSION = '2026.12.1';
export const LEGAL_LAST_UPDATED = '3 de diciembre de 2026';

export const LEGAL_CONTROLLER = {
  brand: 'Schopy',
  legalEntity: 'Schopy RD',
  location: 'La Vega, República Dominicana',
  supportEmail: 'soporte@schopy.app',
  privacyEmail: 'privacidad@schopy.app',
  legalEmail: 'legal@schopy.app',
};

export const DATA_RETENTION_SCHEDULE = [
  {
    category: 'Tokens de recuperación de contraseña',
    period: '15 minutos',
    purpose: 'Restablecimiento seguro de un solo uso y revocación de sesiones previas.',
  },
  {
    category: 'Registros de límite de peticiones (rate limits)',
    period: '24 horas',
    purpose: 'Prevención contra fuerza bruta, abuso automatizado y denegación de servicio.',
  },
  {
    category: 'Carritos de compra de invitados (anónimos)',
    period: '30 días de inactividad',
    purpose: 'Conservar temporalmente artículos seleccionados antes de finalizar la compra.',
  },
  {
    category: 'Historial de búsqueda y perfilado de intereses',
    period: 'Máximo 90 días (o borrado inmediato al revocar permiso)',
    purpose: 'Solo se registra si el usuario autoriza personalización en Privacidad y Cookies.',
  },
  {
    category: 'Tickets y conversaciones de soporte / vendedor',
    period: '12 meses desde el cierre del caso',
    purpose: 'Seguimiento de garantías, mediación de disputas y calidad del servicio.',
  },
  {
    category: 'Registros de auditoría de seguridad y consentimientos',
    period: '12 a 24 meses',
    purpose: 'Detección de fraude, trazabilidad legal y prueba verificable de aceptación.',
  },
  {
    category: 'Facturas y registros contables de pedidos',
    period: '10 años (obligación legal tributaria DGII / Código Tributario RD)',
    purpose: 'Si eliminas tu cuenta, se anonimizan tus datos personales conservando solo el registro fiscal.',
  },
  {
    category: 'Cuenta eliminada por el usuario',
    period: 'Supresión inmediata en Auth y perfil (purga residual en máx. 30 días)',
    purpose: 'Derecho de cancelación y supresión desde Configuración > Zona de peligro.',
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
      'Schopy actúa como mediador en disputas conforme a la Ley 358-05 (ProConsumidor) y verifica precios, descuentos, ITBIS (18%) y totales directamente en el servidor antes de confirmar cualquier orden.',
    ],
  },
  {
    n: '3',
    title: 'Precios Transparentes, Envíos y Entrega',
    body: [
      'Todos los precios muestran claramente el subtotal, descuentos aplicables, costo de envío e ITBIS (18%) antes de confirmar tu pago. No añadimos seguros ni cargos opcionales preseleccionados.',
      'El servicio de entrega local en La Vega procesa pedidos recibidos después de las 6:00 PM al siguiente día laborable. Los plazos estimados se muestran antes de confirmar la compra.',
    ],
  },
  {
    n: '4',
    title: 'Contenido Asistido por Inteligencia Artificial',
    body: [
      'Las respuestas automatizadas de soporte, sugerencias de búsqueda y banners asistidos por IA se identifican de forma visible con la etiqueta "Generado con IA".',
      'Las respuestas de IA son orientativas y no constituyen asesoría legal ni modifican las garantías legales publicadas; siempre puedes escalar tu caso a un agente humano.',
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
    title: 'Responsable y Datos Mínimos que Recolectamos',
    body: [
      'Schopy RD (La Vega, República Dominicana; contacto: privacidad@schopy.app) trata únicamente los datos estrictamente necesarios para prestar el servicio.',
      'Recolectamos: correo electrónico, nombre visible opcional, dirección de entrega (cuando compras) y ubicación en primer plano únicamente mientras eliges un punto en el mapa. Nunca pedimos ubicación en segundo plano ni almacenamos números completos de tarjeta.',
    ],
  },
  {
    n: '2',
    title: 'Finalidad, Base Legal y No Venta de Datos',
    body: [
      'Tus datos esenciales se usan exclusivamente para autenticar tu cuenta, procesar y entregar pedidos, emitir comprobantes y prevenir fraude o accesos no autorizados.',
      'No vendemos ni alquilamos tus datos personales a terceros. Los rastreadores opcionales de analítica, personalización y marketing permanecen bloqueados por defecto hasta que otorgues consentimiento explícito.',
    ],
  },
  {
    n: '3',
    title: 'Encargados Tecnológicos y Seguridad',
    body: [
      'Operamos sobre infraestructura cifrada (HTTPS/TLS) en Firebase (Google Cloud), Supabase y pasarelas de pago certificadas PCI DSS. Cuando utilizas funciones de soporte por IA, nunca enviamos contraseñas ni datos bancarios.',
      'Aplicamos control de acceso estricto (RBAC y Row-Level Security), límite de peticiones, protección CSRF y cookies de sesión HttpOnly en web.',
    ],
  },
  {
    n: '4',
    title: 'Tus Derechos (ARCO, Portabilidad, Baja y Supresión)',
    body: [
      'En cumplimiento de la Ley 172-13 y principios GDPR, puedes en cualquier momento desde Configuración: (a) descargar una copia de tus datos en JSON, (b) borrar tu historial de búsqueda e intereses, (c) revocar cookies/personalización, (d) darte de baja de correos promocionales con un clic y (e) eliminar tu cuenta permanentemente.',
    ],
  },
];

export const REFUND_SECTIONS = [
  {
    n: '1',
    title: 'Protección de 30 Días por No Entrega',
    body: [
      'Si transcurren 30 días calendario desde tu compra sin entrega confirmada ni avance verificable del envío, tienes derecho al reembolso del 100% de lo pagado sin penalidad.',
    ],
  },
  {
    n: '2',
    title: 'Devoluciones por Defecto, Daño o Discrepancia (7 a 30 Días)',
    body: [
      'Dispones de 7 días calendario desde la recepción (y hasta 30 días por defectos ocultos cubiertos por garantía legal) para solicitar devolución gratuita si el producto llega dañado, defectuoso o distinto a lo ofertado.',
      'Una vez aprobada la solicitud en la app, proporcionamos etiqueta o recolección sin costo de retorno para el comprador en casos de falla o error del vendedor.',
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
      'Por higiene y salud, no aplican devoluciones por cambio de opinión en ropa interior, trajes de baño, productos de cuidado personal abiertos o artículos perecederos, salvo defecto comprobado de fábrica.',
      'La evaluación técnica toma máximo 3 días hábiles tras recibir el artículo. Aprobado el caso, el reembolso se emite en 5 a 7 días hábiles al método de pago original (o crédito inmediato en Schopy si así lo eliges).',
    ],
  },
];

