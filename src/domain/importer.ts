// Importar receita: lê um texto colado (site, WhatsApp, caderno) e separa nome, rendimento, tempo, ingredientes e passos.
import { norm } from '../core/utils';
import type { Ingredient } from '../data/types';
import { catOf, parseIng } from './ingredients';

export interface ImportedRecipe { name: string; yield: number; time: number; protein: string; ingredients: Ingredient[]; steps: string[] }

const H_ING = /^(ingredientes?|lista de ingredientes|voce vai precisar de)\b/;
const H_STEP = /^(modo de preparo|preparo|como fazer|modo de fazer|instrucoes|passo a passo|preparacao)\b/;
const H_OTHER = /^(dicas?|observacoes|notas?|sugestao|informacoes nutricionais)\b/;
const BULLET = /^([-•*·–]|\d+[.)-]|passo\s*\d+[:.)-]?)\s*/i;

/** Primeira proteína reconhecida entre os ingredientes, no formato das categorias do app. */
export function guessProtein(ings: Ingredient[]): string {
  for (const i of ings) {
    if (catOf(i.n) !== 'Carnes e proteínas') continue;
    const n = norm(i.n);
    if (/frango|peito|sobrecoxa|coxa/.test(n)) return 'Frango';
    if (/peixe|merluza|tilapia|salmao|atum|bacalhau|camarao/.test(n)) return 'Peixe';
    if (/suin|porco|lombo|linguica|bacon|pernil/.test(n)) return 'Suína';
    if (/ovo/.test(n)) return 'Ovos';
    if (/tofu/.test(n)) return 'Vegetariana';
    return 'Bovina';
  }
  return 'Vegetariana';
}

export function parseRecipeText(txt: string): ImportedRecipe {
  const lines = String(txt || '').replace(/\r/g, '').split('\n').map((l) => l.trim());
  let name = '', yieldN = 0, time = 0, mode = '';
  const ingredients: Ingredient[] = [], steps: string[] = [];
  for (const raw of lines) {
    if (!raw) continue;
    const l = raw.replace(/^#+\s*/, '').replace(/\*\*/g, '');
    const low = norm(l).replace(/[:：]\s*$/, '').trim();
    const y = l.match(/(?:rende|rendimento|serve|porcoes|porções)\D{0,15}?(\d+)/i) || l.match(/^(\d+)\s*por[cç][oõ]es/i);
    if (y && !yieldN && /^(rende|rendimento|serve|\d+\s*por)/i.test(norm(l))) { yieldN = +y[1]; continue; }
    const tm = l.match(/^(?:tempo(?: de preparo)?|preparo em)\D{0,10}?(\d+)\s*(h|hora|min)/i);
    if (tm && !time) { time = +tm[1] * (/^h/i.test(tm[2]) ? 60 : 1); continue; }
    if (H_ING.test(low)) { mode = 'ing'; continue; }
    if (H_STEP.test(low)) { mode = 'step'; continue; }
    if (H_OTHER.test(low)) { mode = 'other'; continue; }
    if (!name && !mode) { name = l.replace(/[:：]\s*$/, ''); continue; }
    if (mode === 'other') continue;
    const looksIng = /^([-•*·–]\s*)?(\d|½|¼|¾|⅓|⅔|uma?\s|meia\s|sal\b|pimenta\b|azeite\b)/i.test(l) && l.length < 90 && !/\b(minutos?|forno|refogue|misture|cozinhe|adicione|leve)\b/i.test(l);
    if (mode === 'ing' || (!mode && looksIng)) {
      const i = parseIng(l.replace(/^uma?\s/i, '1 ').replace(/^meia\s/i, '0.5 '));
      if (i && i.n) ingredients.push(i);
      continue;
    }
    const st = l.replace(BULLET, '').trim();
    if (st) steps.push(st);
  }
  return { name: name || 'Receita importada', yield: yieldN || 4, time, protein: guessProtein(ingredients), ingredients, steps };
}
