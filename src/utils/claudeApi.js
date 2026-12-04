import { CLAUDE_MODEL } from '../config/claudeConfig';
import { auth } from '../config/firebaseConfig';
import { groqFetch } from '../middleware/apiMiddleware';
import { sanitize } from '../middleware/security';

/**
 * Envía la conversación al proxy server-side de Groq y devuelve la respuesta.
 * La API key de Groq NUNCA llega al teléfono del usuario.
 */
export const askClaude = async (
  messages,
  systemPrompt,
  { signal = null, dedupeKey = null } = {}
) => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Debes iniciar sesión para usar el asistente.');
  }

  const userToken = await user.getIdToken(false);

  const safeMessages = messages.map((m) => ({
    role: m.role,
    content: m.role === 'user' ? sanitize(m.content, 1000) : m.content,
  }));

  const isSearchMode =
    typeof systemPrompt === 'string' && systemPrompt.includes('motor de búsqueda');
  const payload = {
    model: CLAUDE_MODEL,
    mode: isSearchMode ? 'search' : 'support',
    max_tokens: 512,
    messages: [{ role: 'system', content: systemPrompt }, ...safeMessages],
  };

  const result = await groqFetch(userToken, payload, { signal, dedupeKey });

  if (!result.ok) {
    throw new Error(result.error || 'Error al conectar con el asistente.');
  }

  return result.data?.choices?.[0]?.message?.content ?? '';
};
