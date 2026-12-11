import { askClaude } from './claudeApi';
import { DEFAULT_CATEGORIES } from '../domain/catalog';

const FALLBACK_CATEGORIES = DEFAULT_CATEGORIES.filter((c) => c !== 'Todo');
const _intentCache = new Map();
const MAX_INTENT_CACHE = 30;

function resolveCategoryList(categories) {
  if (!Array.isArray(categories) || categories.length === 0) {
    return FALLBACK_CATEGORIES;
  }
  const clean = categories
    .map((c) => String(c || '').trim())
    .filter((c) => c && c !== 'Todo' && c !== 'Todas');
  return clean.length > 0 ? clean : FALLBACK_CATEGORIES;
}

function buildSystemPrompt(categoryList) {
  return `Eres un motor de búsqueda inteligente para Schopy, un e-commerce dominicano.

Tu tarea: analizar la consulta del usuario y extraer su intención de búsqueda.

Categorías disponibles: ${categoryList.join(', ')}

Responde SOLO con JSON válido, sin texto adicional, sin markdown:
{
  "query": "término de búsqueda normalizado en español",
  "category": "categoría exacta de la lista o null",
  "maxPrice": número o null,
  "minPrice": número o null,
  "label": "descripción corta de lo que busca (máx 40 chars)"
}`;
}

/**
 * Parsea una consulta en lenguaje natural → filtros estructurados.
 * Cachea últimas 30 consultas y deduplica peticiones concurrentes.
 */
export async function parseSearchIntent(query, { signal = null, categories = null } = {}) {
  if (!query || query.trim().length < 3) return null;

  const categoryList = resolveCategoryList(categories);
  const normalized = `${query.trim().toLowerCase()}|${categoryList.join(',')}`;
  if (_intentCache.has(normalized)) {
    return _intentCache.get(normalized);
  }

  try {
    const raw = await askClaude(
      [{ role: 'user', content: query.trim() }],
      buildSystemPrompt(categoryList),
      { signal, dedupeKey: `ai_search:${normalized}` }
    );

    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    if (typeof parsed.query !== 'string' || typeof parsed.label !== 'string') {
      return null;
    }

    const result = {
      query: parsed.query || query,
      category: categoryList.includes(parsed.category) ? parsed.category : null,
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
