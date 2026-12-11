# Schopy — Glosario de Dominio

Lenguaje ubicuo para las operaciones de comercio, logística, cupones y documentos fiscales en Schopy (República Dominicana).

## Lenguaje

**Orden**:
Pedido confirmado por un comprador con artículos valorizados, dirección de entrega, **Cupón** opcional y **Tarifa de envío** calculada por el servidor.
_Evitar_: Compra, transacción, carrito confirmado

**Cotización de orden**:
Cálculo determinista en centavos de subtotal, descuento por **Cupón**, **Tarifa de envío** y total final para una selección de artículos antes o al confirmar una **Orden**.
_Evitar_: Presupuesto, estimado ad-hoc

**Tarifa de envío**:
Monto en `RD$` y tiempo estimado de entrega calculado según la **Zona de envío** de destino, el peso total, el subtotal de la **Orden** y las reglas activas de una **Empresa de envío registrada**.
_Evitar_: Costo fijo USD, tarifa de courier genérica

**Empresa de envío registrada**:
Transportista activo configurado desde el panel administrativo con sus propias **Zonas de envío**, tarifas base, extra por kilogramo y prioridad para asignación automática.
_Evitar_: Courier hardcodeado, chofer manual

**Zona de envío**:
Regla logística configurable asociada a una o más provincias de República Dominicana (y opcionalmente a una **Empresa de envío registrada**) que define tarifa base, recargo por kilogramo, umbral de envío gratis y días estimados.
_Evitar_: Región fija, zona estática

**Cupón**:
Beneficio promocional verificable por código (porcentaje con tope, monto fijo en `RD$` o envío gratis) sujeto a vigencia, mínimo de orden, límite de usos, tienda y categorías excluidas.
_Evitar_: Descuento manual, código demo

**Comprobante Fiscal (NCF)**:
Documento tributario numerado (`B01` Crédito Fiscal o `B02` Consumo) derivado de una **Orden** para transparencia ante el comprador y cumplimiento DGII.
_Evitar_: Ticket temporal, recibo USD

**RNC / Cédula**:
Identificador tributario dominicano validado matemáticamente (dígito verificador Mod-11 para RNC de 9 dígitos o Luhn Mod-10 para Cédula de 11 dígitos) requerido para emitir un **Comprobante Fiscal (NCF)** tipo `B01`.
_Evitar_: Documento sin dígito verificador

**Variante de producto**:
Combinación seleccionable de **Opción principal** (color, modelo, estilo, sabor u otra variante con foto, precio o stock propios) y **Dimensiones seleccionables** (talla, almacenamiento, RAM, voltaje, modelo de equipo, etc.) que distingue un artículo vendible del catálogo.
_Evitar_: Talla genérica, color legacy (`availableColors`)

**Línea de carrito**:
Registro único dentro del carrito identificado por `(producto, opción principal, dimensiones seleccionables)` con su propia cantidad acotada por el **Stock efectivo** y su estado de selección para pago.
_Evitar_: Ítem agrupado solo por producto/talla

**Stock efectivo**:
Máximo de unidades disponibles para una **Variante de producto** (el stock específico de la **Opción principal** si está definido; de lo contrario, el stock general del producto), aplicado de forma acumulada cuando varias **Líneas de carrito** comparten el mismo inventario.
_Evitar_: Tope fijo de 99, stock sin agrupar por inventario compartido

**Sesión autenticada**:
Vínculo verificado entre la cuenta activa en el proveedor de identidad (`uid`, rol y verificación de correo) y el estado de la app, acotado por frescura máxima (7 días), refresco periódico de token e inactividad (30 minutos).
_Evitar_: Estado local `isLoggedIn` sin respaldo de identidad

**Hidratación de sesión**:
Activación coordinada y única de los 5 canales en tiempo real del comprador autenticado (perfil, direcciones, órdenes, notificaciones y carrito) al iniciar sesión, y su cierre atómico al cerrarla o cambiar de cuenta.
_Evitar_: Suscripciones manuales por pantalla en `useEffect`

