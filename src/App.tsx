 import { Toaster } from "@/components/ui/toaster";
 import { Toaster as Sonner } from "@/components/ui/sonner";
 import { TooltipProvider } from "@/components/ui/tooltip";
 import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { StoreProvider } from "@/contexts/StoreContext";
import { Phase4Provider } from "@/contexts/Phase4Context";

import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { SuperAdminLayout } from "@/components/superadmin/SuperAdminLayout";
import AuthPage from "@/pages/AuthPage";
import LandingPage from "@/pages/LandingPage";
import CreateStorePage from "@/pages/CreateStorePage";
import StorePage from "@/pages/StorePage";
import CheckoutPage from "@/pages/CheckoutPage";
import OrderTrackingPage from "@/pages/OrderTrackingPage";
import MyOrdersPage from "@/pages/MyOrdersPage";
import AffiliatePage from "@/pages/AffiliatePage";
import DownloadPage from "@/pages/DownloadPage";
import DashboardPage from "@/pages/admin/DashboardPage";
import PDVPage from "@/pages/admin/PDVPage";
import PedidosPage from "@/pages/admin/PedidosPage";
import ProdutosPage from "@/pages/admin/ProdutosPage";
import CategoriasPage from "@/pages/admin/CategoriasPage";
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
import IntegracoesPage from "@/pages/admin/IntegracoesPage";
 import ImpressoraPage from "@/pages/admin/ImpressoraPage";
import ConfiguracoesPage from "@/pages/admin/ConfiguracoesPage";
import MesasPage from "@/pages/admin/MesasPage";
import SuperAdminPage from "@/pages/superadmin/SuperAdminPage";
import SuperAdminProfilesPage from "@/pages/superadmin/SuperAdminProfilesPage";
import SuperAdminAffiliatesPage from "@/pages/superadmin/SuperAdminAffiliatesPage";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

 const App = () => (
   <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={true} storageKey="seugenio-theme">
       <TooltipProvider>
         <AuthProvider>
           <StoreProvider>
             <Phase4Provider>
               <Toaster />
               <Sonner />
               
               <BrowserRouter>
              <Routes>
                {/* Auth */}
                <Route path="/auth" element={<AuthPage />} />

                {/* Create Store (protected) */}
                <Route
                  path="/criar-loja"
                  element={
                    <ProtectedRoute>
                      <CreateStorePage />
                    </ProtectedRoute>
                  }
                />

                {/* Super Admin Panel (admin role required) */}
                <Route path="/superadmin" element={<SuperAdminLayout />}>
                  <Route index element={<SuperAdminPage />} />
                  <Route path="perfis" element={<SuperAdminProfilesPage />} />
                  <Route path="afiliados" element={<SuperAdminAffiliatesPage />} />
                </Route>

                {/* Admin Panel (protected) - Support both /admin and /:slug/editar */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute>
                      <AdminLayout />
                    </ProtectedRoute>
                  }
                >
                </Route>

                <Route
                  path="/:slug/editar"
                  element={
                    <ProtectedRoute>
                      <AdminLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<DashboardPage />} />
                  <Route path="pdv" element={<PDVPage />} />
                  <Route path="pedidos" element={<PedidosPage />} />
                  <Route path="produtos" element={<ProdutosPage />} />
                  <Route path="categorias" element={<CategoriasPage />} />
                  <Route path="mesas" element={<MesasPage />} />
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
                  <Route path="integracoes" element={<IntegracoesPage />} />
                  <Route path="impressora" element={<ImpressoraPage />} />
                  <Route path="configuracoes" element={<ConfiguracoesPage />} />
                  <Route index element={<DashboardPage />} />
                  <Route path="pdv" element={<PDVPage />} />
                  <Route path="pedidos" element={<PedidosPage />} />
                  <Route path="produtos" element={<ProdutosPage />} />
                  <Route path="categorias" element={<CategoriasPage />} />
                  <Route path="mesas" element={<MesasPage />} />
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
                  <Route path="integracoes" element={<IntegracoesPage />} />
                  <Route path="impressora" element={<ImpressoraPage />} />
                  <Route path="configuracoes" element={<ConfiguracoesPage />} />
                </Route>

                {/* Public Store by slug */}
                <Route path="/:slug" element={<StorePage />} />
                <Route path="/:slug/checkout" element={<CheckoutPage />} />
                <Route path="/:slug/acompanhar/:orderId" element={<OrderTrackingPage />} />
                <Route path="/:slug/meus-pedidos" element={<MyOrdersPage />} />

                {/* Affiliate */}
                <Route path="/afiliado" element={<AffiliatePage />} />
                <Route path="/download" element={<DownloadPage />} />

                {/* Fallback */}
                <Route path="/" element={<LandingPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
               </BrowserRouter>
             </Phase4Provider>
           </StoreProvider>
         </AuthProvider>
       </TooltipProvider>
     </ThemeProvider>
   </QueryClientProvider>
 );

export default App;
