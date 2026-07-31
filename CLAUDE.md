# CLAUDE.md — Projeto Marcela (Mercatu — Marketplace UFSCar)

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | React 19 (Vite) |
| Linguagem | JavaScript (JSX) — sem TypeScript |
| Roteamento | React Router DOM v7 |
| Estado global | Context API (React) |
| Backend / Persistência | **Supabase** (Postgres + Auth + Storage) |
| Estilo | TailwindCSS v4 (plugin `@tailwindcss/vite`) |

Mercatu é um marketplace de compra/venda/troca/doação entre alunos e ex-alunos da UFSCar, com produtos organizados por campus.

## Estrutura de pastas

```
src/
├── assets/          # Imagens e recursos estáticos
├── components/      # Componentes reutilizáveis
│   ├── Header.jsx
│   ├── Layout.jsx
│   ├── ProductCard.jsx
│   ├── ProtectedRoute.jsx      # Guard de rota (login / papel vendedor)
│   ├── RequireCampus.jsx       # Guard de rota (campus selecionado)
│   └── EstadoAssincrono.jsx    # <Carregando /> e <ErroCarregar /> reutilizáveis
├── context/         # Providers de estado global
│   ├── AuthContext.jsx      # Sessão Supabase Auth + profile do usuário
│   └── CarrinhoContext.jsx  # Estado do carrinho de compras (localStorage)
├── hooks/           # Custom hooks
│   └── useLocalStorage.js
├── lib/             # Acesso a dados
│   ├── supabaseClient.js    # Cliente Supabase (createClient)
│   ├── storage.js           # Helpers de localStorage — só para carrinho e campus selecionado
│   ├── constantes.js        # CATEGORIAS, CATEGORIAS_CO2, CAMPI, LOCAIS_TROCA
│   ├── profileService.js    # CRUD de profiles (usuários/vendedores)
│   ├── produtoService.js    # CRUD de produtos
│   ├── pedidoService.js     # Pedidos (fluxo de compra/venda)
│   ├── propostaService.js   # Propostas de troca/doação + fluxo de encontro
│   ├── avaliacaoService.js  # Avaliações bidirecionais (comprador ↔ vendedor)
│   ├── co2Service.js        # Cálculo de CO2 economizado
│   └── imagemService.js     # Compressão de imagem + upload pro Storage
├── pages/           # Uma página por rota
│   ├── Home.jsx
│   ├── ProdutoDetalhe.jsx
│   ├── PerfilUsuario.jsx        # Perfil público (/usuario/:id)
│   ├── Login.jsx                # Abas "Entrar" / "Criar conta"
│   ├── SelecionarCampus.jsx
│   ├── VendedorPainel.jsx
│   ├── VendedorNovoProduto.jsx
│   ├── Carrinho.jsx
│   ├── Checkout.jsx
│   ├── PedidoConfirmado.jsx
│   └── MinhaConta.jsx           # Inclui formulário "tornar-se vendedor"
├── App.jsx          # Definição das rotas (BrowserRouter + Routes)
└── main.jsx         # Entry point; monta AuthProvider > CarrinhoProvider > App
```

## Rotas

| Rota | Página | Descrição |
|---|---|---|
| `/selecionar-campus` | SelecionarCampus | Primeiro passo, sem guard |
| `/login` | Login | Entrar / criar conta |
| `/` | Home | Listagem de produtos |
| `/produto/:id` | ProdutoDetalhe | Detalhes de um produto |
| `/usuario/:id` | PerfilUsuario | Perfil público (avaliações, produtos ativos etc.) |
| `/carrinho` | Carrinho | Itens no carrinho (protegida) |
| `/checkout` | Checkout | Finalizar pedido (protegida) |
| `/pedido-confirmado` | PedidoConfirmado | Confirmação pós-checkout (protegida) |
| `/minha-conta` | MinhaConta | Dados, pedidos e propostas do usuário logado (protegida) |
| `/vendedor/painel` | VendedorPainel | Painel do vendedor (protegida, papel vendedor) |
| `/vendedor/novo-produto` | VendedorNovoProduto | Cadastro/edição de produto (protegida, papel vendedor) |

## Autenticação (Supabase Auth)

