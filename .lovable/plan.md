

# Sistema Multi-Tenant: Cada Usuario com Seu Proprio Cardapio e Link

## Resumo
Transformar o sistema atual em uma plataforma multi-tenant onde cada usuario registrado (dono de loja) possui seu proprio cardapio acessivel por um link unico, como `seusite.com/pizzariasaboralenha`.

## O que muda

### Para o Dono da Loja
- Ao se cadastrar, o usuario cria sua loja e escolhe um **slug** (ex: `pizzariasaboralenha`)
- No painel admin (`/admin`), ele gerencia **apenas seus proprios** produtos, pedidos, configuracoes etc.
- Cada dono ve somente os dados da sua loja

### Para o Cliente Final
- Acessa `seusite.com/pizzariasaboralenha` e ve o cardapio daquela loja especifica
- Pode fazer pedidos normalmente pelo checkout
- Cada loja tem visual, nome, e produtos independentes

---

## Arquitetura Tecnica

### 1. Banco de Dados (Supabase)

Novas tabelas a serem criadas:

**`stores`** - Tabela central de lojas
- `id` (uuid, PK)
- `owner_id` (uuid, referencia auth.users)
- `slug` (text, unico, ex: "pizzariasaboralenha")
- `name` (text, nome da loja)
- `description` (text)
- `logo_url` (text)
- `phone` (text)
- `address` (text)
- `opening_hours` (text)
- `delivery_active` (boolean)
- `pickup_active` (boolean)
- `min_order` (numeric)
- `estimated_prep_time` (text)
- `is_active` (boolean)
- `created_at`, `updated_at`

**`store_categories`** - Categorias de cada loja
- `id` (uuid, PK)
- `store_id` (uuid, FK -> stores)
- `name` (text)
- `sort_order` (integer)
- `is_active` (boolean)
- `created_at`

**`store_products`** - Produtos de cada loja
- `id` (uuid, PK)
- `store_id` (uuid, FK -> stores)
- `category_id` (uuid, FK -> store_categories)
- `name` (text)
- `description` (text)
- `price` (numeric)
- `emoji` (text)
- `image_url` (text)
- `is_active` (boolean)
- `sort_order` (integer)
- `created_at`, `updated_at`

**`store_orders`** - Pedidos de cada loja
- `id` (uuid, PK)
- `store_id` (uuid, FK -> stores)
- `order_number` (serial por loja)
- `customer_name` (text)
- `customer_phone` (text)
- `customer_address` (text)
- `items` (jsonb - array de itens)
- `status` (text: novo, preparando, saiu_entrega, entregue, cancelado)
- `origin` (text: loja, pdv, whatsapp)
- `payment_method` (text)
- `subtotal` (numeric)
- `delivery_fee` (numeric)
- `discount` (numeric)
- `total` (numeric)
- `notes` (text)
- `created_at`, `updated_at`

**`store_delivery_zones`** - Zonas de entrega por loja
- `id` (uuid, PK)
- `store_id` (uuid, FK -> stores)
- `name` (text)
- `fee` (numeric)
- `min_order_for_free` (numeric)
- `estimated_time` (text)
- `is_active` (boolean)

### 2. Seguranca (RLS)

Funcao helper:
```text
is_store_owner(store_id uuid) -> boolean
  Verifica se auth.uid() e o owner_id da loja
```

Politicas:
- **stores**: Donos fazem CRUD na propria loja; qualquer pessoa pode ler lojas ativas (SELECT com `is_active = true`)
- **store_products / store_categories**: Donos fazem CRUD filtrando por `store_id`; leitura publica para produtos ativos
- **store_orders**: Somente o dono da loja pode ver e gerenciar pedidos; INSERT permitido para anonimos (clientes fazendo pedidos)
- **store_delivery_zones**: Dono faz CRUD; leitura publica para zonas ativas

### 3. Autenticacao

- Criar pagina `/auth` com login e cadastro por email/senha
- No cadastro, apos criar conta, redirecionar para criacao da loja (escolher slug, nome)
- Trigger `handle_new_user` ja existente cria o perfil e atribui role
- Painel admin protegido: so acessivel se logado

### 4. Rotas (React Router)

```text
/auth                    -> Login / Cadastro
/admin                   -> Painel (protegido, dados da loja do usuario logado)
/admin/produtos          -> Gerenciar produtos da SUA loja
/admin/pedidos           -> Ver pedidos da SUA loja
/:slug                   -> Cardapio publico da loja (ex: /pizzariasaboralenha)
/:slug/checkout          -> Checkout do cliente
/:slug/acompanhar/:id    -> Rastreio do pedido
/:slug/meus-pedidos      -> Historico do cliente
```

### 5. Mudancas nos Componentes

**StorePage** (`/:slug`)
- Recebe o `slug` via `useParams()`
- Busca dados da loja no Supabase: `stores`, `store_products`, `store_categories`
- Exibe cardapio com nome/logo/cores da loja especifica
- Se slug invalido, mostra pagina 404

**CheckoutPage** (`/:slug/checkout`)
- Cria pedido na tabela `store_orders` vinculado ao `store_id`

**Admin Pages**
- Ao carregar, busca a loja do usuario logado (`stores.owner_id = auth.uid()`)
- CRUD de produtos usa `store_products` filtrado por `store_id`
- Pedidos vem de `store_orders` filtrado por `store_id`

**Novos Componentes**
- `AuthPage` - Tela de login/cadastro
- `CreateStorePage` - Formulario para criar loja (slug, nome, descricao)
- `AuthProvider/Context` - Gerenciamento de sessao
- `ProtectedRoute` - Componente wrapper para rotas protegidas

### 6. Contextos Atualizados

Os contextos `StoreContext` e `Phase4Context` que hoje usam dados mock serao refatorados para buscar/salvar dados no Supabase, filtrados pelo `store_id` do usuario logado.

---

## Ordem de Implementacao

1. **Migracao SQL**: Criar tabelas `stores`, `store_categories`, `store_products`, `store_orders`, `store_delivery_zones` com RLS
2. **Autenticacao**: Pagina de login/cadastro + contexto de auth + rotas protegidas
3. **Criacao de Loja**: Fluxo pos-cadastro para criar loja com slug
4. **Admin com Supabase**: Refatorar paginas admin para usar dados reais (produtos, pedidos, categorias)
5. **Loja Publica**: Refatorar `StorePage` para carregar dados via slug
6. **Checkout e Pedidos**: Salvar pedidos no banco vinculados a loja

