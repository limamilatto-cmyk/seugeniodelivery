

# Redesign Moderno do Painel Admin

## Resumo
Modernizar o layout do painel administrativo com um design mais sofisticado, inspirado em dashboards SaaS contemporaneos (como Linear, Vercel, Notion). Foco em: sidebar mais elegante, header refinado, cards com glassmorphism, gradientes sutis, e melhor hierarquia visual.

## Mudancas Planejadas

### 1. Sidebar Moderna (`AdminSidebar.tsx`)
- Fundo com gradiente escuro sutil (dark navy) para contraste premium
- Logo com fundo arredondado e efeito glow
- Items com indicador lateral colorido na aba ativa (barra vertical na esquerda)
- Icones com fundo circular translucido ao invés de cores soltas
- Tipografia mais leve nas labels de secao
- Footer com avatar do usuario e nome da loja
- Separadores visuais mais sutis entre secoes

### 2. Header Moderno (`AdminLayout.tsx`)
- Altura maior (h-16) com sombra suave ao invés de border-b
- Breadcrumb ou titulo da pagina atual no header
- Status da loja com indicador dot animado (verde pulsante = aberta)
- Botoes com estilo ghost mais refinado
- Notificacoes com contador em badge moderno

### 3. Area de Conteudo (`AdminLayout.tsx`)
- Background com pattern sutil ou gradiente muito leve
- Padding maior e max-width para telas grandes
- Cards com bordas mais suaves e sombras elevadas

### 4. CSS Variables Atualizadas (`index.css`)
- Novas variaveis para sidebar escura
- Ajuste nas cores de destaque para visual premium
- Adicionar animacao de scale-in para badges
- Background da sidebar: navy escuro para contraste com o conteudo claro

### 5. Dashboard Modernizado (`DashboardPage.tsx`)
- Stat cards com icone em fundo gradiente colorido
- Indicadores de tendencia (seta up/down) nos cards
- Cards com hover effect de elevacao
- Saudacao personalizada ("Bom dia, [loja]")

## Arquivos Modificados
1. `src/index.css` -- Novas CSS vars para sidebar escura e animacoes
2. `src/components/admin/AdminSidebar.tsx` -- Redesign completo da sidebar
3. `src/components/admin/AdminLayout.tsx` -- Header e area de conteudo modernos
4. `src/pages/admin/DashboardPage.tsx` -- Stat cards com visual premium

## Detalhes Tecnicos
- Mantém toda a funcionalidade existente (collapsible, hover card, badges, logout)
- Usa apenas Tailwind CSS, sem bibliotecas novas
- Sidebar escura usando classes diretas (bg-slate-900, text-white) ao invés de mudar as CSS vars globais
- Compatível com o sistema de temas existente

