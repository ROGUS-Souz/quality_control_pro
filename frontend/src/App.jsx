import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/layout/Layout';
import ForcePasswordChangeModal from './components/ForcePasswordChangeModal';

// Páginas com carregamento sob demanda (Code Splitting)
const LoginPage = lazy(() => import('./pages/LoginPage'));

// Dashboards Especializados
const DashboardGestaoPage = lazy(() => import('./modules/dashboard/pages/DashboardGestaoPage'));
const DashboardQualidadePage = lazy(() => import('./modules/dashboard/pages/DashboardQualidadePage'));
const ConfigurarEquipamentosPage = lazy(() => import('./modules/dashboard/pages/ConfigurarEquipamentosPage'));

// Módulos Oficiais de Rotinas Sanitárias
const EquipamentosChecklistPage = lazy(() => import('./modules/checklists/pages/EquipamentosChecklistPage'));
const EquipamentosQuentesPage = lazy(() => import('./modules/checklists/pages/EquipamentosQuentesPage'));
const OleoChecklistPage = lazy(() => import('./modules/checklists/pages/OleoChecklistPage'));
const HigienizacaoHortifrutiPage = lazy(() => import('./modules/checklists/pages/HigienizacaoHortifrutiPage'));
const RelatoriosPage = lazy(() => import('./modules/reports/pages/RelatoriosPage'));

// Módulos de Operação e Custos
const EstoquePage = lazy(() => import('./modules/inventory/pages/EstoquePage'));
const FichasTecnicasPage = lazy(() => import('./modules/recipes/pages/FichasTecnicasPage'));
const DocumentosPage = lazy(() => import('./modules/documents/pages/DocumentosPage'));
const DescartePage = lazy(() => import('./modules/checklists/pages/DescartePage'));
const RendimentoProteinasPage = lazy(() => import('./modules/recipes/pages/RendimentoProteinasPage'));
const SimuladorFiscalizacaoPage = lazy(() => import('./modules/audit/pages/SimuladorFiscalizacaoPage'));

// Módulo Super Admin (Dono da Plataforma SaaS)
const AdminLayout = lazy(() => import('./modules/admin/components/AdminLayout'));
const AdminDashboardPage = lazy(() => import('./modules/admin/pages/AdminDashboardPage'));
const AdminTenantsPage = lazy(() => import('./modules/admin/pages/AdminTenantsPage'));
const AdminPlansPage = lazy(() => import('./modules/admin/pages/AdminPlansPage'));
const AdminInvoicesPage = lazy(() => import('./modules/admin/pages/AdminInvoicesPage'));
const AdminTelemetryPage = lazy(() => import('./modules/admin/pages/AdminTelemetryPage'));
const AdminAuditPage = lazy(() => import('./modules/admin/pages/AdminAuditPage'));

function LoadingScreen({ message = 'Verificando credenciais e ambiente seguro...' }) {
  return (
    <div className="min-h-[100dvh] bg-[#faf8f5] flex flex-col items-center justify-center p-4">
      <div className="w-12 h-12 rounded-2xl brand-gradient flex items-center justify-center text-white shadow-lg animate-pulse mb-4">
        <span className="font-extrabold text-xl">QC</span>
      </div>
      <p className="text-sm font-bold text-slate-800">QualityControl Pro</p>
      <p className="text-xs text-slate-500 mt-1">{message}</p>
    </div>
  );
}

function HomeRedirect() {
  const { user, carregandoAuth } = useAuth();

  if (carregandoAuth) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;

  if (user.role === 'super_admin') return <Navigate to="/super-admin" replace />;
  if (user.role === 'manipulador') return <Navigate to="/checklists/equipamentos" replace />;
  if (user.role === 'nutricionista') return <Navigate to="/dashboard-qualidade" replace />;
  return <Navigate to="/dashboard-gestao" replace />;
}

/**
 * Guarda de Rota Protegida com RBAC estrito, isolamento Super Admin (LGPD) e Gating por Plano SaaS
 */
