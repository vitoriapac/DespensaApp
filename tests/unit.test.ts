// Testes de unidade das regras puras (rodam no Node, sem navegador): npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catOf, fmtQ, parseIng } from '../src/domain/ingredients';
import { guessProtein, parseRecipeText } from '../src/domain/importer';
import { nutrition } from '../src/domain/nutrition';

test('parseIng: formatos comuns de receita', () => {
  assert.deepEqual(parseIng('800 g frango'), { q: 800, u: 'g', n: 'frango' });
  assert.deepEqual(parseIng('1 kg de batata'), { q: 1000, u: 'g', n: 'batata' });
  assert.deepEqual(parseIng('500g de carne moída'), { q: 500, u: 'g', n: 'carne moída' });
  assert.deepEqual(parseIng('- 2 colheres (sopa) de azeite'), { q: 2, u: 'colher', n: 'azeite' });
  assert.deepEqual(parseIng('1 colher de chá de cúrcuma'), { q: 1, u: 'colher-chá', n: 'cúrcuma' });
  assert.deepEqual(parseIng('½ xícara (chá) de arroz'), { q: 0.5, u: 'xícara', n: 'arroz' });
  assert.deepEqual(parseIng('1 1/2 l de caldo'), { q: 1500, u: 'ml', n: 'caldo' });
  assert.deepEqual(parseIng('2 dentes de alho'), { q: 2, u: 'dente', n: 'alho' });
  assert.deepEqual(parseIng('3 cebolas'), { q: 3, u: 'un', n: 'cebolas' });
  assert.deepEqual(parseIng('sal a gosto'), { q: null, u: '', n: 'sal' });
  assert.equal(parseIng('   '), null);
});

test('fmtQ e catOf', () => {
  assert.equal(fmtQ(1600, 'g'), '1,6 kg');
  assert.equal(fmtQ(250, 'g'), '250 g');
  assert.equal(fmtQ(2, 'colher'), '2 colheres');
  assert.equal(catOf('creme de leite'), 'Laticínios');
  assert.equal(catOf('leite de coco'), 'Molhos');
  assert.equal(catOf('pimentão'), 'Hortifruti');
  assert.equal(catOf('filé-mignon suíno'), 'Carnes e proteínas');
  assert.equal(catOf('farinha de rosca'), 'Grãos e massas');
});

test('importar receita com títulos de seção', () => {
  const r = parseRecipeText(`Frango ao curry
Rende 6 porções
Tempo de preparo: 45 min

Ingredientes:
- 800 g de peito de frango
- 1 xícara (chá) de arroz
- 200 ml de leite de coco
- sal a gosto

Modo de preparo
1. Doure o frango.
2. Junte o leite de coco e cozinhe.

Dicas
Congela bem.`);
  assert.equal(r.name, 'Frango ao curry');
  assert.equal(r.yield, 6);
  assert.equal(r.time, 45);
  assert.equal(r.protein, 'Frango');
  assert.equal(r.ingredients.length, 4);
  assert.deepEqual(r.ingredients[0], { q: 800, u: 'g', n: 'peito de frango' });
  assert.deepEqual(r.steps, ['Doure o frango.', 'Junte o leite de coco e cozinhe.']);
});

test('importar receita sem títulos (estilo WhatsApp)', () => {
  const r = parseRecipeText(`Escondidinho de carne
500 g carne moída
1 kg mandioca
Cozinhe a mandioca e amasse.
Refogue a carne e monte em camadas.`);
  assert.equal(r.name, 'Escondidinho de carne');
  assert.equal(r.ingredients.length, 2);
  assert.equal(r.steps.length, 2);
  assert.equal(r.protein, 'Bovina');
  assert.equal(guessProtein([{ q: 1, u: 'un', n: 'filé de tilápia' }]), 'Peixe');
});

test('nutrição estimada por porção (TACO)', () => {
  const x = nutrition({ yield: 4, ingredients: [
    { q: 800, u: 'g', n: 'frango' }, { q: 200, u: 'g', n: 'arroz' }, { q: 700, u: 'g', n: 'brócolis' }, { q: 3, u: 'colher-chá', n: 'curry' },
  ] });
  // frango 800 g: 952 kcal / 172 g prot · arroz 200 g: 716 kcal / 14,4 g · brócolis 700 g: 175 kcal / 25,2 g / 20,3 g fibra
  assert.equal(x.kcal, Math.round((952 + 716 + 175) / 4));
  assert.equal(x.prot, Math.round((172 + 14.4 + 25.2) / 4));
  assert.equal(x.of, 3, 'temperos não contam');
  assert.ok(x.reliable);
  const partial = nutrition({ yield: 2, ingredients: [{ q: 1, u: 'un', n: 'ingrediente desconhecido' }, { q: 100, u: 'g', n: 'arroz' }] });
  assert.equal(partial.reliable, false);
});