- Login/cadastro por e-mail e senha via `supabase.auth`. Cadastro exige domínio institucional
  (`@estudante.ufscar.br` ou `@ufscar.br`), validado no `AuthContext` antes de chamar `signUp()`.
- Um trigger no banco cria a linha em `profiles` automaticamente a partir de `options.data`
  (`nome`, `campus`) passados no `signUp()`. Todo profile novo nasce com `papel = 'consumidor'`.
- `AuthContext` assina `supabase.auth.onAuthStateChange()` para restaurar a sessão ao abrir o
  app (expõe `loading` enquanto isso acontece — ver guard em `App.jsx`) e busca o profile
  completo da tabela `profiles` a cada mudança de sessão.
- `virarVendedor(dadosAcademicos)` faz `UPDATE profiles SET papel='vendedor', ra, curso,
  ano_ingresso, vinculo, ano_formatura`. Acesso de vendedor `vinculo='ex-aluno'` expira 1 ano
  após `ano_formatura` (checado em `ProtectedRoute`).

## Banco de dados (Supabase Postgres)

Tabelas principais — todas com RLS habilitado:

| Tabela | Campos principais |
|---|---|
| `profiles` | id (= auth.users.id), email, nome, papel, campus, ra, curso, ano_ingresso, vinculo, ano_formatura, created_at |
| `produtos` | id, vendedor_id → profiles, nome, descricao, categoria, preco, fotos (URLs do Storage), modalidade, peso_kg, estoque, status, aceita_troca_por |
| `pedidos` | id, consumidor_id → profiles, vendedor_id → profiles, itens (jsonb), total, status |
| `propostas` | id, produto_id → produtos, solicitante_id → profiles, vendedor_id → profiles, tipo, mensagem, local_troca, fotos_oferta, status, data_encontro, confirmacao_vendedor, confirmacao_solicitante |
| `avaliacoes` | id, pedido_id, proposta_id, avaliador_id → profiles, avaliado_id → profiles, direcao, estrelas, comentario |

Não há coluna de endereço em `pedidos` — o checkout não persiste endereço de entrega.

Os services em `src/lib/*Service.js` usam **joins via PostgREST** (`select('*, produto:produtos(nome), solicitante:profiles!solicitante_id(nome)')`)
em vez de campos denormalizados — não existem colunas como `produto_nome` ou `solicitante_nome`.

## Storage

Bucket `produtos` no Supabase Storage guarda tanto fotos de produto (`imagemService.uploadImagem(file, 'produtos')`)
quanto fotos de oferta de troca (`uploadImagem(file, 'ofertas')`). `comprimirImagem()` roda no
client (canvas, JPEG 0.7, máx. 800px) antes do upload.

## O que continua em localStorage

- **Carrinho** (`CarrinhoContext.jsx`, chave `carrinho`) — dado local por natureza.
- **Campus selecionado** (chave `campusSelecionado`) — preferência de sessão do navegador.

`src/lib/storage.js` foi mantido (não deletado) só com os helpers genéricos `getItem/setItem/removeItem`
para esses dois casos — não é mais a camada de acesso a dados do app.

## Padrão de páginas assíncronas

Toda página que busca dados do Supabase segue o mesmo padrão: `useState` para os dados +
`carregando`/`erro`, `useCallback` para a função de carga, `useEffect` para disparar no mount,
e os componentes `<Carregando />` / `<ErroCarregar onTentar={...} />` de
`src/components/EstadoAssincrono.jsx` para os estados de loading/erro.

## Convenção de nomes

- **Arquivos de componentes e páginas**: PascalCase com extensão `.jsx`
- **Arquivos de lógica/utilitários**: camelCase com extensão `.js` (ex.: `profileService.js`)
- **Funções exportadas**: camelCase (ex.: `listarProdutos`, `buscarProduto`) — todas as funções
  de `lib/*Service.js` são `async`
- **Contextos**: sufixo `Context` no arquivo e no objeto; sufixo `Provider` no componente wrapper;
  prefixo `use` no hook de consumo (ex.: `useAuth`, `useCarrinho`)
- **Nomes em português**: variáveis, funções e nomes de arquivos de domínio ficam em português

## Providers (ordem de aninhamento)

```
AuthProvider
  └── CarrinhoProvider
        └── App (BrowserRouter + Routes)
```
