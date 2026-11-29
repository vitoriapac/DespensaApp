# Despensa

[![Build, testes e publicação](https://github.com/vitoriapac/DespensaApp/actions/workflows/deploy.yml/badge.svg)](https://github.com/vitoriapac/DespensaApp/actions/workflows/deploy.yml)

Comida de verdade, rotina mais leve.

App pessoal para organizar marmitas congeladas: receitas, congelador por lotes, agenda de trabalho, plano de produção, lista de compras, ingredientes em casa, etiquetas e relatórios. Funciona no celular e no computador, pode ser instalado como app (PWA) e sincroniza pelo Firebase com login Google.

Site: https://vitoriapac.github.io/DespensaApp/

## Funções

- **Início:** marmita de hoje, o que descongelar para amanhã, quantos dias de trabalho o estoque cobre, avisos e compras.
- **Congelador:** lotes por validade ou por gaveta, com barra de validade, foto do lote e etiquetas em PDF.
- **Agenda:** escalas (5x2, 6x1, 12x36), reservas, planejamento automático, mês e semana.
- **Cozinhar:** quantas marmitas faltam no período, **cardápio sugerido**, **repetir uma produção anterior**, lista de compras, ingredientes em casa e cronograma com timers.
- **Receitas:** fotos, **importar receita colada** (site, WhatsApp), ajuste de porções, **nutrição estimada** (kcal, proteína e fibra por porção) e monte sua marmita.
- **Relatórios:** consumo, desperdício, custos, variedade e médias nutricionais estimadas.

## Uso rápido e computador

### Instalar como aplicativo

Abra o site pelo navegador e aguarde o primeiro carregamento. No Android, use **Instalar app** ou **Adicionar à tela inicial** no menu do Chrome. No iPhone ou iPad, abra no Safari e escolha **Compartilhar → Adicionar à Tela de Início**. No computador, use o botão de instalação na barra de endereço ou o menu do navegador. As opções podem variar conforme o navegador.

Depois da primeira abertura com internet, o aplicativo e as fotos da galeria ficam disponíveis offline. Faça backups e entre na mesma conta para sincronizar seus dados entre aparelhos; fotos próprias remotas precisam ser carregadas no aparelho para aparecerem sem conexão.

- **Deslizar o card** (Congelador e "Consumir primeiro"): para a direita marca que você comeu uma; para a esquerda reserva para amanhã e marca como descongelando. No computador, os botões **Comi** e **Amanhã** fazem o mesmo.
- **Comi uma do congelador** no card Hoje, mesmo sem planejamento.
- **Busca em tudo**: lupa no topo, `Ctrl K` ou `/`. Setas escolhem, Enter abre.
- **Telas largas (a partir de 1200 px)**: Receitas e Congelador mostram a lista e o detalhe lado a lado.
- **Atalhos**: `N` novo item da tela · `C` comi uma marmita · `1`–`8` trocar de tela · `J`/`K` próximo/anterior · `?` lista de atalhos.
- **Agenda**: arraste uma marmita para outro dia (mouse ou trackpad).
- **Cores por proteína**: uma cor fixa para cada proteína em todo o app (paleta conferida para daltonismo entre cores vizinhas; a proteína sempre aparece também com ícone e nome).

## Como rodar no computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm ci               # instala as versões exatas registradas no package-lock.json
npm run dev          # abre em http://localhost:8000 e recompila a cada alteração
npm run typecheck    # confere os tipos (TypeScript)
npm run build        # gera a versão final em dist/
npm test             # testes de unidade + testes de ponta a ponta sobre dist/ (rode o build antes)
npm run test:unit    # só as regras (Node, sem navegador)
npm run test:e2e     # só os testes no navegador
npm run test:firebase # regras, transações e reconexão nos emuladores (requer Java 21)
npm run check        # tipos, build, testes unitários e de navegador
```

Na primeira vez, para os testes, rode também `npx playwright install chromium`.

## Publicação

Cada envio para a branch `main` (e cada pull request) dispara o GitHub Actions (`.github/workflows/deploy.yml`), que confere os tipos, gera o build e roda os testes de unidade e de ponta a ponta. Na `main`, se tudo passar, publica a pasta `dist/` no GitHub Pages. Se algum teste falhar, o site não é atualizado e as capturas das telas com problema ficam disponíveis na execução, em **falhas-dos-testes**.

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
tests/unit.test.ts   testes de unidade: leitura de ingredientes, importação de receita, nutrição
tests/run.mjs        testes de ponta a ponta (Playwright): fluxos completos no navegador
firestore.rules      regras de segurança do Firestore
storage.rules        regras de segurança do Firebase Storage (fotos)
```

**Como as peças conversam:** uma tela (`views/`) só lê o estado e monta HTML. Os botões chamam `A.algumaCoisa()`, definido em `actions/`. A ação altera `s` (o estado) usando as regras de `domain/` e chama `commit()`, que salva no aparelho, agenda a sincronização e redesenha a tela.

**Por que `onclick="A.x()"` funciona com política de segurança rígida:** `core/dom.ts` troca esses atributos por `data-onclick` antes de inserir o HTML e executa a ação por delegação de eventos, sem `eval`.

## Firebase (login e sincronização)

1. No [console do Firebase](https://console.firebase.google.com), crie o projeto.
2. **Authentication → Método de login → Google**: ative.
3. **Authentication → Configurações → Domínios autorizados**: adicione `vitoriapac.github.io`.
4. **Firestore Database → Criar banco** (São Paulo, modo de produção) e, na aba **Regras**, cole `firestore.rules` e publique.
5. **Configurações do projeto → Seus apps → Web**: copie o `firebaseConfig` para `src/data/config.ts`.

### Fotos no Firebase Storage (opcional)

As fotos tiradas no app vão para o Firebase Storage, e o banco guarda só o endereço. Isso evita o limite de 1 MB por documento do Firestore e deixa a sincronização mais leve.

O Firebase passou a exigir o plano **Blaze** (pago por uso) para usar o Storage. Há uma faixa de uso sem custo, mas é preciso cadastrar um cartão. Para ativar:

1. No console do Firebase, **Fazer upgrade → Blaze**. Se quiser, crie um alerta de orçamento baixo (por exemplo, R$ 5) em **Uso e faturamento**.
2. **Storage → Começar**, escolha a região e crie o bucket.
3. Na aba **Regras** do Storage, cole `storage.rules` e publique.

Sem o Storage, o app continua funcionando: as fotos ficam no próprio Firestore, como antes. Quando o Storage é ativado, as fotos antigas migram sozinhas. Em **Relatórios → Sincronização** aparece onde as fotos estão sendo guardadas.

### Onde ficam os dados

Os dados ficam em `users/{uid}/app/state`; as fotos, em `users/{uid}/photos` (Firestore) ou `users/{uid}/photos/*.jpg` (Storage). Cada aparelho guarda uma cópia local e funciona sem internet. Mudanças de aparelhos diferentes são mescladas item a item; se o mesmo item mudar nos dois, vale a alteração deste aparelho. Cada gravação guarda de qual versão partiu (`parent`). Se dois aparelhos gravarem ao mesmo tempo, o app percebe que as versões divergiram e mescla as duas a partir do ancestral comum, sem perder o que cada um incluiu. Atualizações vindas de outro aparelho não apagam o que você está digitando. Antes de mesclar, importar ou apagar tudo, o app guarda uma cópia em **Relatórios → Versões neste aparelho**.

### Testes com Firebase local

`npm run test:firebase` inicia os emuladores Firestore e Storage com o projeto fictício `demo-despensa`. Os testes verificam acesso entre contas, regras de fotos, gravações concorrentes e reconexão do cliente Firestore. Na primeira execução o Firebase CLI baixa os emuladores; Java 21 precisa estar no PATH. Eles não acessam o banco de produção e não substituem um ensaio de ponta a ponta com login Google e dispositivos reais.

O cache inicial inclui as fotos da galeria e todas as fontes locais, além do núcleo do aplicativo. As fotos de usuários armazenadas remotamente ainda precisam ter sido carregadas ou estar disponíveis no aparelho para visualização sem rede.

### Proteção dos dados

Na primeira conexão, confirme a associação dos dados locais à conta Google escolhida. Depois disso, outra conta não sincroniza esses dados no mesmo navegador; saia e volte à conta associada. A versão atual não oferece perfis locais separados.

O backup JSON inclui as fotos próprias. Para incluir fotos já guardadas no Storage, o app precisa conseguir baixá-las; se alguma não estiver acessível, a exportação avisa e deve ser repetida com conexão. Backups antigos sem fotos continuam aceitos e não substituem as fotos locais. Fotos feitas offline ficam pendentes para envio ao conectar; falhas de armazenamento local são exibidas na sincronização.

No Firebase, a gravação verifica a versão remota em uma transação antes de salvar. O adaptador alternativo do Claude não oferece essa garantia transacional. O estado continua sujeito ao limite de tamanho de documento do Firestore: se crescer demais, a sincronização pode falhar e deve-se exportar um backup. Atualize todos os aparelhos antes de depender da proteção contra gravações simultâneas.

## Regras de negócio

- **Estoque físico** = soma das unidades dos lotes. **Reservada** = marmita planejada ou descongelando. **Livre** = físico − reservadas.
- Reservar não dá baixa. Confirmar o consumo tira 1 unidade do lote que vence primeiro, e confirmar duas vezes não gera baixa dupla.
- Cancelar uma reserva libera a unidade. Desfazer um consumo devolve a unidade ao lote.
- O estoque nunca fica negativo, e não é possível dar baixa em unidades reservadas sem cancelar a reserva antes.
- Mudar a agenda não apaga marmitas físicas. Editar ou arquivar uma receita não altera lotes nem histórico, porque cada lote e refeição guarda o nome da receita.
- A lista de compras soma g com kg e ml com l, nunca junta unidades incompatíveis e desconta o que está em **Ingredientes em casa** com o mesmo nome e unidade.
- O custo da receita usa os preços pagos nas últimas compras quando pelo menos 60% dos ingredientes (sem contar temperos) têm preço. Se não, usa o custo informado à mão.
- Datas são tratadas no fuso local do aparelho.
- **Cardápio sugerido:** prioriza receitas com pouco estoque, favoritas e bem avaliadas, e as que usam ingredientes de casa que vencem em até 7 dias. Evita repetir o que foi produzido nas últimas 3 semanas, limita cada proteína a metade das receitas e inclui peixe quando há receita de peixe e 3 ou mais receitas no cardápio.
- **Nutrição estimada:** usa valores médios por 100 g de alimentos crus da Tabela Brasileira de Composição de Alimentos (TACO/Unicamp), medidas caseiras convertidas em gramas e o rendimento da receita. Temperos e itens "a gosto" não entram. Só é exibida como confiável quando pelo menos 70% dos ingredientes são reconhecidos. É informativa e não substitui orientação profissional.



