import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { StoreProvider } from "@/contexts/StoreContext";
import { Phase4Provider } from "@/contexts/Phase4Context";
import { AdminLayout } from "@/components/admin/AdminLayout";
import StorePage from "@/pages/StorePage";
import CheckoutPage from "@/pages/CheckoutPage";
import OrderTrackingPage from "@/pages/OrderTrackingPage";
import MyOrdersPage from "@/pages/MyOrdersPage";
import DashboardPage from "@/pages/admin/DashboardPage";
import PDVPage from "@/pages/admin/PDVPage";
import PedidosPage from "@/pages/admin/PedidosPage";
import ProdutosPage from "@/pages/admin/ProdutosPage";
import EstoquePage from "@/pages/admin/EstoquePage";
import IngredientesPage from "@/pages/admin/IngredientesPage";
import FinanceiroPage from "@/pages/admin/FinanceiroPage";
import CaixaPage from "@/pages/admin/CaixaPage";
import PagamentosPage from "@/pages/admin/PagamentosPage";
import TaxasPage from "@/pages/admin/TaxasPage";
import MotoboysPage from "@/pages/admin/MotoboysPage";
import CuponsPage from "@/pages/admin/CuponsPage";
import FidelidadePage from "@/pages/admin/FidelidadePage";
import MarketingPage from "@/pages/admin/MarketingPage";
import RelatoriosPage from "@/pages/admin/RelatoriosPage";
import AvaliacoesPage from "@/pages/admin/AvaliacoesPage";
import IntegracoesPage from "@/pages/admin/IntegracoesPage";
import ConfiguracoesPage from "@/pages/admin/ConfiguracoesPage";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <StoreProvider>
      <Phase4Provider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Loja do cliente */}
            <Route path="/" element={<StorePage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/acompanhar/:orderId" element={<OrderTrackingPage />} />
            <Route path="/meus-pedidos" element={<MyOrdersPage />} />

            {/* Painel Admin */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="pdv" element={<PDVPage />} />
              <Route path="pedidos" element={<PedidosPage />} />
              <Route path="produtos" element={<ProdutosPage />} />
              <Route path="estoque" element={<EstoquePage />} />
              <Route path="ingredientes" element={<IngredientesPage />} />
              <Route path="financeiro" element={<FinanceiroPage />} />
              <Route path="caixa" element={<CaixaPage />} />
              <Route path="pagamentos" element={<PagamentosPage />} />
              <Route path="taxas" element={<TaxasPage />} />
              <Route path="motoboys" element={<MotoboysPage />} />
              <Route path="cupons" element={<CuponsPage />} />
              <Route path="fidelidade" element={<FidelidadePage />} />
              <Route path="marketing" element={<MarketingPage />} />
              <Route path="relatorios" element={<RelatoriosPage />} />
              <Route path="avaliacoes" element={<AvaliacoesPage />} />
              <Route path="integracoes" element={<IntegracoesPage />} />
              <Route path="configuracoes" element={<ConfiguracoesPage />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </Phase4Provider>
      </StoreProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
