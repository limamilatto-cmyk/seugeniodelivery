

## Plano: Lista de Pizzas separadas por Salgada e Doce

### O que sera feito

Reorganizar a aba Pizza para exibir todos os sabores em formato de lista, separados em duas secoes: **Pizza Salgada** e **Pizza Doce**.

### Etapas

**1. Criar categorias separadas no banco de dados**
- Criar a categoria "Pizza Salgada" com `allow_half = true`
- Criar a categoria "Pizza Doce" com `allow_half = true`
- Mover os sabores existentes para as categorias corretas:
  - Salgadas: Calabresa, Margherita, Portuguesa, Frango com Catupiry, Quatro Queijos, Pepperoni, Napolitana, Bacon, Mussarela
  - Doce: Chocolate
- Remover ou desativar a categoria "Pizza" antiga

**2. Atualizar a interface da aba Pizza**
- Mostrar todos os sabores em formato de **lista/tabela** agrupados por categoria (Salgada / Doce)
- Cada sabor mostra: emoji, nome, switch ativo/inativo, botao excluir
- Formulario de adicao com dropdown para escolher "Pizza Salgada" ou "Pizza Doce"
- Visual limpo com cabecalhos de secao para cada tipo

**3. Adicionar pizzas em lote**
- Campo de texto onde o usuario pode digitar o nome e selecionar a categoria
- Botao de adicionar que insere na categoria escolhida (salgada ou doce)

### Detalhes tecnicos

- Migracao SQL para criar as duas novas categorias e atualizar o `category_id` dos produtos existentes
- Atualizar a secao "Adicionar Sabores" no `PizzaSizesTab.tsx` para renderizar uma lista agrupada por categoria (salgada vs doce)
- A grid de precos por tamanho continuara funcionando normalmente pois usa `allow_half` para filtrar categorias
- Nenhuma nova tabela necessaria - apenas reorganizacao de dados existentes

