# 0001. Sin cobro ni desglose de ITBIS por ahora (`TAX_RATE = 0`)

Schopy opera temporalmente sin cobrar ni desglosar 18% de ITBIS en las **Cotizaciones de orden**, checkout, servidor ni comprobantes (`TAX_RATE = 0`, `taxes = 0`), por decisión comercial vigente del propietario del proyecto. Todo total se calcula como `max(0, subtotal - descuento + tarifa de envío)` y las pantallas no deben añadir recargos ni etiquetas de *"ITBIS incluido"* o impuestos estimados (`7%`) hasta una nueva decisión explícita.

## Alternativas consideradas

- **ITBIS incluido (`÷ 1.18`) o añadido (`+18%`)**: descartados por ahora porque introducirían diferencias tributarias antes de habilitar la facturación fiscal impositiva activa del marketplace.
- **Implicación**: La infraestructura DGII (validación RNC/Cédula y derivación de `NCF` `B01`/`B02`) permanece lista con `taxes = 0` para activarse en el futuro mediante un parámetro único de tasa en `pricingCore`.

