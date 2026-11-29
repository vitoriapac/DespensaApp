// Modelo de dados do Despensa. O estado inteiro é um objeto State salvo no navegador e sincronizado.

/** Ingrediente de receita. q em unidade base (g, ml, un...) ou null quando não há quantidade. */
export interface Ingredient { q: number | null; u: string; n: string }

export interface Recipe {
  id: string; name: string; protein: string; category: string; desc: string;
  yield: number; time: number; difficulty: string; cost: number; bestDays: number;
  ingredients: Ingredient[]; steps: string[]; sides: string; freeze: string; reheat: string; notes: string;
  fav: boolean; rating: number; archived: boolean;
  /** Chave de uma foto da galeria (fotos/<chave>.jpg) ou '' para ilustração. */
  photo?: string;
}

/** Lote no congelador. qty é o estoque físico restante (fonte única de verdade do estoque). */
export interface Lot {
  id: string; rid: string; rname: string; qty: number; produced: number;
  made: string; frozen: string; best: string; loc: string; weight: number; notes: string;
}

export type MealStatus = 'planned' | 'thawing' | 'done' | 'cancelled';
/** Reserva de uma marmita para um dia. Só 'done' dá baixa no lote. */
export interface Meal { id: string; date: string; rid: string; rname: string; status: MealStatus; lot?: string; doneAt?: number }

export type MoveType = 'produce' | 'consume' | 'discard' | 'adjust' | 'unconsume';
export interface Move { id: string; ts: number; type: MoveType | string; rid: string; rname: string; lot: string; qty: number; note: string }

export type DayType = '' | 'work' | 'off' | 'vacation' | 'holiday' | 'nolunch';
export interface PantryItem { id: string; name: string; q: number | null; u: string; cat: string; bought: string; exp: string }
export interface ShopItem { id: string; name: string; q: number | null; u: string; cat: string; done: boolean; have: boolean; price: number; est?: number; note?: string; src: 'plan' | 'manual' | string }
export interface ProdRecord { id: string; date: string; items: { rid: string; rname: string; q: number }[] }
export interface PriceRecord { d: string; p: number; q: number; u: string }

export interface State {
  v: number;
  /** Momento da última alteração (ms). 0 = dados de exemplo ainda não tocados. */
  updated: number;
  sample: boolean;
  recipes: Recipe[];
  lots: Lot[];
  meals: Meal[];
  days: Record<string, { type: DayType | string }>;
  moves: Move[];
  shopping: { items: ShopItem[]; created: string };
  shopHist: { date: string; count: number; total: number }[];
  pantry: PantryItem[];
  prices: Record<string, PriceRecord[]>;
  prod: { start: string; end: string; safety: number; targets: Record<string, number>; check: Record<string, boolean>; at?: string };
  schedule: { p: string; start: string; months: number; wd: number[] } | null;
  /** Produções finalizadas, mais recentes no fim (até 20), para "Repetir produção". */
  prodHist: ProdRecord[];
  /** Preço de uma refeição fora, para calcular a economia nos Relatórios. */
  outPrice?: number;
  [extra: string]: any;
}

/** Estado da interface (não é salvo nem sincronizado). */
export interface UiState {
  view: string; month: string; sel: string; calMode: string; week: string | null;
  multi: boolean; msel: Set<string>; rq: string; rf: string; lf: string; ck: string; rp: string;
  portions: Record<string, number>;
  fv?: string; rsel?: string; lsel?: string; mkHide?: boolean; recFile?: File | null; lotFile?: File | null; _keep?: boolean;
  [extra: string]: any;
}