**Bloqueo por intentos fallidos**:
Pausa temporal aplicada automáticamente tras exceder el límite de intentos fallidos de inicio de sesión dentro de una ventana de tiempo, gobernada por el coordinador de sesión y no por las pantallas.
_Evitar_: Conteo manual en UI (`LoginScreen`)

**Estado de orden**:
Etapa canónica del ciclo de vida de una **Orden** (`pending`, `paid`, `processing`, `ready_for_pickup`, `in_transit`, `delivered`, `delivery_failed`, `cancelled`, `refunded`) que unifica alias de tienda, mensajería y panel administrativo.
_Evitar_: Estados inventados por pantalla, tratar `returned` como `cancelled`

**Estado de pago**:
Estado autoritativo asignado por el servidor (`pending_verification`, `paid`, `failed`, `refunded`) que determina la etiqueta visible del cobro sin asumir pagado sin confirmación.
_Evitar_: Mostrar "Total pagado" mientras está pendiente de verificación

**Solicitud de cancelación**:
Petición persistida por el comprador para anular una **Orden** antes de su entrega; se ejecuta automáticamente antes de despacho o queda en revisión (`requested`) si ya está en tránsito.
_Evitar_: Cancelación solo en estado local sin persistencia

**Devolución (RMA)**:
Expediente persistido en `returns/{id}` sobre una **Orden** entregada dentro de los 30 días, con artículos seleccionados, motivo, evidencias subidas y estados canónicos (`requested` → `approved` → `pickup_scheduled` → `received` → `refunded` | `rejected`).
_Evitar_: Código `DEV-` local efímero, plazo contradictorio de 15 días

**Producto aprobado**:
Artículo del catálogo cuya visibilidad pública está permitida (`approved`, `aprobado`, `active`, `activo` o legado sin estado), excluyendo siempre borradores, pendientes, pausados o rechazados.
_Evitar_: Consulta sin filtro de estado

**Tienda pública**:
Proyección segura de un vendedor leída exclusivamente desde `public_vendors` (`id`, `store_name`, `logo_url`, `banner_url`, `rating`, `is_top_store`, `verified`, `city`, `description`) sin exponer datos privados.
_Evitar_: Lectura directa de `vendors` desde el cliente, cachés duplicados por pantalla

**Descuento efectivo**:
Porcentaje entero (`discountPct`) y ahorro en `RD$` (`savings`) derivados exclusivamente de `originalPrice > price` en el catálogo real, sin porcentajes ni bonos inventados.
_Evitar_: `p.discount` indefinido o descuentos ficticios

**Consulta de catálogo**:
Búsqueda, filtrado y ordenamiento determinista en español dominicano (plegado de tildes, tolerancia a errores de escritura, orden numérico por `createdAtMs` y alcance más allá de la primera página) ejecutado por el módulo de catálogo.
_Evitar_: `.includes()` sensible a tildes sobre solo 24 ítems en memoria

**Reseña verificada**:
Opinión de un comprador sobre un producto o tienda persistida exclusivamente mediante servidor (`submitProductReview`), con indicador autoritativo `verifiedPurchase` y proyección pública en `reviews_public`.
_Evitar_: Escritura directa a Firestore desde vistas, reseña sin refrescar vista

**Resumen de calificaciones**:
Agregación única (promedio, total, conteo e histograma 1–5 estrellas y filtros por calificación) calculada por el módulo de reseñas a partir de los registros reales.
_Evitar_: Histogramas duplicados por componente

**Consentimiento de privacidad**:
Conjunto coordinado de preferencias de rastreo (`essential`, `analytics`, `personalization`, `marketing`), notificaciones y baja de marketing persistido localmente y en servidor (`recordLegalConsent` / `unsubscribeEmail`).
_Evitar_: Switches que solo mutan estado local sin persistir en servidor

