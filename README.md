# Despensa

Comida de verdade, rotina mais leve.

App pessoal para organizar marmitas congeladas: receitas, congelador por lotes, agenda de trabalho, plano de produção, lista de compras, ingredientes em casa, etiquetas e relatórios. Funciona no celular e no computador, instala como app (PWA) e sincroniza pelo Firebase com login Google.

## Arquivos

| Arquivo | Para que serve |
| --- | --- |
| `index.html` | O app inteiro (HTML, CSS e JavaScript em um arquivo) |
| `manifest.webmanifest`, `icon-*.png` | Instalação na tela inicial do celular |
| `sw.js` | Abre o app sem internet |
| `firestore.rules` | Regras de segurança do banco (cada pessoa só vê os próprios dados) |
| `.nojekyll` | Faz o GitHub Pages publicar os arquivos como estão |

## 1. Publicar no GitHub Pages

1. No repositório `DespensaApp`, clique em **Add file → Upload files** e envie todos os arquivos desta pasta para a raiz.
2. Vá em **Settings → Pages**. Em *Source*, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`, e salve.
3. Em um ou dois minutos o app fica em `https://vitoriapac.github.io/DespensaApp/`.

## 2. Criar o Firebase (uma vez, gratuito)

1. Acesse [console.firebase.google.com](https://console.firebase.google.com) e clique em **Adicionar projeto**. Dê o nome `despensa`. O Google Analytics pode ficar desligado.
2. **Authentication → Começar → Google**: ative, escolha o e-mail de suporte e salve.
3. **Authentication → Configurações → Domínios autorizados → Adicionar domínio**: `vitoriapac.github.io`.
4. **Firestore Database → Criar banco de dados**: local `southamerica-east1 (São Paulo)`, modo de produção.
5. Na aba **Regras** do Firestore, apague o conteúdo, cole o arquivo `firestore.rules` e clique em **Publicar**.
6. Clique na engrenagem (**Configurações do projeto**) → **Seus apps** → ícone **Web** (`</>`). Dê o apelido `Despensa` e registre (não precisa do Firebase Hosting).
7. Copie o bloco `const firebaseConfig = { ... }` que aparece.

## 3. Conectar o app

Escolha um dos jeitos:

- **Pelo app (mais fácil):** abra o site, vá em **Relatórios → Sincronização**, cole o `firebaseConfig`, salve e toque em **Entrar com o Google**. Repita a colagem uma vez em cada aparelho.
- **No código (cola uma vez só):** em `index.html`, procure `const FIREBASE_CONFIG=null;` e troque `null` pelo objeto copiado, por exemplo:
  ```js
  const FIREBASE_CONFIG={apiKey:"...",authDomain:"despensa-xxxx.firebaseapp.com",projectId:"despensa-xxxx",storageBucket:"...",messagingSenderId:"...",appId:"..."};
  ```
  Esses dados podem ficar públicos: quem protege as informações são as regras do passo 2.5 e o login.

## 4. Trazer os dados da versão no Claude

No app dentro do Claude, vá em **Relatórios → Exportar backup**. No site, já logada, use **Importar mesclando** com esse arquivo.

## Como a sincronização funciona

- Os dados ficam no Firestore em `users/{seu uid}/app/state` e as fotos em `users/{seu uid}/photos`.
- Cada aparelho guarda uma cópia local e funciona sem internet. Quando volta a conexão, as mudanças são **mescladas item a item**: um lote novo no celular e uma receita editada no computador continuam existindo. Se o mesmo item for alterado nos dois lugares, vale a alteração deste aparelho.
- Antes de mesclar, importar ou apagar tudo, o app guarda uma cópia em **Relatórios → Versões neste aparelho**.

## Regras de negócio

- **Estoque físico** = soma das unidades dos lotes. **Reservada** = marmita planejada ou descongelando. **Livre** = físico − reservadas.
- Reservar não dá baixa. Confirmar consumo tira 1 unidade do lote que vence primeiro. Confirmar duas vezes não gera baixa dupla.
- Cancelar uma reserva libera a unidade. Desfazer um consumo devolve a unidade ao lote.
- O estoque nunca fica negativo. Não é possível dar baixa em unidades reservadas sem cancelar a reserva antes.
- Mudar a agenda não apaga marmitas físicas. Arquivar ou editar uma receita não altera lotes nem histórico (cada lote e refeição guarda o nome da receita).
- A lista de compras soma g com kg e ml com l, nunca junta unidades incompatíveis e desconta o que está em **Ingredientes em casa** com o mesmo nome e unidade.
- O custo da receita usa os preços pagos nas últimas compras quando pelo menos 60% dos ingredientes (sem contar temperos) têm preço. Se não, usa o custo informado à mão.
- Datas são tratadas no fuso local do aparelho.
