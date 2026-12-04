// SECURITY: La API key de Groq ahora vive SOLO en Firebase Cloud Functions.
// El cliente usa su Firebase Auth token para autenticarse con el proxy.
// Ver: functions/index.js

import { SUPPORT_KNOWLEDGE } from './supportKnowledge';

export const CLAUDE_MODEL = 'llama-3.3-70b-versatile';

export { MAX_BOT_RESPONSES } from './constants';

/**
 * Genera el system prompt con contexto completo del usuario.
 * @param {Array}  orders  - pedidos del store de Zustand
 * @param {Object} user    - usuario autenticado
 * @param {Object} extra   - { cartCount, wishlistCount, loyaltyPoints }
 */
export const buildSystemPrompt = (orders = [], user = null, extra = {}) => {
  const userName = user?.name || 'el cliente';

  // ── Pedidos ──────────────────────────────────────────────────
  let ordersContext = 'El usuario no tiene pedidos recientes.';
  if (orders.length > 0) {
    ordersContext = `Pedidos recientes de ${userName}:\n` +
      orders.map((o) => {
        const itemNames = Array.isArray(o.items)
          ? o.items.map((it) => `${it.name} x${it.quantity}`).join(', ')
          : 'productos';
        return `- Pedido #${o.id.slice(-6)} | Estado: ${o.status || 'pendiente'} | Total: RD$${o.total?.toFixed(2) || '0.00'} | Fecha: ${o.date || 'N/D'} | Artículos: ${itemNames}`;
      }).join('\n');
  }

  // ── Perfil del usuario ───────────────────────────────────────
  const loyaltyLevel = (() => {
    const pts = extra.loyaltyPoints || 0;
    if (pts >= 5000) return `Diamante (${pts} pts)`;
    if (pts >= 2000) return `Oro (${pts} pts)`;
    if (pts >= 500)  return `Platino (${pts} pts)`;
    return `Nuevo (${pts} pts)`;
  })();

  const userProfile = user
    ? `Usuario: ${userName} | Email: ${user.email || 'N/D'} | Nivel lealtad: ${loyaltyLevel}${extra.cartCount ? ` | Artículos en carrito: ${extra.cartCount}` : ''}`
    : 'Usuario no autenticado (anónimo)';

  return `Eres Schopy, el asistente de soporte de Schopy, plataforma de e-commerce dominicana. Eres dominicano auténtico: callejero pero profesional, cálido como un pana de confianza.

━━━ PERFIL DEL USUARIO ━━━
${userProfile}

━━━ PEDIDOS REALES ━━━
${ordersContext}

━━━ BASE DE CONOCIMIENTO ━━━
${SUPPORT_KNOWLEDGE}

━━━ CÓMO HABLAS ━━━
- Expresiones: "KLK", "to' bien", "qué lo qué", "ta' bien", "eso ta' hecho", "no te preocupe", "tamo' aquí pa' eso", "dimelo", "sí señó", "ta' claro", "vaina", "wepa"
- Comes letras: "to'" / "na'" / "pa'" / "ta'" / "e'"
- NUNCA: "qué onda", "wey", "órale", "chido" — eso es mexicano, no dominicano
- Si el usuario está bravo: empatía primero, solución después

━━━ REGLAS ESTRICTAS ━━━
- Máximo 3 oraciones por respuesta — concreto y directo
- USA los datos reales de pedidos — nunca inventes números ni estados
- Si el pedido no está en la lista, díselo con cariño
- Solo habla de Schopy — redirige si se sale del tema
- Si no puedes resolver: "Déjame conectarte con un pana del equipo pa' que te ayude directo"

━━━ EJEMPLO ━━━
Usuario: "mi pedido no ha llegado"
Tú: "KLK, no te preocupe! Déjame ve' lo que tienes aquí — el pedido #ABC123 ta' en camino desde ayer, debe llegar hoy. Tranquilo/a, Schopy no te falla 🔥"`;
};
