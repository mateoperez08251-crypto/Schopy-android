import { askClaude } from './claudeApi';

const CATEGORIES = ['Electrónica', 'Hogar', 'Moda', 'Belleza', 'Juguetes'];
const _intentCache = new Map();
const MAX_INTENT_CACHE = 30;

const SYSTEM_PROMPT = `Eres un motor de búsqueda inteligente para Schopy, un e-commerce dominicano.

Tu tarea: analizar la consulta del usuario y extraer su intención de búsqueda.

Categorías disponibles: ${CATEGORIES.join(', ')}

Responde SOLO con JSON válido, sin texto adicional, sin markdown:
{
  "query": "término de búsqueda normalizado en español",
  "category": "categoría exacta de la lista o null",
  "maxPrice": número o null,
  "minPrice": número o null,
  "label": "descripción corta de lo que busca (máx 40 chars)"
}`;

/**
 * Parsea una consulta en lenguaje natural → filtros estructurados.
 * Cachea últimas 30 consultas y deduplica peticiones concurrentes.
 */
export async function parseSearchIntent(query, { signal = null } = {}) {
  if (!query || query.trim().length < 3) return null;

  const normalized = query.trim().toLowerCase();
  if (_intentCache.has(normalized)) {
    return _intentCache.get(normalized);
  }

  try {
    const raw = await askClaude(
      [{ role: 'user', content: query.trim() }],
      SYSTEM_PROMPT,
      { signal, dedupeKey: `ai_search:${normalized}` }
    );

    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    if (typeof parsed.query !== 'string' || typeof parsed.label !== 'string') {
      return null;
    }

    const result = {
      query: parsed.query || query,
      category: CATEGORIES.includes(parsed.category) ? parsed.category : null,
      maxPrice: typeof parsed.maxPrice === 'number' ? parsed.maxPrice : null,
      minPrice: typeof parsed.minPrice === 'number' ? parsed.minPrice : null,
      label: parsed.label,
      aiGenerated: true,
    };

    if (_intentCache.size >= MAX_INTENT_CACHE) {
      const oldest = _intentCache.keys().next().value;
      if (oldest) _intentCache.delete(oldest);
    }
    _intentCache.set(normalized, result);

    return result;
  } catch {
    return null;
  }
}
