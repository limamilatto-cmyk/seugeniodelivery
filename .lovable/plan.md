

# 🛵 Sistema de Delivery Completo

Um sistema de gestão e loja online para delivery, com painel administrativo completo e loja para o cliente final.

---

## 🎨 Design & Estilo
- Visual moderno e limpo, inspirado em apps como iFood/Rappi
- Painel admin com sidebar lateral e dashboard
- Loja do cliente responsiva (mobile-first)
- Cores quentes (vermelho/laranja) para combinar com o tema de comida

---

## 📱 Loja Online (Cliente)
- **Cardápio digital** com categorias, fotos, descrições e preços
- **Carrinho de compras** com resumo do pedido
- **Checkout** com endereço de entrega, forma de pagamento e cupons
- **Acompanhamento do pedido** em tempo real (status)
- **Área do cliente** com histórico de pedidos e programa de fidelidade

---

## 🖥️ Painel Administrativo

### PDV (Ponto de Venda)
- Tela de venda rápida para pedidos no balcão/telefone
- Seleção rápida de produtos e finalização do pedido

### Pedidos
- Lista de pedidos em tempo real com status (novo, preparando, saiu para entrega, entregue)
- Quadro Kanban para gestão visual dos pedidos
- Detalhes do pedido com itens, cliente e endereço

### Produtos
- Cadastro e edição de produtos com foto, categoria, preço e descrição
- Organização por categorias
- Complementos e variações (tamanhos, adicionais)

### Estoque
- Controle de estoque dos produtos
- Alertas de estoque baixo
- Histórico de movimentações

### Ingredientes
- Cadastro de ingredientes usados nos produtos
- Vinculação de ingredientes aos produtos
- Controle de consumo

### Financeiro
- Visão geral de receitas e despesas
- Gráficos de faturamento por período
- Contas a pagar e receber

### Caixa
- Abertura e fechamento de caixa
- Registro de entradas e saídas
- Resumo diário

### Pagamentos
- Configuração de formas de pagamento aceitas (Pix, cartão, dinheiro)
- Registro de pagamentos recebidos

### Taxas de Entrega
- Configuração de taxas por bairro/região ou distância
- Frete grátis condicional

### Motoboys
- Cadastro de entregadores
- Atribuição de pedidos aos motoboys
- Controle de entregas e comissões

### Cupons
- Criação de cupons de desconto (percentual ou valor fixo)
- Validade e limite de uso
- Ativação/desativação

### Fidelidade
- Programa de pontos para clientes recorrentes
- Regras de acúmulo e resgate

### Marketing
- Envio de promoções e notificações
- Banners promocionais na loja

### Relatórios
- Relatórios de vendas, produtos mais vendidos, horários de pico
- Relatórios financeiros e de entregas
- Exportação em PDF/Excel

### Avaliações
- Visualização das avaliações dos clientes
- Notas e comentários por pedido

### Integrações
- Configuração de integrações externas (WhatsApp, impressora)
- Webhooks para automações

### Configurações
- Dados da loja (nome, logo, horário de funcionamento)
- Configurações de notificações
- Gestão de usuários e permissões

---

## 🔧 Backend (Supabase/Lovable Cloud)
- Autenticação com login de admin e de clientes
- Banco de dados para produtos, pedidos, clientes, financeiro
- Segurança com políticas de acesso por perfil (admin, cliente, motoboy)

---

## 📋 Fases de Implementação

### Fase 1 — Fundação
- Layout do painel admin com sidebar e navegação
- Cadastro de produtos e categorias
- Loja online com cardápio e carrinho

### Fase 2 — Operação
- Gestão de pedidos (receber, preparar, despachar)
- PDV para vendas presenciais
- Caixa (abertura/fechamento)
- Pagamentos e taxas de entrega

### Fase 3 — Gestão
- Estoque e ingredientes
- Motoboys e atribuição de entregas
- Financeiro (receitas, despesas, gráficos)

### Fase 4 — Crescimento
- Cupons e programa de fidelidade
- Marketing e promoções
- Relatórios e avaliações
- Integrações e configurações avançadas