function ProtectedRoute({ children, allowedRoles, requiredModule }) {
  const { user, roleAtiva, carregandoAuth, hasModule } = useAuth();
  const location = useLocation();

  if (carregandoAuth) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

  // Isolamento absoluto (LGPD): Super Admin não acessa rotas operacionais de restaurantes
  if (roleAtiva === 'super_admin' && (!allowedRoles || !allowedRoles.includes('super_admin'))) {
    return <Navigate to="/super-admin" replace />;
  }

  // Checagem de RBAC por papel
  if (allowedRoles && !allowedRoles.includes(roleAtiva)) {
    return <Navigate to={user.initialRoute || '/'} replace />;
  }

  // Checagem de módulo habilitado pelo plano contratado (Essencial / Profissional / Premium)
  if (requiredModule && !hasModule(requiredModule)) {
    return <Navigate to={user.initialRoute || '/'} replace />;
  }

  return children;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<LoadingScreen message="Carregando módulo..." />}>
          <Routes>
            {/* Tela de Login 3D Independente */}
            <Route path="/login" element={<LoginPage />} />

            {/* Rotas Exclusivas do Super Admin Master (Console da Plataforma) */}
            <Route
              path="/super-admin"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="tenants" element={<AdminTenantsPage />} />
              <Route path="planos" element={<AdminPlansPage />} />
              <Route path="faturas" element={<AdminInvoicesPage />} />
              <Route path="telemetria" element={<AdminTelemetryPage />} />
              <Route path="audit" element={<AdminAuditPage />} />
            </Route>

            <Route path="/admin" element={<Navigate to="/super-admin" replace />} />

            {/* Rotas do Aplicativo Operacional de Restaurante */}
            <Route
              path="/"
              element={
                <ProtectedRoute allowedRoles={['gestor', 'nutricionista', 'manipulador']}>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<HomeRedirect />} />

              {/* 1. Dashboards Especializados */}
              <Route
                path="dashboard-gestao"
                element={
                  <ProtectedRoute allowedRoles={['gestor']} requiredModule="cmv_gestao">
                    <DashboardGestaoPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="dashboard-qualidade"
                element={
                  <ProtectedRoute allowedRoles={['gestor', 'nutricionista']}>
                    <DashboardQualidadePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="equipamentos-unidade"
                element={
                  <ProtectedRoute allowedRoles={['gestor', 'nutricionista']}>
                    <ConfigurarEquipamentosPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="simulador-fiscalizacao"
                element={
                  <ProtectedRoute
                    allowedRoles={['gestor', 'nutricionista']}
                    requiredModule="checklists_avancados"
                  >
                    <SimuladorFiscalizacaoPage />
                  </ProtectedRoute>
                }
              />

              {/* 2. Rotinas Oficiais de Qualidade Sanitária */}
              <Route
                path="checklists/equipamentos"
                element={
                  <ProtectedRoute requiredModule="temperaturas_equipamentos">
                    <EquipamentosChecklistPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="checklists/equipamentos-quentes"
                element={
                  <ProtectedRoute requiredModule="temperaturas_equipamentos">
                    <EquipamentosQuentesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="checklists/oleo"
                element={
                  <ProtectedRoute requiredModule="oleo_fritura">
                    <OleoChecklistPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="checklists/higienizacao"
                element={
                  <ProtectedRoute requiredModule="higienizacao_hortifruti">
                    <HigienizacaoHortifrutiPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="checklists/descarte"
                element={
                  <ProtectedRoute
                    allowedRoles={['gestor', 'nutricionista']}
                    requiredModule="descartes_perdas"
                  >
                    <DescartePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="relatorios"
                element={
                  <ProtectedRoute allowedRoles={['gestor', 'nutricionista']}>
                    <RelatoriosPage />
                  </ProtectedRoute>
                }
              />

              {/* 3. Módulos de Operação, Custos e Documentação */}
              <Route
                path="estoque"
                element={
                  <ProtectedRoute requiredModule="estoque_validade_recebimento">
                    <EstoquePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="estoque/recebimento"
                element={
                  <ProtectedRoute allowedRoles={['gestor', 'nutricionista']} requiredModule="estoque_validade_recebimento">
                    <EstoquePage defaultTab="recebimento" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="estoque/validade"
                element={
                  <ProtectedRoute requiredModule="estoque_validade_recebimento">
                    <EstoquePage defaultTab="validade" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="estoque/insumos"
                element={
                  <ProtectedRoute allowedRoles={['gestor', 'nutricionista']} requiredModule="estoque_validade_recebimento">
                    <EstoquePage defaultTab="estoque" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="estoque/requisicoes"
                element={
                  <ProtectedRoute requiredModule="estoque_validade_recebimento">
                    <EstoquePage defaultTab="requisicoes" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="fichas-tecnicas"
                element={
                  <ProtectedRoute
                    allowedRoles={['gestor', 'nutricionista', 'manipulador']}
                    requiredModule="fichas_tecnicas"
                  >
                    <FichasTecnicasPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="rendimento-proteinas"
                element={
                  <ProtectedRoute
                    allowedRoles={['gestor', 'nutricionista']}
                    requiredModule="rendimento_proteinas"
                  >
                    <RendimentoProteinasPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="documentos"
                element={
                  <ProtectedRoute requiredModule="documentacao">
                    <DocumentosPage />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<HomeRedirect />} />
            </Route>
          </Routes>
        </Suspense>
        <ForcePasswordChangeModal />
      </BrowserRouter>
    </AuthProvider>
    </ToastProvider>
  );
}
