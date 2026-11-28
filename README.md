# Despensa

Comida de verdade, rotina mais leve.

App pessoal para organizar marmitas congeladas: receitas, congelador por lotes, agenda de trabalho, plano de produção, lista de compras, ingredientes em casa, etiquetas e relatórios. Funciona no celular e no computador, pode ser instalado como app (PWA) e sincroniza pelo Firebase com login Google.

Site: https://vitoriapac.github.io/DespensaApp/

## Como rodar no computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install          # instala esbuild, TypeScript, Playwright e pdf-lib
npm run dev          # abre em http://localhost:8000 e recompila a cada alteração
npm run typecheck    # confere os tipos (TypeScript)
npm run build        # gera a versão final em dist/
npm test             # testes de ponta a ponta sobre dist/ (rode o build antes)
npm run check        # tudo acima em sequência
```

Na primeira vez, para os testes, rode também `npx playwright install chromium`.

## Publicação

Cada envio para a branch `main` dispara o GitHub Actions (`.github/workflows/deploy.yml`), que confere os tipos, gera o build, roda os testes e publica a pasta `dist/` no GitHub Pages. Se algum teste falhar, o site não é atualizado.

Configuração única no GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Estrutura

```
src/
  main.ts            ponto de entrada: junta as ações e inicia o app
  index.html         página base (o build copia para dist/)
  styles/            base · components · views · overlays · visual (main.css importa na ordem)
  app/router.ts      rotas (#inicio, #congelador...), estado da interface e render()
  core/              utilidades, ícones, eventos (data-onclick), arquivos, registro de ações (A)
  data/
    types.ts         modelo de dados (State, Recipe, Lot, Meal...)
    store.ts         estado atual, commit (salvar + sincronizar + redesenhar), desfazer
    sync.ts          sincronização com mescla item a item; adaptador do Claude
    firebase.ts      login Google e Firestore (site)
    config.ts        configuração do Firebase
    seed.ts          receitas iniciais, dados de exemplo, migração de versões antigas
    backup.ts        importar backup (substituir ou mesclar)
  domain/            regras de negócio sem tela: estoque e reservas, ingredientes e unidades,
                     ingredientes em casa e preços, cronograma, planejamento automático, monte sua marmita
  ui/                peças de interface: ilustrações e fotos, janelas, tema, timers, etiquetas em PDF
  views/             uma função por tela, que devolve o HTML: home, freezer, agenda, cook, shopping,
                     pantry, crono, recipes, reports
  actions/           o que cada botão faz, agrupado por tela (chamado via A.nome() no HTML)
public/              arquivos copiados como estão: fotos, ícones, manifesto e service worker
tests/run.mjs        testes de ponta a ponta (Playwright)
firestore.rules      regras de segurança do Firestore
```

**Como as peças conversam:** uma tela (`views/`) só lê o estado e monta HTML. Os botões chamam `A.algumaCoisa()`, definido em `actions/`. A ação altera `s` (o estado) usando as regras de `domain/` e chama `commit()`, que salva no aparelho, agenda a sincronização e redesenha a tela.

**Por que `onclick="A.x()"` funciona com política de segurança rígida:** `core/dom.ts` troca esses atributos por `data-onclick` antes de inserir o HTML e executa a ação por delegação de eventos, sem `eval`.

## Firebase (login e sincronização)

1. No [console do Firebase](https://console.firebase.google.com), crie o projeto.
2. **Authentication → Método de login → Google**: ative.
3. **Authentication → Configurações → Domínios autorizados**: adicione `vitoriapac.github.io`.
4. **Firestore Database → Criar banco** (São Paulo, modo de produção) e, na aba **Regras**, cole `firestore.rules` e publique.
5. **Configurações do projeto → Seus apps → Web**: copie o `firebaseConfig` para `src/data/config.ts`.

Os dados ficam em `users/{uid}/app/state`, e as fotos próprias em `users/{uid}/photos`. Cada aparelho guarda uma cópia local e funciona sem internet. Mudanças de aparelhos diferentes são mescladas item a item; se o mesmo item mudar nos dois, vale a alteração deste aparelho. Antes de mesclar, importar ou apagar tudo, o app guarda uma cópia em **Relatórios → Versões neste aparelho**.

## Regras de negócio

- **Estoque físico** = soma das unidades dos lotes. **Reservada** = marmita planejada ou descongelando. **Livre** = físico − reservadas.
- Reservar não dá baixa. Confirmar o consumo tira 1 unidade do lote que vence primeiro, e confirmar duas vezes não gera baixa dupla.
- Cancelar uma reserva libera a unidade. Desfazer um consumo devolve a unidade ao lote.
- O estoque nunca fica negativo, e não é possível dar baixa em unidades reservadas sem cancelar a reserva antes.
- Mudar a agenda não apaga marmitas físicas. Editar ou arquivar uma receita não altera lotes nem histórico, porque cada lote e refeição guarda o nome da receita.
- A lista de compras soma g com kg e ml com l, nunca junta unidades incompatíveis e desconta o que está em **Ingredientes em casa** com o mesmo nome e unidade.
- O custo da receita usa os preços pagos nas últimas compras quando pelo menos 60% dos ingredientes (sem contar temperos) têm preço. Se não, usa o custo informado à mão.
- Datas são tratadas no fuso local do aparelho.
