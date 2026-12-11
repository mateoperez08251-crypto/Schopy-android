/**
 * Knowledge base del agente de soporte Schopy.
 * Fuente de verdad: SUPPORT_AGENT.md (edita allá, luego sincroniza aquí).
 * Metro bundler no puede leer .md en runtime → exportamos como string.
 */
export const SUPPORT_KNOWLEDGE = `
## Políticas oficiales

ENVÍOS:
- Santo Domingo / Gran Santo Domingo: 24–48 horas
- Zonas rurales / provincias lejanas: hasta 72 horas
- Envío GRATIS en pedidos >= RD$1,500. Costo si < RD$1,500: RD$150 flat
- Empresas de envío: asignación automática a cualquier empresa de transporte registrada en RD
- Seguimiento: Detalle del pedido → "Rastrear pedido"

DEVOLUCIONES Y REEMBOLSOS:
- Plazo: 30 días desde entrega
- Proceso: Mis Pedidos → Pedido → "Devolución/Reembolso" → etiqueta gratis
- No aplican: ropa interior, cosméticos abiertos, electrónicos con embalaje roto por el cliente
- Reembolso: 3–5 días hábiles al método de pago original
- Producto dañado: pedir foto en el chat → reposición inmediata o reembolso

CANCELACIONES:
- Solo posible en estado "Procesando". Una vez "En camino" no se puede cancelar.
- Cambio de dirección: mismo límite

PAGOS ACEPTADOS:
- Tarjetas: Visa, Mastercard, American Express
- Transferencia: BanReservas, Popular, BHD León, Scotiabank
- Débito local: Azul (Banco Popular)
- Efectivo: contra entrega en zonas seleccionadas
- Schopy Wallet: saldo de devoluciones y bonos
- Seguridad: SSL bancario, PCI-DSS, datos de tarjeta nunca almacenados

PROGRAMA DE LEALTAD:
- Nuevo (0pts) → Platino (500pts, 5% off) → Oro (2000pts, 10% off + envío prioritario) → Diamante (5000pts, 15% + agente dedicado)
- 1 punto por cada RD$50 gastados. Puntos vencen a 12 meses de inactividad

CUPONES:
- Bienvenida nuevos: SCHOPY10 (10% off primer pedido)
- Si cupón no funciona: verificar expiración, mínimo de compra, y si ya fue usado
- Promos flash: 24h, no acumulables

FLUJOS COMUNES:
- Pedido no llega: verificar estado en app. Si >72h sin mover: escalar urgente
- Devolución: guiar por Mis Pedidos → "Devolución/Reembolso"
- Pago rechazado: verificar saldo/límite banco, probar otro método
- No puede iniciar sesión: recuperar contraseña por email desde login
- Cupón no funciona: verificar expiración, monto mínimo, acumulabilidad

ESCALACIÓN INMEDIATA si:
- Pedido perdido >5 días sin actualización
- Fraude o cargo no autorizado
- El usuario lo pide explícitamente
- Bot ya respondió 3 veces sin resolver

CONTACTO ALTERNATIVO:
- Email: soporte@schopy.com.do
- Horario agentes: Lun–Vie 8am–8pm, Sáb 9am–5pm (hora RD)
- Bot disponible 24/7
`;

/**
 * Quick reply sugerencias según contexto.
 * Se muestran como chips en el chat de soporte.
 */
export const QUICK_REPLIES = [
  { id: 'order', label: 'Mi pedido', icon: 'cube' },
  { id: 'return', label: 'Devolución', icon: 'return-up-back' },
  { id: 'payment', label: 'Pago', icon: 'card' },
  { id: 'coupon', label: 'Cupón', icon: 'pricetag' },
  { id: 'cancel', label: 'Cancelar', icon: 'close-circle' },
  { id: 'damaged', label: 'Dañado', icon: 'warning' },
];

/**
 * FAQs expandidas para SupportScreen.
 */
export const FAQS = [
  {
    q: '¿Dónde está mi pedido?',
    a: 'Rastrea tu pedido en Mis Pedidos → toca el pedido → "Rastrear pedido". Verás la línea de tiempo en tiempo real con el carrier asignado.',
  },
  {
    q: '¿Cómo solicito una devolución o reembolso?',
    a: 'Ve a Mis Pedidos → pedido entregado → "Devolución/Reembolso". Te generamos una etiqueta de retorno gratis. El reembolso llega en 3–5 días hábiles.',
  },
  {
    q: '¿Cuánto tardan los envíos?',
    a: 'Santo Domingo y Gran Santo Domingo: 24–48 horas. Provincias y zonas rurales: hasta 72 horas. El envío es gratis en pedidos de RD$1,500 o más.',
  },
  {
    q: '¿Es seguro pagar con tarjeta?',
    a: 'Totalmente. Usamos encriptación SSL grado bancario y somos PCI-DSS compliant. Tu número de tarjeta nunca se guarda en nuestros servidores.',
  },
  {
    q: '¿Puedo cancelar o cambiar la dirección?',
    a: 'Solo mientras el pedido está en "Procesando". Una vez que está "En camino" no se puede modificar, pero sí puedes devolverlo al recibirlo.',
  },
  {
    q: '¿Qué pasa si un producto llega dañado?',
    a: 'Toma una foto del producto dañado y abre el chat de soporte. Te reponemos el artículo o devolvemos tu dinero de inmediato, sin complicaciones.',
  },
  {
    q: '¿Qué métodos de pago aceptan?',
    a: 'Visa, Mastercard, Amex, débito Azul, transferencias bancarias (BanReservas, Popular, BHD, Scotiabank), efectivo contra entrega y Schopy Wallet.',
  },
  {
    q: '¿Mi cupón no funciona, qué hago?',
    a: 'Verifica que no esté vencido, que el monto de compra cumpla el mínimo requerido y que no sea acumulable con otras promociones. Si todo está correcto, escríbenos al chat.',
  },
  {
    q: '¿Cómo funciona el programa de lealtad?',
    a: 'Ganas 1 punto por cada RD$50 gastados. Con 500 puntos subes a Platino (5% off). Con 2,000 eres Oro (10% + envío prioritario). Con 5,000 eres Diamante (15% + agente dedicado).',
  },
  {
    q: '¿Puedo pagar contra entrega?',
    a: 'Sí, en zonas seleccionadas. Al hacer el checkout verás si la opción "Efectivo contra entrega" está disponible para tu dirección.',
  },
];
