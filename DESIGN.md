# Design: Despensa

**Ideia central: "A Horta pela Manhã".** O Despensa é da mesma família do Meu Hub (a "Escrivaninha Serena"): camadas claras em tons pastel, cantos generosos e uma só cor de assinatura. A diferença é o assunto. Aqui a mesa é a da cozinha, a assinatura é o **verde-musgo** das ervas e a imagem do banner é a **foto do prato do dia**, não uma pintura.

## Regras

- **Camadas planas.** Fundo → painel → papel, sem sombra no que está em repouso. Só o que flutua tem sombra: janela, busca, aviso, barra de abas e botão + do celular.
- **Uma cor de assinatura.** O musgo (`--acc`) aparece só na ação principal da tela, no item ativo (menu, aba, filtro) e no progresso. Se dois botões cheios competem, um deles vira secundário. O terracota fica para alertas e o âmbar para atenção.
- **Cor por proteína.** Cada proteína tem uma cor fixa (`PROTIC` em `src/core/icons.ts`), sempre acompanhada de ícone e nome.
- **Duas vozes de texto.** Outfit para tudo (dados, botões, títulos, com números tabulares). Instrument Serif itálico só como acento: subtítulos de tela, a frase do banner e o slogan.
- **Rótulos de painel** em maiúsculas pequenas (0,875rem, 600, 0.08em), na cor de texto secundário.
- **Formas.** Botões, chips, abas e busca são pílulas. Raios: campos 12 px, itens 14 px, KPI 18 px, cards 20 a 22 px, menu lateral e banner 26 px.
- **Tema escuro** é uma noite de mata (`#171c19`), não preto. O musgo clareia para névoa (`#a9d6b6`) com texto escuro por cima.

## Tokens (claro / escuro)

| Papel | Claro | Escuro |
|---|---|---|
| Fundo `--bg` | `#eef3ec` | `#171c19` |
| Painel `--panel` | `#dfe9dc` | `#222a25` |
| Papel `--surface` | `#fbfcf8` | `#1d2420` |
| Menu `--side` | `#dfeadb` | `#1f2622` |
| Tinta `--ink` | `#161616` | `#eef0e6` |
| Texto secundário `--muted` | `#5b6153` | `#a3ab9f` |
| Assinatura `--acc` | `#2f6b47` | `#a9d6b6` |
| Texto sobre assinatura `--onacc` | `#ffffff` | `#122018` |

Os tokens ficam em `src/styles/hub.css`. Todo componente usa as variáveis, nunca hex fixo de superfície, texto ou acento.

## Estrutura

- **Computador:** menu lateral flutuante (folha tingida com grupos Dia a dia, Cozinha e Acompanhar), busca em pílula no topo com tema e botão +, e conteúdo ao lado. Receitas e Congelador usam lista + painel de detalhe a partir de 1200 px.
- **Celular:** busca no topo, barra de abas flutuante em pílula preenchida com a assinatura e botão + redondo acima dela, à direita.
- **Início:** banner de saudação (trilha em maiúsculas, "Bom dia!", frase em serif itálico, atalhos em pílula, relógio, foto do prato à direita esmaecendo no painel) seguido de 4 cards de indicador com anel de progresso.

Fontes: Outfit e Instrument Serif (licença SIL Open Font), hospedadas em `public/fonts/`, as mesmas do Meu Hub.
