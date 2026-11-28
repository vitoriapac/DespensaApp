// Testes de ponta a ponta do Despensa (Playwright + Chromium) sobre o build em dist/.
// Uso: npm run build && npm test
// Variáveis opcionais: CHROME_PATH (navegador já instalado), HEADED=1 (ver o navegador).
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.map': 'application/json' };
const CSP = "default-src 'none'; script-src 'self' https://www.gstatic.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; style-src 'self' https://fonts.googleapis.com; img-src 'self' data: blob:; font-src https://fonts.gstatic.com; connect-src 'self'; manifest-src 'self'";

// Servidor estático. Com ?csp=1 a página vem com uma política de segurança rígida (sem scripts/estilos inline),
// como a da página publicada no Claude.
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = normalize(decodeURIComponent(url.pathname)).replace(/^\/+/, '') || 'index.html';
  try {
    const body = await readFile(join(DIST, file));
    const headers = { 'content-type': TYPES[extname(file)] || 'application/octet-stream' };
    if (file === 'index.html' && url.searchParams.get('csp')) headers['content-security-policy'] = CSP;
    res.writeHead(200, headers).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: !process.env.HEADED });
let failed = 0, passed = 0;
const errors = [];

async function page(opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 390, height: 844 } });
  // Sem tour e sem Firebase nos testes: o app roda só com o navegador.
  await ctx.addInitScript(() => { try { localStorage.setItem('despensa-tour', '1'); } catch {} });
  await ctx.route(/gstatic\.com\/firebasejs|googleapis\.com/, (r) => r.abort());
  // pdf-lib do node_modules no lugar do CDN (os testes rodam sem internet).
  await ctx.route(/pdf-lib/, async (r) => r.fulfill({ body: await readFile(new URL('../node_modules/pdf-lib/dist/pdf-lib.min.js', import.meta.url)), contentType: 'text/javascript' }));
  if (opts.init) await ctx.addInitScript(opts.init);
  if (opts.expose) for (const [k, fn] of Object.entries(opts.expose)) await ctx.exposeFunction(k, fn);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && /Content Security Policy|is not defined|TypeError/.test(m.text())) errors.push(m.text()); });
  await p.goto(BASE + (opts.query || ''));
  await p.waitForTimeout(300);
  return p;
}
const state = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('despensa-v2')));
const go = (p, h) => p.evaluate((h) => { location.hash = h; }, h).then(() => p.waitForTimeout(120));

async function test(name, fn) {
  const before = errors.length;
  try {
    await fn();
    if (errors.length > before) throw new Error('Erros na página: ' + errors.slice(before).join(' | '));
    passed++; console.log('  ✓', name);
  } catch (e) { failed++; console.log('  ✗', name, '\n    ', e.message); }
}
function eq(a, b, msg) { if (a !== b) throw new Error(`${msg}: esperado ${b}, veio ${a}`); }
function ok(v, msg) { if (!v) throw new Error(msg); }

console.log('Despensa · testes');

await test('todas as telas abrem sem erro, inclusive com política de segurança rígida', async () => {
  const p = await page({ query: '?csp=1' });
  for (const [h, title] of [['inicio', 'Sua despensa hoje'], ['congelador', 'Congelador'], ['agenda', 'Agenda'], ['cozinhar', 'Cozinhar'], ['compras', 'Compras'], ['ingredientes', 'Ingredientes em casa'], ['receitas', 'Receitas'], ['relatorios', 'Relatórios']]) {
    await go(p, h);
    eq((await p.textContent('h1')).trim(), title, `título de #${h}`);
  }
  await p.click('.tabs .tabfab');
  ok(await p.isVisible('text=Registrar lote'), 'menu + não abriu (eventos bloqueados?)');
  await p.context().close();
});

await test('produção de 24 marmitas, reserva, consumo único, cancelamento e persistência', async () => {
  const p = await page();
  await p.click('text=Começar do zero'); await p.click('text=Apagar exemplos');
  let s = await state(p); eq(s.lots.length, 0, 'lotes após começar do zero');
  await go(p, 'agenda'); await p.click('button:has-text("Escala")'); await p.click('text=Aplicar escala');
  s = await state(p); ok(Object.values(s.days).filter((d) => d.type === 'work').length > 40, 'escala 5x2 aplicada');
  await go(p, 'cozinhar');
  for (const r of ['r1', 'r2', 'r3', 'r4', 'r5', 'r6']) await p.evaluate((r) => { for (let i = 0; i < 4; i++) A.tgt(r, 1); }, r);
  s = await state(p); eq(Object.values(s.prod.targets).reduce((a, b) => a + b, 0), 24, 'porções planejadas');
  await p.click('button:has-text("Gerar lista de compras")');
  s = await state(p); ok(s.shopping.items.length > 20, 'lista de compras gerada');
  await p.evaluate(() => A.ck('plano'));
  const kg = s.shopping.items.find((i) => i.name === 'frango'); eq(kg.q, 1600, 'frango somado (800 g × 2 receitas)');
  await p.click('button:has-text("Finalizar produção")'); await p.click('text=Adicionar ao congelador');
  await p.waitForTimeout(200); await p.keyboard.press('Escape');
  s = await state(p); eq(s.lots.reduce((a, l) => a + l.qty, 0), 24, 'marmitas no congelador');
  await go(p, 'agenda'); await p.click('button:has-text("Planejar automático")'); await p.click('text=Próximos 30 dias');
  s = await state(p); const planned = s.meals.filter((m) => m.status === 'planned'); ok(planned.length >= 15, 'planejamento automático');
  for (let i = 1; i < planned.length; i++) ok(planned[i].rid !== planned[i - 1].rid || planned[i].date !== planned[i - 1].date, 'repetição');
  await p.evaluate((id) => { A.consume(id); A.consume(id); }, planned[0].id);
  s = await state(p); eq(s.lots.reduce((a, l) => a + l.qty, 0), 23, 'consumo duplo dá baixa uma vez');
  await p.evaluate((id) => A.cancel(id), planned[1].id);
  s = await state(p); eq(s.meals.filter((m) => m.status === 'planned').length, planned.length - 2, 'cancelar libera a reserva');
  await p.reload(); await p.waitForTimeout(300);
  s = await state(p); eq(s.lots.reduce((a, l) => a + l.qty, 0), 23, 'dados preservados após recarregar');
  await p.context().close();
});

