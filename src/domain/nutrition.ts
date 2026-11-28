// Nutrição estimada por porção: kcal, proteína e fibra.
// Valores médios por 100 g de alimentos crus da Tabela Brasileira de Composição de Alimentos (TACO/Unicamp).
// É uma estimativa: não considera perdas no preparo, marcas nem quantidades "a gosto".
import { norm } from '../core/utils';
import type { Recipe } from '../data/types';
import { catOf } from './ingredients';

/** [termos que identificam o alimento, kcal, proteína (g), fibra (g)] por 100 g. A ordem importa: específicos antes. */
const FOODS: [string[], number, number, number][] = [
  [['batata-doce', 'batata doce'], 118, 1.3, 2.6],
  [['creme de leite'], 221, 1.5, 0],
  [['leite de coco'], 166, 1.0, 0.7],
  [['farinha de rosca'], 371, 11.4, 4.8],
  [['molho de tomate', 'extrato de tomate'], 38, 1.4, 1.5],
  [['couve-flor', 'couve flor'], 23, 1.9, 2.4],
  [['alho-poro', 'alho poro'], 32, 1.4, 2.5],
  [['file-mignon suino', 'lombo', 'suino', 'porco', 'pernil'], 176, 22.6, 0],
  [['linguica'], 227, 16.1, 0],
  [['contrafile'], 157, 24.0, 0],
  [['frango', 'peito', 'sobrecoxa', 'coxa'], 119, 21.5, 0],
  [['merluza', 'tilapia', 'peixe', 'pescada'], 89, 16.6, 0],
  [['salmao'], 170, 19.3, 0],
  [['patinho', 'bife', 'carne moida', 'alcatra', 'acem', 'musculo', 'maminha', 'carne'], 133, 21.7, 0],
  [['ovo'], 143, 13.0, 0],
  [['arroz integral'], 360, 7.3, 4.8],
  [['arroz'], 358, 7.2, 1.6],
  [['macarrao', 'espaguete', 'massa', 'penne'], 371, 10.0, 2.9],
  [['lentilha'], 339, 23.2, 16.9],
  [['grao-de-bico', 'grao de bico'], 355, 21.2, 12.4],
  [['feijao'], 329, 20.0, 18.4],
  [['cuscuz', 'flocao'], 359, 7.2, 5.5],
  [['mandioca', 'aipim', 'macaxeira'], 151, 1.1, 1.9],
  [['batata'], 64, 1.8, 1.2],
  [['brocolis'], 25, 3.6, 2.9],
  [['vagem'], 25, 1.8, 2.4],
  [['abobrinha'], 19, 1.1, 1.4],
  [['cenoura'], 34, 1.3, 3.2],
  [['couve'], 27, 2.9, 3.1],
  [['ervilha'], 74, 4.6, 5.1],
  [['pimentao'], 21, 1.1, 2.6],
  [['cebola'], 39, 1.7, 2.2],
  [['alho'], 113, 7.0, 4.3],
  [['tomate'], 15, 1.1, 1.2],
  [['laranja'], 37, 1.0, 0.8],
  [['espinafre'], 16, 2.0, 2.1],
  [['abobora'], 29, 1.4, 1.6],
  [['parmesao'], 453, 35.6, 0],
  [['mucarela', 'mussarela', 'queijo'], 330, 22.6, 0],
  [['leite'], 61, 3.2, 0],
  [['manteiga'], 726, 0.4, 0],
  [['azeite', 'oleo'], 884, 0, 0],
];
/** Peso médio em gramas de 1 unidade quando a receita usa "un". */
const UNIT_WEIGHT: [string, number][] = [['ovo', 50], ['cebola', 150], ['alho-poro', 150], ['laranja', 180], ['tomate', 100], ['batata', 150], ['cenoura', 120], ['pimentao', 150], ['limao', 70], ['abobrinha', 250]];
/** Gramas aproximados por medida caseira. */
const MEASURE: Record<string, number> = { colher: 15, 'colher-chá': 5, xícara: 160, dente: 5, lata: 300, pacote: 500, maço: 250, fatia: 20, copo: 200, pitada: 0.5 };

export function foodOf(name: string) {
  const n = norm(name);
  return FOODS.find(([keys]) => keys.some((k) => n.includes(k)));
}
function grams(q: number, u: string, name: string): number | null {
  if (u === 'g' || u === 'ml') return q;
  if (u === 'un') { const n = norm(name); const w = UNIT_WEIGHT.find(([k]) => n.includes(k)); return w ? q * w[1] : null; }
  return MEASURE[u] != null ? q * MEASURE[u] : null;
}

export interface Nutrition { kcal: number; prot: number; fib: number; n: number; of: number; reliable: boolean }

/** Nutrição estimada por porção. reliable = pelo menos 70% dos ingredientes (sem temperos) reconhecidos. */
export function nutrition(r: Pick<Recipe, 'ingredients' | 'yield'>): Nutrition {
  let kcal = 0, prot = 0, fib = 0, n = 0, of = 0;
  for (const i of r.ingredients) {
    if (catOf(i.n) === 'Temperos' || /^(sal|agua)\b/.test(norm(i.n))) continue;
    of++;
    const f = foodOf(i.n);
    const g = i.q == null ? null : grams(i.q, i.u, i.n);
    if (!f || g == null) continue;
    n++; kcal += f[1] * g / 100; prot += f[2] * g / 100; fib += f[3] * g / 100;
  }
  const y = Math.max(1, +r.yield || 1);
  return { kcal: Math.round(kcal / y), prot: Math.round(prot / y), fib: Math.round(fib / y * 10) / 10, n, of, reliable: of > 0 && n / of >= 0.7 };
}
