// Lista canónica de provincias RD — fuente única para checkout/direcciones.
// IDs estables: deben coincidir con admin (SchopyAdmin/src/constants/provincias.js).

export const PROVINCIAS = [
  { id: 'SD',   nombre: 'Santo Domingo',                  aliases: ['santo domingo', 'sd', 'distrito nacional', 'dn'] },
  { id: 'SDE',  nombre: 'Santo Domingo Este',             aliases: ['santo domingo este', 'sde'] },
  { id: 'STG',  nombre: 'Santiago',                       aliases: ['santiago', 'stgo'] },
  { id: 'PX',   nombre: 'Punta Cana / La Altagracia',     aliases: ['punta cana', 'la altagracia', 'bavaro', 'higuey', 'higüey'] },
  { id: 'LRN',  nombre: 'La Romana',                      aliases: ['la romana'] },
  { id: 'SPM',  nombre: 'San Pedro de Macorís',           aliases: ['san pedro de macoris', 'san pedro'] },
  { id: 'LVG',  nombre: 'La Vega',                        aliases: ['la vega', 'jarabacoa', 'constanza'] },
  { id: 'PR',   nombre: 'Puerto Plata',                   aliases: ['puerto plata', 'sosua', 'cabarete'] },
  { id: 'SFM',  nombre: 'San Francisco de Macorís',       aliases: ['san francisco de macoris', 'sfm', 'duarte'] },
  { id: 'AZU',  nombre: 'Azua',                           aliases: ['azua'] },
  { id: 'BNI',  nombre: 'Baní / Peravia',                 aliases: ['bani', 'baní', 'peravia'] },
  { id: 'SJM',  nombre: 'San Juan',                       aliases: ['san juan', 'san juan de la maguana'] },
  { id: 'MAO',  nombre: 'Mao / Valverde',                 aliases: ['mao', 'valverde'] },
  { id: 'COT',  nombre: 'Cotuí / Sánchez Ramírez',        aliases: ['cotui', 'cotuí', 'sanchez ramirez'] },
  { id: 'SAB',  nombre: 'Sabaneta / Santiago Rodríguez',  aliases: ['sabaneta', 'santiago rodriguez'] },
  { id: 'BGV',  nombre: 'Bonao / Monseñor Nouel',         aliases: ['bonao', 'monseigneur nouel', 'monseñor nouel'] },
  { id: 'ELS',  nombre: 'El Seibo',                       aliases: ['el seibo', 'seibo', 'miches'] },
  { id: 'HM',   nombre: 'Hato Mayor',                     aliases: ['hato mayor'] },
  { id: 'MTS',  nombre: 'Monte Plata',                    aliases: ['monte plata'] },
  { id: 'NGA',  nombre: 'Nagua / María Trinidad Sánchez', aliases: ['nagua', 'maria trinidad sanchez'] },
  { id: 'PED',  nombre: 'Pedernales',                     aliases: ['pedernales'] },
  { id: 'BAR',  nombre: 'Barahona',                       aliases: ['barahona'] },
  { id: 'IND',  nombre: 'Independencia',                  aliases: ['independencia', 'jimani', 'jimaní'] },
  { id: 'ELP',  nombre: 'Elías Piña',                     aliases: ['elias pina', 'elías piña', 'comendador'] },
  { id: 'MON',  nombre: 'Montecristi',                    aliases: ['montecristi', 'monte cristi'] },
  { id: 'DAR',  nombre: 'Dajabón',                        aliases: ['dajabon', 'dajabón'] },
  { id: 'SPM2', nombre: 'Samaná',                         aliases: ['samana', 'samaná', 'las terrenas', 'las galeras'] },
];

export function normalizar(str) {
  return (str || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
}

export function detectarProvincia(ciudad) {
  if (!ciudad) return null;
  const norm = normalizar(ciudad);
  for (const prov of PROVINCIAS) {
    if (prov.aliases.some((a) => norm.includes(normalizar(a)))) return prov.id;
  }
  return null;
}

export function provinciaNombre(id) {
  return PROVINCIAS.find((p) => p.id === id)?.nombre || null;
}