await test('ingredientes em casa são descontados da lista e baixados ao produzir', async () => {
  const p = await page();
  await go(p, 'cozinhar');
  await p.click('button:has-text("Gerar lista de compras")');
  let s = await state(p);
  ok(s.shopping.items.find((i) => i.name === 'cenoura')?.have, 'cenoura marcada como em casa');
  ok(s.shopping.items.some((i) => i.est > 0), 'estimativa de preço pelas compras anteriores');
  await p.evaluate(() => A.ck('plano')); await p.click('button:has-text("Finalizar produção")'); await p.click('text=Adicionar ao congelador');
  s = await state(p); ok(!s.pantry.find((x) => x.name === 'cenoura'), 'cenoura usada saiu de Em casa');
  await p.context().close();
});

await test('etiquetas em PDF, monte sua marmita e escolha de foto', async () => {
  const p = await page({ viewport: { width: 1280, height: 900 } });
  await go(p, 'congelador'); await p.click('button:has-text("Etiquetas")');
  const dl = p.waitForEvent('download', { timeout: 15000 }).catch(() => null);
  
  await p.click('button:has-text("Gerar PDF")');
  const d = await dl; ok(d && /\.pdf$/.test(d.suggestedFilename()), 'PDF de etiquetas baixado: ' + (await p.textContent('#lbMsg')));
  await p.keyboard.press('Escape');
  await go(p, 'receitas'); await p.click('button:has-text("Monte sua marmita")'); await p.click('button:has-text("Criar receita")');
  let s = await state(p); ok(/ com /.test(s.recipes.at(-1).name), 'receita combinada criada');
  await p.keyboard.press('Escape');
  await p.click('.rcard >> nth=1'); await p.click('.panel button:has-text("Editar")');
  await p.click('.ptile[data-k="empanado"]'); await p.click('.panel button:has-text("Salvar receita")');
  s = await state(p); eq(s.recipes[1].photo, 'empanado', 'foto da galeria salva');
  ok(await p.evaluate(() => [...document.images].some((i) => i.src.includes('fotos/') && i.naturalWidth > 0)), 'fotos carregam');
  await p.context().close();
});

await test('sincronização mescla alterações feitas em dois aparelhos', async () => {
  const store = {};
  const fake = `window.claude={use:async n=>{if(n==='user')return{id:async()=>'u1'};if(n!=='db')return null;
    const mk=p=>({get:async()=>{const v=await window.__get(p);return{exists:!!v,data:()=>v}},set:async d=>window.__set(p,d),delete:async()=>window.__set(p,null)});
    return{collection:c=>({doc:id=>mk(c+'/'+id),onSnapshot:(cb)=>{let last='';const f=async()=>{const all=await window.__all(c);const k=JSON.stringify(all);if(k!==last){last=k;cb({metadata:{fromCache:false},docs:Object.entries(all).map(([id,v])=>({id,exists:true,data:()=>v}))})}};f();setInterval(f,250);return()=>{}}})}}};`;
  const expose = {
    __get: (p) => store[p] || null,
    __set: (p, d) => { if (d) store[p] = d; else delete store[p]; },
    __all: (c) => Object.fromEntries(Object.entries(store).filter(([k]) => k.startsWith(c + '/')).map(([k, v]) => [k.slice(c.length + 1), v])),
  };
  const a = await page({ init: fake, expose }); await a.waitForTimeout(800);
  const b = await page({ init: fake, expose }); await b.waitForTimeout(800);
  await go(a, 'ingredientes'); await go(b, 'ingredientes');
  await a.fill('#pnI', '1 kg feijão'); await b.fill('#pnI', '500 g tomate');
  await Promise.all([a.click('form button:has-text("Adicionar")'), b.click('form button:has-text("Adicionar")')]);
  const names = (s) => s.pantry.map((x) => x.name);
  for (let i = 0; i < 20; i++) { await a.waitForTimeout(500); const x = names(await state(a)), y = names(await state(b)); if (x.includes('tomate') && y.includes('feijão')) break; }
  const sa = await state(a), sb = await state(b);
  ok(names(sa).includes('feijão') && names(sa).includes('tomate'), 'aparelho A tem os dois itens: ' + names(sa));
  ok(names(sb).includes('feijão') && names(sb).includes('tomate'), 'aparelho B tem os dois itens');
  await a.context().close(); await b.context().close();
});

await test('layout não estoura a largura em celular pequeno e tem 2 e 3 colunas no computador', async () => {
  for (const [w, cols] of [[360, 1], [1280, 2], [1680, 3]]) {
    const p = await page({ viewport: { width: w, height: 900 } });
    eq(await p.locator('.hcol').count(), cols, `colunas em ${w}px`);
    for (const h of ['inicio', 'congelador', 'agenda', 'compras', 'receitas']) {
      await go(p, h);
      ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `#${h} estoura ${w}px`);
    }
    await p.context().close();
  }
});

await browser.close(); server.close();
console.log(`\n${passed} passaram, ${failed} falharam`);
process.exit(failed ? 1 : 0);
